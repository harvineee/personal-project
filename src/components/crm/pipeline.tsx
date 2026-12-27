"use client";

import { ArrowLeft, ArrowRight, Mail, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { addStage, addStep, deleteStage, deleteStep, moveContact, moveStage, renameStage, saveStep } from "@/actions/crm";
import { Confirm, Modal } from "../ui";

type Person = { id: string; email: string; name: string; stageId: string | null; path: string; stopped: boolean };
type Step = { id: string; stageId: string; delayHours: number; active: boolean; subject: string; stats: { sent: number; opened: number; clicked: number } };
type Stage = { id: string; name: string };

const delays: [number, string][] = [[0, "Right away"], [1, "After 1 hour"], [24, "After 1 day"], [48, "After 2 days"], [72, "After 3 days"], [96, "After 4 days"], [120, "After 5 days"], [168, "After 1 week"], [336, "After 2 weeks"], [720, "After 30 days"]];
const delayName = (hours: number) => delays.find(([h]) => h === hours)?.[1] ?? `After ${Math.round(hours / 24)} days`;

function StepRow({ siteId, step: saved }: { siteId: string; step: Step }) {
  const [busy, start] = useTransition();
  const [step, patch] = useOptimistic(saved, (old, change: Partial<Step>) => ({ ...old, ...change }));
  const save = (change: { delayHours?: number; active?: boolean }) => start(async () => { patch(change); await saveStep(siteId, step.id, change); });
  const options = delays.some(([h]) => h === step.delayHours) ? delays : [...delays, [step.delayHours, delayName(step.delayHours)] as [number, string]].sort((a, b) => a[0] - b[0]);
  return (
    <li className={`flex flex-col gap-2 rounded-lg border border-line p-3 ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2"><Link href={`/app/crm/${siteId}/followup/${step.id}`} className="truncate font-medium underline">{step.subject || "No subject yet"}</Link><Confirm title="Delete follow-up" text="Emails that are still waiting will not be sent." action={() => deleteStep(siteId, step.id)} /></div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-auto py-1" aria-label="When to send" value={step.delayHours} onChange={(e) => save({ delayHours: Number(e.target.value) })}>{options.map(([h, label]) => <option key={h} value={h}>{label}</option>)}</select>
        <label className="flex items-center gap-2"><input type="checkbox" checked={step.active} onChange={(e) => save({ active: e.target.checked })} />On</label>
        {step.stats.sent > 0 && <span className="text-soft">{step.stats.sent} sent, {step.stats.opened} opened, {step.stats.clicked} clicked</span>}
      </div>
    </li>
  );
}

export function Pipeline({ siteId, stages, people, steps, ready }: { siteId: string; stages: Stage[]; people: Person[]; steps: Step[]; ready: boolean }) {
  const [shown, move] = useOptimistic(people, (list, m: { id: string; stageId: string }) => list.map((p) => (p.id === m.id ? { ...p, stageId: m.stageId } : p)));
  const [, start] = useTransition();
  const [over, setOver] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const moveTo = (id: string, stageId: string) => start(async () => { move({ id, stageId }); await moveContact(siteId, id, stageId); });

  const grab = (e: React.PointerEvent, person: Person) => {
    if (e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest("select")) return;
    const card = e.currentTarget as HTMLElement;
    const from = { x: e.clientX, y: e.clientY };
    let active = false;
    let target: string | null = null;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - from.x;
      const dy = ev.clientY - from.y;
      if (!active && Math.hypot(dx, dy) < 5) return;
      if (!active) { active = true; setDragging(person.id); document.body.style.userSelect = "none"; }
      card.style.transform = `translate(${dx}px, ${dy}px) rotate(1.5deg)`;
      target = document.elementsFromPoint(ev.clientX, ev.clientY).map((el) => (el as HTMLElement).closest<HTMLElement>("[data-stage]")?.dataset.stage).find(Boolean) ?? null;
      setOver(target);
    };
    const end = () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      card.style.transform = "";
      document.body.style.userSelect = "";
      setDragging(null);
      setOver(null);
      if (active && target && target !== person.stageId) moveTo(person.id, target);
    };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="max-w-prose text-soft">New contacts start in the first stage. When someone enters a stage, its follow-up emails begin and those of the previous stage stop.</p>
        <Modal button={<><Plus className="size-4" />Add stage</>} title="Add stage" className="btn">{(close) => <form className="flex flex-col gap-4" action={async (form) => { await addStage(siteId, String(form.get("name"))); close(); }}><label className="label">Name<input name="name" className="input" required maxLength={80} autoFocus /></label><div className="flex justify-end"><button className="btn btn-main">Add stage</button></div></form>}</Modal>
      </div>
      {!ready && steps.some((s) => s.active) && <p className="rounded-lg bg-warn-wash px-4 py-3 text-warn">Follow-ups wait until an email service is connected. <Link href="/app/settings" className="font-medium underline">See the steps in Settings</Link>.</p>}
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {stages.map((stage, i) => {
          const cards = shown.filter((p) => p.stageId === stage.id);
          const mail = steps.filter((s) => s.stageId === stage.id);
          const on = mail.filter((s) => s.active).length;
          return (
            <section key={stage.id} data-stage={stage.id} aria-label={stage.name} className={`flex w-72 shrink-0 flex-col gap-3 rounded-xl border p-3 transition-colors ${over === stage.id && dragging ? "border-pick bg-pick-wash" : "border-line bg-raised"}`}>
              <div className="flex items-center gap-1"><h2 className="grow truncate font-semibold">{stage.name} <span className="font-normal text-soft">{cards.length}</span></h2>
                <button type="button" className="btn-icon size-7" aria-label={`Move ${stage.name} left`} disabled={i === 0} onClick={() => start(() => moveStage(siteId, stage.id, -1))}><ArrowLeft className="size-3.5" /></button>
                <button type="button" className="btn-icon size-7" aria-label={`Move ${stage.name} right`} disabled={i === stages.length - 1} onClick={() => start(() => moveStage(siteId, stage.id, 1))}><ArrowRight className="size-3.5" /></button>
                <Modal button={<Pencil className="size-3.5" />} label={`Rename ${stage.name}`} title="Rename stage" className="btn-icon size-7">{(close) => <form className="flex flex-col gap-4" action={async (form) => { await renameStage(siteId, stage.id, String(form.get("name"))); close(); }}><input name="name" className="input" aria-label="Name" required maxLength={80} autoFocus defaultValue={stage.name} /><div className="flex justify-end"><button className="btn btn-main">Save</button></div></form>}</Modal>
                {stages.length > 1 && <Confirm title={`Delete ${stage.name}`} text="Its follow-up emails are deleted as well." action={() => deleteStage(siteId, stage.id)} className="btn-icon size-7" />}
              </div>
              <Modal button={<><Mail className="size-4" />{mail.length ? `${on} of ${mail.length} follow-ups on` : "Add follow-up emails"}</>} title={`Follow-ups in “${stage.name}”`} className="btn w-full">
                <p className="text-soft">Counted from the moment a contact enters this stage. Changes apply to people who enter from now on.</p>
                <ul className="flex flex-col gap-2">{mail.map((s) => <StepRow key={s.id} siteId={siteId} step={s} />)}</ul>
                <button type="button" className="btn" onClick={() => start(() => addStep(siteId, stage.id))}><Plus className="size-4" />Add email</button>
              </Modal>
              <ul className="flex min-h-16 flex-col gap-2">
                {cards.map((p) => (
                  <li key={p.id} data-person={p.email} onPointerDown={(e) => grab(e, p)} className={`card relative flex cursor-grab flex-col gap-1 p-3 ${dragging === p.id ? "pointer-events-none z-50 shadow-xl" : ""}`}>
                    <span className="truncate font-medium">{p.name || p.email}</span>{p.name && <span className="truncate text-soft">{p.email}</span>}<span className="truncate text-soft">From {p.path}</span>
                    {p.stopped && <span className="tag w-fit">Unsubscribed</span>}
                    <select className="input mt-1 w-full py-1 text-soft" aria-label={`Stage for ${p.email}`} value={stage.id} onChange={(e) => moveTo(p.id, e.target.value)}>{stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                  </li>
                ))}
                {!cards.length && <li className="py-4 text-center text-soft">Nobody here</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
