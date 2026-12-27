export function Stat({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="flex flex-col gap-0.5 p-5">
      <p className="text-soft">{label}</p>
      <p className="text-3xl font-semibold tracking-tight">{typeof value === "number" ? value.toLocaleString("en-US") : value}</p>
      {note && <p className="text-soft">{note}</p>}
    </div>
  );
}
export const StatRow = ({ children }: { children: React.ReactNode }) => <div className="card grid divide-line max-sm:divide-y sm:auto-cols-fr sm:grid-flow-col sm:divide-x">{children}</div>;
export const Panel = ({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`card flex flex-col gap-4 p-5 ${className}`}><div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">{title}</h2>{action}</div>{children}</section>
);
