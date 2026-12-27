import { isUuid } from "@/lib/auth";
import { unsubscribe } from "@/lib/crm";

/** One-click unsubscribe used by mail apps such as Gmail. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isUuid(id)) await unsubscribe(id);
  return new Response("You are unsubscribed.");
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return Response.redirect(new URL(`/unsubscribe/${encodeURIComponent((await params).id)}`, request.url));
}
