import type { CSSProperties } from "react";
import type { SiteTheme } from "./types";

type Palette = {
  name: string;
  bg: string; fg: string; surface: string; soft: string; line: string;
  accent: string; ink: string; onInk: string;
};

export const PALETTES: Record<string, Palette> = {
  signal: { name: "Signal", bg: "#ffffff", fg: "#17110f", surface: "#f5f3f2", soft: "#655b58", line: "#e3dedc", accent: "#d92b1f", ink: "#17110f", onInk: "#faf7f6" },
  cobalt: { name: "Cobalt", bg: "#ffffff", fg: "#0c1430", surface: "#f0f3fb", soft: "#545d7a", line: "#dbe1f0", accent: "#1f4bff", ink: "#0c1430", onInk: "#f3f5ff" },
  forest: { name: "Forest", bg: "#f6f9f5", fg: "#10231a", surface: "#e7efe6", soft: "#4d6156", line: "#d2dfd2", accent: "#1a7347", ink: "#0f2a1d", onInk: "#eef7ef" },
  lagoon: { name: "Lagoon", bg: "#ffffff", fg: "#08282d", surface: "#e9f5f6", soft: "#4a6569", line: "#cfe4e6", accent: "#00707e", ink: "#062e34", onInk: "#e9fbfc" },
  citrus: { name: "Citrus", bg: "#ffffff", fg: "#201305", surface: "#fff4e4", soft: "#6b5a45", line: "#f0dfc6", accent: "#ff7a00", ink: "#201305", onInk: "#fff6ea" },
  orchid: { name: "Orchid", bg: "#fdfafc", fg: "#2a0f22", surface: "#f7eaf2", soft: "#6f5265", line: "#ecd6e3", accent: "#b0246f", ink: "#2a0f22", onInk: "#fdf0f7" },
  midnight: { name: "Midnight", bg: "#0a0f1a", fg: "#eef2fa", surface: "#131b2b", soft: "#9aa7bf", line: "#243049", accent: "#4fe0c0", ink: "#eef2fa", onInk: "#0a0f1a" },
  graphite: { name: "Graphite", bg: "#141414", fg: "#f4f4f2", surface: "#1f1f1e", soft: "#a6a6a1", line: "#333331", accent: "#ffd60a", ink: "#f4f4f2", onInk: "#141414" },
};

/** `head` and `body` are CSS variables created by next/font in src/app/fonts.ts. */
export const FONTS: Record<string, { name: string; head: string; body: string; weight: number; tracking: string }> = {
  modern: { name: "Modern", head: "--f-bricolage", body: "--f-dm", weight: 700, tracking: "-0.035em" },
  clean: { name: "Clean", head: "--f-outfit", body: "--f-outfit", weight: 600, tracking: "-0.03em" },
  editorial: { name: "Editorial", head: "--f-fraunces", body: "--f-manrope", weight: 500, tracking: "-0.03em" },
  elegant: { name: "Elegant", head: "--f-instrument", body: "--f-dm", weight: 400, tracking: "-0.02em" },
  tech: { name: "Tech", head: "--f-sora", body: "--f-manrope", weight: 600, tracking: "-0.04em" },
};

const RADII = { sharp: "0px", soft: "14px", round: "28px" };

/** Dark or light text, whichever reads better on `hex`. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = [n >> 16, (n >> 8) & 255, n & 255]
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.055 ? "#ffffff" : "#111111";
}

export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

export function themeVars(theme: SiteTheme): CSSProperties {
  const p = PALETTES[theme.palette] ?? PALETTES.signal;
  const f = FONTS[theme.font] ?? FONTS.modern;
  const accent = isHex(theme.accent) ? theme.accent : p.accent;
  return {
    "--t-bg": p.bg, "--t-fg": p.fg, "--t-surface": p.surface, "--t-soft": p.soft, "--t-line": p.line,
    "--t-accent": accent, "--t-on-accent": readableOn(accent), "--t-ink": p.ink, "--t-on-ink": p.onInk,
    "--radius": RADII[theme.radius] ?? RADII.soft,
    "--font-head": `var(${f.head})`, "--font-body": `var(${f.body})`,
    "--head-weight": f.weight, "--head-tracking": f.tracking,
  } as CSSProperties;
}
