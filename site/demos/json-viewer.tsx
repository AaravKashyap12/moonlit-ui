"use client";

import { useEffect, useState } from "react";
import { JsonViewer } from "@/registry/moonlit/json-viewer";
import { part } from "@/site/parts/json-viewer";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const first = "Ada Bea Cal Dev Ede Fay Gil Hana Ines Jon Kit Lena Mei Nor Otis Pia Quin Ravi Sol Tom".split(" ");
const last = "Abbot Barlow Costa Dunn Ellery Frost Goss Hale Ito Jessop Kerr Lind Marlow Nye Osei Patel".split(" ");
/** What a shop might send back. Six of them are not like the rest, as there always are. */
function orders(count: number) {
  let seed = 23;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => {
    const name = `${first[Math.floor(next() * first.length)]} ${last[Math.floor(next() * last.length)]}`;
    const total = Math.round((6 + 90 * next() ** 2.4) * 100) / 100;
    const customer: Record<string, unknown> = { name, email: `${name.toLowerCase().replace(" ", ".")}@example.com`, member: next() > 0.6 };
    if ([17, 104, 188].includes(i)) delete customer.email;
    return {
      id: 48211 + i,
      placed: new Date(Date.UTC(2026, 11, 1, 8) + i * 9_700_000).toISOString().slice(0, 16),
      state: i === 141 ? "Retruned" : next() > 0.93 ? "Returned" : i > count - 30 ? "Packed" : "Sent",
      customer,
      total: i === 66 || i === 203 ? String(total) : total,
      currency: "GBP",
      lines: Array.from({ length: 1 + Math.floor(next() * 5) }, (_, k) => ({ sku: `P-${100 + Math.floor(next() * 80)}`, quantity: 1 + (k % 2) })),
      ...(next() > 0.82 ? { gift: "Wrapped, with a card" } : {}),
    };
  });
}
const answer = { ok: true, took_ms: 41, page: 1, filters: { from: "2026-12-01", state: null }, orders: orders(240) };
const settings = { name: "Reading room", open: true, seats: 48, hours: { weekdays: ["09:00", "20:00"], saturday: ["10:00", "17:00"], sunday: null }, rules: [], "contact e-mail": "desk@example.com", rooms: [{ name: "Quiet", seats: 20 }, { name: "Long table", seats: 28 }] };

function Proof({ state }: { state: string }) {
  if (state === "settings")
    return (
      <Tray title="settings.json" note="Nothing here to fold">
        <JsonViewer label="Settings" root="settings" value={settings} />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="GET /orders" note="200, 38 ms">
        <JsonViewer label="What came back" root="response" value={{ ok: true, orders: [] }} />
      </Tray>
    );
  return (
    <Tray title="GET /orders" note="200, 41 ms">
      <JsonViewer label="What came back" root="response" value={answer} />
    </Tray>
  );
}

const few = answer.orders.slice(0, 120).map(({ state, customer, total }) => ({ state, ...("email" in customer ? { email: customer.email } : {}), total }));
/** Tile: more comes back, and it is folded into one all the same. */
function Tile({ run }: { run: number }) {
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (run) setKey(run);
  }, [run]);
  return (
    <div className="w-[252px] text-start [&_.moon-json-foot]:hidden!" inert>
      <JsonViewer key={key % 2} label="What came back" root="orders" value={few.slice(0, key % 2 ? 120 : 60)} hideFind maxHeight={132} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
