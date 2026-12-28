import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TeamProfileView } from '@/components/TeamProfileView';

export const metadata: Metadata = {
  title: '3. Team Profile — F1 Analytics Hub',
};

export default function TeamProfileIndexPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
          <div className="bg-surface border border-border-subtle rounded-xl p-6 font-mono text-mono-sm text-text-secondary">
            Loading constructor profile...
          </div>
        </main>
      }
    >
      <TeamProfileView />
    </Suspense>
  );
}
