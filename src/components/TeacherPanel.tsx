import {
  Check,
  Clock,
  Download,
  FileUp,
  Home,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  CustomQuestionItem,
  CustomQuestionOrder,
  Difficulty,
  GamePhase,
  GameSettings,
  Operation,
  QuestionMode,
  TeamState,
} from '../types/game';
import { TEAM_COLOR_THEMES } from '../utils/colors';
import {
  DIFFICULTY_LABELS,
  OPERATION_LABELS,
  PRESET_300_QUESTIONS,
  downloadSampleCsv,
  formatQuestionPrompt,
  parseQuestionsFromCsv,
} from '../utils/questions';

interface TeacherPanelProps {
  isOpen: boolean;
  phase: GamePhase;
  settings: GameSettings;
  teams: TeamState[];
  isManuallyPaused: boolean;
  onClose: () => void;
  onUpdateSettings: (updater: (prev: GameSettings) => GameSettings) => void;
  onAdjustTeamTime: (teamId: number, deltaSeconds: number) => void;
  onTogglePause: () => void;
  onSkipQuestion: () => void;
  onResetMatch: () => void;
  onReturnToLobby: () => void;
}

type PanelTab = 'kontrol' | 'soal' | 'umum';

const TIME_PRESETS = [60, 90, 120, 180];

