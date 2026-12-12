import { AlertCircle, CheckCircle2, PauseCircle, SkipForward, Zap } from 'lucide-react';
import { useState } from 'react';
import type { FeedbackEvent, GamePhase, MathQuestion, TeamState } from '../types/game';
import { TEAM_COLOR_THEMES } from '../utils/colors';

const ARENA_BACKDROP_IMAGE = '/src/assets/images/arena_backdrop_math_1797107069601.jpg';

interface QuestionArenaProps {
  question: MathQuestion | null;
  deckPosition: number;
  deckTotal: number;
  cycleCount: number;
  activeTeam: TeamState | undefined;
  phase: GamePhase;
  feedback: FeedbackEvent | null;
  questionModeLabel: string;
}

export function QuestionArena({
  question,
  deckPosition,
  deckTotal,
  cycleCount,
  activeTeam,
  phase,
  feedback,
  questionModeLabel,
}: QuestionArenaProps) {
  const [bgFailed, setBgFailed] = useState(false);
  const activeTheme = activeTeam ? TEAM_COLOR_THEMES[activeTeam.color] : null;
  const isPaused = phase === 'PAUSED';

  return (
    <section
      aria-label="Area Soal Matematika"
      className="flex flex-none flex-col items-center justify-center px-3 pt-2.5 pb-2 sm:px-6"
    >
      <div className="relative flex w-full max-w-5xl flex-col items-center overflow-hidden rounded-3xl border-2 border-amber-300/90 bg-white/92 px-5 py-3 shadow-xl backdrop-blur-md sm:px-8 sm:py-4">
        {/* Cheerful Geometric Math Frame Backdrop */}
        {!bgFailed && (
          <img
            src={ARENA_BACKDROP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        {/* Bright luminous center veil to ensure 100% WCAG AAA equation readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial from-white via-white/90 to-white/45"
        />

        {/* Foreground Content */}
        <div className="relative z-10 flex w-full flex-col items-center">
          {/* Quiet top metadata line */}
          <div className="mb-1 flex w-full flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
            <span className="tabular-nums">
              Soal {deckPosition} / {deckTotal}
              {cycleCount > 1 ? ` · Putaran ${cycleCount}` : ''}
              {' · '}
              {questionModeLabel}
            </span>
            {activeTeam && activeTheme && (
              <span className={`font-extrabold tabular-nums ${activeTheme.accentText}`}>
                Skor {activeTeam.name}: {activeTeam.correctCount} benar
              </span>
            )}
          </div>

          {/* Giant Math Question Display */}
          <div className="relative flex min-h-[72px] w-full items-center justify-center py-1 sm:min-h-[92px]">
            {isPaused ? (
              <div className="flex items-center gap-3 text-slate-500">
                <PauseCircle className="h-9 w-9 text-indigo-500" />
                <span className="font-display text-2xl font-extrabold tracking-tight text-slate-800 sm:text-4xl">
                  Permainan Dijeda
                </span>
              </div>
            ) : (
              <div
                key={question?.id ?? 'empty'}
                className="animate-pop-feedback text-center font-display font-black tracking-tight text-slate-900 tabular-nums leading-none"
                style={{ fontSize: 'clamp(2.4rem, 5.6vw, 4.75rem)' }}
              >
                {question?.prompt ?? '—'}
              </div>
            )}
          </div>

          {/* Turn Indicator & Feedback Strip */}
          <div className="mt-1.5 flex min-h-[40px] w-full flex-wrap items-center justify-center gap-3">
            {feedback ? (
              <div
                key={feedback.timestamp}
                role="status"
                aria-live="assertive"
                className={`animate-pop-feedback inline-flex items-center gap-2 rounded-2xl px-5 py-2 text-sm font-extrabold shadow-xs sm:text-base ${
                  feedback.type === 'correct'
                    ? 'bg-emerald-500 text-white'
                    : feedback.type === 'wrong'
                      ? 'bg-rose-600 text-white'
                      : feedback.type === 'eliminated'
                        ? 'bg-slate-900 text-white'
                        : 'bg-indigo-600 text-white'
                }`}
              >
                {feedback.type === 'correct' && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                {feedback.type === 'wrong' && <AlertCircle className="h-5 w-5 shrink-0" />}
                {feedback.type === 'skip' && <SkipForward className="h-5 w-5 shrink-0" />}
                <span>{feedback.message}</span>
                {feedback.detail && (
                  <span className="font-semibold opacity-95">· {feedback.detail}</span>
                )}
              </div>
            ) : activeTeam && activeTheme ? (
              <div
                className={`inline-flex items-center gap-2.5 rounded-2xl px-5 py-2 text-sm font-extrabold shadow-xs sm:text-base ${activeTheme.turnBannerBg} ${activeTheme.turnBannerText}`}
              >
                <Zap className="h-4 w-4 fill-current shrink-0" />
                <span>Giliran Menjawab: {activeTeam.name}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
