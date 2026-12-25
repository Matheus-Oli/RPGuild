#!/usr/bin/env bash
# Backup diário do banco (Supabase) e das músicas das campanhas (volume da VM) para o Object Storage da Oracle.
# Roda pelo cron (instalado pelo setup-vm.sh). À mão: ~/rpguild/backup.sh
# Como configurar e como restaurar: docs/deploy.md, seção "Backup".
set -euo pipefail
umask 077

PASTA="$(dirname "$(readlink -f "$0")")"
ENV_FILE="$PASTA/.env"
TMP="$PASTA/.backup-tmp"
# Uma linha por música já copiada: nome, data do envio (epoch) e tamanho.
MANIFESTO="$PASTA/.backup-musicas"
MES_COPIADO="$PASTA/.backup-mes"
IMAGEM=postgres:17-alpine
VOLUME=rpguild_musicas

# O lifecycle do bucket apaga cada cópia de música 90 dias depois do último envio. Reenviar a cada 30 dias renova as
# que ainda existem, e as que o mestre apagou somem sozinhas (a VM não tem permissão de apagar nada no bucket).
DIAS_REENVIO=30
DIAS_RETENCAO=90
# Numa conta Pay As You Go só 10 GB são grátis e o resto é cobrado. Os tetos somam menos que isso: 6 GB de músicas
# mais até 34 cópias do banco (30 diárias e as mensais) de no máximo 90 MB.
LIMITE_MUSICAS=$((6 * 1024 * 1024 * 1024))
LIMITE_BANCO=$((90 * 1024 * 1024))

ETAPA="início"
registrar() { echo "$(date -Is) $*"; }
falhar() { registrar "ERRO: $*" >&2; exit 1; }

# Lê uma variável do .env sem carregá-lo no ambiente ("$$" é o "$" escapado para o Compose).
valor() {
  local v
  v="$(grep -m1 "^$1=" "$ENV_FILE" | cut -d= -f2- || true)"
  v="${v%$'\r'}"
  printf '%s' "${v//\$\$/\$}"
}

# Lê um campo da connection string do Npgsql (sem diferenciar maiúsculas).
campo() {
  local parte chave
  local -a partes
  IFS=';' read -ra partes <<<"$CONEXAO"
  for parte in "${partes[@]}"; do
    chave="${parte%%=*}"
    if [[ "${chave,,}" == "${1,,}" ]]; then
      printf '%s' "${parte#*=}"
      return
    fi
  done
}

# Escapa um valor para ir entre aspas num arquivo de configuração do curl.
aspas() { local v="${1//\\/\\\\}"; printf '%s' "${v//\"/\\\"}"; }

avisar_falha() {
  local usuario senha host porta
  usuario="$(valor Email__Usuario)"
  senha="$(valor Email__Senha)"
  host="$(valor Email__Host)"
  porta="$(valor Email__Port)"
  [[ -n "$usuario" && -n "$senha" && -n "$host" ]] || return 0
  printf 'From: RPGuild <%s>\r\nTo: %s\r\nSubject: Backup do RPGuild falhou\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nO backup de hoje falhou na etapa: %s.\r\nDetalhes na VM: tail -n 40 %s/backup.log\r\n' \
    "$usuario" "$usuario" "$ETAPA" "$PASTA" >"$TMP/aviso.txt"
  # A senha vai por stdin, para não aparecer na lista de processos.
  curl -fsS --max-time 60 --ssl-reqd --mail-from "$usuario" --mail-rcpt "$usuario" -T "$TMP/aviso.txt" -K - <<EOC || registrar "Não deu para mandar o e-mail de aviso." >&2
url = "smtp://$host:${porta:-587}"
user = "$(aspas "$usuario:$senha")"
EOC
}

# Conta para a página Administração como foi este backup: a API lê o arquivo no volume das músicas, que já é dela.
marcar_situacao() { # marcar_situacao <ok|falhou> [etapa]
  # Sem o volume, o "docker run -v" criaria um vazio.
  docker volume inspect "$VOLUME" >/dev/null 2>&1 || return 0
  printf '%s %s %s\n' "$1" "$(date +%s)" "${2:-}" |
    docker run --rm -i --memory 64m --network none -v "$VOLUME":/m "$IMAGEM" \
      sh -c 'cat >/m/.backup-status.novo && chmod 644 /m/.backup-status.novo && mv /m/.backup-status.novo /m/.backup-status'
}

