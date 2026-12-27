import { ActionForm } from "@/components/ui";
import { isUuid } from "@/lib/auth";
import { unsubscribe } from "@/lib/crm";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  async function confirm() {
    "use server";
    return isUuid(id) && (await unsubscribe(id)) ? { ok: "Done. You will not get these emails any more." } : { error: "This link is no longer valid." };
  }
  return (
    <div className="admin grid min-h-dvh place-items-center p-6" data-theme="system">
      <main className="card flex max-w-sm flex-col gap-4 p-8"><h1 className="text-xl font-semibold">Stop receiving these emails?</h1><p className="text-soft">You can sign up again any time on the website.</p><ActionForm action={confirm} submit="Unsubscribe">{null}</ActionForm></main>
    </div>
  );
}
