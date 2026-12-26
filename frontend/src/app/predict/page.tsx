import type { Metadata } from 'next';
import { RacePodiumPredictor } from '@/components/RacePodiumPredictor';

export const metadata: Metadata = {
  title: '5. Predict — Race Podium Predictor',
};

export default function PredictPage() {
  return <RacePodiumPredictor />;
}
