"use client";

import React, { ReactNode, useState } from "react";

export type MainTab = "cards" | "visuals" | "effective";

export interface MainTabsProps {
  cards: ReactNode;
  visuals: ReactNode;
  effective: ReactNode;
}

const TABS: { id: MainTab; label: string }[] = [
  { id: "cards", label: "Cards" },
  { id: "visuals", label: "Visuals" },
  { id: "effective", label: "Effective Config" },
];

export function MainTabs({ cards, visuals, effective }: MainTabsProps) {
  const [active, setActive] = useState<MainTab>("cards");

  return (
    <div
      className="flex h-full flex-col"
      style={{ gridArea: "main" }}
    >
      <div className="flex items-center gap-1 border-b border-slate-800/60 bg-slate-900/30 px-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`relative px-4 py-3.5 text-[13px] font-medium transition-all duration-200 focus:outline-none ${
              active === t.id
                ? "text-slate-100"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            {t.label}
            {active === t.id ? (
              <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-blue-500 shadow-[0_-2px_8px_rgba(59,130,246,0.5)]" />
            ) : null}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-950/30 p-5">
        {active === "cards"
          ? cards
          : active === "visuals"
            ? visuals
            : effective}
      </div>
    </div>
  );
}
