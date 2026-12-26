import type { Metadata } from 'next';
import { TeamsDirectory } from '@/components/TeamsDirectory';

export const metadata: Metadata = {
  title: '2. Teams — Constructors Directory',
};

export default function TeamsPage() {
  return <TeamsDirectory />;
}
