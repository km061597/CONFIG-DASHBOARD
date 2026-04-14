"use client";

import React, { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Scope, ScopeLevel } from "@/types";
import { useConfig } from "@/lib/config-context";
import { ScopeCard } from "./ScopeCard";
import { SettingsSection } from "./SettingsSection";
import { SettingRow } from "./SettingRow";
import { PermissionsPanel } from "./PermissionsPanel";
import { McpServerBlock } from "./McpServerBlock";
import { HookBlock } from "./HookBlock";

const DEFAULT_ORDER: Scope[] = [
  "managed",
  "local",
  "project",
  "user",
  "defaults",
];
const LS_KEY = "cc-dashboard:scope-order";

function loadOrder(): Scope[] {
  if (typeof window === "undefined") return DEFAULT_ORDER;
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULT_ORDER;
    const parsed = JSON.parse(raw) as Scope[];
    const valid = parsed.filter((p) => DEFAULT_ORDER.includes(p));
    const missing = DEFAULT_ORDER.filter((d) => !valid.includes(d));
    return [...valid, ...missing];
  } catch {
    return DEFAULT_ORDER;
  }
}

interface SortableScopeProps {
  scope: ScopeLevel;
}

function SortableScope({ scope }: SortableScopeProps) {
  const { patchScope } = useConfig();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: scope.scope,
  });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const values = scope.raw ?? {};
  const permissions =
    (values.permissions as
      | { allow?: string[]; ask?: string[]; deny?: string[] }
      | undefined) ?? undefined;
  const mcpServers =
    (values.mcpServers as Record<string, unknown> | undefined) ?? undefined;
  const hooksObj =
    (values.hooks as Record<string, unknown> | undefined) ?? undefined;

  const simpleKeys = Object.entries(values).filter(
    ([k, v]) =>
      !["permissions", "mcpServers", "hooks"].includes(k) &&
      (typeof v === "boolean" ||
        typeof v === "string" ||
        typeof v === "number"),
  );

  return (
    <div ref={setNodeRef} style={style}>
      <ScopeCard
        scope={scope}
        dragHandleProps={{ ...attributes, ...listeners }}
      >
        {simpleKeys.length > 0 ? (
          <SettingsSection title="Settings">
            {simpleKeys.map(([k, v]) => (
              <SettingRow
                key={k}
                settingKey={k}
                value={v}
                sourceScope={scope.scope}
                onChange={(next) => patchScope(scope.scope, k, next)}
              />
            ))}
          </SettingsSection>
        ) : null}
        {permissions ? (
          <SettingsSection title="Permissions">
            <PermissionsPanel
              permissions={{
                allow: permissions.allow ?? [],
                ask: permissions.ask ?? [],
                deny: permissions.deny ?? [],
              }}
              onChange={(next) => patchScope(scope.scope, "permissions", next)}
            />
          </SettingsSection>
        ) : null}
        {mcpServers && Object.keys(mcpServers).length > 0 ? (
          <SettingsSection title="MCP Servers">
            <div className="space-y-2">
              {Object.entries(mcpServers).map(([name, def]) => {
                const d = (def ?? {}) as Record<string, unknown>;
                return (
                  <McpServerBlock
                    key={name}
                    server={{
                      name,
                      command:
                        typeof d.command === "string" ? d.command : undefined,
                      url: typeof d.url === "string" ? d.url : undefined,
                      transport:
                        typeof d.transport === "string"
                          ? d.transport
                          : undefined,
                      headers:
                        (d.headers as Record<string, string> | undefined) ??
                        undefined,
                      enabled: d.enabled !== false,
                    }}
                  />
                );
              })}
            </div>
          </SettingsSection>
        ) : null}
        {hooksObj && Object.keys(hooksObj).length > 0 ? (
          <SettingsSection title="Hooks">
            <div className="space-y-2">
              {Object.entries(hooksObj).flatMap(([event, arr]) => {
                const list = Array.isArray(arr) ? arr : [];
                return list.map((h, i) => {
                  const hh = (h ?? {}) as Record<string, unknown>;
                  const hooksField = Array.isArray(hh.hooks)
                    ? (hh.hooks as Array<Record<string, unknown>>)
                    : [];
                  const firstCmd = hooksField[0]?.command as string | undefined;
                  return (
                    <HookBlock
                      key={`${event}-${i}`}
                      hook={{
                        event,
                        matcher:
                          typeof hh.matcher === "string"
                            ? hh.matcher
                            : undefined,
                        command: firstCmd ?? "",
                        source: "settings.json",
                        scope: scope.scope,
                      }}
                    />
                  );
                });
              })}
            </div>
          </SettingsSection>
        ) : null}
      </ScopeCard>
    </div>
  );
}

export function CardList() {
  const { scopes, loading } = useConfig();
  const [order, setOrder] = useState<Scope[]>(DEFAULT_ORDER);

  useEffect(() => {
    setOrder(loadOrder());
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const handleDragEnd = (e: DragEndEvent): void => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = order.indexOf(active.id as Scope);
    const newIdx = order.indexOf(over.id as Scope);
    if (oldIdx === -1 || newIdx === -1) return;
    const next = arrayMove(order, oldIdx, newIdx);
    setOrder(next);
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (loading && !scopes) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-200" />
        ))}
      </div>
    );
  }

  const byLevel = new Map<Scope, ScopeLevel>();
  (scopes ?? []).forEach((s) => byLevel.set(s.scope, s));
  const sorted = order.map<ScopeLevel>(
    (lvl) =>
      byLevel.get(lvl) ?? {
        scope: lvl,
        path: "",
        raw: null,
        exists: false,
      },
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={order as unknown as string[]}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-3">
          {sorted.map((s) => (
            <SortableScope key={s.scope} scope={s} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