ao_sair() {
  local codigo=$?
  if [[ $codigo -ne 0 ]]; then
    registrar "Backup FALHOU na etapa: $ETAPA." >&2
    avisar_falha || true
    marcar_situacao falhou "$ETAPA" || true
  else
    marcar_situacao ok || registrar "Não deu para marcar a situação do backup." >&2
  fi
  rm -rf "$TMP"
}

# O link (que vale como senha) vai por stdin. O Content-MD5 faz a Oracle recusar um arquivo que chegou corrompido.
enviar() { # enviar <arquivo> <nome no bucket>
  local md5
  md5="$(openssl dgst -md5 -binary "$1" | base64)"
  # O limite de velocidade deixa rede livre para a API.
  curl -fsS --retry 3 --retry-delay 10 --connect-timeout 20 --limit-rate 5M \
    -H "Content-MD5: $md5" -H "Content-Type: application/octet-stream" -T "$1" -o /dev/null -K - \
    <<<"url = \"$DESTINO$2\""
}

DESTINO="$(valor BACKUP_URL)"
if [[ -z "$DESTINO" ]]; then
  registrar "BACKUP_URL vazia no .env: backup desligado (docs/deploy.md, seção Backup)."
  exit 0
fi
DESTINO="${DESTINO%/}/"

exec 9>"$PASTA/.backup.lock"
flock -n 9 || { registrar "Já há um backup em andamento."; exit 0; }
rm -rf "$TMP"
mkdir -p "$TMP"
trap ao_sair EXIT

# ---------- Banco ----------
ETAPA="cópia do banco"
CONEXAO="$(valor ConnectionStrings__Default)"
PGHOST="$(campo Host)"
PGPORT="$(campo Port)"
PGPORT="${PGPORT:-5432}"
PGDATABASE="$(campo Database)"
PGUSER="$(campo Username)"
PGPASSWORD="$(campo Password)"
PGSSLMODE="$(campo 'SSL Mode')"
PGSSLMODE="${PGSSLMODE,,}"
PGSSLMODE="${PGSSLMODE:-prefer}"
[[ -n "$PGHOST" && -n "$PGDATABASE" && -n "$PGUSER" ]] || falhar "ConnectionStrings__Default incompleta no .env."
PGCONNECT_TIMEOUT=30
export PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD PGSSLMODE PGCONNECT_TIMEOUT

DUMP="$TMP/banco.dump"
# Só os schemas do RPGuild: os do Supabase (auth, storage etc.) já existem em qualquer projeto novo.
docker run --rm --memory 192m --cpus 0.5 \
  -e PGHOST -e PGPORT -e PGDATABASE -e PGUSER -e PGPASSWORD -e PGSSLMODE -e PGCONNECT_TIMEOUT \
  "$IMAGEM" pg_dump -Fc -n public -n hangfire --no-owner --no-privileges >"$DUMP"
# Uma cópia cortada ou vazia não pode passar por boa.
docker run --rm -i --memory 64m "$IMAGEM" pg_restore -l <"$DUMP" >"$TMP/indice.txt"
grep -q 'TABLE DATA public __EFMigrationsHistory' "$TMP/indice.txt" || falhar "a cópia do banco saiu sem as tabelas do RPGuild."

ETAPA="envio do banco"
TAMANHO_DUMP="$(stat -c %s "$DUMP")"
if ((TAMANHO_DUMP > LIMITE_BANCO)); then
  falhar "a cópia do banco tem $((TAMANHO_DUMP / 1024 / 1024)) MB, acima do teto de $((LIMITE_BANCO / 1024 / 1024)) MB: não foi enviada, para não passar dos 10 GB grátis. Reveja os tetos no backup.sh."
