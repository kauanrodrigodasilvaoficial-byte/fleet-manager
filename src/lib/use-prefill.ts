'use client';
import { useEffect, useState } from 'react';

/** Prefill entre telas via sessionStorage: a Facilidade grava, a tela lê 1x ao abrir. */
export function setPrefill(module: string, data: Record<string, string>): void {
  try {
    sessionStorage.setItem('fleet.prefill.' + module, JSON.stringify({ data, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function takePrefill(module: string): Record<string, string> | null {
  try {
    const raw = sessionStorage.getItem('fleet.prefill.' + module);
    if (!raw) return null;
    sessionStorage.removeItem('fleet.prefill.' + module);
    const parsed = JSON.parse(raw) as { data?: Record<string, string> };
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

/** Lê o prefill uma vez ao montar e avisa se algo foi aplicado. */
export function usePrefill(module: string, apply: (data: Record<string, string>) => void): boolean {
  const [applied, setApplied] = useState(false);
  useEffect(() => {
    const d = takePrefill(module);
    if (d && Object.keys(d).length) {
      apply(d);
      setApplied(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return applied;
}
