'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isAnalyticsEnabled, trackPageView } from '../../lib/analytics';

export function AnalyticsPageView() {
  const pathname = usePathname();

  useEffect(() => {
    if (!isAnalyticsEnabled()) return;
    // Never transmit query strings or URL fragments (auth tokens, emails, phones).
    trackPageView(pathname || '/');
  }, [pathname]);

  return null;
}
