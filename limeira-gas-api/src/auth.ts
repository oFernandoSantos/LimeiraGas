import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "./prisma.js";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function signToken(payload: Record<string, unknown>) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", process.env.AUTH_SECRET || "limeira-dev").update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token: string) {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", process.env.AUTH_SECRET || "limeira-dev").update(body).digest("base64url");
  if (sig !== expected) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as { userId: number; role: string; exp: number };
  if (payload.exp < Date.now()) return null;
  return payload;
}

export async function ensureDefaultUsers() {
  const defaults = [
    {
      name: "Administrador",
      email: "admin@limeiragas.com",
      passwordHash: hashPassword("limeira123"),
      role: "admin",
    },
    {
      name: "Atendente",
      email: "atendente@limeiragas.com",
      passwordHash: hashPassword("atendente123"),
      role: "atendente",
    },
    {
      name: "Entregador",
      email: "entregador@limeiragas.com",
      passwordHash: hashPassword("entregador123"),
      role: "entregador",
    },
  ];

  for (const user of defaults) {
    await prisma.user.upsert({
      where: { email: user.email },
      create: user,
      update: {},
    });
  }
}

export async function loginHandler(req: Request, res: Response) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400).json({ error: "email e senha obrigatorios" });
    return;
  }

  try {
    await ensureDefaultUsers();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.active || user.passwordHash !== hashPassword(password)) {
      res.status(401).json({ error: "credenciais invalidas" });
      return;
    }

    const token = signToken({ userId: user.id, role: user.role });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "erro interno no login",
    });
  }
}

export function authOptional(req: Request, _res: Response, next: NextFunction) {
  const header = String(req.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = token ? verifyToken(token) : null;
  if (payload) {
    (req as Request & { auth?: { userId: number; role: string } }).auth = payload;
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = (req as Request & { auth?: { userId: number; role: string } }).auth;
    if (!auth) {
      res.status(401).json({ error: "nao autenticado" });
      return;
    }
    if (roles.length && !roles.includes(auth.role) && auth.role !== "admin") {
      res.status(403).json({ error: "sem permissao" });
      return;
    }
    next();
  };
}
