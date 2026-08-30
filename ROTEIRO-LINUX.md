# Roteiro: rodar o MyBingo num servidor Linux

O MyBingo é um app **sem backend e sem banco de dados**. A Mesa e os jogadores usam o mesmo endereço na rede local. O estado fica no `localStorage` de cada navegador.

A câmera do celular (QR do jogador) **só funciona em HTTPS**. Por isso o Vite sobe com certificado gerado automaticamente (`@vitejs/plugin-basic-ssl`).

## 1. O que você precisa

| Item | Valor |
| --- | --- |
| Sistema | Ubuntu 22.04/24.04, Debian 12 ou equivalente |
| Node.js | **22 LTS** (mínimo: 20.19) |
| npm | vem com o Node |
| Rede | servidor e celulares na **mesma LAN** (Wi‑Fi/Ethernet) |
| Porta | **5173/tcp** |
| Git | só se for clonar o repositório |

Não há PostgreSQL, Redis, Docker nem variáveis de ambiente obrigatórias.

## 2. Pacotes do sistema

### Ubuntu / Debian

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git build-essential
```

`build-essential` cobre compilação nativa, se algum pacote npm precisar.

### Fedora / RHEL / Rocky

```bash
sudo dnf install -y curl git gcc-c++ make
```

## 3. Instalar o Node.js 22 LTS

### Opção A — NodeSource (recomendada em servidor)

**Ubuntu / Debian:**

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Fedora:**

```bash
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install -y nodejs
```

### Opção B — nvm (sem root, útil na conta do usuário)

```bash
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# feche e abra o terminal, ou:
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
nvm install 22
nvm use 22
```

### Conferir

```bash
node -v    # esperado: v22.x
npm -v
```

## 4. Colocar o projeto no servidor

Escolha um diretório, por exemplo `/opt/mybingo` ou `$HOME/mybingo`.

### Com Git

```bash
sudo mkdir -p /opt/mybingo
sudo chown "$USER:$USER" /opt/mybingo
git clone <URL-DO-REPOSITORIO> /opt/mybingo
cd /opt/mybingo
```

Se o código já estiver neste computador, copie a pasta (sem `node_modules` e sem `dist`):

```bash
rsync -a --exclude node_modules --exclude dist ./ usuario@servidor:/opt/mybingo/
```

## 5. Dependências npm

Todas as dependências estão no `package.json`. Não instale pacotes um a um: o `npm install` baixa tudo.

**Produção da interface (runtime):**

- `react` / `react-dom`
- `react-router-dom`
- `qrcode.react` (QR da Mesa)
- `html5-qrcode` (câmera do jogador)

**Ferramentas para build e servidor de desenvolvimento:**

- `vite` + `@vitejs/plugin-react` + `@vitejs/plugin-basic-ssl`
- `typescript`
- `tailwindcss` + `postcss` + `autoprefixer`
- `oxlint`
- tipos `@types/node`, `@types/react`, `@types/react-dom`

```bash
cd /opt/mybingo
npm install
```

Isso cria `node_modules/` e o arquivo de lock (`package-lock.json`), se existir.

## 6. Liberar a porta no firewall

### ufw (Ubuntu)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 5173/tcp comment 'MyBingo Vite'
sudo ufw enable
sudo ufw status
```

### firewalld

```bash
sudo firewall-cmd --permanent --add-port=5173/tcp
sudo firewall-cmd --reload
```

Se houver roteador com isolamento de clientes Wi‑Fi (AP isolation), os celulares **não** alcançam o servidor. Desligue o isolamento ou use a mesma rede cabeada/Wi‑Fi da Mesa.

## 7. Subir a aplicação

No diretório do projeto:

```bash
cd /opt/mybingo
npm run dev
```

O Vite já escuta em todas as interfaces (`host: true`) e usa HTTPS. Saída típica:

```text
➜  Local:   https://localhost:5173/
➜  Network: https://192.168.x.x:5173/
```

Anote o endereço **Network**: é o que os celulares devem abrir.

