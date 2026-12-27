"use client";

import { useMemo, type CSSProperties } from "react";
import { readingOrder } from "@/lib/grid";
import type { Block, PageContent, Section } from "@/lib/types";
import { BlockCtx, useSeen } from "./context";
import { RENDER } from "./render";

export const cellStyle = (b: Block) => ({ "--x": b.x, "--w": b.w, "--y": b.y, "--h": b.h }) as CSSProperties;
export const sectionClass = (s: Section) => `cms-section tone-${s.tone} pad-${s.padding} ${s.tall ? "cms-tall" : ""}`;
export const gridClass = (s: Section) => `cms-grid box-${s.container} gap-${s.gap}`;

export function BlockBody({ block }: { block: Block }) {
  const Component = RENDER[block.type];
  const value = useMemo(() => ({ props: block.props }), [block.props]);
  if (!Component) return null;
  return <BlockCtx.Provider value={value}><Component p={block.props} /></BlockCtx.Provider>;
}

function Cell({ block }: { block: Block }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const anim = block.props.anim && block.props.anim !== "none" ? `rv rv-${block.props.anim} ${seen ? "rv-in" : ""}` : "";
  return (
    <div ref={ref} className="cms-cell" style={cellStyle(block)}>
      <div className={`h-full ${anim}`}><BlockBody block={block} /></div>
    </div>
  );
}

/** The public version of a page. The builder draws the same markup with handles on top. */
export function PageView({ content }: { content: PageContent }) {
  return content.sections.map((section) => (
    <section key={section.id} className={sectionClass(section)}>
      <div className={gridClass(section)}>
        {readingOrder(section.blocks).map((block) => <Cell key={block.id} block={block} />)}
      </div>
    </section>
  ));
}
