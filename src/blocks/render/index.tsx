"use client";

import type { ComponentType } from "react";
import type { Props } from "@/lib/types";
import * as basics from "./basics";
import * as blog from "./blog";
import * as cards from "./cards";
import * as carousels from "./carousels";
import * as content from "./content";
import * as forms from "./forms";
import * as heroes from "./heroes";
import * as motion from "./motion";

export const RENDER: Record<string, ComponentType<{ p: Props }>> = {
  "hero-aurora": heroes.HeroAurora,
  "hero-split": heroes.HeroSplit,
  "hero-spotlight": heroes.HeroSpotlight,
  "hero-words": heroes.HeroWords,
  "hero-image": heroes.HeroImage,
  heading: basics.Heading,
  text: basics.Text,
  button: basics.Button,
  image: basics.Image,
  video: basics.Video,
  icons: basics.Icons,
  social: basics.Social,
  divider: basics.Divider,
  spacer: basics.Spacer,
  "card-feature": cards.Feature,
  "card-image": cards.ImageCard,
  "card-spotlight": cards.Spotlight,
  "card-tilt": cards.Tilt,
  "card-flip": cards.Flip,
  "card-glass": cards.Glass,
  "card-pricing": cards.Pricing,
  "card-testimonial": cards.Testimonial,
  "card-profile": cards.Profile,
  "carousel-images": carousels.Images,
  "carousel-cards": carousels.Cards,
  "carousel-quotes": carousels.Quotes,
  "carousel-coverflow": carousels.Coverflow,
  "marquee-logos": carousels.Logos,
  "feature-grid": content.FeatureGrid,
  bento: content.Bento,
  tabs: content.Tabs,
  accordion: content.Accordion,
  faq: content.Faq,
  steps: content.Steps,
  timeline: content.Timeline,
  stats: content.Stats,
  compare: content.Compare,
  gallery: content.Gallery,
  team: content.Team,
  cta: content.Cta,
  map: content.MapBlock,
  footer: content.Footer,
  "marquee-text": motion.RunningText,
  "scroll-text": motion.ScrollText,
  "stacked-cards": motion.StackedCards,
  "zoom-image": motion.ZoomImage,
  countdown: motion.Countdown,
  "lead-form": forms.LeadForm,
  newsletter: forms.Newsletter,
  "kit-offer": forms.KitOffer,
  "blog-list": blog.BlogList,
};
