import {
  Clock,
  Lock,
  Play,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { Difficulty, GameSettings, TeamColorKey } from '../types/game';
import { TEAM_COLOR_LIST, TEAM_COLOR_THEMES } from '../utils/colors';
import { DIFFICULTY_LABELS, OPERATION_LABELS } from '../utils/questions';

const LOBBY_HERO_IMAGE = '/src/assets/images/lobby_hero_sma_1797107068882.jpg';
const DEVELOPER_PHOTO_IMAGE = '/assets/aistudio/IMG20250604101340_62fa01e5.jpg';

interface LobbyScreenProps {
  settings: GameSettings;
  onUpdateSettings: (updater: (prev: GameSettings) => GameSettings) => void;
  onStartMatch: () => void;
  onOpenTeacherPanel: () => void;
}

export function LobbyScreen({
  settings,
  onUpdateSettings,
  onStartMatch,
  onOpenTeacherPanel,
}: LobbyScreenProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [devPhotoFailed, setDevPhotoFailed] = useState(false);
  const activeTeams = settings.teams.slice(0, settings.teamCount);

  const handleTeamCountChange = (count: 2 | 3) => {
    onUpdateSettings((prev) => ({ ...prev, teamCount: count }));
  };

  const handleTeamNameChange = (index: number, name: string) => {
    onUpdateSettings((prev) => {
      const nextTeams = [...prev.teams] as GameSettings['teams'];
      nextTeams[index] = { ...nextTeams[index], name };
      return { ...prev, teams: nextTeams };
    });
  };

  const handleTeamColorChange = (index: number, color: TeamColorKey) => {
    onUpdateSettings((prev) => {
      const nextTeams = [...prev.teams] as GameSettings['teams'];
      nextTeams[index] = { ...nextTeams[index], color };
      return { ...prev, teams: nextTeams };
    });
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    onUpdateSettings((prev) => ({ ...prev, difficulty }));
  };

  const enabledOpSymbols = (
    Object.keys(settings.enabledOperations) as Array<keyof typeof settings.enabledOperations>
  )
    .filter((k) => settings.enabledOperations[k])
    .map((k) => OPERATION_LABELS[k].symbol)
    .join('  ');

  const customBankEmpty =
    settings.questionMode === 'custom' && settings.customQuestions.length === 0;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        {/* Cheerful 2-Column Hero Split with SMA Classroom Illustration */}
        <section className="grid grid-cols-1 items-stretch gap-6 rounded-3xl border border-amber-200/80 bg-white/92 p-6 shadow-lg backdrop-blur-md lg:grid-cols-12 lg:p-7">
          <div className="flex flex-col justify-between gap-5 lg:col-span-7">
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-indigo-600">
                Kompetisi Berhitung Cepat SMA · Mode Jam Catur Kelas
              </p>
              <h1
                className="font-display text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {settings.title || 'Adu Cepat Berhitung'}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Jawab benar untuk menghentikan waktumu dan memindahkan giliran ke tim lawan.
                Jawaban salah membuat waktu terus berjalan hingga berhasil dijawab benar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartMatch}
                disabled={customBankEmpty}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-indigo-600 px-7 py-3 text-base font-extrabold text-white shadow-sm transition-transform duration-150 hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Mulai Pertandingan</span>
              </button>

              <button
                type="button"
                onClick={onOpenTeacherPanel}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-5 py-3 text-sm font-bold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="h-4 w-4 text-indigo-600" />
                <span>Panel Guru</span>
              </button>
            </div>
          </div>

          {/* Right: Friendly SMA Illustration */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-100 via-sky-100 to-rose-100 lg:col-span-5">
            {heroImgFailed ? (
              <div className="flex h-full min-h-[210px] flex-col items-center justify-center gap-2 p-6 text-center">
                <span className="font-display text-4xl font-black text-indigo-600">
                  + − × ÷
                </span>
                <span className="text-sm font-bold text-slate-700">
                  Arena Kompetisi Matematika SMA
                </span>
              </div>
            ) : (
              <img
                src={LOBBY_HERO_IMAGE}
                alt="Ilustrasi siswa SMA ceria sedang berkompetisi berhitung cepat di kelas"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full max-h-[260px] w-full object-cover lg:max-h-none"
              />
            )}
          </div>
        </section>

        {customBankEmpty && (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
            <span>
              Mode <strong>Bank Soal</strong> dipilih, tetapi daftar soal masih kosong. Muat 300 soal di Panel Guru atau beralih ke mode Acak Otomatis.
            </span>
            <button
              type="button"
              onClick={onOpenTeacherPanel}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buka Bank Soal
            </button>
          </div>
        )}

        {/* Primary Configuration Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Team Setup (8 cols) */}
          <div className="flex flex-col gap-5 rounded-3xl border border-sky-200/80 bg-white/92 p-6 shadow-lg backdrop-blur-md lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sky-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-blue-600">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Pengaturan Tim Bertanding
                </h2>
              </div>

              {/* Segmented Team Count Control */}
              <div
                className="inline-flex items-center gap-1 rounded-xl bg-sky-100/80 p-1"
                role="group"
                aria-label="Pilih jumlah tim"
              >
                {([2, 3] as const).map((count) => {
                  const selected = settings.teamCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleTeamCountChange(count)}
                      className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-white text-indigo-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {count} Tim
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                settings.teamCount === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {activeTeams.map((team, idx) => {
                const theme = TEAM_COLOR_THEMES[team.color];
                return (
                  <div
                    key={team.id}
                    className={`flex flex-col gap-4 rounded-2xl border p-4 transition-colors ${theme.activeSoftBg} ${theme.inputBorder}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold tracking-wide text-slate-600">
                        TIM {idx + 1}
                      </span>
                      <span className={`text-xs font-extrabold ${theme.accentText}`}>
                        {theme.label}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`team-name-${team.id}`}
                        className="block text-xs font-semibold text-slate-600"
                      >
                        Nama Tim
                      </label>
                      <input
                        id={`team-name-${team.id}`}
                        type="text"
                        maxLength={22}
                        value={team.name}
                        onChange={(e) => handleTeamNameChange(idx, e.target.value)}
                        placeholder={`Tim ${idx + 1}`}
                        className="w-full rounded-xl border border-white/80 bg-white px-3.5 py-2.5 text-base font-bold text-slate-900 shadow-2xs transition-colors focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-600">
                        Warna Aksen
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {TEAM_COLOR_LIST.map((colorKey) => {
                          const swatch = TEAM_COLOR_THEMES[colorKey];
                          const isSelected = team.color === colorKey;
                          return (
                            <button
                              key={colorKey}
                              type="button"
                              onClick={() => handleTeamColorChange(idx, colorKey)}
                              title={`Pilih warna ${swatch.label}`}
                              aria-label={`Pilih warna ${swatch.label} untuk ${team.name}`}
                              aria-pressed={isSelected}
                              className={`h-8 w-8 rounded-xl ${swatch.swatchBg} transition-transform cursor-pointer ${
                                isSelected
                                  ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                                  : 'opacity-75 hover:opacity-100'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Match Settings Summary (4 cols) */}
          <div className="flex flex-col justify-between gap-5 rounded-3xl border border-emerald-200/80 bg-white/92 p-6 shadow-lg backdrop-blur-md lg:col-span-4">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Aturan & Bank Soal
                </h2>
              </div>

              {/* Initial Time Info */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-amber-500" />
                    Waktu Awal per Tim
                  </span>
                  <button
                    type="button"
                    onClick={onOpenTeacherPanel}
                    className="font-bold text-indigo-600 underline underline-offset-2 hover:text-indigo-800 cursor-pointer"
                  >
                    Ubah di Panel Guru
                  </button>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-3xl font-black text-slate-900 tabular-nums">
                    {settings.initialTimeSeconds}
                  </span>
                  <span className="text-sm font-bold text-slate-500">detik</span>
                </div>
              </div>

              {/* Question Mode Info */}
              <div className="space-y-1.5 border-t border-slate-100 pt-4">
                <span className="block text-xs font-semibold text-slate-500">
                  Sumber Soal Aktif
                </span>
                <p className="text-sm font-extrabold text-slate-900">
                  {settings.questionMode === 'auto'
                    ? `Generator Otomatis · 300 Soal (${enabledOpSymbols || '+'})`
                    : `Bank Soal Siap Pakai (${settings.customQuestions.length} soal)`}
                </p>
                <p className="text-xs leading-relaxed text-slate-500">
                  {settings.questionMode === 'custom'
                    ? settings.customOrder === 'sequential'
                      ? 'Urutan: Berurutan dari daftar soal'
                      : 'Urutan: Acak tanpa ulang hingga semua soal habis lalu kembali ke soal pertama'
                    : 'Acak tanpa ulang hingga 300 soal habis, lalu kembali ke soal pertama'}
                </p>
              </div>

              {/* Difficulty Quick Selector (only for auto mode) */}
              {settings.questionMode === 'auto' && (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <span className="block text-xs font-semibold text-slate-500">
                    Tingkat Kesulitan
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-amber-50 p-1">
                    {(['mudah', 'sedang', 'sulit'] as Difficulty[]).map((diff) => {
                      const active = settings.difficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => handleDifficultyChange(diff)}
                          className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-white text-indigo-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {DIFFICULTY_LABELS[diff].name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500">
                    {DIFFICULTY_LABELS[settings.difficulty].description}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onStartMatch}
              disabled={customBankEmpty}
              className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-3.5 text-base font-extrabold text-white shadow-sm transition-transform duration-150 hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Mulai Sekarang</span>
            </button>
          </div>
        </div>

        {/* Pengembang Aplikasi */}
        <section
          aria-label="Profil Pengembang Aplikasi"
          className="flex flex-col items-start gap-4 rounded-3xl border border-indigo-200/80 bg-white/92 p-5 shadow-lg backdrop-blur-md sm:flex-row sm:items-center sm:gap-5 sm:px-6"
        >
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-indigo-200 bg-indigo-50 shadow-xs sm:h-24 sm:w-24">
            {devPhotoFailed ? (
              <div className="flex h-full w-full items-center justify-center font-display text-2xl font-black text-indigo-700">
                LC
              </div>
            ) : (
              <img
                src={DEVELOPER_PHOTO_IMAGE}
                alt="Foto La Chidir, S.Mat.,Gr. — Pengembang Aplikasi"
                referrerPolicy="no-referrer"
                onError={() => setDevPhotoFailed(true)}
                className="h-full w-full object-cover object-[50%_20%]"
              />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-xs font-bold text-indigo-600">
              Pengembang Aplikasi
            </p>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              La Chidir, S.Mat.,Gr.
            </h2>
            <p className="text-sm font-medium leading-relaxed text-slate-600 sm:text-base">
              Guru Matematika dan Pengembang Media Pembelajaran Interaktif
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
