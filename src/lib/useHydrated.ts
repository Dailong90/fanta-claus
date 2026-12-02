'use client';
import { useSyncExternalStore } from 'react';
const subscribe = () => () => {};
// Prevent interactions with SSR form controls before React can handle their events.
export function useHydrated() { return useSyncExternalStore(subscribe, () => true, () => false); }
