#!/usr/bin/env bash
# Prepara a VM da Oracle Cloud para o RPGuild (Ubuntu/Debian ou Oracle Linux/RHEL/Rocky/AlmaLinux).
# Pode rodar de novo quantas vezes quiser: cada passo confere antes de agir.
# Uso (como o usuário normal da VM, com sudo): bash setup-vm.sh
set -euo pipefail

PASTA="$HOME/rpguild"
USUARIO="$(id -un)"

if [[ "$(id -u)" -eq 0 ]]; then
  echo "Rode como o usuário normal (como opc ou ubuntu), não como root: a pasta ~/rpguild é dele." >&2
  exit 1
fi

passo() { echo; echo "==> $1"; }

# ---------- Distribuição (pelo /etc/os-release) ----------
# shellcheck disable=SC1091
. /etc/os-release
case " ${ID:-} ${ID_LIKE:-} " in
  *" ubuntu "* | *" debian "*) FAMILIA=debian ;;
  *" rhel "* | *" fedora "*) FAMILIA=rhel ;;
  *)
    echo "Distribuição não suportada (${PRETTY_NAME:-${ID:-desconhecida}}). O script funciona em Ubuntu/Debian e em Oracle Linux, RHEL, Rocky ou AlmaLinux." >&2
    exit 1
    ;;
esac
echo "Distribuição: ${PRETTY_NAME:-$ID} (família $FAMILIA)."

