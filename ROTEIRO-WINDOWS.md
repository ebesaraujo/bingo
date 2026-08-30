# Roteiro: instalar e rodar o MyBingo no Windows 11

O MyBingo é um app **sem backend e sem banco de dados**. A Mesa e os jogadores usam o mesmo endereço na rede local. O estado fica no `localStorage` de cada navegador.

A câmera do celular (QR do jogador) **só funciona em HTTPS**. Por isso o Vite sobe com certificado gerado automaticamente (`@vitejs/plugin-basic-ssl`).

Use o **PowerShell**. Alguns passos de firewall pedem PowerShell **como Administrador**.

## 1. O que você precisa

| Item | Valor |
| --- | --- |
| Sistema | Windows 11 (64 bits) |
| Node.js | **22 LTS** (mínimo: 20.19) |
| npm | vem com o Node |
| Rede | PC e celulares na **mesma LAN** (Wi‑Fi/Ethernet) |
| Porta | **5173/tcp** |
| Git | só se for clonar o repositório |

Não há PostgreSQL, Redis, Docker nem variáveis de ambiente obrigatórias.

Marque a rede Wi‑Fi/Ethernet como **Rede privada** (Configurações → Rede e Internet → o adaptador em uso → tipo de perfil de rede). Em “Pública”, o Windows costuma bloquear o acesso dos celulares.

## 2. Instalar Git e o Node.js 22 LTS

### Opção A — winget (recomendada)

Abra o **Terminal** ou PowerShell:

```powershell
winget install --id Git.Git -e --source winget
winget install --id OpenJS.NodeJS.LTS -e --source winget
```

Feche o Terminal e abra de novo para o `PATH` atualizar.

