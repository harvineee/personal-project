import Link from "next/link";

export default function NotFound() {
  return <div className="admin grid min-h-dvh place-items-center p-6" data-theme="system"><main className="flex flex-col items-center gap-3 text-center"><h1 className="text-3xl font-semibold tracking-tight">This page does not exist</h1><p className="text-soft">The address may have changed.</p><Link href="/" className="btn mt-2">Go to the homepage</Link></main></div>;
}
