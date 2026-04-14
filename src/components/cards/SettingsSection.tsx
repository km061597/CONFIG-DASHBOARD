"use client";

import React, { ReactNode } from "react";

export interface SettingsSectionProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({
  title,
  description,
  action,
  children,
}: SettingsSectionProps) {
  return (
    <section className="border-t border-slate-800/40 px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </h4>
          {description ? (
            <p className="text-xs text-slate-600">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}
