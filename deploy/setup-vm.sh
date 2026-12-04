#!/usr/bin/env bash
# Prepara a VM (Ubuntu na Oracle Cloud) para o RPGuild. Pode rodar de novo quantas vezes quiser: cada passo confere antes de agir.
# Uso (como o usuário normal da VM, com sudo): bash setup-vm.sh
set -euo pipefail

PASTA="$HOME/rpguild"
USUARIO="$(id -un)"

if [[ "$(id -u)" -eq 0 ]]; then
  echo "Rode como o usuário normal (ubuntu), não como root: a pasta ~/rpguild é dele." >&2
  exit 1
fi

passo() { echo; echo "==> $1"; }

# ---------- Docker e Compose ----------
passo "Docker e Docker Compose"
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "Já instalados."
else
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" |
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
sudo systemctl enable --now docker
if ! id -nG "$USUARIO" | tr ' ' '\n' | grep -qx docker; then
  sudo usermod -aG docker "$USUARIO"
  echo "Usuário $USUARIO adicionado ao grupo docker: saia e entre de novo no SSH para valer (o deploy do GitHub já entra com a sessão nova)."
fi

# ---------- Swap de 2 GB (só em VM com menos de 2 GB de RAM) ----------
passo "Swap"
RAM_KB="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)"
if [[ "$RAM_KB" -ge 2000000 ]]; then
  echo "RAM de $((RAM_KB / 1024)) MB: swap não necessário."
elif swapon --show=NAME --noheadings | grep -q .; then
  echo "Já existe swap ativa."
else
  if [[ ! -f /swapfile ]]; then
    sudo fallocate -l 2G /swapfile
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
  fi
  sudo swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo "Swap de 2 GB criada."
fi
# Usa a swap só em último caso.
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-rpguild.conf >/dev/null
sudo sysctl -q -p /etc/sysctl.d/99-rpguild.conf

# ---------- Portas 80 e 443 no iptables (as imagens Ubuntu da Oracle vêm com REJECT no fim da INPUT) ----------
passo "iptables (80/tcp, 443/tcp e 443/udp)"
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

passo "Pronto"
echo "Próximos passos: preencha $PASTA/.env, confira o DuckDNS (tail $PASTA/duckdns.log) e faça o primeiro deploy pelo GitHub."
