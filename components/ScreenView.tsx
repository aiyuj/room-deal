'use client';
import { useEffect } from 'react';
import { trackScreen } from '@/lib/analytics';

export function ScreenView({ logName, params }: { logName: string; params?: Record<string, string | number | boolean | null | undefined> }) {
  useEffect(() => {
    trackScreen(logName, params);
  }, [logName]);
  return null;
}