fi
# Um nome por dia: rodar de novo à mão troca a cópia do dia em vez de somar outra.
enviar "$DUMP" "banco/diario/rpguild-$(date -u +%Y%m%d).dump"
MES="$(date -u +%Y-%m)"
if [[ "$(cat "$MES_COPIADO" 2>/dev/null || true)" != "$MES" ]]; then
  enviar "$DUMP" "banco/mensal/rpguild-$MES.dump"
  echo "$MES" >"$MES_COPIADO"
fi
registrar "Banco copiado ($(du -h "$DUMP" | cut -f1))."
rm -f "$DUMP"

# ---------- Músicas ----------
ETAPA="cópia das músicas"
# Sem esta conferência, o "docker run -v" criaria um volume vazio.
docker volume inspect "$VOLUME" >/dev/null || falhar "o volume $VOLUME não existe."
docker run --rm --memory 64m --network none -v "$VOLUME":/m:ro "$IMAGEM" \
  sh -c 'cd /m && find . -type f ! -name "*.parcial" ! -name ".*" -exec stat -c "%s %n" {} +' >"$TMP/musicas.txt"

AGORA="$(date +%s)"
declare -A ENVIADA_EM=()
declare -A TAMANHO_ENVIADO=()
OCUPADO=0
if [[ -f "$MANIFESTO" ]]; then
  while read -r nome quando tamanho; do
    # Passou da retenção: o lifecycle já apagou (dois dias de folga, porque ele roda uma vez por dia).
    if ((AGORA - quando < (DIAS_RETENCAO + 2) * 86400)); then
      ENVIADA_EM["$nome"]="$quando"
      TAMANHO_ENVIADO["$nome"]="$tamanho"
      OCUPADO=$((OCUPADO + tamanho))
    fi
  done <"$MANIFESTO"
fi
gravar_manifesto() {
  local nome
  for nome in "${!ENVIADA_EM[@]}"; do
    echo "$nome ${ENVIADA_EM[$nome]} ${TAMANHO_ENVIADO[$nome]}"
  done >"$MANIFESTO.novo"
  mv "$MANIFESTO.novo" "$MANIFESTO"
}

NOVAS=0
SEM_ESPACO=0
while read -r tamanho nome <&3; do
  nome="${nome#./}"
  # Os nomes são gerados pela API; qualquer outra coisa não é música.
  [[ "$nome" =~ ^[A-Za-z0-9._-]+$ ]] || { registrar "Arquivo ignorado no volume: $nome"; continue; }
  quando="${ENVIADA_EM[$nome]:-0}"
  ((AGORA - quando >= DIAS_REENVIO * 86400)) || continue
  antes="${TAMANHO_ENVIADO[$nome]:-0}"
  if ((OCUPADO - antes + tamanho > LIMITE_MUSICAS)); then
    SEM_ESPACO=$((SEM_ESPACO + 1))
    continue
  fi
  if ! docker run --rm --memory 64m --network none -v "$VOLUME":/m:ro "$IMAGEM" cat "/m/$nome" >"$TMP/musica" 2>"$TMP/erro.txt"; then
    # O mestre pode ter apagado a música no meio do backup.
    grep -q 'No such file' "$TMP/erro.txt" && continue
    cat "$TMP/erro.txt" >&2
    falhar "não deu para ler a música $nome."
  fi
  [[ "$(stat -c %s "$TMP/musica")" -eq "$tamanho" ]] || falhar "a música $nome foi lida pela metade."
  enviar "$TMP/musica" "musicas/$nome"
  ENVIADA_EM["$nome"]="$AGORA"
  TAMANHO_ENVIADO["$nome"]="$tamanho"
  OCUPADO=$((OCUPADO - antes + tamanho))
  NOVAS=$((NOVAS + 1))
  # A cada envio, para um backup interrompido continuar de onde parou.
  gravar_manifesto
done 3<"$TMP/musicas.txt"
gravar_manifesto
registrar "Músicas: $NOVAS enviada(s), $(wc -l <"$TMP/musicas.txt") no volume, $((OCUPADO / 1024 / 1024)) MB no bucket."

ETAPA="espaço para as músicas"
if ((SEM_ESPACO > 0)); then
  falhar "$SEM_ESPACO música(s) sem cópia: o limite de $((LIMITE_MUSICAS / 1024 / 1024 / 1024)) GB do bucket foi atingido."
fi
registrar "Backup concluído."
