import crypto from "node:crypto";
import type { AstroCookies } from "astro";

export const ADMIN_COOKIE_NAME = "bodiala_admin_session";

function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL || "mariami@bodiala.ge";
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "";
}

function getSecret(): string {
  return process.env.ADMIN_SECRET || "";
}

export function verifyCredentials(email: string, password: string): boolean {
  return (
    Boolean(getAdminPassword() && getSecret()) &&
    email.trim().toLowerCase() === getAdminEmail().toLowerCase() &&
    password === getAdminPassword()
  );
}

export function createSessionToken(email: string): string {
  if (!getSecret()) throw new Error("ADMIN_SECRET is required");
  const payload = JSON.stringify({
    email,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { email: string } | null {
  if (!getSecret() || !getAdminPassword() || !token || token.split(".").length !== 2) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");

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
    if (
      parsed.email?.trim().toLowerCase() !== getAdminEmail().toLowerCase() ||
      !parsed.exp ||
      Date.now() > parsed.exp
    )
      return null;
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

export function signIn(cookies: AstroCookies, url: URL, email: string, password: string) {
  if (!verifyCredentials(email, password)) return false;
  cookies.set(ADMIN_COOKIE_NAME, createSessionToken(email), {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return true;
}
