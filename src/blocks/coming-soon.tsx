"use client";

import type { ComingSoon as Config } from "@/lib/types";
import { BlockCtx, Img } from "./context";
import { EmailForm, useCapture } from "./render/forms";
import { Countdown } from "./render/motion";

export const COMING_SOON_DESIGNS: [Config["design"], string][] = [
  ["aurora", "Aurora"], ["editorial", "Editorial"], ["countdown", "Countdown"], ["split", "Split picture"],
];

function SignUp({ on }: { on: boolean }) {
  const capture = useCapture("coming-soon");
  if (!on) return null;
  if (capture.status === "done") return <p role="status" className="text-lg font-medium">Thank you. We will tell you when we open.</p>;
  return <EmailForm capture={capture} button="Tell me first" />;
}

export function ComingSoon({ config, name }: { config: Config; name: string }) {
  const title = <h1 className="s-head text-balance text-[clamp(2.75rem,9cqi,7rem)] leading-[.98]">{config.title}</h1>;
  const message = <p className="max-w-[48ch] text-lg text-site-soft @3xl:text-xl">{config.message}</p>;
  const timer = config.launchDate && (
    <BlockCtx.Provider value={{ props: { title: "", done: "Opening any moment" } }}><Countdown p={{ date: config.launchDate, title: "", done: "Opening any moment" }} /></BlockCtx.Provider>
  );
  const brand = <p className="s-head text-xl">{name}</p>;
  const shell = "@container";

  if (config.design === "editorial")
    return (
      <main className={shell}><div className="flex flex-col justify-between gap-16 p-6 @3xl:p-12" style={{ minHeight: "var(--cs-h, 100dvh)" }}>
        {brand}<div className="border-y border-site-fg py-10">{title}</div>
        <div className="grid items-end gap-10 @3xl:grid-cols-2">{message}<div className="flex flex-col gap-8">{timer}<SignUp on={config.collectEmails} /></div></div>
      </div></main>
    );
  if (config.design === "countdown")
    return (
      <main className={`${shell} tone-ink`}><div className="s-spotlight flex flex-col items-center justify-center gap-10 p-6 text-center" style={{ minHeight: "var(--cs-h, 100dvh)" }}>
        {brand}{title}<div className="[&_div]:justify-center">{timer}</div>{message}<div className="flex w-full justify-center"><SignUp on={config.collectEmails} /></div>
      </div></main>
    );
  if (config.design === "split")
    return (
      <main className={shell}><div className="grid @3xl:grid-cols-2" style={{ minHeight: "var(--cs-h, 100dvh)" }}>
        <div className="flex flex-col justify-between gap-12 p-6 @3xl:p-12">{brand}<div className="flex flex-col gap-7">{title}{message}{timer}<SignUp on={config.collectEmails} /></div><span /></div>
        <Img src="/art/1.svg" className="size-full min-h-72 object-cover" />
      </div></main>
    );
  return (
    <main className={shell}><div className="relative isolate flex flex-col items-center justify-center gap-8 overflow-hidden p-6 text-center" style={{ minHeight: "var(--cs-h, 100dvh)" }}>
      <div aria-hidden className="s-aurora absolute inset-0 -z-10"><i /><i /><i /></div>
      {brand}{title}{message}{timer}<div className="flex w-full justify-center"><SignUp on={config.collectEmails} /></div>
    </div></main>
  );
}
