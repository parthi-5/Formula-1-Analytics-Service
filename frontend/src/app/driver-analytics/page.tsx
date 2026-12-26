import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DriverAnalyticsView } from '@/components/DriverAnalyticsView';

export const metadata: Metadata = {
  title: '4. Driver Analytics — F1 Analytics Hub',
};

export default function DriverAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
          <div className="bg-surface border border-border-subtle rounded-xl p-6 font-mono text-mono-sm text-text-secondary">
            Loading driver weekend telemetry...
          </div>
        </main>
      }
    >
      <DriverAnalyticsView />
    </Suspense>
  );
}
