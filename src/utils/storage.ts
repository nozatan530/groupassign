import type { EventConfig, Participant } from '../types';

const STORAGE_KEY_PARTICIPANTS = 'groupassign_participants_v2';
const STORAGE_KEY_CONFIG = 'groupassign_config_v2';

export const DEFAULT_CONFIG: EventConfig = {
  eventName: '参加者受付・グループ配分',
  totalParticipants: 70,
  totalGroups: 14,
  maxPerGroup: 5,
  overflowPerGroup: 1,
  strategy: 'balanced_random',
  autoNextTimerSeconds: 6,
  soundEnabled: true,
  voiceSpeechEnabled: false,
  kioskLock: false,
  currentRound: 1,
};

export function loadStoredConfig(): EventConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // fallback
  }
  return DEFAULT_CONFIG;
}

export function saveStoredConfig(config: EventConfig) {
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadStoredParticipants(): Participant[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PARTICIPANTS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // fallback
  }
  return [];
}

export function saveStoredParticipants(participants: Participant[]) {
  try {
    localStorage.setItem(STORAGE_KEY_PARTICIPANTS, JSON.stringify(participants));
  } catch {
    // ignore
  }
}

export function exportParticipantsToCSV(participants: Participant[], totalGroups: number): void {
  const headers = ['受付番号', 'グループ番号', '席番(着席順)', 'ラウンド/部', '受付時刻', 'お名前', '備考'];
  const rows = participants.map((p) => [
    p.checkInNumber,
    `グループ ${p.groupNumber}`,
    `${p.seatIndex}人目`,
    `第${p.round}部`,
    new Date(p.checkedInAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    p.name || '',
    p.notes || '',
  ]);

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Japanese Excel compatibility
    [headers.join(','), ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `group_assignments_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
