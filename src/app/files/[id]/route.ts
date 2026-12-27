import { eq } from "drizzle-orm";
import { db, files } from "@/db";
import { isUuid } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [file] = isUuid(id) ? await db.select().from(files).where(eq(files.id, id)) : [];
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "content-type": file.mime,
      "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
