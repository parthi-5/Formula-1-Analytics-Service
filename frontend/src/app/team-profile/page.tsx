import type { Metadata } from 'next';
import { TeamProfileView } from '@/components/TeamProfileView';
import { isValidTeamId, TEAMS_DATA } from '@/data/teams';

interface TeamProfileIndexProps {
  searchParams: Promise<{ team?: string }>;
}

export async function generateMetadata({
  searchParams,
}: TeamProfileIndexProps): Promise<Metadata> {
  const { team } = await searchParams;
  const resolved = team && isValidTeamId(team) ? team : 'mercedes';
  return {
    title: `3. Team Profile — ${TEAMS_DATA[resolved].name}`,
  };
}

export default async function TeamProfileIndexPage({
  searchParams,
}: TeamProfileIndexProps) {
  const { team } = await searchParams;
  const resolvedTeamId = team && isValidTeamId(team) ? team : 'mercedes';
  return <TeamProfileView teamId={resolvedTeamId} />;
}
