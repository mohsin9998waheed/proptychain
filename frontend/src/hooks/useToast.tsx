"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Toast = { id: number; title: string; body?: string; tone?: "ok" | "err" };

const ToastContext = createContext<{
  push: (title: string, body?: string, tone?: "ok" | "err") => void;
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const push = useCallback((title: string, body?: string, tone: "ok" | "err" = "ok") => {
    const id = Date.now();
    setItems((prev) => [...prev, { id, title, body, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[80] flex w-[min(92vw,360px)] flex-col gap-3">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-gold backdrop-blur ${
              t.tone === "err"
                ? "border-bad/40 bg-panel/95 text-cream"
                : "border-gold/30 bg-panel/95 text-cream"
            }`}
          >
            <p className="text-sm font-medium">{t.title}</p>
            {t.body ? <p className="mt-1 text-xs text-mute">{t.body}</p> : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
