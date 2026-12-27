"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { savePage } from "@/actions/sites";
import type { PageContent } from "@/lib/types";

type History = { past: PageContent[]; now: PageContent; future: PageContent[] };
type Action = { type: "set"; content: PageContent } | { type: "undo" } | { type: "redo" };

function reducer(h: History, a: Action): History {
  if (a.type === "set") return { past: [...h.past.slice(-60), h.now], now: a.content, future: [] };
  if (a.type === "undo") return h.past.length ? { past: h.past.slice(0, -1), now: h.past.at(-1)!, future: [h.now, ...h.future] } : h;
  return h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h;
}

/** Page content with undo and automatic draft saving. */
export function usePage(pageId: string, initial: PageContent, initialStatus: "draft" | "done") {
  const [history, dispatch] = useReducer(reducer, { past: [], now: initial, future: [] });
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState<"saved" | "waiting" | "saving" | "error">("saved");
  const saved = useRef(initial);
  const latest = useRef(initial);
  latest.current = history.now;
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const save = useCallback((done: boolean) => {
    const content = latest.current;
    if (!done && content === saved.current) return queue.current;
    setSaving("saving");
    // One save at a time, so an older draft can never overwrite a newer one.
    queue.current = queue.current.then(async () => {
      try {
        await savePage(pageId, content, done);
        saved.current = content;
        setStatus(done ? "done" : "draft");
        setSaving(latest.current === content ? "saved" : "waiting");
      } catch {
        setSaving("error");
      }
    });
    return queue.current;
  }, [pageId]);

  useEffect(() => {
    if (history.now === saved.current) return;
    setSaving("waiting");
    const timer = setTimeout(() => save(false), 1200);
    return () => clearTimeout(timer);
  }, [history.now, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (latest.current !== saved.current) e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => {
      removeEventListener("beforeunload", warn);
      void save(false);
    };
  }, [save]);

  return {
    content: history.now, status, saving, save,
    set: useCallback((content: PageContent) => dispatch({ type: "set", content }), []),
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    canUndo: history.past.length > 0, canRedo: history.future.length > 0,
  };
}
