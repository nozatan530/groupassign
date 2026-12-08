import { useState, useEffect } from 'react';
import { EventConfig, Participant } from './types';
import {
  DEFAULT_CONFIG,
  loadStoredConfig,
  saveStoredConfig,
  loadStoredParticipants,
  saveStoredParticipants,
} from './utils/storage';
import { KioskReception } from './components/KioskReception';
import { FloorMonitor } from './components/FloorMonitor';
import { ParticipantTable } from './components/ParticipantTable';
import { SettingsModal } from './components/SettingsModal';
import { Sparkles, LayoutGrid, Users, Settings as SettingsIcon } from 'lucide-react';

export default function App() {
  const [config, setConfig] = useState<EventConfig>(() => loadStoredConfig());
  const [participants, setParticipants] = useState<Participant[]>(() => loadStoredParticipants());
  const [activeTab, setActiveTab] = useState<'kiosk' | 'floor' | 'roster'>('kiosk');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync to localStorage
  useEffect(() => {
    saveStoredConfig(config);
  }, [config]);

  useEffect(() => {
    saveStoredParticipants(participants);
  }, [participants]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleCheckIn = (newParticipant: Participant) => {
    setParticipants((prev) => [...prev, newParticipant]);
  };

  const handleUndoLast = () => {
    if (participants.length === 0) return;
    const last = participants[participants.length - 1];
    setParticipants((prev) => prev.slice(0, -1));
    showToast(`直前の受付（#${last.checkInNumber} グループ${last.groupNumber}）を取り消しました`);
  };

  const handleMoveParticipant = (participantId: string, targetGroup: number) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id === participantId) {
          return {
            ...p,
            groupNumber: targetGroup,
            notes: (p.notes ? `${p.notes} / ` : '') + `テーブル${targetGroup}へ移動`,
          };
        }
        return p;
      })
    );
    showToast(`テーブル ${targetGroup} へ移動しました`);
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
    showToast('参加者データを削除しました');
  };

  const handleClearAll = () => {
    setParticipants([]);
    showToast('すべての受付データをリセットしました');
  };

  const handleAddParticipantsBulk = (bulk: Participant[]) => {
    setParticipants((prev) => [...prev, ...bulk]);
    showToast(`${bulk.length}名のテスト受付を完了しました`);
  };

  const updateConfigPartial = (patch: Partial<EventConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Bar Contract (Zone 1: Brand wordmark, Zone 2: Clean single-line links, Zone 3: 1 primary CTA) */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              GroupAssign
            </span>
            <span className="hidden md:inline text-xs text-slate-400 font-normal">
              | 受付・席割り振り
            </span>
          </div>

          {/* Zone 2: Navigation Tabs (Single line, active segmented states) */}
          <nav className="flex items-center gap-1 sm:gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('kiosk')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'kiosk'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>入室受付 (タップ)</span>
            </button>

            <button
              onClick={() => setActiveTab('floor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'floor'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>フロア卓図 (1〜{config.totalGroups})</span>
            </button>

            <button
              onClick={() => setActiveTab('roster')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'roster'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>参加者一覧 ({participants.length})</span>
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm whitespace-nowrap shrink-0"
              title="イベント設定・定員変更・シミュレーション"
            >
              <SettingsIcon className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">設定・テスト</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'kiosk' && (
          <KioskReception
            config={config}
            participants={participants}
            onCheckIn={handleCheckIn}
            onUndoLast={handleUndoLast}
            onConfigChange={updateConfigPartial}
            onSwitchToFloor={() => setActiveTab('floor')}
          />
        )}

        {activeTab === 'floor' && (
          <FloorMonitor
            config={config}
            participants={participants}
            onMoveParticipant={handleMoveParticipant}
            onConfigChange={updateConfigPartial}
            onOpenKiosk={() => setActiveTab('kiosk')}
          />
        )}

        {activeTab === 'roster' && (
          <ParticipantTable
            participants={participants}
            config={config}
            onRemoveParticipant={handleRemoveParticipant}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium animate-in fade-in slide-in-from-bottom-2 duration-150">
          {toastMessage}
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        config={config}
        participants={participants}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaveConfig={setConfig}
        onAddParticipantsBulk={handleAddParticipantsBulk}
        onClearAll={handleClearAll}
      />
    </div>
  );
}
