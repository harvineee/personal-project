export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type Props = Record<string, any>;

/** A component placed on a section's 12-column grid. Columns and rows start at 1. */
export type Block = {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  props: Props;
};

export type Section = {
  id: string;
  /** boxed: centred with a max width. fluid: full width with side padding. full: edge to edge. */
  container: "boxed" | "fluid" | "full";
  padding: "none" | "small" | "medium" | "large";
  tone: "base" | "muted" | "accent" | "ink";
  /** Tallest screen: the section fills the window. */
  tall: boolean;
  gap: "none" | "small" | "medium" | "large";
  blocks: Block[];
};

export type PageContent = { sections: Section[] };

export type SiteTheme = { palette: string; font: string; radius: "sharp" | "soft" | "round"; accent?: string };

export type NavItem = { id: string; label: string; url: string; children: { id: string; label: string; url: string }[] };
export type NavConfig = {
  design: "classic" | "centered" | "pill" | "split" | "bold";
  logoText: string;
  logoUrl: string;
  sticky: boolean;
  items: NavItem[];
  ctaLabel: string;
  ctaUrl: string;
};

export type ComingSoon = {
  design: "aurora" | "editorial" | "countdown" | "split";
  title: string;
  message: string;
  launchDate: string;
  collectEmails: boolean;
};

export type EmailBlock = { id: string; type: string; props: Props };
export type EmailDesign = { accent: string; background: string; blocks: EmailBlock[] };
