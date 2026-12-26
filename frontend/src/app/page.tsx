import type { Metadata } from 'next';
import { RegulationExplorer } from '@/components/RegulationExplorer';

export const metadata: Metadata = {
  title: '1. Overview — F1 Analytics Hub',
};

export default function OverviewPage() {
  return <RegulationExplorer />;
}
