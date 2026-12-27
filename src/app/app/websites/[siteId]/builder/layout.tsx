export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex h-dvh min-w-[64rem] overflow-hidden">{children}</div>;
}
