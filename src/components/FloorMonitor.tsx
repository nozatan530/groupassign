import { useState } from 'react';
import { EventConfig, Participant, GroupSummary } from '../types';
import { computeGroupSummaries, getGroupColor } from '../utils/allocation';
import { Users, User, ArrowRightLeft, Clock, CheckCircle, ChevronRight, X } from 'lucide-react';

interface FloorMonitorProps {
  config: EventConfig;
  participants: Participant[];
  onMoveParticipant: (participantId: string, targetGroup: number) => void;
  onConfigChange: (newConfig: Partial<EventConfig>) => void;
  onOpenKiosk: () => void;
}

export function FloorMonitor({
  config,
  participants,
  onMoveParticipant,
  onConfigChange,
  onOpenKiosk,
}: FloorMonitorProps) {
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [selectedRound, setSelectedRound] = useState<number>(config.currentRound);
  const [movingParticipantId, setMovingParticipantId] = useState<string | null>(null);

  // Group summaries for selected round
  const summaries = computeGroupSummaries(participants, config, selectedRound);

  // Available rounds in dataset
  const availableRounds = Array.from(
    new Set([1, config.currentRound, ...participants.map((p) => p.round)])
  ).sort((a, b) => a - b);

  const activeGroupSummary = selectedGroup
    ? summaries.find((s) => s.groupNumber === selectedGroup)
    : null;

  const totalSeats = config.totalGroups * config.maxPerGroup;
  const overflow = Math.max(0, config.overflowPerGroup ?? 0);
  const reserveSeats = config.totalGroups * overflow;
  const occupiedSeats = summaries.reduce((acc, g) => acc + g.members.length, 0);
  const fullGroupsCount = summaries.filter((g) => g.isFull).length;

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-8 space-y-6">
      {/* Top Header & Summary Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              フロア・席配分モニター
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md">
              1〜{config.totalGroups}番グループ
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            各グループ定員 {config.maxPerGroup} 名{overflow > 0 && `（＋予備${overflow}）`} · 全体の着席状況をリアルタイムに把握できます
          </p>
        </div>

        {/* Round Switcher & Quick Kiosk CTA */}
        <div className="flex flex-wrap items-center gap-3">
          {availableRounds.length > 1 && (
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
              {availableRounds.map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRound(r)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    selectedRound === r
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  第{r}部
                </button>
              ))}
            </div>
          )}

          <button
            onClick={onOpenKiosk}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-2"
          >
            <span>受付画面を開く</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block mb-1">現在の着席数 (第{selectedRound}部)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 tabular-nums">{occupiedSeats}</span>
            <span className="text-xs text-slate-500 tabular-nums">
              / {totalSeats}席{reserveSeats > 0 && ` ＋予備${reserveSeats}`}
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block mb-1">
            {reserveSeats > 0 ? '予備席まで満席の卓' : '満席グループ'}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 tabular-nums">{fullGroupsCount}</span>
            <span className="text-xs text-slate-500 tabular-nums">/ {config.totalGroups}卓</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block mb-1">空き枠数</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-700 tabular-nums">
              {Math.max(0, totalSeats + reserveSeats - occupiedSeats)}
            </span>
            <span className="text-xs text-slate-500">
              席の空きあり{reserveSeats > 0 && `（うち予備 ${Math.max(0, Math.min(reserveSeats, totalSeats + reserveSeats - occupiedSeats))}）`}
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block mb-1">累計入室者数</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 tabular-nums">
              {participants.length}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">/ {config.totalParticipants}名</span>
          </div>
        </div>
      </div>

      {/* 14 Groups Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        {summaries.map((group) => {
          const color = getGroupColor(group.groupNumber);
          const percent = (group.members.length / group.regularCapacity) * 100;

          return (
            <div
              key={group.groupNumber}
              onClick={() => setSelectedGroup(group.groupNumber)}
              className={`group relative bg-white rounded-2xl border ${
                group.isRegularFull
                  ? 'border-emerald-300 ring-2 ring-emerald-500/10'
                  : 'border-slate-200 hover:border-indigo-300'
              } p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between min-h-[170px]`}
            >
              {/* Card Top: Group Number & Status */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-lg ${color.bg} ${color.text} font-black text-sm flex items-center justify-center border ${color.border} tabular-nums`}
                    >
                      {group.groupNumber}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      テーブル {group.groupNumber}
                    </span>
                  </div>

                  {group.isFull ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      満席
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {group.members.length}/{group.regularCapacity}名
                    </span>
                  )}
                </div>

                {/* Seat Slots (1, 2, 3) */}
                <div className="space-y-1.5 my-3">
                  {Array.from({ length: group.maxCapacity }).map((_, idx) => {
                    const member = group.members[idx];
                    const isReserve = idx >= group.regularCapacity;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${
                          member
                            ? `${color.bg} ${color.text} font-medium`
                            : isReserve
                            ? 'bg-amber-50/60 text-amber-500 border border-dashed border-amber-200'
                            : 'bg-slate-50 text-slate-400 border border-dashed border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <User className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate">
                            {member ? member.name || `参加者 #${member.checkInNumber}` : isReserve ? '予備席' : '空席'}
                          </span>
                        </div>
                        {member && (
                          <span className="text-[10px] font-mono opacity-80 shrink-0">
                            #{member.checkInNumber}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all ${
                    group.isRegularFull ? 'bg-emerald-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${Math.min(100, percent)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Group Detail Drawer / Modal */}
      {activeGroupSummary && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span
                  className={`w-10 h-10 rounded-xl ${getGroupColor(activeGroupSummary.groupNumber).bg} ${
                    getGroupColor(activeGroupSummary.groupNumber).text
                  } font-black text-lg flex items-center justify-center border`}
                >
                  {activeGroupSummary.groupNumber}
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    テーブル {activeGroupSummary.groupNumber} の詳細
                  </h3>
                  <span className="text-xs text-slate-500">
                    着席者: {activeGroupSummary.members.length} / {activeGroupSummary.regularCapacity} 名
                    {activeGroupSummary.maxCapacity > activeGroupSummary.regularCapacity &&
                      `（予備席まで ${activeGroupSummary.maxCapacity} 名）`}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedGroup(null);
                  setMovingParticipantId(null);
                }}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Member List */}
            <div className="py-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                現在のメンバー
              </h4>

              {activeGroupSummary.members.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center bg-slate-50 rounded-xl">
                  まだ着席者はいません
                </p>
              ) : (
                <div className="space-y-2">
                  {activeGroupSummary.members.map((member) => (
                    <div
                      key={member.id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                          #{member.checkInNumber}
                        </div>
                        <div className="truncate">
                          <span className="text-sm font-bold text-slate-900 block truncate">
                            {member.name || `参加者 #${member.checkInNumber}`}
                          </span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(member.checkedInAt).toLocaleTimeString('ja-JP', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            受付
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setMovingParticipantId(member.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors flex items-center gap-1"
                          title="他のテーブルへ移動"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>移動</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Move Participant Target Selection */}
              {movingParticipantId && (
                <div className="mt-4 p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl">
                  <h5 className="text-xs font-bold text-indigo-900 mb-2">
                    移動先のグループ番号を選択してください:
                  </h5>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: config.totalGroups }).map((_, i) => {
                      const targetGroup = i + 1;
                      const targetSummary = summaries.find((s) => s.groupNumber === targetGroup);
                      const isFull = targetSummary?.isFull;
                      const isSame = targetGroup === activeGroupSummary.groupNumber;

                      return (
                        <button
                          key={targetGroup}
                          disabled={isSame || isFull}
                          onClick={() => {
                            onMoveParticipant(movingParticipantId, targetGroup);
                            setMovingParticipantId(null);
                          }}
                          className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                            isSame
                              ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
                              : isFull
                              ? 'bg-rose-50 text-rose-400 border-rose-200 cursor-not-allowed opacity-50'
                              : 'bg-white hover:bg-indigo-600 hover:text-white border-slate-200 text-slate-800'
                          }`}
                        >
                          {targetGroup}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setMovingParticipantId(null)}
                    className="text-[11px] text-slate-500 underline mt-2 block"
                  >
                    キャンセル
                  </button>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => {
                  setSelectedGroup(null);
                  setMovingParticipantId(null);
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
