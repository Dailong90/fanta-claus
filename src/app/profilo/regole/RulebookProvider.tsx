'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { parsePublicRulebook, type PublicRulebook } from '@/lib/public-rulebook';

const RulebookContext = createContext<{ data: PublicRulebook | null; error: boolean }>({ data: null, error: false });

export function RulebookProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PublicRulebook | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/rulebook', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Regolamento non disponibile');
        setData(parsePublicRulebook(await response.json()));
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return <RulebookContext.Provider value={{ data, error }}>{children}</RulebookContext.Provider>;
}

export function useRulebook() { return useContext(RulebookContext); }
