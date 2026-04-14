"use client";

import React, { useState, KeyboardEvent } from "react";
import { X } from "lucide-react";

export interface ChipInputProps {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  tone?: "neutral" | "green" | "yellow" | "red";
}

const toneClasses: Record<NonNullable<ChipInputProps["tone"]>, string> = {
  neutral: "bg-slate-800/60 text-slate-300 border-slate-700/60",
  green: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  yellow: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  red: "bg-rose-500/10 text-rose-400 border-rose-500/30",
};

export function ChipInput({
  values,
  onChange,
  placeholder,
  tone = "neutral",
}: ChipInputProps) {
  const [draft, setDraft] = useState("");

  const add = (): void => {
    const t = draft.trim();
    if (!t) return;
    if (values.includes(t)) {
      setDraft("");
      return;
    }
    onChange([...values, t]);
    setDraft("");
  };

  const remove = (idx: number): void => {
    onChange(values.filter((_, i) => i !== idx));
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && draft === "" && values.length > 0) {
      remove(values.length - 1);
    }
  };

  const chipCls = toneClasses[tone];

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900/40 p-1.5 transition-all focus-within:border-blue-500/40 focus-within:ring-2 focus-within:ring-blue-500/20">
      {values.map((v, i) => (
        <span
          key={`${v}-${i}`}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${chipCls}`}
        >
          <span className="font-mono">{v}</span>
          <button
            type="button"
            onClick={() => remove(i)}
            className="rounded p-0.5 hover:bg-white/10 focus:outline-none"
            aria-label={`Remove ${v}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKey}
        onBlur={add}
        placeholder={placeholder ?? "Add…"}
        className="min-w-[80px] flex-1 border-0 bg-transparent px-1 py-0.5 text-[13px] text-slate-300 outline-none placeholder:text-slate-600"
      />
    </div>
  );
}
