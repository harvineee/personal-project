import { db, files } from "@/db";
import { currentOwner } from "@/lib/auth";

const MAX = 4 * 1024 * 1024; // Vercel functions accept request bodies up to 4.5 MB.

/** Trusts the file's own first bytes, not the name or type the browser sends. */
function sniff(b: Buffer): string | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

export async function POST(request: Request) {
  const owner = await currentOwner();
  if (!owner) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a file first." }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "This file is larger than 4 MB. For bigger files, add a link instead." }, { status: 413 });
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return Response.json({ error: "Only JPG, PNG and PDF files work here." }, { status: 415 });
  const [row] = await db
    .insert(files)
    .values({ ownerId: owner.id, name: file.name.slice(0, 200), mime, size: data.length, data })
    .returning({ id: files.id });
  return Response.json({ url: `/files/${row.id}`, mime, name: file.name });
}
