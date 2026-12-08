import { useState, useMemo } from 'react';
import { Participant, EventConfig } from '../types';
import { exportParticipantsToCSV } from '../utils/storage';
import { getGroupColor } from '../utils/allocation';
import { Search, Download, Trash2, ArrowUpDown, Filter } from 'lucide-react';

interface ParticipantTableProps {
  participants: Participant[];
  config: EventConfig;
  onRemoveParticipant: (id: string) => void;
  onClearAll: () => void;
}

export function ParticipantTable({
  participants,
  config,
  onRemoveParticipant,
  onClearAll,
}: ParticipantTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<number | 'all'>('all');
  const [roundFilter, setRoundFilter] = useState<number | 'all'>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const filteredParticipants = useMemo(() => {
    return participants
      .filter((p) => {
        if (groupFilter !== 'all' && p.groupNumber !== groupFilter) return false;
        if (roundFilter !== 'all' && p.round !== roundFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = p.name?.toLowerCase().includes(q);
          const matchNum = p.checkInNumber.toString().includes(q);
          const matchGroup = `グループ${p.groupNumber}`.includes(q) || p.groupNumber.toString() === q;
          return matchName || matchNum || matchGroup;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'asc') return a.checkInNumber - b.checkInNumber;
        return b.checkInNumber - a.checkInNumber;
      });
  }, [participants, groupFilter, roundFilter, searchQuery, sortOrder]);

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-8 space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            参加者・受付履歴一覧
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            入室した参加者のグループ・着席番号ログ（全{participants.length}件）
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => exportParticipantsToCSV(participants, config.totalGroups)}
            disabled={participants.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>CSV出力 (Excel対応)</span>
          </button>

          {participants.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('本当にすべての受付データをリセットしますか？この操作は取り消せません。')) {
                  onClearAll();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-white border border-rose-200 rounded-xl hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>全データ初期化</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="受付番号、名前、グループ番号で検索..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Group Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={groupFilter}
              onChange={(e) =>
                setGroupFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-transparent font-medium text-slate-700 focus:outline-none text-xs"
            >
              <option value="all">全グループ</option>
              {Array.from({ length: config.totalGroups }).map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  グループ {i + 1}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Toggle */}
          <button
            onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
            className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <span>{sortOrder === 'desc' ? '新しい順' : '受付順'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">受付番号</th>
                <th className="py-3 px-4">割当グループ</th>
                <th className="py-3 px-4">着席順 (席番)</th>
                <th className="py-3 px-4">お名前</th>
                <th className="py-3 px-4">ラウンド</th>
                <th className="py-3 px-4">入室受付時刻</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredParticipants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    該当する受付データはありません
                  </td>
                </tr>
              ) : (
                filteredParticipants.map((p) => {
                  const color = getGroupColor(p.groupNumber);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                        #{p.checkInNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${color.bg} ${color.text} font-bold text-xs border ${color.border}`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: color.accent }}
                          />
                          グループ {p.groupNumber}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums font-medium">
                        {p.seatIndex} 人目 / 定員{config.maxPerGroup}名
                        {p.seatIndex > config.maxPerGroup && '（予備席）'}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {p.name || <span className="text-slate-400">未入力</span>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">第{p.round}部</td>
                      <td className="py-3.5 px-4 text-slate-500 font-mono tabular-nums">
                        {new Date(p.checkedInAt).toLocaleTimeString('ja-JP', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm(`参加者 #${p.checkInNumber} の受付を取り消しますか？`)) {
                              onRemoveParticipant(p.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="削除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
