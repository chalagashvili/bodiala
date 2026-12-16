import crypto from "node:crypto";
import type { AstroCookies } from "astro";

export const ADMIN_COOKIE_NAME = "bodiala_admin_session";

function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL || "mariami@bodiala.ge";
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "bodiala2026";
}

function getSecret(): string {
  return process.env.ADMIN_SECRET || "bodiala-travel-solar-portal-secret-2026";
}

export function verifyCredentials(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === getAdminEmail().toLowerCase() &&
    password === getAdminPassword()
  );
}

export function createSessionToken(email: string): string {
  const payload = JSON.stringify({
    email,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      email: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export function getAdminSession(cookies: AstroCookies): { email: string } | null {
  const token = cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function requireAdmin(cookies: AstroCookies): { email: string } | Response {
  const session = getAdminSession(cookies);
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return session;
}
