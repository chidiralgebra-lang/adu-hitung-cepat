/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ArrowLeft,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LobbyScreen } from './components/LobbyScreen';
import { QuestionArena } from './components/QuestionArena';
import { TeacherPanel } from './components/TeacherPanel';
import { TeamColumn } from './components/TeamColumn';
import { VictoryModal } from './components/VictoryModal';
import type {
  FeedbackEvent,
  GamePhase,
  GameSettings,
  MathQuestion,
  TeamState,
} from './types/game';
import {
  DIFFICULTY_LABELS,
  PRESET_300_QUESTIONS,
  generateUniqueAutoDeck,
  shuffleArray,
} from './utils/questions';
import { soundEngine } from './utils/sound';

const STORAGE_KEY = 'adu_cepat_berhitung_settings_v5';
const PREV_STORAGE_KEY = 'adu_cepat_berhitung_settings_v4';
const WALLPAPER_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_3fzxdd3fzxdd3fzx_2152c8d0.jpeg';

const MIN_UI_SCALE = 50;
const MAX_UI_SCALE = 130;
const DEFAULT_UI_SCALE = 70;
const UI_SCALE_STEP = 10;

const DEFAULT_SETTINGS: GameSettings = {
  title: 'Adu Cepat Berhitung',
  teamCount: 2,
  initialTimeSeconds: 120,
  difficulty: 'sedang',
  questionMode: 'custom',
  customOrder: 'random',
  enabledOperations: {
    add: true,
    sub: true,
    mul: true,
    div: true,
  },
  teams: [
    { id: 1, name: 'Tim Merah', color: 'red' },
    { id: 2, name: 'Tim Biru', color: 'blue' },
    { id: 3, name: 'Tim Hijau', color: 'green' },
  ],
  customQuestions: PRESET_300_QUESTIONS,
  muted: false,
  uiScale: DEFAULT_UI_SCALE,
};

