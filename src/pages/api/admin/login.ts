import type { APIRoute } from "astro";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyCredentials,
} from "@/lib/auth";

export const POST: APIRoute = async ({ request, cookies, url }) => {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = String(body.email || "");
    const password = String(body.password || "");

    if (!verifyCredentials(email, password)) {
      return new Response(JSON.stringify({ error: "Invalid email or password" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const token = createSessionToken(email);
    cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: url.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return new Response(JSON.stringify({ authenticated: true, email }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Login failed" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
};
