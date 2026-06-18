# LimeiraGas — App Android + iOS

App React Native (Expo) para atendimento, busca de clientes e pedidos.

## Estrutura

```
limeira-gas-api/   → banco SQLite + API (porta 3001)
limeira-gas-app/   → app Expo (Android + iOS)
data/              → CSV importado no banco
```

## Passo 1 — Subir API (sempre primeiro)

```bash
cd limeira-gas-api
npm install
npx prisma db push
npm run import:customers
npm run dev
```

API: http://localhost:3001

## Passo 2 — Rodar app

```bash
cd limeira-gas-app
npm install
npm start
```

- Android emulador: `a`
- iPhone (Mac): `i`
- Celular fisico: instale **Expo Go** e escaneie QR

## Passo 3 — Celular fisico na mesma WiFi

1. Descubra IP do PC (cmd: `ipconfig`)
2. Edite `limeira-gas-app/src/config.ts`
3. Troque `DEV_PC_IP` pelo IP do PC (ex: `192.168.1.50`)
4. API e celular na mesma rede

## Android emulador

Usa `http://10.0.2.2:3001` automaticamente.

## iOS futuro

- Teste hoje: Expo Go no iPhone
- Publicar App Store: conta Apple Developer + build EAS (`eas build --platform ios`)

## Android futuro

- Teste hoje: Expo Go ou emulador
- Publicar Play Store: `eas build --platform android`

## Banco

MySQL na **nuvem Hostinger** (nao e local).

Ver guia: `../BANCO-NUVEM.md`

## Reimportar CSV

```bash
cd limeira-gas-api
npm run import:customers
```
