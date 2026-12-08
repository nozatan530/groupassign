import type { EventConfig, Participant, GroupSummary } from '../types';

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

/** 予備席を含めた1卓の上限 */
export function hardCapacity(config: EventConfig): number {
  return config.maxPerGroup + Math.max(0, config.overflowPerGroup ?? 0);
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
  const cap = hardCapacity(config);

  const summaries: GroupSummary[] = [];

  for (let i = 1; i <= config.totalGroups; i++) {
    const members = roundParticipants.filter((p) => p.groupNumber === i);
    const colorStyle = getGroupColor(i);

    summaries.push({
      groupNumber: i,
      label: `グループ ${i}`,
      color: colorStyle.accent,
      members,
      regularCapacity: config.maxPerGroup,
      maxCapacity: cap,
      isRegularFull: members.length >= config.maxPerGroup,
      isFull: members.length >= cap,
    });
  }

  return summaries;
}

/**
 * Assigns a group for the incoming participant.
 *
 * - まず全卓を通常の定員（maxPerGroup）まで埋める。
 * - 全卓が通常の定員で埋まったら、予備席（overflowPerGroup）を使う。
 * - balanced_random は、いちばん人数の少ない卓の中からランダムに選ぶので、
 *   どの時点でも卓どうしの人数の差は1以内になる。
 * - 予備席まで全部埋まったら null を返す。
 */
export function allocateNextGroup(
  participants: Participant[],
  config: EventConfig,
  random: () => number = Math.random
): { groupNumber: number; seatIndex: number; round: number; isOverflow: boolean } | null {
  const currentRound = config.currentRound;
  const roundParticipants = participants.filter((p) => p.round === currentRound);

  const groupCounts = new Map<number, number>();
  for (let i = 1; i <= config.totalGroups; i++) {
    groupCounts.set(i, 0);
  }
  for (const p of roundParticipants) {
    if (!groupCounts.has(p.groupNumber)) continue; // 卓数を減らしたあとの古い記録は数えない
    groupCounts.set(p.groupNumber, (groupCounts.get(p.groupNumber) || 0) + 1);
  }

  const groups = Array.from(groupCounts.keys());
  const countOf = (g: number) => groupCounts.get(g) || 0;

  // 通常の定員に空きがある卓があれば、そこだけを候補にする。なければ予備席まで広げる。
  const hasRegularSpace = groups.some((g) => countOf(g) < config.maxPerGroup);
  const tierCap = hasRegularSpace ? config.maxPerGroup : hardCapacity(config);
  const availableGroups = groups.filter((g) => countOf(g) < tierCap);

  if (availableGroups.length === 0) {
    return null; // 予備席まで満席
  }

  let selectedGroup: number;

  if (config.strategy === 'sequential') {
    selectedGroup = availableGroups[0];
  } else if (config.strategy === 'pure_random') {
    selectedGroup = availableGroups[Math.floor(random() * availableGroups.length)];
  } else {
    // 'balanced_random' (Default & Recommended)
    const minOccupancy = Math.min(...availableGroups.map(countOf));
    const candidates = availableGroups.filter((g) => countOf(g) === minOccupancy);
    selectedGroup = candidates[Math.floor(random() * candidates.length)];
  }

  const seatIndex = countOf(selectedGroup) + 1;

  return {
    groupNumber: selectedGroup,
    seatIndex,
    round: currentRound,
    isOverflow: seatIndex > config.maxPerGroup,
  };
}
