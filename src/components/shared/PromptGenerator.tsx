"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { showToast } from "./ui/Toast";

export interface PromptGeneratorProps {
  initialPrompt?: string;
}

export function PromptGenerator({
  initialPrompt = "",
}: PromptGeneratorProps) {
  const [value, setValue] = useState(initialPrompt);
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      showToast("Prompt copied", "success");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Copy failed", "error");
    }
  };

  return (
    <div className="rounded-lg border border-gray-200/60 bg-white/50 p-3 shadow-sm transition-all hover:shadow-md">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
          Prompt Generator
        </h3>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-gray-600 shadow-sm transition-all duration-150 hover:bg-white hover:border-gray-300 hover:text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-600" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Update my config to disable plugin X..."
        className="min-h-[120px] w-full resize-y rounded-lg border border-gray-200/60 bg-white/50 p-3 font-mono text-[13px] text-gray-700 transition-all focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      />
    </div>
  );
}
