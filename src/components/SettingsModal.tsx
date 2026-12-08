import { useState } from 'react';
import type { EventConfig, Participant } from '../types';
import { allocateNextGroup } from '../utils/allocation';
import { Settings, Play, RefreshCw, X, Volume2, Mic, Sliders, Check } from 'lucide-react';

interface SettingsModalProps {
  config: EventConfig;
  participants: Participant[];
  isOpen: boolean;
  onClose: () => void;
  onSaveConfig: (newConfig: EventConfig) => void;
  onAddParticipantsBulk: (newParticipants: Participant[]) => void;
  onClearAll: () => void;
}

export function SettingsModal({
  config,
  participants,
  isOpen,
  onClose,
  onSaveConfig,
  onAddParticipantsBulk,
  onClearAll,
}: SettingsModalProps) {
  const [form, setForm] = useState<EventConfig>({ ...config });
  const [testSimulating, setTestSimulating] = useState(false);

  if (!isOpen) return null;

  // Run bulk test simulation
  const handleSimulate = (count: number) => {
    setTestSimulating(true);
    setTimeout(() => {
      let currentParticipants = [...participants];
      let currentCfg = { ...form };
      const generated: Participant[] = [];

      for (let i = 0; i < count; i++) {
        // If current round is full, auto-increment round
        let allocation = allocateNextGroup(currentParticipants, currentCfg);
        if (!allocation) {
          currentCfg = { ...currentCfg, currentRound: currentCfg.currentRound + 1 };
          allocation = allocateNextGroup(currentParticipants, currentCfg);
        }

        if (allocation) {
          const p: Participant = {
            id: `sim-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
            checkInNumber: currentParticipants.length + 1,
            name: `テスト参加者 ${currentParticipants.length + 1}`,
            groupNumber: allocation.groupNumber,
            seatIndex: allocation.seatIndex,
            round: allocation.round,
            checkedInAt: new Date(Date.now() - (count - i) * 12000).toISOString(),
          };
          currentParticipants.push(p);
          generated.push(p);
        }
      }

      onAddParticipantsBulk(generated);
      onSaveConfig(currentCfg);
      setTestSimulating(false);
    }, 150);
  };

  const handleApplyPreset = (preset: 'five_plus_reserve' | 'five_only') => {
    setForm((prev) => ({
      ...prev,
      totalParticipants: 70,
      totalGroups: 14,
      maxPerGroup: 5,
      overflowPerGroup: preset === 'five_plus_reserve' ? 1 : 0,
    }));
  };

  const isPresetReserve = form.totalGroups === 14 && form.maxPerGroup === 5 && form.overflowPerGroup === 1;
  const isPresetFiveOnly = form.totalGroups === 14 && form.maxPerGroup === 5 && form.overflowPerGroup === 0;

  const handleSave = () => {
    onSaveConfig(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">受付・割り振り設定</h2>
              <p className="text-xs text-slate-500">グループ数・定員・動作ルールのカスタマイズ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 text-xs text-slate-700">
          {/* Quick Presets */}
          <div>
            <label className="font-bold text-slate-900 block mb-2">おすすめ構成プリセット</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleApplyPreset('five_plus_reserve')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isPresetReserve
                    ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900">5名（＋予備1）</span>
                  {isPresetReserve && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  14グループ × 各5名 = 70席。<br />
                  71人目からは自動で6人目の予備席へ（最大84名）。
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset('five_only')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isPresetFiveOnly
                    ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900">5名・予備なし</span>
                  {isPresetFiveOnly && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  14グループ × 各5名 = ちょうど70席。<br />
                  70名で受付を止めます。
                </p>
              </button>
            </div>
          </div>

          {/* Detailed Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">参加者予定数</label>
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={form.totalParticipants}
                  onChange={(e) => setForm({ ...form, totalParticipants: Number(e.target.value) })}
                  className="w-full bg-transparent font-bold text-slate-900 focus:outline-none"
                />
                <span className="text-slate-500 shrink-0">名</span>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">グループ数 (1〜N)</label>
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={form.totalGroups}
                  onChange={(e) => setForm({ ...form, totalGroups: Number(e.target.value) })}
                  className="w-full bg-transparent font-bold text-slate-900 focus:outline-none"
                />
                <span className="text-slate-500 shrink-0">組</span>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">各グループの定員</label>
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={form.maxPerGroup}
                  onChange={(e) => setForm({ ...form, maxPerGroup: Number(e.target.value) })}
                  className="w-full bg-transparent font-bold text-slate-900 focus:outline-none"
                />
                <span className="text-slate-500 shrink-0">名</span>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">予備席 (各卓)</label>
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={form.overflowPerGroup}
                  onChange={(e) => setForm({ ...form, overflowPerGroup: Number(e.target.value) })}
                  className="w-full bg-transparent font-bold text-slate-900 focus:outline-none"
                />
                <span className="text-slate-500 shrink-0">席</span>
              </div>
            </div>
          </div>

          {/* Allocation Strategy */}
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">グループ割り振りロジック</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, strategy: 'balanced_random' })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  form.strategy === 'balanced_random'
                    ? 'border-indigo-600 bg-indigo-50/70 font-bold text-indigo-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>均等ランダム (推奨)</span>
                <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
                  人数の少ない卓へ均等にランダム配分
                </span>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, strategy: 'pure_random' })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  form.strategy === 'pure_random'
                    ? 'border-indigo-600 bg-indigo-50/70 font-bold text-indigo-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>完全ランダム</span>
                <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
                  空きのある卓から完全シャッフル
                </span>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, strategy: 'sequential' })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  form.strategy === 'sequential'
                    ? 'border-indigo-600 bg-indigo-50/70 font-bold text-indigo-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>番号順 (1〜14)</span>
                <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
                  1番から順に埋めていく方式
                </span>
              </button>
            </div>
          </div>

          {/* Timer and Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-800">抽選音・効果音</span>
              </div>
              <input
                type="checkbox"
                checked={form.soundEnabled}
                onChange={(e) => setForm({ ...form, soundEnabled: e.target.checked })}
                className="w-4 h-4 text-indigo-600 rounded"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-800">音声自動読み上げ</span>
              </div>
              <input
                type="checkbox"
                checked={form.voiceSpeechEnabled}
                onChange={(e) => setForm({ ...form, voiceSpeechEnabled: e.target.checked })}
                className="w-4 h-4 text-indigo-600 rounded"
              />
            </div>
          </div>

          {/* Test Simulator Section */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <Play className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-slate-900">事前動作シミュレーター</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              本番前のリハーサル用です。ワンクリックで仮想の参加者を一括入室させ、配分バランスをテストできます。
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={testSimulating}
                onClick={() => handleSimulate(10)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 font-semibold rounded-lg text-slate-700"
              >
                +10人テスト入室
              </button>
              <button
                type="button"
                disabled={testSimulating}
                onClick={() => handleSimulate(70)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 font-semibold rounded-lg text-slate-700"
              >
                +70人 (各5名) テスト
              </button>
              <button
                type="button"
                disabled={testSimulating}
                onClick={() => handleSimulate(14)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 font-semibold rounded-lg text-slate-700"
              >
                +14人 (予備席) テスト
              </button>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('データをすべて初期化しますか？')) {
                onClearAll();
                onClose();
              }
            }}
            className="text-xs text-rose-600 hover:underline"
          >
            全データをリセット
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              キャンセル
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
            >
              設定を保存する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