### Descobrir o IP se a saída não mostrar

```bash
hostname -I
ip -4 addr show scope global
```

Use o IPv4 da interface da LAN (ex.: `192.168.0.164`), **não** `127.0.0.1`.

## 8. Abrir no navegador

1. **Mesa (computador da sala):** `https://IP-DO-SERVIDOR:5173/#/mesa`
2. **Início:** `https://IP-DO-SERVIDOR:5173/`
3. **Jogador:** `https://IP-DO-SERVIDOR:5173/#/jogador` (ou o QR gerado pela Mesa)

O certificado é **autoassinado**. No primeiro acesso:

- no computador: avançar em “conexão não segura” / “continuar para o site”;
- no celular: o mesmo aviso; sem isso a **câmera não abre**.

Cada aparelho precisa aceitar o certificado **neste IP**. Se o IP mudar, o aviso volta.

## 9. Como usar na sessão

1. Na Mesa, escolha Quina ou Cartela cheia, gere cartelas e mostre o QR.
2. Confirme a captura (cartela **indisponível**) para ela valer na vitória da Mesa.
3. Inicie o sorteio na guia Tábua de pedras.
4. O jogador lê o QR, marca os números cantados e recebe alerta se a cartela bater.

Progresso da Mesa e do jogador é gravado no navegador daquele aparelho. Limpar dados do site apaga o jogo local.

## 10. Manter rodando depois de sair do SSH

### tmux (simples)

```bash
sudo apt-get install -y tmux   # se ainda não tiver
cd /opt/mybingo
tmux new -s mybingo
npm run dev
# sair sem matar: Ctrl+B, depois D
# voltar: tmux attach -t mybingo
```

### systemd (sobe no boot)

Ajuste `User` e o caminho do `npm` (`which npm`).

```bash
sudo tee /etc/systemd/system/mybingo.service >/dev/null <<'EOF'
[Unit]
Description=MyBingo (Vite HTTPS na LAN)
After=network.target

[Service]
Type=simple
User=SEU_USUARIO
WorkingDirectory=/opt/mybingo
ExecStart=/usr/bin/npm run dev
Restart=on-failure
RestartSec=3
Environment=PATH=/usr/bin:/usr/local/bin
Environment=NODE_ENV=development

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now mybingo
sudo systemctl status mybingo
```

Logs:

```bash
journalctl -u mybingo -f
```

## 11. Parar, atualizar e reinstalar

```bash
# se estiver no terminal:
# Ctrl+C

# se for systemd:
sudo systemctl stop mybingo

cd /opt/mybingo
git pull          # se usar git
npm install       # se o package.json mudou
npm run dev       # ou: sudo systemctl start mybingo
```

Reinstalação limpa das dependências:

```bash
cd /opt/mybingo
rm -rf node_modules
npm install
```

## 12. Problemas comuns

| Sintoma | O que conferir |
| --- | --- |
| Celular não abre o site | mesmo Wi‑Fi, IP certo, porta 5173, firewall, AP isolation |
| Câmera recusada / não abre | usar **https://**, aceitar o certificado, permissão de câmera no app |
| QR aponta para `localhost` | o QR usa o host da página da Mesa; abra a Mesa pelo **IP da LAN**, não por localhost |
| Fonte estranha, app funciona | o HTML carrega Google Fonts; o servidor precisa de internet na primeira carga, ou o navegador usa fallback |
| Porta em uso | `ss -tlnp \| grep 5173` e troque a porta: `npx vite --host --port 5174` (libere a nova porta no firewall) |

## 13. Comandos resumidos (Ubuntu)

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git build-essential
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

sudo mkdir -p /opt/mybingo
sudo chown "$USER:$USER" /opt/mybingo
# clone ou copie o projeto para /opt/mybingo
cd /opt/mybingo
npm install

sudo ufw allow 5173/tcp
npm run dev
```

Depois abra `https://IP-DA-LAN:5173/` e aceite o certificado.
