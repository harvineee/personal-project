import { Bricolage_Grotesque, DM_Sans, Fraunces, Geist, Instrument_Serif, Manrope, Outfit, Sora } from "next/font/google";

const geist = Geist({ subsets: ["latin"], variable: "--f-geist", display: "swap" });
// Website fonts are not preloaded: a page only downloads the pair its theme uses.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", display: "swap", preload: false });
const dm = DM_Sans({ subsets: ["latin"], variable: "--f-dm", display: "swap", preload: false });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--f-fraunces", display: "swap", preload: false });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--f-instrument", display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--f-manrope", display: "swap", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--f-outfit", display: "swap", preload: false });
const sora = Sora({ subsets: ["latin"], variable: "--f-sora", display: "swap", preload: false });

export const fontVars = [geist, bricolage, dm, fraunces, instrument, manrope, outfit, sora].map((f) => f.variable).join(" ");
