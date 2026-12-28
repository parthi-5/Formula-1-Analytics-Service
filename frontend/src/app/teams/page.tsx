import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TeamsDirectory } from '@/components/TeamsDirectory';

export const metadata: Metadata = {
  title: '2. Teams — Constructors Directory',
};

export default function TeamsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
          <div className="bg-surface border border-border-subtle rounded-xl p-6 font-mono text-mono-sm text-text-secondary">
            Loading constructors directory...
          </div>
        </main>
      }
    >
      <TeamsDirectory />
    </Suspense>
  );
}