# ---------- Docker e Compose ----------
passo "Docker e Docker Compose"
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "Já instalados."
elif [[ "$FAMILIA" == debian ]]; then
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" |
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
  # Pacotes que brigam com o Docker CE (lista da documentação da Docker para RHEL, sem o podman em si).
  CONFLITOS=()
  for pacote in podman-docker docker docker-client docker-client-latest docker-common docker-latest docker-latest-logrotate docker-logrotate docker-engine runc; do
    if rpm -q "$pacote" >/dev/null 2>&1; then
      CONFLITOS+=("$pacote")
    fi
  done
  if [[ ${#CONFLITOS[@]} -gt 0 ]]; then
    echo "Removendo pacotes que conflitam com o Docker CE: ${CONFLITOS[*]}"
    sudo dnf remove -y "${CONFLITOS[@]}"
  fi
  sudo dnf install -y dnf-plugins-core
  if [[ ! -f /etc/yum.repos.d/docker-ce.repo ]]; then
    sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
  fi
  sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
sudo systemctl enable --now docker
if ! id -nG "$USUARIO" | tr ' ' '\n' | grep -qx docker; then
  sudo usermod -aG docker "$USUARIO"
  echo "Usuário $USUARIO adicionado ao grupo docker: saia e entre de novo no SSH para valer (o deploy do GitHub já entra com a sessão nova)."
fi

# ---------- Swap de 2 GB (só em VM com menos de 2 GB de RAM) ----------
passo "Swap"
# O fallocate pode gerar um arquivo que o swapon recusa (acontece em xfs, o disco do Oracle Linux); o dd sempre serve.
swap_com_dd() {
  sudo rm -f /swapfile
  sudo dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null
}
RAM_KB="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)"
if [[ "$RAM_KB" -ge 2000000 ]]; then
  echo "RAM de $((RAM_KB / 1024)) MB: swap não necessário."
elif swapon --show=NAME --noheadings | grep -q .; then
  echo "Já existe swap ativa."
else
  if [[ ! -f /swapfile ]]; then
    { sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile >/dev/null; } || swap_com_dd
  fi
  # Com SELinux, a swap precisa do rótulo certo (sem SELinux, o comando não existe e o passo é pulado).
  if command -v restorecon >/dev/null 2>&1; then
    sudo restorecon /swapfile
  fi
  if ! sudo swapon /swapfile 2>/dev/null; then
    echo "O swapon recusou o arquivo; recriando com dd."
    swap_com_dd
    if command -v restorecon >/dev/null 2>&1; then
      sudo restorecon /swapfile
    fi
    sudo swapon /swapfile
  fi
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo "Swap de 2 GB criada."
fi
# Usa a swap só em último caso.
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-rpguild.conf >/dev/null
sudo sysctl -q -p /etc/sysctl.d/99-rpguild.conf

# ---------- Cache automático do dnf (só Oracle Linux) ----------
# O dnf-makecache.timer baixa os metadados dos repositórios de tempos em tempos. Numa VM de 1 GB isso disputa memória
# com a API e pode travar a VM (CPU em 100% e sem resposta). O cache é atualizado quando alguém roda "dnf" à mão.
if [[ "$FAMILIA" == rhel ]] && systemctl list-unit-files dnf-makecache.timer >/dev/null 2>&1; then
  passo "Desliga o dnf-makecache.timer"
  sudo systemctl disable --now dnf-makecache.timer >/dev/null 2>&1 || true
  echo "dnf-makecache.timer desligado."
fi

# ---------- Portas 80/tcp, 443/tcp e 443/udp no firewall da VM ----------
passo "Firewall da VM (80/tcp, 443/tcp e 443/udp)"
if systemctl is-active --quiet firewalld; then
  # Oracle Linux: firewalld.
  MUDOU=0
  for porta in 80/tcp 443/tcp 443/udp; do
    if sudo firewall-cmd --permanent --query-port="$porta" >/dev/null 2>&1; then
      echo "$porta já liberada."
    else
      sudo firewall-cmd --permanent --add-port="$porta" >/dev/null
      echo "$porta liberada."
      MUDOU=1
    fi
  done
  if [[ "$MUDOU" -eq 1 ]]; then
    sudo firewall-cmd --reload >/dev/null
    echo "firewalld recarregado."
  fi
elif [[ "$FAMILIA" == debian ]] && command -v iptables >/dev/null 2>&1; then
  # Ubuntu: as imagens da Oracle vêm com REJECT no fim da INPUT.
  if ! dpkg -s iptables-persistent >/dev/null 2>&1; then
    echo iptables-persistent iptables-persistent/autosave_v4 boolean false | sudo debconf-set-selections
    echo iptables-persistent iptables-persistent/autosave_v6 boolean false | sudo debconf-set-selections
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
  fi
  liberar() { # liberar <tcp|udp> <porta>
    if ! sudo iptables -C INPUT -p "$1" --dport "$2" -j ACCEPT 2>/dev/null; then
      # Antes do REJECT, senão a regra nunca é alcançada; sem REJECT, no fim.
      posicao="$(sudo iptables -L INPUT --line-numbers -n | awk '$2 == "REJECT" {print $1; exit}')"
      sudo iptables -I INPUT "${posicao:-1}" -p "$1" --dport "$2" -j ACCEPT
    fi
  }
  liberar tcp 80
  liberar tcp 443
  liberar udp 443
  sudo netfilter-persistent save >/dev/null
  echo "Regras salvas."
else
  echo "Nenhum firewall conhecido ativo (firewalld ou iptables no Ubuntu): nada alterado. Confira o firewall da VM à mão." >&2
fi
echo "Lembrete: a Security List da Oracle (no painel) também precisa liberar 80 e 443."

# ---------- Pasta do projeto ----------
passo "Pasta $PASTA"
mkdir -p "$PASTA"
if [[ ! -f "$PASTA/.env" ]]; then
  if [[ -f "$(dirname "$0")/.env.example" ]]; then
    cp "$(dirname "$0")/.env.example" "$PASTA/.env"
  else
    : > "$PASTA/.env"
  fi
  echo "Criado $PASTA/.env: preencha antes do primeiro deploy."
fi
chmod 600 "$PASTA/.env"

# ---------- DuckDNS: atualiza o IP a cada 5 minutos ----------
passo "DuckDNS (cron)"
if [[ "$FAMILIA" == rhel ]]; then
  rpm -q cronie >/dev/null 2>&1 || sudo dnf install -y cronie
  sudo systemctl enable --now crond
else
  sudo systemctl enable --now cron
fi
cat > "$PASTA/duckdns.sh" <<'DUCK'
#!/usr/bin/env bash
# Atualiza o IP do subdomínio no DuckDNS. Lê DUCKDNS_SUBDOMAIN e DUCKDNS_TOKEN do .env (sem carregá-lo no ambiente).
set -euo pipefail
ENV_FILE="$(dirname "$(readlink -f "$0")")/.env"
valor() { grep -m1 "^$1=" "$ENV_FILE" | cut -d= -f2- || true; }
SUBDOMINIO="$(valor DUCKDNS_SUBDOMAIN)"
TOKEN="$(valor DUCKDNS_TOKEN)"
if [[ -z "$SUBDOMINIO" || -z "$TOKEN" ]]; then
  echo "$(date -Is) DUCKDNS_SUBDOMAIN ou DUCKDNS_TOKEN vazio no .env" >&2
  exit 1
fi
# A URL (com o token) vai por stdin, para não aparecer na lista de processos.
RESPOSTA="$(echo "url = \"https://www.duckdns.org/update?domains=${SUBDOMINIO}&token=${TOKEN}&ip=\"" | curl -fsS -K -)"
echo "$(date -Is) ${RESPOSTA}"
DUCK
chmod 700 "$PASTA/duckdns.sh"
LINHA_CRON="*/5 * * * * $PASTA/duckdns.sh >> $PASTA/duckdns.log 2>&1"
ATUAL="$(crontab -l 2>/dev/null || true)"
if grep -qF "$PASTA/duckdns.sh" <<<"$ATUAL"; then
  echo "Cron já instalado."
else
  { [[ -n "$ATUAL" ]] && echo "$ATUAL"; echo "$LINHA_CRON"; } | crontab -
  echo "Cron instalado (a cada 5 minutos)."
fi

# ---------- Backup diário do banco e das músicas ----------
passo "Backup (cron)"
for arquivo in backup.sh restaurar.sh; do
  # No primeiro setup os arquivos podem não ter vindo junto: o deploy do GitHub também os copia.
  if [[ -f "$(dirname "$0")/$arquivo" && ! "$(dirname "$0")/$arquivo" -ef "$PASTA/$arquivo" ]]; then
    cp "$(dirname "$0")/$arquivo" "$PASTA/$arquivo"
  fi
done
# 07:30 no relógio da VM (UTC), 04:30 em Brasília. Sem BACKUP_URL no .env, o script só avisa no log e sai.
LINHA_BACKUP="30 7 * * * bash $PASTA/backup.sh >> $PASTA/backup.log 2>&1"
ATUAL="$(crontab -l 2>/dev/null || true)"
if grep -qF "$PASTA/backup.sh" <<<"$ATUAL"; then
  echo "Cron já instalado."
else
  { [[ -n "$ATUAL" ]] && echo "$ATUAL"; echo "$LINHA_BACKUP"; } | crontab -
  echo "Cron instalado (todo dia às 07:30 do relógio da VM)."
fi

passo "Pronto"
echo "Próximos passos: preencha $PASTA/.env, confira o DuckDNS (tail $PASTA/duckdns.log) e faça o primeiro deploy pelo GitHub."
