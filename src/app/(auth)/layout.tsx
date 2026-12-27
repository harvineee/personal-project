export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin grid min-h-dvh lg:grid-cols-[1fr_1.1fr]" data-theme="system">
      <main className="flex items-center justify-center p-6"><div className="flex w-full max-w-sm flex-col gap-6">{children}</div></main>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/8.svg" alt="" className="hidden h-dvh w-full object-cover lg:block" />
    </div>
  );
}
