"use client";

import { useEffect } from "react";

/** Counts a visit. The random visitor id stays in this browser and holds no personal data. */
export function Tracker({ siteId, path }: { siteId: string; path: string }) {
  useEffect(() => {
    let id = "";
    try {
      id = localStorage.getItem("visitor") ?? "";
      if (!id) localStorage.setItem("visitor", (id = crypto.randomUUID()));
    } catch {
      id = crypto.randomUUID();
    }
    void fetch("/api/track", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ siteId, visitorId: id, path, referrer: document.referrer.slice(0, 500) }) }).catch(() => {});
  }, [siteId, path]);
  return null;
}
