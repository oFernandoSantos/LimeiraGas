# Banco na nuvem — LimeiraGas (Hostinger MySQL)

O projeto **nao usa mais SQLite local**. Banco fica na **nuvem Hostinger**.

---

## Passo 1 — Criar conta Hostinger

1. Acesse https://www.hostinger.com.br
2. Escolha plano com **MySQL** (Business ou Cloud)
3. Finalize cadastro e pagamento

---

## Passo 2 — Criar banco MySQL no hPanel

1. Login em https://hpanel.hostinger.com
2. Menu **Bancos de dados** → **Gerenciamento**
3. Clique **Criar banco de dados**
4. Anote estes 4 dados:

| Campo | Exemplo |
|-------|---------|
| **Host** | `srv123.hstgr.io` |
| **Nome do banco** | `u123456789_limeiragas` |
| **Usuário** | `u123456789_limeira` |
| **Senha** | (a que você criou) |

---

## Passo 3 — Configurar `.env` na API

1. Abra pasta `limeira-gas-api`
2. Copie `.env.example` → `.env`
3. Preencha:

```
DATABASE_URL="mysql://USUARIO:SENHA@HOST:3306/BANCO"
PORT=3001
```

**Importante:** se a senha tiver `@`, `#`, `%` → troque por URL encode ou use senha simples no banco.

Exemplo real:
```
DATABASE_URL="mysql://u123456789_limeira:SenhaForte123@srv123.hstgr.io:3306/u123456789_limeiragas"
```

---

## Passo 4 — Criar tabelas na nuvem

No terminal, dentro `limeira-gas-api`:

```bash
npm install
npx prisma db push
```

Isso cria tabelas `customers`, `orders`, `deliveries` no MySQL Hostinger.

---

## Passo 5 — Importar base (24 mil contatos)

```bash
npm run import:customers
```

Leva alguns minutos. Importa `data/base-unificada.csv` → nuvem.

---

## Passo 6 — Subir API

```bash
npm run dev
```

App celular aponta para API. Quando API estiver na Hostinger também, app usa URL publica.

---

## Passo 7 — App celular (config futura)

Em `limeira-gas-app/src/config.ts`, producao:

```
https://api.seudominio.com.br
```

---

## Ver banco na nuvem

Opcao A — hPanel → phpMyAdmin → ver tabelas

Opcao B — local:
```bash
cd limeira-gas-api
npx prisma studio
```
(conecta direto no MySQL nuvem se `.env` estiver certo)

---

## Resumo

```
Hostinger MySQL  ←  banco na nuvem (dados)
limeira-gas-api  ←  API (depois sobe na Hostinger também)
limeira-gas-app  ←  Android/iOS
```

**Arquivo local `prisma/dev.db` pode apagar** — nao e mais usado.

---

## Precisa de ajuda?

Quando criar banco Hostinger, mande (sem senha):
- Host
- Nome do banco
- Usuario

Eu monto o `.env` e rodo import na nuvem.
