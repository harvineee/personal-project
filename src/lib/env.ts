import "server-only";
import { headers } from "next/headers";

export function appUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.APP_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

// The address the owner is using right now, so links in the dashboard open even before the public domain is connected.
// Emails and search engine tags must keep using appUrl().
export async function currentOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return appUrl();
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  return `${proto}://${host}`;
}

export function appSecret(): string {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 24) throw new Error("APP_SECRET must be set to at least 24 characters");
  return secret;
}

export function emailReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
