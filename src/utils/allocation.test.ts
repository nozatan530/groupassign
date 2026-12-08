// node --test で動かす（Node 22.18+ / 24 は TypeScript の型をそのまま外して読める）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocateNextGroup, hardCapacity } from './allocation.ts';
import type { EventConfig, Participant } from '../types/index.ts';

const config: EventConfig = {
  eventName: 'test',
  totalParticipants: 70,
  totalGroups: 14,
  maxPerGroup: 5,
  overflowPerGroup: 1,
  strategy: 'balanced_random',
  autoNextTimerSeconds: 6,
  soundEnabled: false,
  voiceSpeechEnabled: false,
  kioskLock: false,
  currentRound: 1,
};

function checkIn(n: number, cfg: EventConfig = config, random: () => number = Math.random) {
  const ps: Participant[] = [];
  const snapshots: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = allocateNextGroup(ps, cfg, random);
    if (!a) break;
    ps.push({
      id: `t-${i}`,
      checkInNumber: i + 1,
      groupNumber: a.groupNumber,
      seatIndex: a.seatIndex,
      round: a.round,
      checkedInAt: '',
    });
    snapshots.push(counts(ps, cfg));
  }
  return { ps, snapshots };
}

function counts(ps: Participant[], cfg: EventConfig) {
  const c = Array(cfg.totalGroups).fill(0);
  for (const p of ps) c[p.groupNumber - 1]++;
  return c;
}

test('予備席を含めた上限は 5+1=6', () => {
  assert.equal(hardCapacity(config), 6);
});

test('どの時点でも卓どうしの差は1以内（84人目まで、乱数を変えて200回）', () => {
  for (let trial = 0; trial < 200; trial++) {
    const { snapshots } = checkIn(84);
    assert.equal(snapshots.length, 84);
    snapshots.forEach((c, i) => {
      const diff = Math.max(...c) - Math.min(...c);
      assert.ok(diff <= 1, `${i + 1}人目のあと 差${diff}: ${c.join(',')}`);
    });
  }
});

test('70人目で全卓5名、6人目の席はまだ使わない', () => {
  const { ps, snapshots } = checkIn(70);
  assert.deepEqual(snapshots[69], Array(14).fill(5));
  assert.ok(ps.every((p) => p.seatIndex <= 5));
});

test('71人目からは自動で予備席（6人目）に入る', () => {
  const { ps } = checkIn(70);
  const a = allocateNextGroup(ps, config);
  assert.ok(a);
  assert.equal(a.seatIndex, 6);
  assert.equal(a.isOverflow, true);
});

test('84人で全卓6名、85人目は null（満席）', () => {
  const { ps, snapshots } = checkIn(84);
  assert.deepEqual(snapshots[83], Array(14).fill(6));
  assert.equal(allocateNextGroup(ps, config), null);
});

test('同じ卓に割り当てが集中しない（いちばん少ない卓から選ぶ）', () => {
  // 乱数がいつも 0 でも、1巡目は14卓に1人ずつ入る
  const { snapshots } = checkIn(14, config, () => 0);
  assert.deepEqual(snapshots[13], Array(14).fill(1));
});

test('完全ランダム・番号順でも、全卓が5名になるまで予備席は使わない', () => {
  for (const strategy of ['pure_random', 'sequential'] as const) {
    const cfg = { ...config, strategy };
    const { ps } = checkIn(70, cfg);
    assert.ok(ps.every((p) => p.seatIndex <= 5), strategy);
    const a = allocateNextGroup(ps, cfg);
    assert.equal(a?.seatIndex, 6, strategy);
  }
});

test('予備席0なら70人で満席', () => {
  const cfg = { ...config, overflowPerGroup: 0 };
  const { ps } = checkIn(80, cfg);
  assert.equal(ps.length, 70);
});