export function TeacherPanel({
  isOpen,
  phase,
  settings,
  teams,
  isManuallyPaused,
  onClose,
  onUpdateSettings,
  onAdjustTeamTime,
  onTogglePause,
  onSkipQuestion,
  onResetMatch,
  onReturnToLobby,
}: TeacherPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('kontrol');
  const [newPrompt, setNewPrompt] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const isInMatch = phase === 'PLAYING' || phase === 'PAUSED' || phase === 'VICTORY';

  const handleInitialTimeChange = (value: number) => {
    const clamped = Math.max(10, Math.min(900, Math.round(value)));
    onUpdateSettings((prev) => ({ ...prev, initialTimeSeconds: clamped }));
  };

  const handleToggleOperation = (op: Operation) => {
    onUpdateSettings((prev) => {
      const currentlyEnabledCount = (
        Object.keys(prev.enabledOperations) as Operation[]
      ).filter((k) => prev.enabledOperations[k]).length;

      // Keep at least 1 operation active
      if (prev.enabledOperations[op] && currentlyEnabledCount <= 1) {
        return prev;
      }

      return {
        ...prev,
        enabledOperations: {
          ...prev.enabledOperations,
          [op]: !prev.enabledOperations[op],
        },
      };
    });
  };

  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const formatted = formatQuestionPrompt(newPrompt);
    const parsedAns = Number(newAnswer.trim());

    if (!formatted) {
      setFormError('Masukkan pertanyaan matematika terlebih dahulu.');
      return;
    }
    if (
      newAnswer.trim() === '' ||
      !Number.isFinite(parsedAns) ||
      !Number.isInteger(parsedAns)
    ) {
      setFormError('Kunci jawaban harus berupa bilangan bulat (contoh: 42 atau -15).');
      return;
    }

    const item: CustomQuestionItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      prompt: formatted,
      answer: parsedAns,
    };

    onUpdateSettings((prev) => ({
      ...prev,
      customQuestions: [...prev.customQuestions, item],
    }));

    setNewPrompt('');
    setNewAnswer('');
  };

  const handleDeleteCustomQuestion = (id: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.filter((q) => q.id !== id),
    }));
  };

  const handleClearAllQuestions = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      customQuestions: [],
    }));
    setConfirmClearAll(false);
  };

  const handleRestore300Preset = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      questionMode: 'custom',
      customOrder: 'random',
      customQuestions: PRESET_300_QUESTIONS,
    }));
    setImportNotice('Berhasil memuat ulang 300 soal perhitungan siap pakai.');
  };

  const filteredCustomQuestions = settings.customQuestions.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.prompt.toLowerCase().includes(q) ||
      String(item.answer).includes(q)
    );
  });

  const handleImportText = () => {
    setImportNotice(null);
    if (!csvText.trim()) {
      setImportNotice('Tempel teks soal berformat "soal,jawaban" terlebih dahulu.');
      return;
    }
    const result = parseQuestionsFromCsv(csvText);
    if (result.items.length === 0) {
      setImportNotice(
        'Tidak ada baris valid ditemukan. Gunakan format: 24 × 7,168 (satu soal per baris).'
      );
      return;
    }

    onUpdateSettings((prev) => ({
      ...prev,
      customQuestions: [...prev.customQuestions, ...result.items],
    }));
    setCsvText('');
    setImportNotice(
      `Berhasil mengimpor ${result.items.length} soal.${
        result.skippedLines > 0 ? ` (${result.skippedLines} baris dilewati karena format tidak valid.)` : ''
      }`
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseQuestionsFromCsv(content);
      if (result.items.length === 0) {
        setImportNotice(
          'File tidak berisi soal valid. Pastikan format setiap baris adalah soal,jawaban.'
        );
      } else {
        onUpdateSettings((prev) => ({
          ...prev,
          customQuestions: [...prev.customQuestions, ...result.items],
        }));
        setImportNotice(
          `Berhasil mengimpor ${result.items.length} soal dari ${file.name}.${
            result.skippedLines > 0 ? ` (${result.skippedLines} baris dilewati.)` : ''
          }`
        );
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Kontrol Guru"
    >
      {/* Backdrop Click Close */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-Over Drawer */}
      <aside className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              Panel Kontrol Guru
            </h2>
            <p className="text-xs font-medium text-slate-500">
              {isInMatch
                ? 'Timer otomatis dijeda selama panel ini dibuka'
                : 'Atur waktu, bank soal, dan judul pertandingan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panel Guru"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-2.5">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1">
            {(
              [
                { id: 'kontrol', label: 'Kontrol & Waktu' },
                { id: 'soal', label: 'Bank Soal' },
                { id: 'umum', label: 'Pengaturan' },
              ] as Array<{ id: PanelTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer sm:text-sm ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* TAB 1: KONTROL & WAKTU */}
          {activeTab === 'kontrol' && (
            <>
              {/* Live Match Controls */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Kontrol Pertandingan
                </h3>
                {isInMatch ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onTogglePause}
                      disabled={phase === 'VICTORY'}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      {isManuallyPaused ? (
                        <>
                          <Play className="h-4 w-4" />
                          <span>Lanjutkan Game</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>Jeda Manual</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSkipQuestion();
                      }}
                      disabled={phase === 'VICTORY'}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <SkipForward className="h-4 w-4" />
                      <span>Lewati Soal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onResetMatch();
                        onClose();
                      }}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Reset Pertandingan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onReturnToLobby();
                        onClose();
                      }}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Home className="h-4 w-4" />
                      <span>Kembali ke Lobi</span>
                    </button>
                  </div>
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Pertandingan belum dimulai. Tombol jeda, lewati soal, dan penyesuaian waktu langsung akan aktif saat pertandingan berjalan.
                  </p>
                )}
              </section>

              {/* Live Per-Team Time Adjustment */}
              {isInMatch && teams.length > 0 && (
                <section className="space-y-3 border-t border-slate-200 pt-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Penyesuaian Waktu Langsung (+10 / -10 Detik)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tambahkan atau kurangi waktu tim tertentu secara manual saat pertandingan berlangsung.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {teams.map((team) => {
                      const theme = TEAM_COLOR_THEMES[team.color];
                      return (
                        <div
                          key={team.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-3 w-3 shrink-0 rounded-sm ${theme.swatchBg}`}
                              />
                              <span className="truncate font-bold text-slate-900">
                                {team.name}
                              </span>
                            </div>
                            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                              Sisa: {Math.max(0, Math.ceil(team.timeRemaining))} detik
                              {team.eliminated ? ' · GUGUR' : ''}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onAdjustTeamTime(team.id, -10)}
                              disabled={phase === 'VICTORY' || team.timeRemaining <= 0}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                              <span>10 dtk</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustTeamTime(team.id, 10)}
                              disabled={phase === 'VICTORY'}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>10 dtk</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Initial Time Duration Config */}
              <section className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Durasi Waktu Awal per Tim
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Berlaku saat memulai pertandingan baru atau saat Reset Pertandingan.
                </p>

                <div className="grid grid-cols-4 gap-2">
                  {TIME_PRESETS.map((sec) => {
                    const selected = settings.initialTimeSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handleInitialTimeChange(sec)}
                        className={`min-h-[42px] rounded-xl border text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {sec} dtk
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <label
                    htmlFor="custom-initial-time"
                    className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                  >
                    Atau isi bebas (detik):
                  </label>
                  <input
                    id="custom-initial-time"
                    type="number"
                    min={10}
                    max={900}
                    step={5}
                    value={settings.initialTimeSeconds}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) handleInitialTimeChange(val);
                    }}
                    className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </section>
            </>
          )}

          {/* TAB 2: BANK SOAL */}
          {activeTab === 'soal' && (
            <>
              {/* Question Source Mode Selector */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Mode Sumber Soal
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        mode: 'custom' as QuestionMode,
                        title: 'Bank 300 Soal / Guru',
                        desc: `${settings.customQuestions.length} soal siap pakai, acak tanpa ulang`,
                      },
                      {
                        mode: 'auto' as QuestionMode,
                        title: 'Acak Otomatis (300)',
                        desc: 'Buat 300 soal unik sesuai operasi & kesulitan',
                      },
                    ]
                  ).map((opt) => {
                    const active = settings.questionMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            questionMode: opt.mode,
                          }))
                        }
                        className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-sm font-bold">{opt.title}</span>
                        <span
                          className={`text-xs leading-snug ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Auto Generator Controls */}
              {settings.questionMode === 'auto' ? (
                <section className="space-y-5 border-t border-slate-200 pt-5">
                  {/* Operations Checkboxes */}
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-bold text-slate-900">
                      Filter Operasi Matematika
                    </h4>
                    <p className="text-xs text-slate-500">
                      Centang jenis operasi yang ingin dimunculkan (minimal 1 aktif). Pembagian otomatis menghasilkan bilangan bulat.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(Object.keys(OPERATION_LABELS) as Operation[]).map((op) => {
                        const checked = settings.enabledOperations[op];
                        const info = OPERATION_LABELS[op];
                        return (
                          <button
                            key={op}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => handleToggleOperation(op)}
                            className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                              checked
                                ? 'border-slate-900 bg-slate-50 text-slate-900'
                                : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200/80 font-mono text-base font-extrabold text-slate-900">
                                {info.symbol}
                              </span>
                              <span className="text-sm font-bold">{info.name}</span>
                            </div>
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                checked
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Difficulty Selection */}
                  <div className="space-y-2.5 border-t border-slate-200 pt-5">
                    <h4 className="text-sm font-bold text-slate-900">
                      Tingkat Kesulitan
                    </h4>
                    <div className="space-y-2">
                      {(['mudah', 'sedang', 'sulit'] as Difficulty[]).map((diff) => {
                        const active = settings.difficulty === diff;
                        return (
                          <button
                            key={diff}
                            type="button"
                            onClick={() =>
                              onUpdateSettings((prev) => ({ ...prev, difficulty: diff }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <div>
                              <div className="text-sm font-bold">
                                {DIFFICULTY_LABELS[diff].name}
                              </div>
                              <div
                                className={`text-xs ${
                                  active ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {DIFFICULTY_LABELS[diff].description}
                              </div>
                            </div>
                            {active && <Check className="h-5 w-5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              ) : (
                /* Custom Question Bank Management */
                <section className="space-y-5 border-t border-slate-200 pt-5">
                  {/* Order Mode */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-slate-900">
                        Urutan Tampil Soal
                      </span>
                      <div className="inline-flex rounded-xl bg-slate-100 p-1">
                        {(
                          [
                            { id: 'random' as CustomQuestionOrder, label: 'Acak Tanpa Ulang' },
                            { id: 'sequential' as CustomQuestionOrder, label: 'Berurutan' },
                          ]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onUpdateSettings((prev) => ({
                                ...prev,
                                customOrder: opt.id,
                              }))
                            }
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                              settings.customOrder === opt.id
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500">
                      Soal ditampilkan tanpa pengulangan hingga seluruh daftar selesai, lalu kembali ke soal yang pertama keluar.
                    </p>
                  </div>

                  {/* Add New Question Form */}
                  <form
                    onSubmit={handleAddCustomQuestion}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <h4 className="text-xs font-bold tracking-wide text-slate-700">
                      Tambah Soal Baru
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <div className="sm:col-span-7">
                        <label
                          htmlFor="new-q-prompt"
                          className="mb-1 block text-xs font-semibold text-slate-600"
                        >
                          Pertanyaan Matematika
                        </label>
                        <input
                          id="new-q-prompt"
                          type="text"
                          value={newPrompt}
                          onChange={(e) => setNewPrompt(e.target.value)}
                          placeholder="Contoh: 25 × 4 atau 144 ÷ 12"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label
                          htmlFor="new-q-answer"
                          className="mb-1 block text-xs font-semibold text-slate-600"
                        >
                          Kunci Jawaban
                        </label>
                        <input
                          id="new-q-answer"
                          type="text"
                          inputMode="numeric"
                          value={newAnswer}
                          onChange={(e) => setNewAnswer(e.target.value)}
                          placeholder="Contoh: 100"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p className="text-xs font-semibold text-red-600">{formError}</p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Tambahkan ke Daftar Soal</span>
                    </button>
                  </form>

                  {/* CSV / Text Bulk Import */}
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-800">
                        Impor Massal via CSV / Teks
                      </h4>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={downloadSampleCsv}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Contoh CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          <FileUp className="h-3.5 w-3.5" />
                          <span>Unggah CSV</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".csv,.txt,text/csv,text/plain"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                      placeholder={'Tempel format soal,jawaban per baris:\n15 × 6,90\n120 ÷ 8,15\n35 - 50,-15'}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Format: <code>soal,jawaban</code> per baris
                      </span>
                      <button
                        type="button"
                        onClick={handleImportText}
                        className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
                      >
                        Impor Teks
                      </button>
                    </div>

                    {importNotice && (
                      <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800">
                        {importNotice}
                      </p>
                    )}
                  </div>

                  {/* Prepared Question List */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900 tabular-nums">
                        Daftar Soal Siap ({settings.customQuestions.length})
                      </h4>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleRestore300Preset}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Muat 300 Soal</span>
                        </button>
                        {settings.customQuestions.length > 0 && (
                          confirmClearAll ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleClearAllQuestions}
                                className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                              >
                                Ya, Hapus Semua
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearAll(false)}
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearAll(true)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus Semua</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {settings.customQuestions.length > 8 && (
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari soal atau kunci jawaban..."
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    )}

                    {settings.customQuestions.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs font-medium text-slate-500">
                        Belum ada soal. Klik &ldquo;Muat 300 Soal&rdquo;, tambahkan manual di atas, atau impor CSV.
                      </div>
                    ) : filteredCustomQuestions.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs font-medium text-slate-500">
                        Tidak ada soal yang cocok dengan &ldquo;{searchQuery}&rdquo;.
                      </div>
                    ) : (
                      <ul className="max-h-64 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                        {filteredCustomQuestions.map((item) => {
                          const originalIdx = settings.customQuestions.findIndex(
                            (q) => q.id === item.id
                          );
                          return (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="w-8 shrink-0 font-mono text-xs font-semibold text-slate-400 tabular-nums">
                                  {originalIdx + 1}.
                                </span>
                                <span className="truncate font-bold text-slate-900">
                                  {item.prompt}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-3">
                                <span className="font-mono text-xs font-extrabold text-emerald-700 tabular-nums">
                                  Kunci: {item.answer}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomQuestion(item.id)}
                                  aria-label={`Hapus soal ${item.prompt}`}
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>
              )}
            </>
          )}

          {/* TAB 3: PENGATURAN UMUM */}
          {activeTab === 'umum' && (
            <section className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="game-title-input"
                  className="block text-sm font-bold text-slate-900"
                >
                  Judul Game / Nama Lomba
                </label>
                <p className="text-xs text-slate-500">
                  Ditampilkan di layar lobi dan bagian atas arena pertandingan.
                </p>
                <input
                  id="game-title-input"
                  type="text"
                  maxLength={48}
                  value={settings.title}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Adu Cepat Berhitung"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="ui-scale-range"
                    className="block text-sm font-bold text-slate-900"
                  >
                    Ukuran Tampilan Aplikasi
                  </label>
                  <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                    {settings.uiScale}%
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Perbesar atau perkecil seluruh tampilan aplikasi agar pas di proyektor atau layar sentuh (default 70%).
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[60, 70, 85, 100, 120].map((pct) => {
                    const selected = settings.uiScale === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({ ...prev, uiScale: pct }))
                        }
                        className={`min-h-[38px] rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
                <input
                  id="ui-scale-range"
                  type="range"
                  min={50}
                  max={130}
                  step={5}
                  value={settings.uiScale}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      uiScale: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-5">
                <h4 className="text-sm font-bold text-slate-900">
                  Panduan Singkat untuk Guru
                </h4>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                  <li>
                    • <strong>Jam Catur:</strong> Hanya waktu milik tim yang sedang mendapat giliran yang berkurang.
                  </li>
                  <li>
                    • <strong>Jawaban Benar:</strong> Timer tim tersebut langsung terjeda, soal berganti baru, dan giliran otomatis pindah ke tim berikutnya.
                  </li>
                  <li>
                    • <strong>Jawaban Salah:</strong> Jawaban terhapus otomatis, giliran tidak berpindah, dan waktu terus berjalan hingga tim berhasil menjawab benar.
                  </li>
                  <li>
                    • <strong>Pintasan Keyboard:</strong> Saat bermain di laptop, tombol angka <code>0–9</code>, <code>-</code>, <code>Backspace</code>, dan <code>Enter</code> langsung terhubung ke tim yang sedang aktif.
                  </li>
                </ul>
              </div>
            </section>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            {isInMatch ? 'Selesai & Kembali ke Arena' : 'Simpan & Tutup'}
          </button>
        </div>
      </aside>
    </div>
  );
}