function loadSavedSettings(): GameSettings {
  try {
    const rawCurrent = localStorage.getItem(STORAGE_KEY);
    if (rawCurrent) {
      const parsed = JSON.parse(rawCurrent) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        enabledOperations: {
          ...DEFAULT_SETTINGS.enabledOperations,
          ...(parsed.enabledOperations ?? {}),
        },
        teams:
          Array.isArray(parsed.teams) && parsed.teams.length === 3
            ? (parsed.teams as GameSettings['teams'])
            : DEFAULT_SETTINGS.teams,
        customQuestions: Array.isArray(parsed.customQuestions)
          ? parsed.customQuestions
          : DEFAULT_SETTINGS.customQuestions,
        uiScale:
          typeof parsed.uiScale === 'number' && Number.isFinite(parsed.uiScale)
            ? Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, parsed.uiScale))
            : DEFAULT_UI_SCALE,
      };
    }

    // Carry over user preferences from v4 while refreshing to the updated 300-question bank
    const rawPrev = localStorage.getItem(PREV_STORAGE_KEY);
    if (rawPrev) {
      const prev = JSON.parse(rawPrev) as Partial<GameSettings>;
      return {
        ...DEFAULT_SETTINGS,
        title: prev.title ?? DEFAULT_SETTINGS.title,
        teamCount: prev.teamCount ?? DEFAULT_SETTINGS.teamCount,
        initialTimeSeconds:
          prev.initialTimeSeconds ?? DEFAULT_SETTINGS.initialTimeSeconds,
        muted: prev.muted ?? DEFAULT_SETTINGS.muted,
        uiScale:
          typeof prev.uiScale === 'number' && Number.isFinite(prev.uiScale)
            ? Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, prev.uiScale))
            : DEFAULT_UI_SCALE,
        teams:
          Array.isArray(prev.teams) && prev.teams.length === 3
            ? (prev.teams as GameSettings['teams'])
            : DEFAULT_SETTINGS.teams,
        customQuestions: PRESET_300_QUESTIONS,
      };
    }

    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [phase, setPhase] = useState<GamePhase>('LOBBY');
  const [teams, setTeams] = useState<TeamState[]>([]);
  const [activeTeamIndex, setActiveTeamIndex] = useState<number>(0);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(null);
  const [deckPosition, setDeckPosition] = useState<number>(1);
  const [deckTotal, setDeckTotal] = useState<number>(300);
  const [cycleCount, setCycleCount] = useState<number>(1);
  const [feedback, setFeedback] = useState<FeedbackEvent | null>(null);
  const [shakingTeamId, setShakingTeamId] = useState<number | null>(null);
  const [isTeacherPanelOpen, setIsTeacherPanelOpen] = useState<boolean>(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState<boolean>(false);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [isExpandedView, setIsExpandedView] = useState<boolean>(false);

  // Shuffled non-repeating deck refs: walks 0..N-1 then wraps cleanly back to 0 (the 1st question shown)
  const questionDeckRef = useRef<MathQuestion[]>([]);
  const deckCursorRef = useRef<number>(0);
  const deckConfigSignatureRef = useRef<string>('');
  const eliminationCounterRef = useRef<number>(0);
  const lastUrgentTickSecRef = useRef<number | null>(null);
  const feedbackTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);

  const isFullscreenActive = isNativeFullscreen || isExpandedView;

  // Listen for browser Fullscreen state changes
  useEffect(() => {
    const doc = document as FullscreenDocument;
    const handleFsChange = () => {
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      setIsNativeFullscreen(active);
      if (active) {
        setIsExpandedView(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDocument;
    const rootEl = document.documentElement as FullscreenElement;

    const currentlyNative = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    if (currentlyNative) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        setIsNativeFullscreen(false);
      }
      setIsExpandedView(false);
      return;
    }

    if (isExpandedView) {
      setIsExpandedView(false);
      return;
    }

    try {
      if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen();
        return;
      }
      if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
        return;
      }
      setIsExpandedView(true);
    } catch {
      // Fallback if embedded iframe restricts browser Fullscreen API
      setIsExpandedView(true);
    }
  }, [isExpandedView]);

  // Sync mute state & persist settings
  useEffect(() => {
    soundEngine.setMuted(settings.muted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Keep document title synced with custom game title
  useEffect(() => {
    document.title = `${settings.title || 'Adu Cepat Berhitung'} — Kompetisi Matematika`;
  }, [settings.title]);

  const deckConfigSignature = useMemo(() => {
    return JSON.stringify({
      mode: settings.questionMode,
      order: settings.customOrder,
      diff: settings.difficulty,
      ops: settings.enabledOperations,
      customIds: settings.customQuestions.map((q) => `${q.id}:${q.prompt}:${q.answer}`),
    });
  }, [
    settings.customOrder,
    settings.customQuestions,
    settings.difficulty,
    settings.enabledOperations,
    settings.questionMode,
  ]);

  const buildFreshDeck = useCallback((): MathQuestion[] => {
    if (
      settings.questionMode === 'custom' &&
      settings.customQuestions.length > 0
    ) {
      const mapped: MathQuestion[] = settings.customQuestions.map((item) => ({
        id: item.id,
        prompt: item.prompt,
        answer: item.answer,
        isCustom: true,
      }));
      return settings.customOrder === 'random' ? shuffleArray(mapped) : mapped;
    }

    // Auto mode also builds a full 300-question shuffled deck with zero repeats
    return generateUniqueAutoDeck(
      300,
      settings.difficulty,
      settings.enabledOperations
    );
  }, [
    settings.customOrder,
    settings.customQuestions,
    settings.difficulty,
    settings.enabledOperations,
    settings.questionMode,
  ]);

  const stampQuestionForDisplay = (q: MathQuestion, cycle: number, index: number): MathQuestion => ({
    ...q,
    id: `${q.id}-c${cycle}-i${index}-${Date.now()}`,
  });

  /** Initialize a fresh shuffled non-repeating deck and return its first question */
  const initQuestionDeck = useCallback((): MathQuestion => {
    const freshDeck = buildFreshDeck();
    questionDeckRef.current = freshDeck;
    deckCursorRef.current = 0;
    deckConfigSignatureRef.current = deckConfigSignature;
    setDeckTotal(freshDeck.length);
    setDeckPosition(1);
    setCycleCount(1);
    return stampQuestionForDisplay(freshDeck[0], 1, 0);
  }, [buildFreshDeck, deckConfigSignature]);

  /**
   * Advances to the next unseen question in the shuffled deck.
   * Never repeats any question until all questions (e.g., all 200) have been shown,
   * then wraps cleanly back to index 0 (the very first question that came out).
   */
  const advanceToNextQuestion = useCallback((): MathQuestion => {
    if (
      questionDeckRef.current.length === 0 ||
      deckConfigSignatureRef.current !== deckConfigSignature
    ) {
      return initQuestionDeck();
    }

    const deck = questionDeckRef.current;
    const nextIdx = deckCursorRef.current + 1;

    if (nextIdx >= deck.length) {
      // All questions have been shown — wrap back to the exact first question (index 0)
      deckCursorRef.current = 0;
      setDeckPosition(1);
      setCycleCount((c) => c + 1);
      return stampQuestionForDisplay(deck[0], cycleCount + 1, 0);
    }

    deckCursorRef.current = nextIdx;
    setDeckPosition(nextIdx + 1);
    return stampQuestionForDisplay(deck[nextIdx], cycleCount, nextIdx);
  }, [cycleCount, deckConfigSignature, initQuestionDeck]);

  const showFeedback = useCallback(
    (event: Omit<FeedbackEvent, 'timestamp'>, durationMs = 1350) => {
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
      setFeedback({ ...event, timestamp: Date.now() });
      feedbackTimeoutRef.current = window.setTimeout(() => {
        setFeedback(null);
        feedbackTimeoutRef.current = null;
      }, durationMs);
    },
    []
  );

  const triggerShake = useCallback((teamId: number) => {
    if (shakeTimeoutRef.current !== null) {
      window.clearTimeout(shakeTimeoutRef.current);
    }
    setShakingTeamId(teamId);
    shakeTimeoutRef.current = window.setTimeout(() => {
      setShakingTeamId(null);
      shakeTimeoutRef.current = null;
    }, 420);
  }, []);

  const findNextActiveTeamIndex = useCallback(
    (teamList: TeamState[], fromIndex: number): number => {
      const n = teamList.length;
      for (let step = 1; step <= n; step++) {
        const candidateIdx = (fromIndex + step) % n;
        if (!teamList[candidateIdx].eliminated) {
          return candidateIdx;
        }
      }
      return fromIndex;
    },
    []
  );

  const startNewMatch = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playStart();
    soundEngine.startMatchMusic();

    const initialTeams: TeamState[] = settings.teams
      .slice(0, settings.teamCount)
      .map((cfg, idx) => ({
        id: cfg.id,
        name: cfg.name.trim() || `Tim ${idx + 1}`,
        color: cfg.color,
        timeRemaining: settings.initialTimeSeconds,
        input: '',
        eliminated: false,
        correctCount: 0,
        wrongCount: 0,
      }));

    eliminationCounterRef.current = 0;
    lastUrgentTickSecRef.current = null;
    setTeams(initialTeams);
    setActiveTeamIndex(0);
    setWinnerId(null);
    setFeedback(null);
    setShakingTeamId(null);
    setIsManuallyPaused(false);
    setCurrentQuestion(initQuestionDeck());
    setPhase('PLAYING');
  }, [
    initQuestionDeck,
    settings.initialTimeSeconds,
    settings.teamCount,
    settings.teams,
  ]);

  const handleReturnToLobby = useCallback(() => {
    soundEngine.stopMatchMusic();
    soundEngine.stopVictoryTrack();
    setPhase('LOBBY');
    setIsManuallyPaused(false);
    setFeedback(null);
    setWinnerId(null);
    lastUrgentTickSecRef.current = null;
  }, []);

  // Effective running state: timer ticks ONLY when playing, not manually paused, and panel closed
  const isClockRunning =
    phase === 'PLAYING' && !isManuallyPaused && !isTeacherPanelOpen;

  // Keep looping match music synced with game lifecycle (pause during pause/panel, stop on Victory/Lobby)
  useEffect(() => {
    if (phase === 'VICTORY' || phase === 'LOBBY') {
      soundEngine.stopMatchMusic();
    } else if (isClockRunning) {
      soundEngine.resumeMatchMusic();
    } else {
      soundEngine.pauseMatchMusic();
    }
  }, [isClockRunning, phase]);

  // Stop background audio cleanly if component unmounts
  useEffect(() => {
    return () => {
      soundEngine.stopMatchMusic();
      soundEngine.stopVictoryTrack();
    };
  }, []);

  // Drift-free chess-clock countdown loop
  useEffect(() => {
    if (!isClockRunning) return;

    let lastTimestamp = performance.now();

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const deltaSeconds = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      setTeams((prevTeams) => {
        const active = prevTeams[activeTeamIndex];
        if (!active || active.eliminated) return prevTeams;

        const nextTime = Math.max(0, active.timeRemaining - deltaSeconds);

        // Trigger urgent tick sound once per second when remaining < 10s and > 0
        const wholeSec = Math.ceil(nextTime);
        if (nextTime > 0 && wholeSec < 10 && wholeSec !== lastUrgentTickSecRef.current) {
          lastUrgentTickSecRef.current = wholeSec;
          soundEngine.playUrgentTick(wholeSec);
        }

        return prevTeams.map((t, idx) =>
          idx === activeTeamIndex
            ? {
                ...t,
                timeRemaining: nextTime,
                ...(nextTime <= 0
                  ? {
                      eliminated: true,
                      input: '',
                      eliminatedOrder: ++eliminationCounterRef.current,
                    }
                  : {}),
              }
            : t
        );
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [activeTeamIndex, isClockRunning]);

  // Watch for elimination & victory transitions after timer updates or manual time adjustments
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'PAUSED') return;
    if (teams.length === 0) return;

    const survivors = teams.filter((t) => !t.eliminated);
    if (survivors.length === 1) {
      soundEngine.stopMatchMusic();
      setWinnerId(survivors[0].id);
      setPhase('VICTORY');
      setIsManuallyPaused(false);
      setIsTeacherPanelOpen(false);
      soundEngine.playVictoryTrack();
      return;
    }

    const currentActive = teams[activeTeamIndex];
    if (currentActive && currentActive.eliminated && survivors.length > 1) {
      soundEngine.playEliminated();
      lastUrgentTickSecRef.current = null;
      const nextIdx = findNextActiveTeamIndex(teams, activeTeamIndex);
      setActiveTeamIndex(nextIdx);
      setCurrentQuestion(advanceToNextQuestion());
      showFeedback(
        {
          type: 'eliminated',
          teamId: currentActive.id,
          teamName: currentActive.name,
          message: `WAKTU HABIS! ${currentActive.name} Gugur`,
          detail: `Giliran lanjut ke ${teams[nextIdx].name}`,
        },
        2200
      );
    }
  }, [
    activeTeamIndex,
    advanceToNextQuestion,
    findNextActiveTeamIndex,
    phase,
    showFeedback,
    teams,
  ]);

  const activeTeam = teams[activeTeamIndex];

  // Built-in per-team keyboard handlers
  const handleDigit = useCallback(
    (teamId: number, digit: string) => {
      if (!isClockRunning) return;
      soundEngine.unlock();
      soundEngine.playKeyClick(false);

      setTeams((prev) =>
        prev.map((t, idx) => {
          if (idx !== activeTeamIndex || t.id !== teamId || t.eliminated) return t;
          if (t.input.length >= 8) return t;
          if (t.input === '0') return { ...t, input: digit };
          if (t.input === '-0') return { ...t, input: `-${digit}` };
          return { ...t, input: t.input + digit };
        })
      );
    },
    [activeTeamIndex, isClockRunning]
  );

  const handleToggleMinus = useCallback(
    (teamId: number) => {
      if (!isClockRunning) return;
      soundEngine.unlock();
      soundEngine.playKeyClick(true);

      setTeams((prev) =>
        prev.map((t, idx) => {
          if (idx !== activeTeamIndex || t.id !== teamId || t.eliminated) return t;
          if (t.input.startsWith('-')) {
            return { ...t, input: t.input.slice(1) };
          }
          return { ...t, input: `-${t.input}` };
        })
      );
    },
    [activeTeamIndex, isClockRunning]
  );

  const handleBackspace = useCallback(
    (teamId: number) => {
      if (!isClockRunning) return;
      soundEngine.unlock();
      soundEngine.playKeyClick(true);

      setTeams((prev) =>
        prev.map((t, idx) => {
          if (idx !== activeTeamIndex || t.id !== teamId || t.eliminated) return t;
          return { ...t, input: t.input.slice(0, -1) };
        })
      );
    },
    [activeTeamIndex, isClockRunning]
  );

  const handleClear = useCallback(
    (teamId: number) => {
      if (!isClockRunning) return;
      soundEngine.unlock();
      soundEngine.playKeyClick(true);

      setTeams((prev) =>
        prev.map((t, idx) => {
          if (idx !== activeTeamIndex || t.id !== teamId || t.eliminated) return t;
          return { ...t, input: '' };
        })
      );
    },
    [activeTeamIndex, isClockRunning]
  );

  const handleSubmit = useCallback(
    (teamId: number) => {
      if (!isClockRunning || !currentQuestion) return;
      const team = teams[activeTeamIndex];
      if (!team || team.id !== teamId || team.eliminated) return;
      if (!team.input || team.input === '-') return;

      const parsed = Number(team.input);
      if (!Number.isFinite(parsed)) return;

      soundEngine.unlock();

      if (parsed === currentQuestion.answer) {
        soundEngine.playCorrect();
        lastUrgentTickSecRef.current = null;

        const updatedTeams = teams.map((t, idx) =>
          idx === activeTeamIndex
            ? { ...t, input: '', correctCount: t.correctCount + 1 }
            : t
        );
        const nextIdx = findNextActiveTeamIndex(updatedTeams, activeTeamIndex);

        setTeams(updatedTeams);
        setActiveTeamIndex(nextIdx);
        setCurrentQuestion(advanceToNextQuestion());
        showFeedback(
          {
            type: 'correct',
            teamId: team.id,
            teamName: team.name,
            message: 'BENAR!',
            detail: `Giliran ${updatedTeams[nextIdx].name}`,
          },
          1350
        );
      } else {
        soundEngine.playWrong();
        triggerShake(team.id);

        setTeams((prev) =>
          prev.map((t, idx) =>
            idx === activeTeamIndex
              ? { ...t, input: '', wrongCount: t.wrongCount + 1 }
              : t
          )
        );
        showFeedback(
          {
            type: 'wrong',
            teamId: team.id,
            teamName: team.name,
            message: 'SALAH! Coba lagi',
            detail: `${team.name} tetap menjawab`,
          },
          1300
        );
      }
    },
    [
      activeTeamIndex,
      advanceToNextQuestion,
      currentQuestion,
      findNextActiveTeamIndex,
      isClockRunning,
      showFeedback,
      teams,
      triggerShake,
    ]
  );

  // Physical keyboard support for the active team on laptop/desktop
  useEffect(() => {
    if (!isClockRunning || !activeTeam) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(activeTeam.id, e.key);
      } else if (e.key === '-') {
        e.preventDefault();
        handleToggleMinus(activeTeam.id);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace(activeTeam.id);
      } else if (e.key === 'Delete' || e.key === 'Escape') {
        e.preventDefault();
        handleClear(activeTeam.id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit(activeTeam.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTeam,
    handleBackspace,
    handleClear,
    handleDigit,
    handleSubmit,
    handleToggleMinus,
    isClockRunning,
  ]);

  // Teacher Panel controls
  const handleToggleTeacherPanel = () => {
    soundEngine.unlock();
    setIsTeacherPanelOpen((open) => !open);
  };

  const handleToggleManualPause = () => {
    if (phase === 'LOBBY' || phase === 'VICTORY') return;
    setIsManuallyPaused((prev) => {
      const next = !prev;
      setPhase(next ? 'PAUSED' : 'PLAYING');
      return next;
    });
  };

  const handleSkipQuestion = () => {
    if (phase === 'LOBBY' || phase === 'VICTORY') return;
    soundEngine.playKeyClick(true);
    setTeams((prev) =>
      prev.map((t, idx) => (idx === activeTeamIndex ? { ...t, input: '' } : t))
    );
    setCurrentQuestion(advanceToNextQuestion());
    showFeedback(
      {
        type: 'skip',
        message: 'Soal dilewati oleh Guru',
      },
      1200
    );
  };

  const handleAdjustTeamTime = (teamId: number, deltaSeconds: number) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const nextTime = Math.max(0, Math.min(999, t.timeRemaining + deltaSeconds));
        const becameEliminated = nextTime <= 0;
        return {
          ...t,
          timeRemaining: nextTime,
          eliminated: becameEliminated,
          ...(becameEliminated && !t.eliminated
            ? { eliminatedOrder: ++eliminationCounterRef.current, input: '' }
            : {}),
        };
      })
    );
  };

  const handleToggleMute = () => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleZoomOut = () => {
    setSettings((prev) => ({
      ...prev,
      uiScale: Math.max(MIN_UI_SCALE, prev.uiScale - UI_SCALE_STEP),
    }));
  };

  const handleZoomIn = () => {
    setSettings((prev) => ({
      ...prev,
      uiScale: Math.min(MAX_UI_SCALE, prev.uiScale + UI_SCALE_STEP),
    }));
  };

  const handleResetZoom = () => {
    setSettings((prev) => ({ ...prev, uiScale: DEFAULT_UI_SCALE }));
  };

  const scaleFactor =
    Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, settings.uiScale || DEFAULT_UI_SCALE)) /
    100;

  const questionModeLabel = useMemo(() => {
    if (settings.questionMode === 'custom') {
      return `Bank Soal (${
        settings.customOrder === 'sequential' ? 'Berurutan' : 'Acak Tanpa Ulang'
      })`;
    }
    return `Acak Otomatis · ${DIFFICULTY_LABELS[settings.difficulty].name}`;
  }, [settings.customOrder, settings.difficulty, settings.questionMode]);

  const effectiveArenaPhase: GamePhase =
    phase === 'PLAYING' && (isTeacherPanelOpen || isManuallyPaused)
      ? 'PAUSED'
      : phase;

  const winnerTeam = useMemo(
    () => teams.find((t) => t.id === winnerId) ?? null,
    [teams, winnerId]
  );

  const totalQuestionsAnswered = useMemo(
    () => teams.reduce((acc, t) => acc + t.correctCount, 0),
    [teams]
  );

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-slate-950 ${
        isExpandedView ? 'fixed inset-0 z-40' : ''
      }`}
    >
      {/* Full-Bleed Custom Wallpaper */}
      <img
        src={WALLPAPER_IMAGE}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
      />
      {/* Measured atmospheric scrim so the wallpaper shines while foreground cards stay razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/20 to-slate-950/45"
      />

      <div
        className="relative z-10 flex flex-col overflow-hidden bg-transparent text-slate-900"
        style={{
          width: `${100 / scaleFactor}%`,
          height: `${100 / scaleFactor}%`,
          transform: `scale(${scaleFactor})`,
          transformOrigin: 'top left',
        }}
      >
        {/* Subtle Joyful 4-Color Top Accent Strip */}
        <div
          aria-hidden="true"
          className="h-1 w-full flex-none bg-gradient-to-r from-rose-500 via-amber-400 via-sky-500 to-emerald-500"
        />

        {/* Compact Single-Row Top Bar */}
        <header className="flex h-14 flex-none items-center justify-between gap-4 border-b border-amber-200/70 bg-white/90 px-4 shadow-sm backdrop-blur-md sm:px-6">
          {/* Zone 1: Back Button (in-match) + Brand Title */}
          <div className="flex min-w-0 items-center gap-3">
            {phase !== 'LOBBY' && (
              <button
                type="button"
                onClick={handleReturnToLobby}
                aria-label="Kembali ke halaman lobi"
                title="Kembali ke Lobi"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:bg-slate-100 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Kembali</span>
              </button>
            )}
            <span className="truncate font-display text-lg font-black tracking-tight text-indigo-950 whitespace-nowrap sm:text-xl">
              {settings.title || 'Adu Cepat Berhitung'}
            </span>
          </div>

          {/* Zone 2: Quick In-Match Controls (Only during active match) */}
          {phase !== 'LOBBY' && (
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={handleToggleManualPause}
                disabled={phase === 'VICTORY'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isManuallyPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Lanjutkan</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Jeda</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSkipQuestion}
                disabled={phase === 'VICTORY'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Lewati Soal</span>
              </button>
            </div>
          )}

          {/* Zone 3: Zoom + Fullscreen + Audio Toggle + Teacher Panel Button */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Compact App Size / Zoom Controls */}
            <div
              className="inline-flex h-10 items-center overflow-hidden rounded-xl border border-slate-200 bg-white"
              role="group"
              aria-label="Ukuran tampilan aplikasi"
            >
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={settings.uiScale <= MIN_UI_SCALE}
                aria-label="Perkecil ukuran aplikasi"
                title="Perkecil ukuran aplikasi"
                className="inline-flex h-full w-9 items-center justify-center text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                title="Klik untuk kembali ke ukuran default 70%"
                className="inline-flex h-full min-w-[48px] items-center justify-center border-x border-slate-200 px-2 font-mono text-xs font-bold text-slate-800 tabular-nums transition-colors hover:bg-slate-100 cursor-pointer"
              >
                {settings.uiScale}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={settings.uiScale >= MAX_UI_SCALE}
                aria-label="Perbesar ukuran aplikasi"
                title="Perbesar ukuran aplikasi"
                className="inline-flex h-full w-9 items-center justify-center text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreenActive ? 'Keluar dari Layar Penuh' : 'Mode Layar Penuh'}
              title={isFullscreenActive ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isFullscreenActive
                  ? 'border-slate-900 bg-slate-100 text-slate-900 hover:bg-slate-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isFullscreenActive ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Keluar Penuh</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Layar Penuh</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={settings.muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
              title={settings.muted ? 'Suara Mati (Klik untuk menyalakan)' : 'Suara Aktif'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                settings.muted
                  ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {settings.muted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleTeacherPanel}
              aria-label="Buka Panel Guru"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm"
            >
              <Lock className="h-4 w-4" />
              <span>Panel Guru</span>
            </button>
          </div>
        </header>

      {/* Main Content Area */}
      {phase === 'LOBBY' ? (
        <LobbyScreen
          settings={settings}
          onUpdateSettings={setSettings}
          onStartMatch={startNewMatch}
          onOpenTeacherPanel={() => setIsTeacherPanelOpen(true)}
        />
      ) : (
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Top Zone: Giant Question Card & Turn Banner */}
          <QuestionArena
            question={currentQuestion}
            deckPosition={deckPosition}
            deckTotal={deckTotal}
            cycleCount={cycleCount}
            activeTeam={activeTeam}
            phase={effectiveArenaPhase}
            feedback={feedback}
            questionModeLabel={questionModeLabel}
          />

          {/* Bottom Zone: Multi-Team Side-by-Side Built-In Keyboards (2 or 3 Columns) */}
          <section
            aria-label="Area Keyboard Tim"
            className="min-h-0 flex-1 px-3 pb-3 pt-1 sm:px-6 sm:pb-4"
          >
            <div
              className={`mx-auto grid h-full w-full max-w-7xl gap-3 sm:gap-4 ${
                teams.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {teams.map((team, idx) => (
                <TeamColumn
                  key={team.id}
                  team={team}
                  initialTimeSeconds={settings.initialTimeSeconds}
                  isActiveTurn={idx === activeTeamIndex}
                  isGamePlaying={isClockRunning}
                  isShaking={shakingTeamId === team.id}
                  isThreeTeams={teams.length === 3}
                  onDigit={handleDigit}
                  onToggleMinus={handleToggleMinus}
                  onBackspace={handleBackspace}
                  onClear={handleClear}
                  onSubmit={handleSubmit}
                />
              ))}
            </div>
          </section>
        </main>
      )}

      {/* Teacher Control Panel Drawer */}
      <TeacherPanel
        isOpen={isTeacherPanelOpen}
        phase={phase}
        settings={settings}
        teams={teams}
        isManuallyPaused={isManuallyPaused}
        onClose={() => setIsTeacherPanelOpen(false)}
        onUpdateSettings={setSettings}
        onAdjustTeamTime={handleAdjustTeamTime}
        onTogglePause={handleToggleManualPause}
        onSkipQuestion={handleSkipQuestion}
        onResetMatch={startNewMatch}
        onReturnToLobby={handleReturnToLobby}
      />

      {/* Victory Celebration Overlay */}
      {phase === 'VICTORY' && winnerTeam && (
        <VictoryModal
          winner={winnerTeam}
          teams={teams}
          totalQuestionsAnswered={totalQuestionsAnswered}
          onPlayAgain={startNewMatch}
          onReturnToLobby={handleReturnToLobby}
        />
      )}
      </div>
    </div>
  );
}
