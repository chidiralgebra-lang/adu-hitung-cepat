export type TeamColorKey = 'red' | 'blue' | 'green' | 'amber' | 'violet' | 'teal';

export type Operation = 'add' | 'sub' | 'mul' | 'div';

export type Difficulty = 'mudah' | 'sedang' | 'sulit';

export type QuestionMode = 'auto' | 'custom';

export type CustomQuestionOrder = 'sequential' | 'random';

export type GamePhase = 'LOBBY' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export interface TeamConfig {
  id: number;
  name: string;
  color: TeamColorKey;
}

export interface TeamState extends TeamConfig {
  timeRemaining: number; // integer seconds or fractional precision rounded cleanly
  input: string;
  eliminated: boolean;
  correctCount: number;
  wrongCount: number;
  eliminatedOrder?: number;
}

export interface MathQuestion {
  id: string;
  prompt: string; // e.g., "24 × 7 = ?"
  answer: number;
  operation?: Operation;
  isCustom?: boolean;
}

export interface CustomQuestionItem {
  id: string;
  prompt: string;
  answer: number;
}

export interface GameSettings {
  title: string;
  teamCount: 2 | 3;
  initialTimeSeconds: number;
  difficulty: Difficulty;
  questionMode: QuestionMode;
  customOrder: CustomQuestionOrder;
  enabledOperations: Record<Operation, boolean>;
  teams: [TeamConfig, TeamConfig, TeamConfig];
  customQuestions: CustomQuestionItem[];
  muted: boolean;
  uiScale: number; // percentage, e.g. 50..130, default 70
}

export interface FeedbackEvent {
  type: 'correct' | 'wrong' | 'eliminated' | 'skip';
  teamId?: number;
  teamName?: string;
  message: string;
  detail?: string;
  timestamp: number;
}
