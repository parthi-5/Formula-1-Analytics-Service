import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TeamProfileView } from '@/components/TeamProfileView';
import { isValidTeamId, TEAMS_DATA, TEAMS_LIST } from '@/data/teams';

interface TeamProfilePageProps {
  params: Promise<{ teamId: string }>;
}

export function generateStaticParams() {
  return TEAMS_LIST.map((team) => ({
    teamId: team.id,
  }));
}

export async function generateMetadata({
  params,
}: TeamProfilePageProps): Promise<Metadata> {
  const { teamId } = await params;
  if (!isValidTeamId(teamId)) {
    return { title: '3. Team Profile — F1 Analytics Hub' };
  }
  return {
    title: `3. Team Profile — ${TEAMS_DATA[teamId].name}`,
  };
}

export default async function TeamProfileDynamicPage({
  params,
}: TeamProfilePageProps) {
  const { teamId } = await params;
  if (!isValidTeamId(teamId)) {
    notFound();
  }
  return <TeamProfileView teamId={teamId} />;
}
