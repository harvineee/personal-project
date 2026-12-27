"use client";

import { useEffect, useRef, useState } from "react";

type Point = { day: string; visitors: number; views: number };
const H = 260;
const PAD = { left: 44, right: 14, top: 14, bottom: 26 };

const dayLabel = (day: string, long = false) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", ...(long ? { weekday: "long" } : {}) });

function niceMax(max: number) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max / 4));
  return [1, 2, 2.5, 5, 10].map((m) => m * step * 4).find((v) => v >= max && Number.isInteger(v / 4)) ?? Math.ceil(max / 4) * 4;
}

export function VisitorChart({ series }: { series: Point[] }) {
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  // Drawn at its real width, so labels keep one size on every screen.
  const [W, setW] = useState(1088);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => entry.contentRect.width && setW(entry.contentRect.width));
    watch.observe(svg.current!);
    return () => watch.disconnect();
  }, []);
  const max = niceMax(Math.max(...series.map((p) => p.visitors)));
  const x = (i: number) => PAD.left + (i / Math.max(1, series.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const line = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.visitors).toFixed(1)}`).join("");
  const every = Math.ceil(series.length / Math.min(7, Math.max(2, Math.floor(W / 90))));
  const point = at === null ? null : series[at];

  const locate = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect();
    const ratio = (((clientX - box.left) / box.width) * W - PAD.left) / (W - PAD.left - PAD.right);
    setAt(Math.max(0, Math.min(series.length - 1, Math.round(ratio * (series.length - 1)))));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <svg
          ref={svg} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-pan-y" role="img" tabIndex={0} aria-label="Visitors per day. Use the left and right arrow keys to read each day."
          onPointerMove={(e) => locate(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (step) { e.preventDefault(); setAt(Math.max(0, Math.min(series.length - 1, (at ?? (step > 0 ? -1 : series.length)) + step))); }
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const v = (max / 4) * i;
            return <g key={i}><line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--a-line)" /><text x={PAD.left - 10} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--a-soft)" className="tabular-nums">{v.toLocaleString("en-US")}</text></g>;
          })}
          {series.map((p, i) => (series.length - 1 - i) % every === 0 && <text key={p.day} x={x(i)} y={H - 6} textAnchor={i === series.length - 1 ? "end" : i === 0 ? "start" : "middle"} fontSize="11" fill="var(--a-soft)">{dayLabel(p.day)}</text>)}
          <path d={`${line}L${x(series.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--viz)" opacity=".1" />
          <path d={line} fill="none" stroke="var(--viz)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {point && at !== null && <><line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} stroke="var(--a-soft)" /><circle cx={x(at)} cy={y(point.visitors)} r="5" fill="var(--viz)" stroke="var(--a-panel)" strokeWidth="2" /></>}
        </svg>
        {point && at !== null && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-panel px-3 py-2 shadow-lg" style={{ left: `${(x(at) / W) * 100}%`, transform: `translateX(${at > series.length / 2 ? "calc(-100% - 12px)" : "12px"})` }}>
            <p className="text-xs whitespace-nowrap text-soft">{dayLabel(point.day, true)}</p>
            <p className="whitespace-nowrap"><strong>{point.visitors.toLocaleString("en-US")}</strong> <span className="text-soft">visitors</span></p>
            <p className="whitespace-nowrap"><strong>{point.views.toLocaleString("en-US")}</strong> <span className="text-soft">page views</span></p>
          </div>
        )}
      </div>
      <details><summary className="w-fit text-soft hover:text-fg">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto"><table className="w-full text-left tabular-nums"><thead><tr><th className="py-1 font-medium">Day</th><th className="font-medium">Visitors</th><th className="font-medium">Page views</th></tr></thead>
          <tbody>{series.map((p) => <tr key={p.day} className="table-row"><td className="py-1">{dayLabel(p.day)}</td><td>{p.visitors}</td><td>{p.views}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}

export function BarList({ rows, empty }: { rows: { name: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-soft">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.name} className="group flex flex-col gap-1" title={`${row.name}: ${row.value.toLocaleString("en-US")}`}>
          <span className="truncate">{row.name}</span>
          <span className="flex items-center gap-2"><span className="h-2 rounded-r bg-(--viz) transition-[filter] group-hover:brightness-110" style={{ width: `calc((100% - 3.5rem) * ${row.value / max})`, minWidth: 3 }} /><span className="tabular-nums">{row.value.toLocaleString("en-US")}</span></span>
        </li>
      ))}
    </ul>
  );
}
