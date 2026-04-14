"use client";

import React from "react";
import { CardList } from "./CardList";
import { ConflictPanel } from "@/components/shared/ConflictPanel";
import { PromptGenerator } from "@/components/shared/PromptGenerator";

export function CardsTab() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      <div>
        <CardList />
      </div>
      <div className="space-y-4">
        <ConflictPanel />
        <PromptGenerator />
      </div>
    </div>
  );
}
