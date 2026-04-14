"use client";

import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type {
  ScopeLevel,
  EffectiveConfig,
  Conflict,
  HealthScore,
  JsonValue,
  Scope,
} from "@/types";
import { ConfigContext, useConfig } from "@/lib/config-context";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MainTabs } from "@/components/layout/MainTabs";
import { CardList } from "@/components/cards/CardList";
import { EffectiveConfig as EffectiveConfigView } from "@/components/effective/EffectiveConfig";
import { VisualsTab } from "@/components/visuals";

interface ConfigsResponse {
  scopes: ScopeLevel[];
  effective: EffectiveConfig;
  conflicts: Conflict[];
  health: HealthScore[];
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error): void {
    // eslint-disable-next-line no-console
    console.error("Dashboard error boundary:", error);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Skeleton() {
  return (
    <div className="skeleton-root">
      <div className="skeleton-header" />
      <div className="skeleton-grid">
        <div className="skeleton-sidebar" />
        <div className="skeleton-main" />
      </div>
    </div>
  );
}

function Shell() {
  const { loading, error } = useConfig();
  if (loading) return <Skeleton />;
  if (error) {
    return (
      <div className="error-boundary">
        <h1>Failed to load configuration</h1>
        <p>{error}</p>
      </div>
    );
  }
  return (
    <div className="dashboard-grid">
      <Header />
      <Sidebar />
      <MainTabs
        cards={<CardList />}
        visuals={<VisualsTab />}
        effective={<EffectiveConfigView />}
      />
    </div>
  );
}

export default function Page() {
  const [data, setData] = useState<ConfigsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewportOk, setViewportOk] = useState(true);

  const reconnectAttemptRef = useRef(0);
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  const fetchConfigs = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch("/api/configs", { cache: "no-store" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const json = (await res.json()) as ConfigsResponse;
      if (!unmountedRef.current) {
        setData(json);
        setError(null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch";
      if (!unmountedRef.current) setError(message);
    } finally {
      if (!unmountedRef.current) setLoading(false);
    }
  }, []);

  const patchScope = useCallback(
    async (scope: Scope, key: string, value: unknown): Promise<void> => {
      const res = await fetch(`/api/configs/${scope}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, key, value: value as JsonValue }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const json = (await res.json()) as ConfigsResponse;
      setData(json);
      setError(null);
    },
    [],
  );

  // Viewport check
  useEffect(() => {
    const check = (): void => setViewportOk(window.innerWidth >= 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Initial fetch
  useEffect(() => {
    unmountedRef.current = false;
    void fetchConfigs();
    return () => {
      unmountedRef.current = true;
    };
  }, [fetchConfigs]);

  // SSE with exponential backoff
  useEffect(() => {
    const connect = (): void => {
      if (unmountedRef.current) return;
      const es = new EventSource("/api/watch");
      esRef.current = es;

      es.onopen = () => {
        reconnectAttemptRef.current = 0;
      };

      es.onmessage = () => {
        void fetchConfigs();
      };

      es.onerror = () => {
        es.close();
        esRef.current = null;
        if (unmountedRef.current) return;
        const attempt = reconnectAttemptRef.current;
        const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
        reconnectAttemptRef.current = attempt + 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (esRef.current) esRef.current.close();
      esRef.current = null;
    };
  }, [fetchConfigs]);

  if (!viewportOk) {
    return (
      <div className="viewport-warning">
        <h1>Screen too narrow</h1>
        <p>
          Please use a wider screen (min 1024px) to view the Claude Code Config
          Dashboard.
        </p>
      </div>
    );
  }

  const contextValue =
    data !== null
      ? {
          scopes: data.scopes,
          effective: data.effective,
          conflicts: data.conflicts,
          health: data.health,
          loading,
          error,
          refetch: fetchConfigs,
          refresh: fetchConfigs,
          patchScope,
        }
      : {
          scopes: [],
          effective: {} as EffectiveConfig,
          conflicts: [],
          health: [],
          loading,
          error,
          refetch: fetchConfigs,
          refresh: fetchConfigs,
          patchScope,
        };

  return (
    <ErrorBoundary>
      <ConfigContext.Provider value={contextValue}>
        <Shell />
      </ConfigContext.Provider>
    </ErrorBoundary>
  );
}
