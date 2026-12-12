import { Home, RotateCcw, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TeamState } from '../types/game';
import { TEAM_COLOR_THEMES } from '../utils/colors';

const VICTORY_TROPHY_IMAGE = '/src/assets/images/victory_trophy_sma_1797107068323.jpg';

interface VictoryModalProps {
  winner: TeamState;
  teams: TeamState[];
  totalQuestionsAnswered: number;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

const CONFETTI_COLORS = ['#F43F5E', '#2563EB', '#10B981', '#F59E0B', '#7C3AED', '#06B6D4'];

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
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: `${(i * 3.4 + 1.5) % 98}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 7) * 0.18}s`,
        duration: `${2.4 + (i % 5) * 0.45}s`,
        size: i % 3 === 0 ? 12 : 9,
      })),
    []
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pengumuman Pemenang"
    >
      {/* Subtle falling confetti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {confettiPieces.map((p) => (
          <span
            key={p.id}
            className="animate-confetti-drop absolute top-0 rounded-xs"
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size * 1.4}px`,
              backgroundColor: p.color,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Main Victory Card */}
      <div className="animate-pop-feedback relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border-2 border-amber-200 bg-white shadow-2xl">
        {/* Celebratory Trophy Illustration Banner with Measured Contrast Scrim */}
        <div
          className={`relative flex min-h-[220px] flex-col items-center justify-end overflow-hidden px-6 py-7 text-center ${
            imgFailed ? `${winnerTheme.activeHeaderBg} ${winnerTheme.activeHeaderText}` : 'text-white'
          }`}
        >
          {!imgFailed && (
            <>
              <img
                src={VICTORY_TROPHY_IMAGE}
                alt="Ilustrasi piala juara kompetisi matematika SMA dengan konfeti ceria"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/45 to-slate-900/10"
              />
            </>
          )}

          <div className="relative z-10 flex flex-col items-center">
            {imgFailed && (
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20">
                <Trophy className="h-9 w-9 text-white" />
              </div>
            )}
            <p className="text-xs font-extrabold tracking-widest text-amber-300">
              PEMENANG PERTANDINGAN
            </p>
            <h2 className="mt-1 font-display text-4xl font-black tracking-tight drop-shadow-xs sm:text-5xl">
              {winner.name}
            </h2>
            <p className="mt-1.5 text-sm font-bold text-white/95 tabular-nums">
              Sisa Waktu {Math.max(0, Math.ceil(winner.timeRemaining))} detik · {winner.correctCount} jawaban benar
            </p>
          </div>
        </div>

        {/* Standings Summary */}
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Rekap Hasil Tim</span>
            <span className="tabular-nums">Total Soal Terjawab: {totalQuestionsAnswered}</span>
          </div>

          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200">
            {rankedTeams.map((team, index) => {
              const tTheme = TEAM_COLOR_THEMES[team.color];
              const isChamp = team.id === winner.id;
              return (
                <div
                  key={team.id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    isChamp ? 'bg-amber-50/70 font-bold' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-mono text-sm font-extrabold text-amber-600 tabular-nums">
                      #{index + 1}
                    </span>
                    <span className={`h-3.5 w-3.5 rounded-sm ${tTheme.swatchBg}`} />
                    <span className="text-sm font-bold text-slate-900">
                      {team.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 tabular-nums">
                    <span>{team.correctCount} benar</span>
                    <span
                      className={`font-mono font-bold ${
                        isChamp ? tTheme.accentText : 'text-slate-400'
                      }`}
                    >
                      {isChamp
                        ? `${Math.max(0, Math.ceil(team.timeRemaining))} dtk`
                        : '0 dtk (Gugur)'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-base font-extrabold text-white shadow-sm transition-transform hover:bg-indigo-700 active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Main Lagi</span>
            </button>

            <button
              type="button"
              onClick={onReturnToLobby}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Kembali ke Lobi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
