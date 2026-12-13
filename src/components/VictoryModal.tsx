import { Home, RotateCcw, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TeamState } from '../types/game';
import { TEAM_COLOR_THEMES } from '../utils/colors';

const VICTORY_BG_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_ah488dah488dah48_8a9ce3ce.jpeg';

interface VictoryModalProps {
  winner: TeamState;
  teams: TeamState[];
  totalQuestionsAnswered: number;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

const CONFETTI_COLORS = ['#F59E0B', '#F43F5E', '#38BDF8', '#10B981', '#FDE047', '#A855F7'];

export function VictoryModal({
  winner,
  teams,
  totalQuestionsAnswered,
  onPlayAgain,
  onReturnToLobby,
}: VictoryModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const winnerTheme = TEAM_COLOR_THEMES[winner.color];

  const rankedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      if (a.id === winner.id) return -1;
      if (b.id === winner.id) return 1;
      return (b.eliminatedOrder ?? 0) - (a.eliminatedOrder ?? 0);
    });
  }, [teams, winner.id]);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: `${(i * 2.95 + 1) % 98}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 8) * 0.2}s`,
        duration: `${2.8 + (i % 5) * 0.5}s`,
        size: i % 3 === 0 ? 12 : 9,
      })),
    []
  );

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-slate-950"
      role="dialog"
      aria-modal="true"
      aria-label={`Selamat Kepada Sang Juara: ${winner.name}`}
    >
      {/* Full-Screen Victory Background Image */}
      {!imgFailed && (
        <img
          src={VICTORY_BG_IMAGE}
          alt="Latar perayaan juara kompetisi matematika"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
        />
      )}

      {/* Measured Top & Bottom Scrims — keeping the center students & trophy completely clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/15 to-slate-950/90"
      />

      {/* Celebratory Falling Confetti */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {confettiPieces.map((p) => (
          <span
            key={p.id}
            className="animate-confetti-drop absolute top-0 rounded-xs"
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size * 1.45}px`,
              backgroundColor: p.color,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Top Hero Banner: "Selamat Kepada Sang Juara" + Winner Team Name */}
      <header className="animate-pop-feedback relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-7 text-center sm:pt-10">
        <div className="mb-2 inline-flex items-center gap-2 text-amber-300">
          <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
          <p className="font-display text-lg font-extrabold tracking-wide text-amber-300 drop-shadow-sm sm:text-2xl">
            Selamat Kepada Sang Juara
          </p>
          <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>

        <h1
          className="font-display text-4xl font-black tracking-tight text-white drop-shadow-md sm:text-6xl lg:text-7xl"
          style={{ textWrap: 'balance' }}
        >
          {winner.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2 text-sm font-extrabold shadow-lg sm:text-base ${winnerTheme.activeHeaderBg} ${winnerTheme.activeHeaderText}`}
          >
            <span>Tim Pemenang</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Sisa Waktu {Math.max(0, Math.ceil(winner.timeRemaining))} detik
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{winner.correctCount} jawaban benar</span>
          </span>
        </div>
      </header>

      {/* Open Center Stage so the celebrating students & golden trophy shine clearly */}
      <div className="flex-1" aria-hidden="true" />

      {/* Bottom Recap & Action Dock */}
      <footer className="animate-pop-feedback relative z-20 mx-auto w-full max-w-4xl px-4 pb-6 sm:px-6 sm:pb-8">
        <div className="rounded-3xl border border-white/20 bg-slate-950/75 p-4 text-white shadow-2xl backdrop-blur-md sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-300">
            <span>Rekap Hasil Pertandingan</span>
            <span className="tabular-nums">Total Soal Terjawab: {totalQuestionsAnswered}</span>
          </div>

          <div
            className={`mb-4 grid grid-cols-1 gap-2.5 ${
              rankedTeams.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            {rankedTeams.map((team, index) => {
              const tTheme = TEAM_COLOR_THEMES[team.color];
              const isChamp = team.id === winner.id;
              return (
                <div
                  key={team.id}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 ${
                    isChamp
                      ? 'border-amber-400/70 bg-amber-400/15 text-white'
                      : 'border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        isChamp ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      #{index + 1}
                    </span>
                    <span className={`h-3.5 w-3.5 shrink-0 rounded-sm ${tTheme.swatchBg}`} />
                    <span className="truncate text-sm font-bold">{team.name}</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-xs font-semibold tabular-nums">
                    <span className="text-slate-300">{team.correctCount} benar</span>
                    <span
                      className={`font-mono font-bold ${
                        isChamp ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {isChamp
                        ? `${Math.max(0, Math.ceil(team.timeRemaining))} dtk`
                        : '0 dtk'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-base font-black text-slate-950 shadow-md transition-transform hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Main Lagi</span>
            </button>

            <button
              type="button"
              onClick={onReturnToLobby}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
