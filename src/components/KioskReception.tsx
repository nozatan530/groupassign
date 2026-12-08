import { useState, useEffect, useRef } from 'react';
import type { EventConfig, Participant } from '../types';
import { allocateNextGroup, getGroupColor, computeGroupSummaries, hardCapacity } from '../utils/allocation';
import { sound } from '../utils/audio';
import { ConfettiCanvas } from './ConfettiCanvas';
import { Volume2, VolumeX, Maximize2, Minimize2, RotateCcw, Users, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';

interface KioskReceptionProps {
  config: EventConfig;
  participants: Participant[];
  onCheckIn: (participant: Participant) => void;
  onUndoLast: () => void;
  onConfigChange: (newConfig: Partial<EventConfig>) => void;
  onSwitchToFloor: () => void;
}

export function KioskReception({
  config,
  participants,
  onCheckIn,
  onUndoLast,
  onConfigChange,
  onSwitchToFloor,
}: KioskReceptionProps) {
  const [isRolling, setIsRolling] = useState(false);
  const [displayNumber, setDisplayNumber] = useState<number | null>(null);
  const [activeTicket, setActiveTicket] = useState<Participant | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCapacityAlert, setShowCapacityAlert] = useState(false);

  const countdownTimerRef = useRef<number | null>(null);

  // Calculate current round stats
  const currentRoundParticipants = participants.filter((p) => p.round === config.currentRound);
  const overflow = Math.max(0, config.overflowPerGroup ?? 0);
  const capacityLabel = overflow > 0 ? `${config.maxPerGroup}名（＋予備${overflow}）` : `${config.maxPerGroup}名`;
  const regularSlotsThisRound = config.totalGroups * config.maxPerGroup;
  const totalSlotsThisRound = config.totalGroups * hardCapacity(config);
  const filledSlotsThisRound = currentRoundParticipants.length;
  const isUsingOverflow = filledSlotsThisRound >= regularSlotsThisRound && overflow > 0;
  const isRoundFull = filledSlotsThisRound >= totalSlotsThisRound;

  // Clear countdown when component unmounts or activeTicket changes
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  // Handle countdown for returning to ready state
  useEffect(() => {
    if (activeTicket) {
      setAutoNextCountdown(config.autoNextTimerSeconds);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

      countdownTimerRef.current = window.setInterval(() => {
        setAutoNextCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(countdownTimerRef.current!);
            handleResetToReady();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      setAutoNextCountdown(null);
    }
  }, [activeTicket, config.autoNextTimerSeconds]);

  const handleResetToReady = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setActiveTicket(null);
    setDisplayNumber(null);
    setIsRolling(false);
    setNameInput('');
  };

  // Perform the assignment tap
  const handleTapCheckIn = () => {
    if (isRolling || activeTicket) return;

    if (config.soundEnabled) sound.playClick();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate?.([30, 20, 40]);
      } catch {
        // ignore
      }
    }

    const allocation = allocateNextGroup(participants, config);

    if (!allocation) {
      setShowCapacityAlert(true);
      return;
    }

    setIsRolling(true);

    // Roulette animation: rapid cycling for 750ms
    const rollStart = Date.now();
    const rollInterval = setInterval(() => {
      const elapsed = Date.now() - rollStart;
      const randomGroup = Math.floor(Math.random() * config.totalGroups) + 1;
      setDisplayNumber(randomGroup);

      if (config.soundEnabled) {
        sound.playTick(500 + Math.random() * 300);
      }

      if (elapsed > 750) {
        clearInterval(rollInterval);
        finishAllocation(allocation);
      }
    }, 45);
  };

  const finishAllocation = (allocation: { groupNumber: number; seatIndex: number; round: number; isOverflow: boolean }) => {
    const checkInNumber = participants.length + 1;
    const newParticipant: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      checkInNumber,
      name: nameInput.trim() || undefined,
      groupNumber: allocation.groupNumber,
      seatIndex: allocation.seatIndex,
      round: allocation.round,
      checkedInAt: new Date().toISOString(),
    };

    setDisplayNumber(allocation.groupNumber);
    setIsRolling(false);
    setActiveTicket(newParticipant);
    setConfettiTrigger(Date.now());
    onCheckIn(newParticipant);

    if (config.soundEnabled) {
      sound.playRevealFanfare();
    }

    if (config.voiceSpeechEnabled) {
      sound.speak(`グループ${allocation.groupNumber}番へどうぞ`);
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate?.([60, 40, 80]);
      } catch {
        // ignore
      }
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const groupColor = activeTicket ? getGroupColor(activeTicket.groupNumber) : null;
  const groupSummaries = computeGroupSummaries(participants, config);

  return (
    <div className="relative flex flex-col min-h-[calc(100vh-4rem)] w-full items-center justify-between p-4 sm:p-6 md:p-8 max-w-5xl mx-auto">
      <ConfettiCanvas triggerKey={confettiTrigger} />

      {/* Top Status & Controls Bar */}
      <div className="w-full flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              {config.eventName}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                {totalSlotsThisRound < config.totalParticipants ? (
                  <span>第{config.currentRound}部 受付</span>
                ) : (
                  <span>入室受付</span>
                )}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-600 font-medium">
                定員 各{capacityLabel} (全{config.totalGroups}グループ)
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {participants.length > 0 && !activeTicket && !config.kioskLock && (
            <button
              onClick={onUndoLast}
              title="直前の受付を取り消す"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-rose-600 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">直前取消</span>
            </button>
          )}

          <button
            onClick={() => onConfigChange({ soundEnabled: !config.soundEnabled })}
            className={`p-2 rounded-lg border transition-colors ${
              config.soundEnabled
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-400'
            }`}
            title={config.soundEnabled ? '効果音: オン' : '効果音: オフ'}
            aria-label="効果音切り替え"
          >
            {config.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            title="全画面表示切替"
            aria-label="全画面表示切替"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Kiosk Center Area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full my-6">
        {/* State A: Ticket Result Reveal */}
        {activeTicket && groupColor ? (
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>受付完了 #{activeTicket.checkInNumber}</span>
              <span>·</span>
              <span>第{activeTicket.round}部</span>
            </div>

            {activeTicket.name && (
              <p className="text-base font-bold text-slate-800 mb-1">{activeTicket.name} 様</p>
            )}

            <h2 className="text-sm font-medium text-slate-500 mb-2">あなたの席グループ</h2>

            {/* Giant Number Display */}
            <div
              className={`my-4 py-8 rounded-2xl ${groupColor.bg} ${groupColor.border} border-2 flex flex-col items-center justify-center shadow-inner`}
            >
              <span className="text-xs font-bold tracking-widest text-slate-500 mb-1">GROUP NUMBER</span>
              <span
                className={`text-7xl sm:text-8xl font-black tracking-tight ${groupColor.text} tabular-nums`}
              >
                {activeTicket.groupNumber}
              </span>
              <span className="text-xl sm:text-2xl font-bold text-slate-800 mt-2">
                テーブル {activeTicket.groupNumber}
              </span>
            </div>

            {/* Seat & Guidance info */}
            <div className="grid grid-cols-2 gap-3 mb-6 text-left">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500 block">着席順 (定員{capacityLabel})</span>
                <span className="text-base font-bold text-slate-800 tabular-nums">
                  {activeTicket.seatIndex}人目の着席
                  {activeTicket.seatIndex > config.maxPerGroup && (
                    <span className="ml-1.5 text-xs font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 align-middle">予備席</span>
                  )}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500 block">現在のテーブル人数</span>
                <span className="text-base font-bold text-slate-800 tabular-nums">
                  {activeTicket.seatIndex} / {activeTicket.seatIndex > config.maxPerGroup ? hardCapacity(config) : config.maxPerGroup}名
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-6 bg-slate-100/70 p-3 rounded-xl border border-slate-200">
              案内表示に従って <strong className="text-slate-900">「テーブル {activeTicket.groupNumber}」</strong> へお進みください。
            </p>

            {/* Next Person Trigger and Countdown */}
            <div className="flex flex-col gap-2">
              <button
                onClick={handleResetToReady}
                className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-base shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
              >
                <span>次の方の受付へ</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              {autoNextCountdown !== null && (
                <span className="text-xs text-slate-500 tabular-nums">
                  {autoNextCountdown} 秒後に自動で次の受付画面へ戻ります
                </span>
              )}
            </div>
          </div>
        ) : isRolling ? (
          /* State B: Rolling Roulette Animation */
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-lg p-10 text-center flex flex-col items-center">
            <span className="text-sm font-semibold tracking-wider text-indigo-600 animate-pulse mb-3">
              割り振り中...
            </span>

            <div className="w-44 h-44 rounded-3xl bg-slate-900 text-white flex flex-col items-center justify-center shadow-2xl shadow-indigo-500/20 my-4 transform scale-105 transition-transform">
              <span className="text-xs text-slate-400 font-mono tracking-widest uppercase">GROUP</span>
              <span className="text-7xl font-black tabular-nums tracking-tight">
                {displayNumber ?? '?'}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-2">テーブル席を決定しています</p>
          </div>
        ) : isRoundFull ? (
          /* State C: Current Round Filled Up */
          <div className="w-full max-w-lg bg-white rounded-3xl border border-amber-200 shadow-lg p-8 text-center">
            <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-7 h-7" />
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              第{config.currentRound}部の全グループが満席です
            </h3>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              全{config.totalGroups}グループ各{capacityLabel}（計{totalSlotsThisRound}名）の席がすべて埋まりました。
              次の部を開始するか、グループ定員を拡張できます。
            </p>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  onConfigChange({ currentRound: config.currentRound + 1 });
                  handleResetToReady();
                }}
                className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-colors text-sm"
              >
                第{config.currentRound + 1}部の受付を開始する (新ラウンド)
              </button>

              <button
                onClick={() => {
                  onConfigChange({ overflowPerGroup: overflow + 1 });
                  handleResetToReady();
                }}
                className="w-full py-3.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium rounded-xl transition-colors text-sm"
              >
                予備席を各1席増やす (各{hardCapacity(config) + 1}名まで)
              </button>

              <button
                onClick={onSwitchToFloor}
                className="text-xs text-slate-500 hover:text-slate-800 underline mt-2"
              >
                現在の配分状況（フロアマップ）を確認
              </button>
            </div>
          </div>
        ) : (
          /* State D: Ready for Tap (Entrance Reception Screen) */
          <div className="w-full max-w-lg flex flex-col items-center text-center">
            <div className="mb-6">
              <span className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-700 text-xs font-semibold mb-3">
                入室受付中 · 順番にタップしてください
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                グループ・席番号の抽選
              </h1>
              <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
                画面のボタンをタップすると、1〜{config.totalGroups}番のグループが自動的に割り振られます
              </p>
            </div>

            {/* Optional Name Input */}
            <div className="w-full max-w-xs mb-6 text-left">
              <label htmlFor="guest-name" className="text-xs font-semibold text-slate-600 block mb-1.5">
                お名前 (任意・省略可能)
              </label>
              <input
                id="guest-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="例: 山田 太郎"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
              />
            </div>

            {/* Giant Inviting Tap Button */}
            <button
              onClick={handleTapCheckIn}
              className="group relative w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white shadow-2xl shadow-indigo-600/30 flex flex-col items-center justify-center p-6 transition-all duration-200 active:scale-95 hover:shadow-indigo-600/40 cursor-pointer select-none ring-8 ring-indigo-100 dark:ring-indigo-900/30"
              aria-label="タップして席番号を引く"
            >
              <div className="absolute inset-0 rounded-full border-2 border-white/20 animate-ping opacity-30" />
              
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Users className="w-8 h-8 text-white" />
              </div>

              <span className="text-xl sm:text-2xl font-black tracking-wide">
                ここをタップ
              </span>
              <span className="text-xs text-indigo-100 font-medium mt-1">
                席番号を決定する
              </span>
            </button>

            {/* Quick Helper Note */}
            <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>各グループ {capacityLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>1〜{config.totalGroups}番へ均等配分</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Live Progress Strip */}
      <div className="w-full bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 font-medium">現在の入室者数</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900 tabular-nums">
                {participants.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                / {config.totalParticipants}名
              </span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block" />

          <div className="flex flex-col">
            <span className="text-xs text-slate-500 font-medium">第{config.currentRound}部 着席状況</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-indigo-600 tabular-nums">
                {filledSlotsThisRound}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                / {regularSlotsThisRound}席{overflow > 0 && ` ＋予備${config.totalGroups * overflow}席`}
              </span>
            </div>
          </div>
        </div>

        {/* Mini progress bar and quick floor link */}
        <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
          <div className="flex flex-col items-end">
            <span className={`text-xs mb-1 ${isUsingOverflow ? 'text-amber-700 font-semibold' : 'text-slate-500'}`}>
              {isUsingOverflow
                ? `予備席を使用中: ${filledSlotsThisRound - regularSlotsThisRound} / ${config.totalGroups * overflow}席`
                : `${config.maxPerGroup}名に達した卓: ${groupSummaries.filter((g) => g.isRegularFull).length} / ${config.totalGroups}卓`}
            </span>
            <div className="w-36 sm:w-44 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (filledSlotsThisRound / Math.max(1, regularSlotsThisRound)) * 100)}%`,
                }}
              />
            </div>
          </div>

          <button
            onClick={onSwitchToFloor}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
          >
            卓状況一覧
          </button>
        </div>
      </div>

      {/* Capacity Alert Modal */}
      {showCapacityAlert && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">グループが満席です</h3>
            <p className="text-sm text-slate-600 mb-6">
              現在のラウンド（1〜{config.totalGroups}グループ × 各{capacityLabel} = 計{totalSlotsThisRound}名）はすべて満席となりました。
              次期ラウンドに移行するか、定員を拡張してください。
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  onConfigChange({ currentRound: config.currentRound + 1 });
                  setShowCapacityAlert(false);
                }}
                className="w-full py-2.5 bg-indigo-600 text-white font-semibold text-sm rounded-xl hover:bg-indigo-700 transition-colors"
              >
                第{config.currentRound + 1}部を開始する
              </button>
              <button
                onClick={() => {
                  onConfigChange({ overflowPerGroup: overflow + 1 });
                  setShowCapacityAlert(false);
                }}
                className="w-full py-2.5 bg-slate-100 text-slate-800 font-semibold text-sm rounded-xl hover:bg-slate-200 transition-colors"
              >
                予備席を各1席増やす (各{hardCapacity(config) + 1}名まで)
              </button>
              <button
                onClick={() => setShowCapacityAlert(false)}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-800"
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
