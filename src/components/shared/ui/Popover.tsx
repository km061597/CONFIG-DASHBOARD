"use client";

import React, { ReactNode, useEffect, useRef, useState } from "react";

export interface PopoverProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right";
}

export function Popover({
  trigger,
  children,
  align = "left",
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
      >
        {trigger}
      </button>
      {open ? (
        <div
          className={`absolute z-50 mt-2 min-w-[240px] rounded-lg border border-gray-200 bg-white p-2 shadow-md ${
            align === "right" ? "right-0" : "left-0"
          }`}
          role="dialog"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
