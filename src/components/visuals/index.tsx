"use client";

import React from "react";
import { HealthBreakdown } from "./HealthBreakdown";
import { ScopeFunnel } from "./ScopeFunnel";
import { CoverageHeatmap } from "./CoverageHeatmap";
import { PermissionMatrix } from "./PermissionMatrix";
import { DependencyGraph } from "./DependencyGraph";

export function VisualsTab() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <HealthBreakdown />
      <ScopeFunnel />
      <CoverageHeatmap />
      <PermissionMatrix />
      <div className="lg:col-span-2">
        <DependencyGraph />
      </div>
    </div>
  );
}

export {
  HealthBreakdown,
  ScopeFunnel,
  CoverageHeatmap,
  PermissionMatrix,
  DependencyGraph,
};
