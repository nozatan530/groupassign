export interface Participant {
  id: string; // e.g. "p-1"
  checkInNumber: number; // 1 to 70 (or beyond)
  name?: string;
  groupNumber: number; // 1 to 14
  seatIndex: number; // 1-based order within the table (maxPerGroup+1 以降は予備席)
  round: number; // 1 or 2 (for multi-round / 2-session events)
  checkedInAt: string; // ISO string
  notes?: string;
}

export type AllocationStrategy = 'balanced_random' | 'pure_random' | 'sequential';

export interface EventConfig {
  eventName: string;
  totalParticipants: number; // default: 70
  totalGroups: number; // default: 14 (1 to 14)
  maxPerGroup: number; // 通常の定員 default: 5
  overflowPerGroup: number; // 予備席の数 default: 1（全卓が通常の定員で埋まってから使う）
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
  regularCapacity: number; // 通常の定員
  maxCapacity: number; // 予備席を含めた上限
  isRegularFull: boolean; // 通常の定員まで埋まった
  isFull: boolean; // 予備席まで埋まった
}
