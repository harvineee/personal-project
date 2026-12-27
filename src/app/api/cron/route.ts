import { safeEqual } from "@/lib/auth";
import { appSecret } from "@/lib/env";
import { tick } from "@/lib/sender";

export const maxDuration = 120;

/** Called every minute by the scheduler in the database (see docs/SETUP.md). */
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!safeEqual(token, appSecret())) return new Response("Not allowed", { status: 401 });
  return Response.json(await tick());
}
