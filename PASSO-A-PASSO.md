# Passo a passo — conectar nuvem Hostinger

## PASSO 1 — Pegar HOST MySQL

hPanel → Bancos de dados → Gerenciamento → phpMyAdmin

Host remoto: `srv1081.hstgr.io` (MySQL Remoto no hPanel)

Anote:
- HOST remoto: `srv1081.hstgr.io`
- Usuario: `u844450920_LimeiraGas`
- Senha: (a que criou no banco)

---

## PASSO 2 — Editar .env

Arquivo: `limeira-gas-api\.env`

```
DATABASE_URL="mysql://u844450920_LimeiraGas:SUA_SENHA@srv1081.hstgr.io:3306/u844450920_LimeiraGas"
PORT=3001
```

Salve o arquivo.

---

## PASSO 3 — Abrir terminal NA PASTA CERTA

```cmd
cd "c:\Users\flima\OneDrive\Área de Trabalho\Projeto LimeiraGás\limeira-gas-api"
```

**Importante:** comando roda DENTRO `limeira-gas-api`, nao na pasta pai.

---

## PASSO 4 — Instalar dependencias (1x)

```cmd
npm install
```

---

## PASSO 5 — Criar tabelas na nuvem

```cmd
npx prisma db push
```

Sucesso = mensagem "Your database is now in sync"

---

## PASSO 6 — Importar 24 mil contatos

```cmd
npm run import:customers
```

Demora alguns minutos.

---

## PASSO 7 — Subir API no PC

```cmd
npm run dev
```

Teste no navegador: http://localhost:3001/stats

---

## PASSO 8 — Testar app no celular

Terminal 1 (API):
```cmd
cd limeira-gas-api
npm run dev
```

Terminal 2 (App):
```cmd
cd limeira-gas-app
npm start
```

1. Celular e PC na **mesma WiFi**
2. Escaneie QR no **Expo Go**
3. App abre com 4 abas: Inicio, Clientes, Pedidos, Config

Se API offline no celular:
- Confira IP em `limeira-gas-app\.env` → `EXPO_PUBLIC_API_URL`
- IP atual do PC: `192.168.100.146`
- Windows pode pedir liberar porta 3001 no firewall → permitir

---

## PASSO 9 — Subir API na Hostinger (Node.js)

1. hPanel → **Websites** → **Add Website** → **Node.js Web App**
2. Escolha **Upload ZIP**
3. Gere o ZIP:
   ```cmd
   cd limeira-gas-api
   npm run pack:deploy
   ```
   Arquivo: `limeira-gas-api-deploy.zip`
4. Configuracao Hostinger:
   - Framework: **Express.js**
   - Start command: `npm start`
   - Build command: `npm install`
   - Node: **20+**
5. Variaveis de ambiente no hPanel:
   ```
   DATABASE_URL=mysql://u844450920_LimeiraGas:SUA_SENHA@localhost:3306/u844450920_LimeiraGas
   PORT=3000
   ```
   (Na Hostinger, MySQL do mesmo servidor usa `localhost`)
6. Clique **Deploy**
7. Teste: `https://SEU-DOMINIO/stats`

Guia oficial: [Deploy Node.js Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)

---

## PASSO 10 — App apontando pra API na nuvem

Quando API estiver no ar, edite `limeira-gas-app\src\config.ts`:

```
export const PROD_API_URL = "https://api.limeiragas.com.br";
```

Ou use build de producao com Expo EAS.

---

## Erro comum

| Erro | Causa | Fix |
|------|-------|-----|
| `Could not find Prisma Schema` | pasta errada | PASSO 3 |
| `P1000 Authentication failed` | host/senha errado | use `srv1081.hstgr.io` + senha certa |
| App offline no celular | IP errado | PASSO 8, `.env` do app |
| phpMyAdmin host ≠ MySQL remoto | confusao | phpMyAdmin=`auth-db1081`, remoto=`srv1081` |