Se o LTS do winget não for a série 22, instale o MSI oficial: [https://nodejs.org/en/download](https://nodejs.org/en/download) → Windows Installer (.msi) **22 LTS**, 64-bit.

### Opção B — instaladores manuais

1. Git: [https://git-scm.com/download/win](https://git-scm.com/download/win)
2. Node.js 22 LTS: [https://nodejs.org](https://nodejs.org) → Windows Installer (.msi)

No instalador do Node, deixe marcado **npm package manager** e **Add to PATH**.

### Conferir

Abra um **novo** PowerShell:

```powershell
node -v
npm -v
git --version
```

`node -v` deve mostrar `v22.x` (ou no mínimo `v20.19`).

## 3. Colocar o projeto no PC

Escolha uma pasta, por exemplo `C:\mybingo` ou `%USERPROFILE%\mybingo`.

### Com Git

```powershell
git clone <URL-DO-REPOSITORIO> C:\mybingo
Set-Location C:\mybingo
```

### Sem Git (copiar a pasta)

Copie o projeto para `C:\mybingo` **sem** as pastas `node_modules` e `dist`, se existirem. Depois:

```powershell
Set-Location C:\mybingo
```

## 4. Dependências npm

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

```powershell
Set-Location C:\mybingo
npm install
```

Isso cria `node_modules\` e atualiza o `package-lock.json`, se existir.

Se o `npm` não for reconhecido, feche o Terminal, abra de novo e confira o `PATH`. Em último caso, use o caminho típico:

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
```

## 5. Liberar a porta no Firewall do Windows

PowerShell **como Administrador**:

```powershell
New-NetFirewallRule -DisplayName "MyBingo Vite" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private
```

Conferir:

```powershell
Get-NetFirewallRule -DisplayName "MyBingo Vite"
```

Quando o Vite subir pela primeira vez, o Windows pode perguntar se permite o Node. Marque **Redes privadas** e permita.

Se houver roteador com isolamento de clientes Wi‑Fi (AP isolation), os celulares **não** alcançam o PC. Desligue o isolamento ou use a mesma rede da Mesa.

## 6. Subir a aplicação

No PowerShell, na pasta do projeto:

```powershell
Set-Location C:\mybingo
npm run dev
```

O Vite já escuta em todas as interfaces (`host: true`) e usa HTTPS. Saída típica:

```text
➜  Local:   https://localhost:5173/
➜  Network: https://192.168.x.x:5173/
```

Anote o endereço **Network**: é o que os celulares devem abrir. **Não feche** esta janela enquanto a sessão estiver rolando.

### Descobrir o IP se a saída não mostrar

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -ne "WellKnown" } | Select-Object IPAddress, InterfaceAlias
```

Ou:

```powershell
ipconfig
```

Use o IPv4 do Wi‑Fi ou Ethernet da LAN (ex.: `192.168.0.164`), **não** `127.0.0.1` nem endereços `169.254.x.x`.

## 7. Abrir no navegador

1. **Mesa (este Windows):** `https://IP-DO-PC:5173/#/mesa`
2. **Início:** `https://IP-DO-PC:5173/`
3. **Jogador:** `https://IP-DO-PC:5173/#/jogador` (ou o QR gerado pela Mesa)

O certificado é **autoassinado**. No primeiro acesso:

- no Edge/Chrome do PC: **Avançado** → continuar para o site;
- no celular: o mesmo aviso; sem isso a **câmera não abre**.

Abra a Mesa pelo **IP da LAN**, não por `https://localhost:5173/`. O QR usa o host da página; se a Mesa estiver em localhost, o celular tenta abrir o próprio aparelho.

Cada aparelho precisa aceitar o certificado **neste IP**. Se o IP mudar, o aviso volta.

## 8. Como usar na sessão

1. Na Mesa, escolha Quina ou Cartela cheia, gere cartelas e mostre o QR.
2. Confirme a captura (cartela **indisponível**) para ela valer na vitória da Mesa.
3. Inicie o sorteio na guia Tábua de pedras.
4. O jogador lê o QR, marca os números cantados e recebe alerta se a cartela bater.

Progresso da Mesa e do jogador é gravado no navegador daquele aparelho. Limpar dados do site apaga o jogo local.

## 9. Manter rodando

O jeito mais simples no Windows 11 é deixar o PowerShell aberto com `npm run dev`. Minimizar a janela é suficiente.

### Atalho para iniciar

No PowerShell:

```powershell
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut("$env:USERPROFILE\Desktop\MyBingo.lnk")
$sc.TargetPath = "powershell.exe"
$sc.Arguments = "-NoExit -Command `"Set-Location C:\mybingo; npm run dev`""
$sc.WorkingDirectory = "C:\mybingo"
$sc.Save()
```

Isso cria **MyBingo** na Área de trabalho. Dê um duplo clique para subir o servidor.

### Iniciar com o Windows (opcional)

1. `Win + R` → `shell:startup`
2. Copie o atalho `MyBingo.lnk` para essa pasta.

O Firewall e a rede privada precisam já estar configurados.

## 10. Parar, atualizar e reinstalar

```powershell
# Parar: na janela do Vite, Ctrl+C

Set-Location C:\mybingo
git pull          # se usar git
npm install       # se o package.json mudou
npm run dev
```

Reinstalação limpa das dependências:

```powershell
Set-Location C:\mybingo
Remove-Item -Recurse -Force .\node_modules
npm install
```

Remover a regra de firewall (Administrador):

```powershell
Remove-NetFirewallRule -DisplayName "MyBingo Vite"
```

## 11. Problemas comuns

| Sintoma | O que conferir |
| --- | --- |
| `npm` / `node` não reconhecido | feche o Terminal, abra de novo; reinstale o Node com “Add to PATH” |
| Celular não abre o site | mesma Wi‑Fi, IP certo, porta 5173, firewall, rede **privada**, AP isolation |
| Windows pergunta e some o acesso | permita o Node em **redes privadas** |
| Câmera recusada / não abre | usar **https://**, aceitar o certificado, permissão de câmera no celular |
| QR aponta para `localhost` | abra a Mesa pelo **IP da LAN**, não por localhost |
| Fonte estranha, app funciona | o HTML carrega Google Fonts; o PC precisa de internet na primeira carga |
| Porta em uso | `netstat -ano \| findstr :5173` e use outra porta: `npx vite --host --port 5174` (libere a nova porta no firewall) |
| Política de execução | só se scripts `.ps1` falharem: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |

## 12. Comandos resumidos (Windows 11)

```powershell
winget install --id Git.Git -e --source winget
winget install --id OpenJS.NodeJS.LTS -e --source winget
# feche e abra o PowerShell

git clone <URL-DO-REPOSITORIO> C:\mybingo
Set-Location C:\mybingo
npm install

# PowerShell como Administrador:
New-NetFirewallRule -DisplayName "MyBingo Vite" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private

Set-Location C:\mybingo
npm run dev
```

Depois abra `https://IP-DA-LAN:5173/` e aceite o certificado.
