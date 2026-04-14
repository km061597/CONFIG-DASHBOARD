"use client";

import React from "react";

export interface AgentDefinition {
  name: string;
  description?: string;
  tools?: string[];
  model?: string;
}

export interface AgentBlockProps {
  agent: AgentDefinition;
}

export function AgentBlock({ agent }: AgentBlockProps) {
  return (
    <div className="rounded-lg border border-gray-200/60 bg-white/50 p-3 shadow-sm transition-all hover:shadow-md">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="truncate text-[13px] font-semibold text-gray-800">
          {agent.name}
        </span>
        {agent.model ? (
          <span className="rounded bg-violet-100/80 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
            {agent.model}
          </span>
        ) : null}
      </div>
      {agent.description ? (
        <p className="mb-2 text-xs text-gray-500">{agent.description}</p>
      ) : null}
      {agent.tools && agent.tools.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {agent.tools.map((t) => (
            <span
              key={t}
              className="rounded bg-gray-100/60 px-2 py-0.5 font-mono text-[11px] text-gray-600"
            >
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
