import { AlertTriangle, Check, Delete, Keyboard, Lock, Trophy } from 'lucide-react';
import type { TeamState } from '../types/game';
import { TEAM_COLOR_THEMES } from '../utils/colors';

interface TeamColumnProps {
  team: TeamState;
  initialTimeSeconds: number;
  isActiveTurn: boolean;
  isGamePlaying: boolean;
  isShaking: boolean;
  isThreeTeams: boolean;
  onDigit: (teamId: number, digit: string) => void;
  onToggleMinus: (teamId: number) => void;
  onBackspace: (teamId: number) => void;
  onClear: (teamId: number) => void;
  onSubmit: (teamId: number) => void;
}

export function TeamColumn({
  team,
  initialTimeSeconds,
  isActiveTurn,
  isGamePlaying,
  isShaking,
  isThreeTeams,
  onDigit,
  onToggleMinus,
  onBackspace,
  onClear,
  onSubmit,
}: TeamColumnProps) {
  const theme = TEAM_COLOR_THEMES[team.color];
  const canInteract = isActiveTurn && isGamePlaying && !team.eliminated;
  const isCriticalTime = !team.eliminated && team.timeRemaining > 0 && team.timeRemaining < 15;
  const progressPct = Math.max(
    0,
    Math.min(100, (team.timeRemaining / Math.max(1, initialTimeSeconds)) * 100)
  );

  const displaySeconds = Math.max(0, Math.ceil(team.timeRemaining));
  const canSubmit = canInteract && team.input.length > 0 && team.input !== '-';

  const keyBase =
    'flex items-center justify-center rounded-xl border font-display font-extrabold select-none transition-all duration-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900';

  const digitKeyStyle = canInteract
    ? 'border-slate-300 border-b-[3px] border-b-slate-400/90 bg-white text-slate-900 shadow-xs hover:bg-slate-50 active:translate-y-[2px] active:border-b active:bg-slate-200 cursor-pointer'
    : 'border-slate-200 border-b-2 bg-slate-100 text-slate-400 cursor-not-allowed';

  const utilityKeyStyle = canInteract
    ? 'border-slate-300 border-b-[3px] border-b-slate-400/90 bg-slate-100 text-slate-800 shadow-xs hover:bg-slate-200 active:translate-y-[2px] active:border-b cursor-pointer'
    : 'border-slate-200 border-b-2 bg-slate-100 text-slate-400 cursor-not-allowed';

  return (
    <div
      aria-label={`Panel ${team.name}`}
      className={`flex min-h-0 flex-col overflow-hidden rounded-3xl border-2 transition-all duration-150 ${
        team.eliminated
          ? 'border-slate-300 bg-slate-100/85 opacity-70 backdrop-blur-sm'
          : isActiveTurn
            ? `${theme.activeBorder} ${theme.activeRing} bg-white/95 shadow-xl backdrop-blur-md`
            : 'border-white/50 bg-white/80 opacity-75 shadow-md backdrop-blur-sm'
      }`}
    >
      {/* Team Header & Big Countdown Timer */}
      <div
        className={`flex flex-none items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 ${
          team.eliminated
            ? 'bg-slate-700 text-white'
            : isActiveTurn
              ? `${theme.activeHeaderBg} ${theme.activeHeaderText}`
              : 'bg-slate-200/85 text-slate-800'
        }`}
      >
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-extrabold sm:text-lg lg:text-xl">
            {team.name}
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs font-semibold opacity-90">
            {team.eliminated ? (
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3.5 w-3.5" />
                GUGUR · Waktu Habis
              </span>
            ) : isActiveTurn ? (
              <span>GILIRAN AKTIF · {team.correctCount} benar</span>
            ) : (
              <span>JEDA · {team.correctCount} benar</span>
            )}
          </div>
        </div>

        {/* Countdown Clock */}
        <div
          className={`flex shrink-0 flex-col items-end rounded-xl px-3 py-1 ${
            isCriticalTime
              ? 'animate-urgent-pulse bg-red-600 text-white ring-2 ring-white/80'
              : isActiveTurn && !team.eliminated
                ? 'bg-black/20 text-white'
                : team.eliminated
                  ? 'bg-black/25 text-slate-200'
                  : 'bg-white/90 text-slate-800'
          }`}
        >
          <div className="flex items-baseline gap-1">
            {isCriticalTime && <AlertTriangle className="h-4 w-4 self-center shrink-0" />}
            <span
              className={`font-mono font-extrabold leading-none tabular-nums ${
                isThreeTeams ? 'text-2xl sm:text-3xl lg:text-4xl' : 'text-3xl sm:text-4xl'
              }`}
            >
              {displaySeconds}
            </span>
            <span className="text-xs font-bold opacity-85">dtk</span>
          </div>
          {isCriticalTime && (
            <span className="text-[10px] font-extrabold tracking-wider">KRITIS</span>
          )}
        </div>
      </div>

      {/* Time Progress Bar */}
      <div className="h-1.5 w-full flex-none bg-slate-200">
        <div
          className={`h-full transition-all duration-150 ${
            team.eliminated
              ? 'bg-slate-400'
              : isCriticalTime
                ? 'bg-red-600'
                : theme.barFill
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Answer Display Readout */}
      <div className="flex-none px-3 pt-2.5 pb-1.5 sm:px-4">
        <div
          className={`flex h-12 items-center justify-between rounded-xl border-2 px-3.5 sm:h-14 ${
            isShaking
              ? 'animate-keypad-shake border-red-500 bg-red-50'
              : canInteract
                ? `${theme.inputBorder} bg-white`
                : 'border-slate-200 bg-slate-100'
          }`}
        >
          <span className="text-xs font-bold text-slate-400">
            {team.eliminated ? 'TERKUNCI' : isActiveTurn ? 'JAWABAN' : 'MENUNGGU'}
          </span>
          <span
            className={`font-mono text-2xl font-extrabold tracking-wider tabular-nums sm:text-3xl ${
              isShaking
                ? 'text-red-600'
                : team.input
                  ? 'text-slate-900'
                  : 'text-slate-300'
            }`}
          >
            {team.eliminated ? '—' : team.input || '0'}
          </span>
        </div>
      </div>

      {/* Built-in On-Screen Keyboard Label */}
      <div className="flex flex-none items-center justify-between px-3.5 pb-1.5 text-[11px] font-semibold text-slate-500 sm:px-4">
        <span className="inline-flex items-center gap-1.5">
          <Keyboard className="h-3.5 w-3.5" />
          <span>Keyboard {team.name}</span>
        </span>
        <span className={canInteract ? theme.accentText : 'text-slate-400'}>
          {team.eliminated ? 'Terkunci' : canInteract ? 'Aktif' : 'Terkunci'}
        </span>
      </div>

      {/* Built-in Tactile 4x4 Team Keyboard */}
      <div
        className={`relative flex min-h-0 flex-1 flex-col rounded-b-2xl px-3 pb-3 pt-2 sm:px-4 sm:pb-4 ${
          canInteract ? theme.activeSoftBg : 'bg-slate-100/70'
        } ${!canInteract ? 'pointer-events-none' : ''}`}
      >
        <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-4 gap-2">
          {/* Row 1: 7, 8, 9, Backspace */}
          {['7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={!canInteract}
              onClick={() => onDigit(team.id, digit)}
              className={`${keyBase} ${digitKeyStyle} min-h-[46px] text-xl sm:text-2xl lg:text-3xl`}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={!canInteract}
            onClick={() => onBackspace(team.id)}
            aria-label={`Hapus satu angka untuk ${team.name}`}
            title="Hapus satu angka (Backspace)"
            className={`${keyBase} ${utilityKeyStyle} min-h-[46px]`}
          >
            <Delete className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {/* Row 2: 4, 5, 6, Clear (C) */}
          {['4', '5', '6'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={!canInteract}
              onClick={() => onDigit(team.id, digit)}
              className={`${keyBase} ${digitKeyStyle} min-h-[46px] text-xl sm:text-2xl lg:text-3xl`}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={!canInteract}
            onClick={() => onClear(team.id)}
            aria-label={`Bersihkan jawaban untuk ${team.name}`}
            title="Bersihkan seluruh angka (C)"
            className={`${keyBase} ${utilityKeyStyle} min-h-[46px] text-lg sm:text-xl`}
          >
            C
          </button>

          {/* Row 3: 1, 2, 3, Minus (−) */}
          {['1', '2', '3'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={!canInteract}
              onClick={() => onDigit(team.id, digit)}
              className={`${keyBase} ${digitKeyStyle} min-h-[46px] text-xl sm:text-2xl lg:text-3xl`}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={!canInteract}
            onClick={() => onToggleMinus(team.id)}
            aria-label={`Tanda minus untuk ${team.name}`}
            title="Tanda negatif (−)"
            className={`${keyBase} ${utilityKeyStyle} min-h-[46px] text-2xl sm:text-3xl`}
          >
            −
          </button>

          {/* Row 4: 0 (2 cols) + Jawab ✓ (2 cols) */}
          <button
            type="button"
            disabled={!canInteract}
            onClick={() => onDigit(team.id, '0')}
            className={`${keyBase} ${digitKeyStyle} col-span-2 min-h-[48px] text-xl sm:text-2xl lg:text-3xl`}
          >
            0
          </button>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSubmit(team.id)}
            className={`col-span-2 flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl font-display text-base font-extrabold tracking-wide transition-all duration-100 sm:text-lg lg:text-xl ${
              canSubmit
                ? `${theme.submitBg} ${theme.submitHover} ${theme.submitText} border-b-[3px] border-b-black/25 shadow-sm active:translate-y-[2px] active:border-b cursor-pointer`
                : canInteract
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Check className="h-5 w-5 stroke-[2.75] sm:h-6 sm:w-6" />
            <span>Jawab</span>
          </button>
        </div>

        {/* Eliminated Overlay Stamp */}
        {team.eliminated && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-b-xl bg-slate-900/10">
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white/95 px-4 py-2.5 text-sm font-extrabold text-slate-800 shadow-sm">
              <Trophy className="h-4 w-4 text-slate-400" />
              <span>GUGUR · {team.correctCount} Jawaban Benar</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
