"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react";

export type ToastType = "success" | "error" | "warn";

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

type Listener = (toasts: ToastMessage[]) => void;

class ToastStore {
  private toasts: ToastMessage[] = [];
  private listeners: Set<Listener> = new Set();
  private nextId = 1;

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    l(this.toasts);
    return () => this.listeners.delete(l);
  }

  private emit(): void {
    this.listeners.forEach((l) => l(this.toasts));
  }

  push(message: string, type: ToastType): void {
    const id = this.nextId++;
    this.toasts = [...this.toasts, { id, message, type }];
    this.emit();
    setTimeout(() => this.dismiss(id), 3000);
  }

  dismiss(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.emit();
  }
}

const store = new ToastStore();

export function showToast(message: string, type: ToastType = "success"): void {
  store.push(message, type);
}

const styles: Record<ToastType, { icon: React.ReactElement; cls: string }> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    cls: "border-green-200 bg-green-50 text-green-800",
  },
  error: {
    icon: <AlertCircle className="h-4 w-4" />,
    cls: "border-red-200 bg-red-50 text-red-800",
  },
  warn: {
    icon: <AlertTriangle className="h-4 w-4" />,
    cls: "border-yellow-200 bg-yellow-50 text-yellow-800",
  },
};

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => store.subscribe(setToasts), []);

  return (
    <div className="fixed right-4 top-4 z-[1000] flex flex-col gap-2">
      {toasts.map((t) => {
        const s = styles[t.type];
        return (
          <div
            key={t.id}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm shadow-md transition-opacity duration-150 ${s.cls}`}
            role="status"
          >
            {s.icon}
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
