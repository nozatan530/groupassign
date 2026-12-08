export interface Participant {
  id: string; // e.g. "p-1"
  checkInNumber: number; // 1 to 70 (or beyond)
  name?: string;
  groupNumber: number; // 1 to 14
  seatIndex: number; // 1st, 2nd, or 3rd in that group (1-based)
  round: number; // 1 or 2 (for multi-round / 2-session events)
  checkedInAt: string; // ISO string
  notes?: string;
}

export type AllocationStrategy = 'balanced_random' | 'pure_random' | 'sequential';

export interface EventConfig {
  eventName: string;
  totalParticipants: number; // default: 70
  totalGroups: number; // default: 14 (1 to 14)
  maxPerGroup: number; // default: 3
  strategy: AllocationStrategy;
  autoNextTimerSeconds: number; // default: 5
  soundEnabled: boolean;
  voiceSpeechEnabled: boolean;
  kioskLock: boolean; // hide admin controls on kiosk
  currentRound: number; // default: 1
}

export interface GroupSummary {
  groupNumber: number;
  label: string;
  color: string;
  members: Participant[];
  maxCapacity: number;
  isFull: boolean;
}
