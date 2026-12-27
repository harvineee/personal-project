import type { Block, Section } from "./types";

export const COLUMNS = 12;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Keeps a block inside the 12 columns and on whole grid lines. */
export function fit<T extends Pick<Block, "x" | "y" | "w" | "h">>(b: T): T {
  const w = clamp(Math.round(b.w), 1, COLUMNS);
  return {
    ...b,
    w,
    x: clamp(Math.round(b.x), 1, COLUMNS - w + 1),
    y: clamp(Math.round(b.y), 1, 500),
    h: clamp(Math.round(b.h), 1, 60),
  };
}

export function overlaps(a: Block, b: Block) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Puts `moved` exactly where it was dropped and pushes anything underneath it down,
 * so blocks never cover each other.
 */
export function place(blocks: Block[], moved: Block): Block[] {
  const placed = [fit(moved)];
  const rest = blocks.filter((b) => b.id !== moved.id).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const block of rest) {
    let next = fit(block);
    let hit: Block | undefined;
    while ((hit = placed.find((p) => overlaps(p, next)))) next = { ...next, y: hit.y + hit.h };
    placed.push(next);
  }
  return readingOrder(placed);
}

/** Top to bottom, then left to right. This is also the order used on phones. */
export function readingOrder(blocks: Block[]): Block[] {
  return [...blocks].sort((a, b) => a.y - b.y || a.x - b.x);
}

export function nextRow(blocks: Block[]) {
  return blocks.reduce((max, b) => Math.max(max, b.y + b.h), 1);
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function newSection(blocks: Block[] = [], over: Partial<Section> = {}): Section {
  return { id: uid(), container: "boxed", padding: "medium", tone: "base", tall: false, gap: "medium", blocks, ...over };
}
