"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { NavConfig, NavItem } from "@/lib/types";
import { A, Img } from "./context";

export const NAV_DESIGNS: [NavConfig["design"], string, string][] = [
  ["classic", "Classic", "Logo left, menu right"],
  ["centered", "Centred", "Logo above the menu"],
  ["pill", "Floating pill", "Rounded glass bar over the page"],
  ["split", "Split", "Menu left, logo in the middle"],
  ["bold", "Bold", "Full-screen menu with large links"],
];

const Logo = ({ nav }: { nav: NavConfig }) => (
  <A href="/" className="s-head shrink-0 text-xl whitespace-nowrap" label={nav.logoText || "Home"}>
    {nav.logoUrl ? <Img src={nav.logoUrl} alt={nav.logoText} className="h-9 w-auto object-contain" /> : nav.logoText}
  </A>
);

function DesktopItem({ item }: { item: NavItem }) {
  if (!item.children.length) return <A href={item.url} className="s-navlink">{item.label}</A>;
  return (
    <div className="group relative">
      <A href={item.url} className="s-navlink flex items-center gap-1">{item.label}<ChevronDown className="size-4 transition-transform group-hover:rotate-180" aria-hidden /></A>
      <div className="invisible absolute top-full left-1/2 z-50 -translate-x-1/2 translate-y-1 pt-3 opacity-0 transition-[opacity,translate,visibility] duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <ul className="min-w-52 rounded-[min(var(--radius),16px)] border border-site-line bg-site-bg p-2 text-site-fg shadow-xl">
          {item.children.map((child) => <li key={child.id}><A href={child.url} className="block rounded-[min(var(--radius),10px)] px-3 py-2 hover:bg-site-surface">{child.label}</A></li>)}
        </ul>
      </div>
    </div>
  );
}

const Cta = ({ nav }: { nav: NavConfig }) => (nav.ctaLabel ? <A href={nav.ctaUrl} className="s-btn s-btn-solid s-btn-sm whitespace-nowrap">{nav.ctaLabel}</A> : null);

export function Navbar({ nav }: { nav: NavConfig }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const items = nav.items.map((item) => <DesktopItem key={item.id} item={item} />);
  const bold = nav.design === "bold";
  const toggle = (
    <button type="button" className={`inline-flex items-center gap-2 font-medium ${bold ? "" : "@3xl:hidden"}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      {bold && <span>{open ? "Close" : "Menu"}</span>}
      {open ? <X aria-hidden /> : <Menu aria-hidden />}
      {!bold && <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>}
    </button>
  );
  const wide = "hidden items-center gap-7 @3xl:flex";
  const bar = {
    classic: <><Logo nav={nav} /><nav className={wide}>{items}<Cta nav={nav} /></nav>{toggle}</>,
    centered: <div className="flex w-full items-center justify-between @3xl:flex-col @3xl:gap-3"><Logo nav={nav} /><nav className={wide}>{items}<Cta nav={nav} /></nav>{toggle}</div>,
    pill: <><Logo nav={nav} /><nav className={wide}>{items}</nav><div className="hidden @3xl:block"><Cta nav={nav} /></div>{toggle}</>,
    split: <div className="flex w-full items-center justify-between @3xl:grid @3xl:grid-cols-[1fr_auto_1fr]"><nav className={wide}>{items}</nav><Logo nav={nav} /><div className="hidden justify-self-end @3xl:block"><Cta nav={nav} /></div>{toggle}</div>,
    bold: <><Logo nav={nav} />{toggle}</>,
  }[nav.design];

  return (
    <header className={`cms-nav @container z-40 ${nav.sticky ? "sticky top-0" : "relative"} ${nav.design === "pill" ? "px-4 pt-4" : "border-b border-site-line bg-site-bg"}`}>
      <div className={`relative z-10 flex items-center justify-between gap-6 ${nav.design === "pill" ? "mx-auto max-w-5xl rounded-full border border-site-line bg-site-bg/80 py-2.5 pr-3 pl-6 backdrop-blur-xl" : "mx-auto max-w-[84rem] px-6 py-4"}`}>{bar}</div>
      {open && (
        <div className={`s-swap absolute inset-x-0 top-full overflow-y-auto bg-site-bg px-6 py-8 shadow-xl ${bold ? "h-[calc(100dvh-4.5rem)] bg-site-ink text-site-on-ink" : `max-h-[80dvh] ${nav.design === "pill" ? "mx-4 mt-2 rounded-(--radius) border border-site-line" : ""}`}`}>
          <ul className={`mx-auto flex max-w-[81rem] flex-col ${bold ? "gap-5" : "gap-4"}`}>
            {nav.items.map((item) => (
              <li key={item.id}>
                <A href={item.url} className={`s-head ${bold ? "text-[clamp(2.25rem,8cqi,5.5rem)] leading-none hover:opacity-70" : "text-2xl"}`}>{item.label}</A>
                {item.children.length > 0 && <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">{item.children.map((child) => <li key={child.id}><A href={child.url} className="s-underline text-lg opacity-80">{child.label}</A></li>)}</ul>}
              </li>
            ))}
            {nav.ctaLabel && <li className="pt-3"><Cta nav={nav} /></li>}
          </ul>
        </div>
      )}
    </header>
  );
}
