import type { Block, Props } from "@/lib/types";

export type FieldDef = {
  key: string;
  label: string;
  kind: "text" | "textarea" | "url" | "image" | "select" | "number" | "toggle" | "date" | "icon" | "list" | "form-fields" | "kit";
  options?: [value: string, label: string][];
  min?: number;
  max?: number;
  /** For lists: the fields of one item, and what a new item starts with. */
  item?: FieldDef[];
  blank?: Props;
};

export type BlockMeta = {
  name: string;
  category: Category;
  hint: string;
  w: number;
  h: number;
  /** Section settings used when the component is dropped on empty space. */
  section?: { container?: "boxed" | "fluid" | "full"; padding?: "none" | "small" | "medium" | "large"; tone?: "base" | "muted" | "accent" | "ink" };
  fields: FieldDef[];
  defaults: Props;
};

export const CATEGORIES = ["Heroes", "Basics", "Cards", "Carousels", "Content", "Motion", "Forms and data"] as const;
export type Category = (typeof CATEGORIES)[number];

const t = (key: string, label: string): FieldDef => ({ key, label, kind: "text" });
const ta = (key: string, label: string): FieldDef => ({ key, label, kind: "textarea" });
const u = (key: string, label = "Link"): FieldDef => ({ key, label, kind: "url" });
const img = (key = "image", label = "Image"): FieldDef => ({ key, label, kind: "image" });
const num = (key: string, label: string, min: number, max: number): FieldDef => ({ key, label, kind: "number", min, max });
const yes = (key: string, label: string): FieldDef => ({ key, label, kind: "toggle" });
const sel = (key: string, label: string, ...options: [string, string][]): FieldDef => ({ key, label, kind: "select", options });
const icon: FieldDef = { key: "icon", label: "Icon", kind: "icon" };
const list = (key: string, label: string, item: FieldDef[], blank: Props): FieldDef => ({ key, label, kind: "list", item, blank });
const align = sel("align", "Alignment", ["left", "Left"], ["center", "Center"], ["right", "Right"]);
const cta = [t("cta", "Button text"), u("ctaUrl", "Button link")];
const cta2 = [t("cta2", "Second button text"), u("cta2Url", "Second button link")];
const art = (n: number) => `/art/${n}.svg`;

