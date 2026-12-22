#!/usr/bin/env bash
# Restaura as cópias feitas pelo backup.sh. Passo a passo: docs/deploy.md, seção "Backup".
#   RESTAURAR_PARA='postgresql://usuario:senha@host:5432/banco' bash restaurar.sh banco <arquivo.dump>
#   LINK_DE_LEITURA='https://objectstorage...' bash restaurar.sh musicas
# O banco de destino precisa estar vazio: o script nunca apaga nem mistura dados.
set -euo pipefail
umask 077

IMAGEM=postgres:17-alpine
VOLUME="${VOLUME:-rpguild_musicas}"
falhar() { echo "ERRO: $*" >&2; exit 1; }

restaurar_banco() {
  local arquivo="${1:-}" tabelas tmp
  [[ -f "$arquivo" ]] || falhar "arquivo não encontrado: ${arquivo:-(faltou o caminho)}"
  [[ -n "${RESTAURAR_PARA:-}" ]] || falhar "defina RESTAURAR_PARA com o endereço do banco de destino."
  export RESTAURAR_PARA
  # "--network host" alcança tanto o Supabase quanto um Postgres local. O endereço vai pelo ambiente, não na linha de comando.
  # shellcheck disable=SC2016
  tabelas="$(docker run --rm --network host -e RESTAURAR_PARA "$IMAGEM" \
    sh -c 'psql "$RESTAURAR_PARA" -XAtc "select count(*) from pg_tables where schemaname in ('"'public', 'hangfire'"')"')"
  [[ "$tabelas" == 0 ]] || falhar "o banco de destino já tem $tabelas tabela(s). Use um banco vazio."

  tmp="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT
  cp "$arquivo" "$tmp/banco.dump"
  # O schema public já existe em todo banco, e a extensão unaccent não vem na cópia (é criada aqui).
  # Tudo numa transação: ou volta inteiro, ou não muda nada.
  # shellcheck disable=SC2016
  docker run --rm --network host -e RESTAURAR_PARA -v "$tmp":/b:z "$IMAGEM" sh -euc '
    pg_restore -l /b/banco.dump | grep -v " SCHEMA - public " > /b/lista.txt
    psql "$RESTAURAR_PARA" -Xqc "create extension if not exists unaccent"
    pg_restore --no-owner --no-privileges --single-transaction --exit-on-error -L /b/lista.txt -d "$RESTAURAR_PARA" /b/banco.dump
    psql "$RESTAURAR_PARA" -Xqc "analyze"
    echo "Tabelas restauradas: $(psql "$RESTAURAR_PARA" -XAtc "select count(*) from pg_tables where schemaname in ('"'public', 'hangfire'"')")"
  '
}

restaurar_musicas() {
  local base inicio="" pagina nome total=0 tmp
  base="${LINK_DE_LEITURA:-}"
  [[ -n "$base" ]] || falhar "defina LINK_DE_LEITURA (link com leitura e listagem do bucket)."
  base="${base%/}"
  tmp="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT
  mkdir "$tmp/m"

  while :; do
    pagina="$(curl -fsS --retry 3 -K - <<<"url = \"$base?prefix=musicas/&limit=1000${inicio:+&start=$inicio}\"")"
    while read -r nome; do
      [[ -n "$nome" ]] || continue
      curl -fsS --retry 3 -o "$tmp/m/$nome" -K - <<<"url = \"$base/musicas/$nome\""
      total=$((total + 1))
    done < <(grep -oE '"name" *: *"musicas/[A-Za-z0-9._-]+"' <<<"$pagina" | sed -E 's|.*musicas/([^"]+)"|\1|')
    inicio="$(grep -oE '"nextStartWith" *: *"[^"]+"' <<<"$pagina" | sed -E 's/.*: *"([^"]+)"/\1/' || true)"
    [[ -n "$inicio" ]] || break
  done
  [[ $total -gt 0 ]] || falhar "nenhuma música no bucket."

  # Não troca as que já estão no volume. O dono é o usuário "app" (1654) da imagem da API.
  docker run --rm --network none -v "$VOLUME":/m -v "$tmp/m":/b:ro,z "$IMAGEM" \
    sh -euc 'cp -n /b/* /m/ && chown -R 1654:1654 /m && chmod 644 /m/*'
  echo "Músicas restauradas: $total."
}

case "${1:-}" in
  banco) restaurar_banco "${2:-}" ;;
  musicas) restaurar_musicas ;;
  *) sed -n '2,5p' "$0" >&2; exit 1 ;;
esac
