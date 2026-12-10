'use client';

import { Activity, useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Reuse the two server-rendered views already authorized for this profile.
// Direct URL requests still use the protected rules page.
export default function ProfileRulesView({ children, rules }: { children: ReactNode; rules: ReactNode }) {
  const pathname = usePathname();
  const showingRules = pathname === '/profilo/regole';
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(pathname);
  const profileScroll = useRef(0);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const target = showingRules
      ? root.current?.querySelector<HTMLElement>('[data-rules-view] h1')
      : root.current?.querySelector<HTMLElement>('a[href="/profilo/regole"]');
    target?.focus({ preventScroll: true });
    window.scrollTo({ top: showingRules ? 0 : profileScroll.current, behavior: 'instant' });
  }, [pathname, showingRules]);

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.search || url.hash) return;
    if ((!showingRules && url.pathname !== '/profilo/regole') || (showingRules && url.pathname !== '/profilo')) return;
    event.preventDefault();
    if (!showingRules) profileScroll.current = window.scrollY;
    window.history.pushState(null, '', url.pathname);
  }

  return <div ref={root} onClickCapture={navigate}>
    <Activity mode={showingRules ? 'hidden' : 'visible'}>{children}</Activity>
    {showingRules && <div data-rules-view="">{rules}</div>}
  </div>;
}
