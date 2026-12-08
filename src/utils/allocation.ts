import { EventConfig, Participant, GroupSummary, AllocationStrategy } from '../types';

export const GROUP_COLORS: { [key: number]: { bg: string; text: string; border: string; accent: string; badge: string } } = {
  1: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', accent: '#f43f5e', badge: 'bg-rose-100 text-rose-800' },
  2: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', accent: '#f97316', badge: 'bg-orange-100 text-orange-800' },
  3: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', accent: '#d97706', badge: 'bg-amber-100 text-amber-800' },
  4: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', accent: '#10b981', badge: 'bg-emerald-100 text-emerald-800' },
  5: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', accent: '#14b8a6', badge: 'bg-teal-100 text-teal-800' },
  6: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', accent: '#06b6d4', badge: 'bg-cyan-100 text-cyan-800' },
  7: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', accent: '#0284c7', badge: 'bg-sky-100 text-sky-800' },
  8: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', accent: '#2563eb', badge: 'bg-blue-100 text-blue-800' },
  9: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', accent: '#4f46e5', badge: 'bg-indigo-100 text-indigo-800' },
  10: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', accent: '#7c3aed', badge: 'bg-violet-100 text-violet-800' },
  11: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', accent: '#9333ea', badge: 'bg-purple-100 text-purple-800' },
  12: { bg: 'bg-fuchsia-50', text: 'text-fuchsia-700', border: 'border-fuchsia-200', accent: '#c026d3', badge: 'bg-fuchsia-100 text-fuchsia-800' },
  13: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200', accent: '#db2777', badge: 'bg-pink-100 text-pink-800' },
  14: { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-300', accent: '#475569', badge: 'bg-slate-200 text-slate-800' },
};

export function getGroupColor(groupNum: number) {
  return GROUP_COLORS[((groupNum - 1) % 14) + 1] || GROUP_COLORS[14];
}

/**
 * Calculates current status for each group (1 to totalGroups)
 */
export function computeGroupSummaries(
  participants: Participant[],
  config: EventConfig,
  filterRound?: number
): GroupSummary[] {
  const roundToFilter = filterRound ?? config.currentRound;
  const roundParticipants = participants.filter((p) => p.round === roundToFilter);

  const summaries: GroupSummary[] = [];

  for (let i = 1; i <= config.totalGroups; i++) {
    const members = roundParticipants.filter((p) => p.groupNumber === i);
    const colorStyle = getGroupColor(i);

    summaries.push({
      groupNumber: i,
      label: `グループ ${i}`,
      color: colorStyle.accent,
      members,
      maxCapacity: config.maxPerGroup,
      isFull: members.length >= config.maxPerGroup,
    });
  }

  return summaries;
}

/**
 * Assigns a group for the incoming participant.
 * Guaranteed to respect maxPerGroup (3 people max per group).
 */
export function allocateNextGroup(
  participants: Participant[],
  config: EventConfig
): { groupNumber: number; seatIndex: number; round: number } | null {
  const currentRound = config.currentRound;
  const roundParticipants = participants.filter((p) => p.round === currentRound);

  // Group counts for current round
  const groupCounts = new Map<number, number>();
  for (let i = 1; i <= config.totalGroups; i++) {
    groupCounts.set(i, 0);
  }
  for (const p of roundParticipants) {
    const cur = groupCounts.get(p.groupNumber) || 0;
    groupCounts.set(p.groupNumber, cur + 1);
  }

  // Find all groups that still have space (< maxPerGroup)
  const availableGroups: number[] = [];
  for (let i = 1; i <= config.totalGroups; i++) {
    const count = groupCounts.get(i) || 0;
    if (count < config.maxPerGroup) {
      availableGroups.push(i);
    }
  }

  // If no available groups in this round:
  if (availableGroups.length === 0) {
    return null; // Signals round is full!
  }

  let selectedGroup: number;

  if (config.strategy === 'sequential') {
    // Fill in order 1, 2, 3...
    selectedGroup = availableGroups[0];
  } else if (config.strategy === 'pure_random') {
    // Any group that has room, chosen uniformly at random
    const randomIndex = Math.floor(Math.random() * availableGroups.length);
    selectedGroup = availableGroups[randomIndex];
  } else {
    // 'balanced_random' (Default & Recommended)
    // Find the minimum occupancy among available groups
    let minOccupancy = config.maxPerGroup;
    for (const g of availableGroups) {
      const count = groupCounts.get(g) || 0;
      if (count < minOccupancy) {
        minOccupancy = count;
      }
    }
    // Filter groups that have this lowest occupancy
    const candidates = availableGroups.filter((g) => (groupCounts.get(g) || 0) === minOccupancy);
    // Pick randomly among candidates
    const randomIndex = Math.floor(Math.random() * candidates.length);
    selectedGroup = candidates[randomIndex];
  }

  const currentCount = groupCounts.get(selectedGroup) || 0;
  const seatIndex = currentCount + 1; // 1st, 2nd, or 3rd seat

  return {
    groupNumber: selectedGroup,
    seatIndex,
    round: currentRound,
  };
}