export const BLOCKS: Record<string, BlockMeta> = {
  /* Heroes */
  "hero-aurora": {
    name: "Aurora hero", category: "Heroes", hint: "Slow drifting colour behind a centred headline", w: 12, h: 8,
    section: { container: "full", padding: "none" },
    fields: [t("title", "Headline"), ta("text", "Text"), ...cta, ...cta2],
    defaults: { title: "Say the one thing your customer needs to hear", text: "Follow it with a sentence that explains who you help and what changes for them.", cta: "Get started", ctaUrl: "/contact-us", cta2: "See how it works", cta2Url: "/product" },
  },
  "hero-split": {
    name: "Split hero", category: "Heroes", hint: "Text on one side, a tall image on the other", w: 12, h: 8,
    section: { container: "boxed", padding: "medium" },
    fields: [t("title", "Headline"), ta("text", "Text"), ...cta, ...cta2, img(), yes("flip", "Image on the left")],
    defaults: { title: "A clear promise beside a strong picture", text: "Use this space for the result people get, in words they would use themselves.", cta: "Talk to us", ctaUrl: "/contact-us", cta2: "", cta2Url: "", image: art(1), flip: false },
  },
  "hero-spotlight": {
    name: "Spotlight hero", category: "Heroes", hint: "Dark grid with a light that follows the cursor", w: 12, h: 8,
    section: { container: "full", padding: "none", tone: "ink" },
    fields: [t("title", "Headline"), ta("text", "Text"), ...cta, ...cta2],
    defaults: { title: "Move your cursor. The page moves with you.", text: "A quiet interactive backdrop for software, agencies and launches.", cta: "Start a project", ctaUrl: "/contact-us", cta2: "", cta2Url: "" },
  },
  "hero-words": {
    name: "Rotating words hero", category: "Heroes", hint: "The last word of the headline keeps changing", w: 12, h: 7,
    section: { container: "boxed", padding: "large" },
    fields: [t("title", "Headline"), list("words", "Words", [t("text", "Word")], { text: "new word" }), ta("text", "Text"), ...cta],
    defaults: { title: "We build websites for", words: [{ text: "restaurants" }, { text: "clinics" }, { text: "studios" }, { text: "schools" }], text: "One team for design, content and growth.", cta: "See our work", ctaUrl: "/product" },
  },
  "hero-image": {
    name: "Full image hero", category: "Heroes", hint: "Headline over an edge-to-edge picture", w: 12, h: 9,
    section: { container: "full", padding: "none" },
    fields: [t("title", "Headline"), ta("text", "Text"), ...cta, img()],
    defaults: { title: "Let the picture do the talking", text: "Best with one strong photo and few words.", cta: "Book a visit", ctaUrl: "/contact-us", image: art(2) },
  },

  /* Basics */
  heading: {
    name: "Heading", category: "Basics", hint: "A title in three sizes", w: 8, h: 1,
    fields: [t("text", "Text"), sel("size", "Size", ["xl", "Extra large"], ["lg", "Large"], ["md", "Medium"], ["sm", "Small"]), align],
    defaults: { text: "Write a heading", size: "lg", align: "left" },
  },
  text: {
    name: "Text", category: "Basics", hint: "A paragraph or two", w: 6, h: 2,
    fields: [ta("text", "Text"), sel("size", "Size", ["lg", "Large"], ["md", "Normal"], ["sm", "Small"]), align],
    defaults: { text: "Write a short paragraph here. Click the text to edit it directly on the page.", size: "md", align: "left" },
  },
  button: {
    name: "Button", category: "Basics", hint: "A link people can press", w: 3, h: 1,
    fields: [t("label", "Text"), u("url"), sel("style", "Style", ["solid", "Solid"], ["outline", "Outline"], ["link", "Text link"]), align],
    defaults: { label: "Learn more", url: "/", style: "solid", align: "left" },
  },
  image: {
    name: "Image", category: "Basics", hint: "JPG or PNG with an optional caption", w: 6, h: 5,
    fields: [img(), t("alt", "Description for screen readers"), t("caption", "Caption"), sel("ratio", "Shape", ["auto", "Original"], ["16/9", "Wide"], ["4/3", "Standard"], ["1/1", "Square"], ["3/4", "Tall"])],
    defaults: { image: art(3), alt: "", caption: "", ratio: "4/3" },
  },
  video: {
    name: "Video", category: "Basics", hint: "Paste a YouTube or Vimeo link", w: 8, h: 6,
    fields: [u("url", "YouTube or Vimeo link"), t("title", "Title")],
    defaults: { url: "", title: "Video" },
  },
  icons: {
    name: "Icon list", category: "Basics", hint: "Short points, each with an icon", w: 5, h: 3,
    fields: [list("items", "Points", [icon, t("text", "Text")], { icon: "check", text: "Another point" })],
    defaults: { items: [{ icon: "check", text: "Ready in minutes" }, { icon: "shield", text: "Safe by default" }, { icon: "heart", text: "Support from real people" }] },
  },
  social: {
    name: "Social links", category: "Basics", hint: "Links to your profiles", w: 5, h: 1,
    fields: [list("items", "Links", [t("label", "Name"), u("url")], { label: "Instagram", url: "https://instagram.com" }), align],
    defaults: { items: [{ label: "Instagram", url: "https://instagram.com" }, { label: "LinkedIn", url: "https://linkedin.com" }, { label: "TikTok", url: "https://tiktok.com" }], align: "left" },
  },
  divider: { name: "Divider", category: "Basics", hint: "A thin line", w: 12, h: 1, fields: [], defaults: {} },
  spacer: { name: "Spacer", category: "Basics", hint: "Empty room. Drag its edge to size it", w: 12, h: 2, fields: [], defaults: {} },

  /* Cards */
  "card-feature": {
    name: "Feature card", category: "Cards", hint: "Icon, title and text", w: 4, h: 4,
    fields: [icon, t("title", "Title"), ta("text", "Text"), t("link", "Link text"), u("url")],
    defaults: { icon: "zap", title: "Fast from day one", text: "Explain one benefit in two short lines.", link: "Read more", url: "/product" },
  },
  "card-image": {
    name: "Image card", category: "Cards", hint: "Picture on top, zooms gently on hover", w: 4, h: 6,
    fields: [img(), t("title", "Title"), ta("text", "Text"), t("link", "Link text"), u("url")],
    defaults: { image: art(4), title: "A project worth showing", text: "Two lines about what it is and who it is for.", link: "View project", url: "/product" },
  },
  "card-spotlight": {
    name: "Glow card", category: "Cards", hint: "A soft light follows the cursor", w: 4, h: 4,
    fields: [icon, t("title", "Title"), ta("text", "Text")],
    defaults: { icon: "sparkles", title: "Lights up when touched", text: "Hover to see the glow track the cursor across the card." },
  },
  "card-tilt": {
    name: "3D tilt card", category: "Cards", hint: "Leans toward the cursor", w: 4, h: 6,
    fields: [img(), t("title", "Title"), ta("text", "Text"), u("url")],
    defaults: { image: art(5), title: "Turns as you move", text: "Good for products and portfolio pieces.", url: "" },
  },
  "card-flip": {
    name: "Flip card", category: "Cards", hint: "Turns over to show the back", w: 4, h: 6,
    fields: [icon, t("title", "Front title"), ta("text", "Front text"), t("backTitle", "Back title"), ta("backText", "Back text"), ...cta],
    defaults: { icon: "gift", title: "What is on the back?", text: "Hover or tap to turn it over.", backTitle: "The details", backText: "Put the price, the answer or the offer here.", cta: "Claim it", ctaUrl: "/contact-us" },
  },
  "card-glass": {
    name: "Glass card", category: "Cards", hint: "Frosted panel over a picture", w: 6, h: 6,
    fields: [img("image", "Background"), t("title", "Title"), ta("text", "Text"), ...cta],
    defaults: { image: art(6), title: "Frosted and focused", text: "The picture stays visible while the words stay readable.", cta: "Learn more", ctaUrl: "/product" },
  },
  "card-pricing": {
    name: "Price card", category: "Cards", hint: "One plan with its features", w: 4, h: 8,
    fields: [t("name", "Plan"), t("price", "Price"), t("period", "Per"), ta("text", "Text"), list("items", "Includes", [t("text", "Item")], { text: "Another feature" }), ...cta, yes("highlight", "Highlight this plan")],
    defaults: { name: "Starter", price: "Rp 499K", period: "per month", text: "For small teams getting going.", items: [{ text: "1 website" }, { text: "Unlimited pages" }, { text: "Email support" }], cta: "Choose Starter", ctaUrl: "/contact-us", highlight: false },
  },
  "card-testimonial": {
    name: "Testimonial card", category: "Cards", hint: "A customer quote with a name", w: 4, h: 5,
    fields: [ta("quote", "Quote"), t("name", "Name"), t("role", "Role"), img("image", "Photo")],
    defaults: { quote: "Replace this with a real sentence from a real customer.", name: "Customer name", role: "Role, company", image: "" },
  },
  "card-profile": {
    name: "Profile card", category: "Cards", hint: "A team member", w: 3, h: 6,
    fields: [img("image", "Photo"), t("name", "Name"), t("role", "Role"), u("url", "Profile link")],
    defaults: { image: art(7), name: "Team member", role: "What they do", url: "" },
  },

  /* Carousels */
  "carousel-images": {
    name: "Image carousel", category: "Carousels", hint: "Swipe or use the arrows", w: 12, h: 8,
    fields: [list("items", "Slides", [img(), t("title", "Caption")], { image: art(1), title: "" }), yes("auto", "Move by itself")],
    defaults: { auto: true, items: [{ image: art(1), title: "First slide" }, { image: art(2), title: "Second slide" }, { image: art(6), title: "Third slide" }] },
  },
  "carousel-cards": {
    name: "Card carousel", category: "Carousels", hint: "A row of cards that slides sideways", w: 12, h: 7,
    fields: [list("items", "Cards", [img(), t("title", "Title"), ta("text", "Text"), u("url")], { image: art(4), title: "New card", text: "Short text", url: "" })],
    defaults: { items: [1, 3, 4, 5, 8].map((n, i) => ({ image: art(n), title: ["Brand identity", "Web design", "Campaigns", "Photography", "Automation"][i], text: "One line about this service.", url: "/product" })) },
  },
  "carousel-quotes": {
    name: "Testimonial carousel", category: "Carousels", hint: "One large quote at a time", w: 12, h: 6,
    fields: [list("items", "Quotes", [ta("quote", "Quote"), t("name", "Name"), t("role", "Role")], { quote: "Another customer quote.", name: "Name", role: "Role" }), yes("auto", "Move by itself")],
    defaults: { auto: false, items: [{ quote: "Replace this with your favourite customer quote.", name: "Customer name", role: "Role, company" }, { quote: "A second voice makes the first one more believable.", name: "Customer name", role: "Role, company" }] },
  },
  "carousel-coverflow": {
    name: "Coverflow", category: "Carousels", hint: "Slides stand in 3D around the middle one", w: 12, h: 8,
    fields: [list("items", "Slides", [img(), t("title", "Title")], { image: art(2), title: "New slide" })],
    defaults: { items: [1, 2, 3, 5, 6].map((n, i) => ({ image: art(n), title: `Project ${i + 1}` })) },
  },
  "marquee-logos": {
    name: "Logo strip", category: "Carousels", hint: "Partner names or logos that glide past", w: 12, h: 2,
    section: { container: "fluid", padding: "small" },
    fields: [list("items", "Logos", [t("name", "Name"), img("image", "Logo (optional)")], { name: "Partner", image: "" }), num("speed", "Seconds per loop", 8, 90)],
    defaults: { speed: 30, items: ["Partner one", "Partner two", "Partner three", "Partner four", "Partner five", "Partner six"].map((name) => ({ name, image: "" })) },
  },

  /* Content */
  "feature-grid": {
    name: "Feature grid", category: "Content", hint: "Benefits in tidy columns", w: 12, h: 7,
    fields: [t("title", "Title"), list("items", "Features", [icon, t("title", "Title"), ta("text", "Text")], { icon: "star", title: "New feature", text: "Describe it." })],
    defaults: { title: "Everything you need, nothing you don't", items: [{ icon: "zap", title: "Quick to start", text: "Up and running the same day." }, { icon: "layers", title: "Built to grow", text: "Add pages and people as you go." }, { icon: "shield", title: "Safe hands", text: "Your data stays yours." }, { icon: "chart", title: "Clear numbers", text: "See what works at a glance." }, { icon: "globe", title: "Works anywhere", text: "Phone, tablet or desktop." }, { icon: "heart", title: "Human support", text: "Ask and a person answers." }] },
  },
  bento: {
    name: "Bento grid", category: "Content", hint: "Five tiles of mixed sizes", w: 12, h: 10,
    fields: [list("items", "Tiles (first five are used)", [t("title", "Title"), ta("text", "Text"), img("image", "Image (optional)")], { title: "New tile", text: "", image: "" })],
    defaults: { items: [{ title: "One place for everything", text: "Pages, contacts and email live side by side.", image: art(6) }, { title: "Drag, drop, done", text: "No code needed.", image: "" }, { title: "Made for phones too", text: "Every layout adapts.", image: art(5) }, { title: "Know your visitors", text: "See where they come from.", image: "" }, { title: "Follow up automatically", text: "The right email at the right time.", image: art(8) }] },
  },
  tabs: {
    name: "Tabs", category: "Content", hint: "Switch between topics", w: 12, h: 7,
    fields: [list("items", "Tabs", [t("label", "Tab name"), t("title", "Title"), ta("text", "Text"), img()], { label: "New tab", title: "Title", text: "Text", image: art(3) })],
    defaults: { items: [{ label: "Plan", title: "Start with a plan", text: "Agree on the goal before touching the design.", image: art(3) }, { label: "Build", title: "Build it together", text: "See progress every week and change your mind early.", image: art(4) }, { label: "Grow", title: "Keep improving", text: "Use real numbers to decide what comes next.", image: art(8) }] },
  },
  accordion: {
    name: "Image accordion", category: "Content", hint: "Tall panels that widen on hover", w: 12, h: 8,
    fields: [list("items", "Panels", [img(), t("title", "Title"), ta("text", "Text")], { image: art(2), title: "New panel", text: "" })],
    defaults: { items: [2, 5, 1, 7].map((n, i) => ({ image: art(n), title: ["Discover", "Design", "Deliver", "Delight"][i], text: "A line that appears when the panel opens." })) },
  },
  faq: {
    name: "Questions and answers", category: "Content", hint: "Answers that open on click", w: 8, h: 6,
    fields: [list("items", "Questions", [t("q", "Question"), ta("a", "Answer")], { q: "New question?", a: "The answer." })],
    defaults: { items: [{ q: "How long does it take?", a: "Most projects take two to four weeks." }, { q: "Can I change it later?", a: "Yes. You can edit every page yourself." }, { q: "What does it cost?", a: "See the pricing page, or ask for a quote." }] },
  },
  steps: {
    name: "Steps", category: "Content", hint: "A numbered process", w: 12, h: 5,
    fields: [list("items", "Steps", [t("title", "Title"), ta("text", "Text")], { title: "Next step", text: "What happens here." })],
    defaults: { items: [{ title: "Tell us your goal", text: "A short call is enough." }, { title: "See a first version", text: "Within one week." }, { title: "Go live", text: "We launch it with you." }] },
  },
  timeline: {
    name: "Timeline", category: "Content", hint: "History, with a line that fills on scroll", w: 8, h: 8,
    fields: [list("items", "Moments", [t("when", "When"), t("title", "Title"), ta("text", "Text")], { when: "2026", title: "New moment", text: "What happened." })],
    defaults: { items: [{ when: "2022", title: "The first idea", text: "It began with a small problem." }, { when: "2024", title: "The first customers", text: "Ten people trusted us early." }, { when: "2026", title: "Today", text: "A growing team and a clear direction." }] },
  },
  stats: {
    name: "Counting numbers", category: "Content", hint: "Numbers that count up when seen", w: 12, h: 3,
    fields: [list("items", "Numbers", [num("value", "Number", 0, 1e9), t("before", "Before"), t("after", "After"), t("label", "Label")], { value: 10, before: "", after: "", label: "Label" })],
    defaults: { items: [{ value: 120, before: "", after: "+", label: "Projects finished" }, { value: 98, before: "", after: "%", label: "Clients who return" }, { value: 14, before: "", after: "", label: "Days to launch" }] },
  },
  compare: {
    name: "Comparison table", category: "Content", hint: "You against the alternative", w: 10, h: 6,
    fields: [t("us", "Your column"), t("them", "Other column"), list("items", "Rows", [t("label", "Row"), t("a", "Yours"), t("b", "Theirs")], { label: "New row", a: "Yes", b: "No" })],
    defaults: { us: "With us", them: "Doing it alone", items: [{ label: "Time to launch", a: "Two weeks", b: "Several months" }, { label: "Design", a: "Ready to use", b: "From zero" }, { label: "Support", a: "Included", b: "None" }] },
  },
  gallery: {
    name: "Gallery", category: "Content", hint: "Pictures that open full screen", w: 12, h: 9,
    fields: [list("items", "Pictures", [img(), t("alt", "Description")], { image: art(3), alt: "" }), num("columns", "Columns", 2, 4)],
    defaults: { columns: 3, items: [1, 2, 3, 4, 5, 6].map((n) => ({ image: art(n), alt: "" })) },
  },
  team: {
    name: "Team", category: "Content", hint: "Photos, names and roles", w: 12, h: 7,
    fields: [list("items", "People", [img("image", "Photo"), t("name", "Name"), t("role", "Role")], { image: art(7), name: "Name", role: "Role" })],
    defaults: { items: [7, 5, 1, 4].map((n) => ({ image: art(n), name: "Team member", role: "What they do" })) },
  },
  cta: {
    name: "Call to action", category: "Content", hint: "A bold closing banner", w: 12, h: 5,
    fields: [t("title", "Title"), ta("text", "Text"), ...cta, ...cta2],
    defaults: { title: "Ready when you are", text: "Tell us what you need and get an answer within a day.", cta: "Contact us", ctaUrl: "/contact-us", cta2: "", cta2Url: "" },
  },
  map: {
    name: "Map", category: "Content", hint: "Shows your address", w: 6, h: 6,
    fields: [t("address", "Address")], defaults: { address: "Jakarta, Indonesia" },
  },
  footer: {
    name: "Footer", category: "Content", hint: "Closing links and copyright", w: 12, h: 3,
    section: { container: "boxed", padding: "medium", tone: "ink" },
    fields: [t("brand", "Name"), ta("text", "Text"), list("columns", "Links", [t("label", "Text"), u("url")], { label: "New link", url: "/" }), t("copyright", "Copyright line")],
    defaults: { brand: "Your company", text: "A sentence about what you do.", columns: [{ label: "Home", url: "/" }, { label: "About us", url: "/about-us" }, { label: "Insights", url: "/insights" }, { label: "Contact us", url: "/contact-us" }], copyright: "All rights reserved." },
  },

  /* Motion */
  "marquee-text": {
    name: "Running text", category: "Motion", hint: "Oversized words crossing the page", w: 12, h: 3,
    section: { container: "full", padding: "small" },
    fields: [t("text", "Text"), num("speed", "Seconds per loop", 8, 90), yes("outline", "Outlined letters")],
    defaults: { text: "Design that moves people", speed: 24, outline: false },
  },
  "scroll-text": {
    name: "Scroll reveal text", category: "Motion", hint: "Words light up as you scroll", w: 10, h: 4,
    fields: [ta("text", "Text")],
    defaults: { text: "Good websites do not shout. They guide people, one clear thought at a time, until the next step feels obvious." },
  },
  "stacked-cards": {
    name: "Stacking cards", category: "Motion", hint: "Cards pile up while scrolling", w: 12, h: 12,
    fields: [list("items", "Cards", [t("title", "Title"), ta("text", "Text"), img()], { title: "New card", text: "Text", image: art(1) })],
    defaults: { items: [{ title: "Listen first", text: "We begin with your customers, not with a template.", image: art(3) }, { title: "Design in the open", text: "You see every version as it takes shape.", image: art(6) }, { title: "Launch and learn", text: "Real visitors show us what to improve.", image: art(8) }] },
  },
  "zoom-image": {
    name: "Zoom on scroll", category: "Motion", hint: "An image that grows to full width", w: 12, h: 8,
    section: { container: "full", padding: "medium" },
    fields: [img(), t("title", "Text over image")],
    defaults: { image: art(2), title: "Step inside" },
  },
  countdown: {
    name: "Countdown", category: "Motion", hint: "Days, hours, minutes to a date", w: 8, h: 3,
    fields: [t("title", "Title"), { key: "date", label: "Date", kind: "date" }, t("done", "Text when finished")],
    defaults: { title: "Doors open in", date: "", done: "We are open" },
  },

  /* Forms and data */
  "lead-form": {
    name: "Contact form", category: "Forms and data", hint: "Collects the fields you choose into your CRM", w: 6, h: 8,
    fields: [t("title", "Title"), ta("text", "Text"), { key: "fieldIds", label: "Fields to collect", kind: "form-fields" }, t("button", "Button text"), t("thanks", "Thank-you message"), ta("consent", "Consent note")],
    defaults: { title: "Tell us about your project", text: "We answer within one working day.", fieldIds: [], button: "Send message", thanks: "Thank you. We will be in touch soon.", consent: "By sending this form you agree that we may contact you by email." },
  },
  newsletter: {
    name: "Newsletter sign-up", category: "Forms and data", hint: "Adds people to your newsletter list", w: 12, h: 4,
    fields: [t("title", "Title"), ta("text", "Text"), t("button", "Button text"), t("thanks", "Thank-you message"), sel("layout", "Layout", ["banner", "Banner"], ["plain", "Plain"])],
    defaults: { title: "One useful email a month", text: "Ideas you can use the same day. Unsubscribe whenever you like.", button: "Sign me up", thanks: "You're on the list.", layout: "banner" },
  },
  "kit-offer": {
    name: "Marketing kit offer", category: "Forms and data", hint: "Give a PDF, image or link in return for an email", w: 6, h: 6,
    fields: [{ key: "kitId", label: "Item to offer", kind: "kit" }, t("title", "Title"), ta("text", "Text"), t("button", "Button text"), yes("gated", "Ask for an email first"), img()],
    defaults: { kitId: "", title: "Get the free guide", text: "Leave your email and open it right away.", button: "Get it now", gated: true, image: art(8) },
  },
  "blog-list": {
    name: "Blog list", category: "Forms and data", hint: "Your published posts, always up to date", w: 12, h: 8,
    fields: [sel("layout", "Layout", ["featured", "Large first post"], ["grid", "Grid"], ["list", "List"]), num("limit", "How many posts", 1, 60), yes("filter", "Show category filter")],
    defaults: { layout: "featured", limit: 24, filter: true },
  },
};

export const ANIMATIONS: [string, string][] = [
  ["none", "None"], ["up", "Fade up"], ["zoom", "Zoom in"], ["blur", "Sharpen"], ["left", "From the left"], ["right", "From the right"],
];

/** A ready-to-place copy of a component with its example content. */
export function createBlock(type: string, id: string, at: { x?: number; y?: number } = {}, props: Props = {}): Block {
  const meta = BLOCKS[type];
  return { id, type, x: at.x ?? 1, y: at.y ?? 1, w: meta.w, h: meta.h, props: { ...structuredClone(meta.defaults), anim: "up", ...props } };
}
