"use client";

import React from "react";

export interface ClaudeMdPanelProps {
  content: string | null;
  path?: string;
}

export function ClaudeMdPanel({
  content,
  path,
}: ClaudeMdPanelProps) {
  if (!content) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center text-sm text-gray-500">
        No CLAUDE.md found
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      {path ? (
        <div className="border-b border-gray-100 px-3 py-1.5 font-mono text-[11px] text-gray-500">
          {path}
        </div>
      ) : null}
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap p-3 font-mono text-xs text-gray-800">
        {content}
      </pre>
    </div>
  );
}
