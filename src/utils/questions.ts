import type {
  CustomQuestionItem,
  Difficulty,
  MathQuestion,
  Operation,
} from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randNonZero(min: number, max: number): number {
  let n = 0;
  while (n === 0) {
    n = randInt(min, max);
  }
  return n;
}

function makeId(prefix = 'q'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Format right-hand operand with parentheses if negative (e.g. 12 + (-7)) */
function formatRightOperand(n: number): string {
  return n < 0 ? `(${n})` : `${n}`;
}

/** Fisher-Yates unbiased shuffle returning a new array */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const OPERATION_LABELS: Record<Operation, { symbol: string; name: string }> = {
  add: { symbol: '+', name: 'Penjumlahan' },
  sub: { symbol: '-', name: 'Pengurangan' },
  mul: { symbol: '×', name: 'Perkalian' },
  div: { symbol: '÷', name: 'Pembagian' },
};

export const DIFFICULTY_LABELS: Record<
  Difficulty,
  { name: string; description: string }
> = {
  mudah: {
    name: 'Mudah',
    description: 'Tambah/kurang (-15 s.d. 15), kali (-9 s.d. 9), bagi (2 s.d. 9, terbagi ≤ 100)',
  },
  sedang: {
    name: 'Sedang',
    description: 'Tambah/kurang (-30 s.d. 30), kali (-15 s.d. 15), bagi (-9 s.d. 9, terbagi -100 s.d. 100)',
  },
  sulit: {
    name: 'Sulit',
    description: 'Tambah/kurang (-50 s.d. 50), kali (-20 s.d. 20), bagi (-10 s.d. 10, terbagi -100 s.d. 100)',
  },
};

/**
 * Deterministically builds exactly 300 unique, mathematically verified arithmetic questions:
 * - 75 Penjumlahan (+) dengan bilangan dari -50 sampai 50
 * - 75 Pengurangan (-) dengan bilangan dari -50 sampai 50
 * - 75 Perkalian (×) dengan bilangan dari -20 sampai 20
 * - 75 Pembagian (÷) bilangan bulat tanpa koma (hasil bulat)
 */
export function createPreset300Questions(): CustomQuestionItem[] {
  const seen = new Set<string>();
  const questions: CustomQuestionItem[] = [];

  const pushUnique = (prompt: string, answer: number, tag: string) => {
    if (seen.has(prompt)) return false;
    seen.add(prompt);
    questions.push({
      id: `preset-${tag}-${questions.length + 1}`,
      prompt,
      answer,
    });
    return true;
  };

  // 1) 75 Penjumlahan (+): semua bilangan di rentang -50 sampai 50
  const addPairs: Array<[number, number]> = [
    // Positif + Positif (20)
    [12, 19], [18, 27], [24, 15], [29, 17], [33, 14],
    [36, 12], [41, 9], [25, 25], [44, 6], [38, 11],
    [16, 34], [27, 23], [45, 5], [19, 31], [48, 2],
    [37, 28], [46, 39], [29, 43], [35, 47], [49, 36],
    // Positif + Negatif (20)
    [35, -18], [42, -27], [28, -39], [19, -44], [50, -33],
    [14, -29], [23, -48], [31, -15], [47, -28], [12, -37],
    [39, -50], [26, -19], [44, -49], [17, -25], [30, -42],
    [48, -19], [21, -36], [33, -47], [15, -41], [43, -24],
    // Negatif + Positif (20)
    [-24, 38], [-45, 29], [-32, 50], [-19, 41], [-50, 36],
    [-27, 15], [-38, 22], [-14, 47], [-41, 18], [-33, 33],
    [-46, 27], [-17, 39], [-29, 44], [-48, 19], [-22, 46],
    [-35, 16], [-13, 38], [-44, 31], [-26, 49], [-39, 25],
    // Negatif + Negatif (15)
    [-12, -19], [-25, -17], [-34, -16], [-28, -21], [-40, -10],
    [-15, -35], [-23, -27], [-31, -18], [-42, -8], [-26, -24],
    [-37, -14], [-45, -29], [-19, -43], [-38, -22], [-47, -16],
  ];
  for (const [a, b] of addPairs) {
    pushUnique(`${a} + ${formatRightOperand(b)} = ?`, a + b, 'add');
  }

  // 2) 75 Pengurangan (-): semua bilangan di rentang -50 sampai 50
  const subPairs: Array<[number, number]> = [
    // Positif - Positif (20)
    [45, 18], [50, 27], [38, 19], [42, 29], [34, 48],
    [25, 39], [17, 44], [29, 50], [12, 36], [41, 16],
    [33, 49], [22, 47], [48, 35], [15, 28], [39, 46],
    [47, 23], [31, 45], [19, 37], [44, 17], [26, 49],
    // Positif - Negatif (20)
    [18, -14], [25, -19], [32, -15], [14, -28], [40, -10],
    [22, -25], [35, -12], [11, -34], [29, -21], [46, -4],
    [19, -27], [33, -17], [8, -42], [24, -26], [37, -13],
    [41, -19], [16, -33], [27, -24], [48, -15], [13, -38],
    // Negatif - Positif (20)
    [-15, 22], [-28, 17], [-34, 16], [-19, 25], [-41, 9],
    [-23, 27], [-30, 18], [-12, 35], [-44, 6], [-26, 24],
    [-37, 15], [-18, 33], [-45, 14], [-21, 39], [-32, 26],
    [-14, 42], [-49, 11], [-27, 31], [-36, 19], [-24, 38],
    // Negatif - Negatif (15)
    [-18, -25], [-32, -19], [-45, -28], [-21, -37], [-50, -34],
    [-14, -40], [-39, -15], [-27, -48], [-33, -33], [-42, -17],
    [-29, -44], [-47, -23], [-16, -38], [-35, -49], [-41, -26],
  ];
  for (const [a, b] of subPairs) {
    pushUnique(`${a} - ${formatRightOperand(b)} = ?`, a - b, 'sub');
  }

  // 3) 75 Perkalian (×): semua bilangan di rentang -20 sampai 20
  const mulPairs: Array<[number, number]> = [
    // Positif × Positif (20)
    [6, 7], [8, 9], [12, 6], [14, 5], [15, 8],
    [16, 7], [17, 6], [18, 5], [19, 4], [20, 9],
    [13, 12], [15, 14], [18, 11], [16, 15], [20, 17],
    [11, 14], [13, 9], [17, 8], [19, 7], [14, 12],
    // Positif × Negatif (20)
    [7, -8], [9, -6], [12, -7], [14, -6], [15, -9],
    [18, -4], [20, -6], [11, -13], [16, -5], [19, -3],
    [13, -8], [17, -4], [10, -19], [8, -17], [12, -15],
    [14, -11], [18, -7], [20, -14], [9, -16], [15, -13],
    // Negatif × Positif (20)
    [-6, 9], [-8, 12], [-11, 7], [-14, 8], [-15, 6],
    [-17, 5], [-19, 6], [-20, 8], [-13, 9], [-16, 11],
    [-7, 14], [-9, 13], [-12, 16], [-18, 9], [-10, 17],
    [-15, 11], [-19, 8], [-14, 13], [-16, 6], [-20, 12],
    // Negatif × Negatif (15)
    [-7, -9], [-8, -11], [-12, -8], [-14, -7], [-15, -12],
    [-16, -6], [-18, -9], [-19, -5], [-20, -13], [-17, -10],
    [-13, -11], [-11, -15], [-14, -9], [-18, -6], [-12, -14],
  ];
  for (const [a, b] of mulPairs) {
    pushUnique(`${a} × ${formatRightOperand(b)} = ?`, a * b, 'mul');
  }

  // 4) 75 Pembagian (÷): angka yang dibagi (-100 s.d. 100), pembagi (-10 s.d. 10, bukan 0), hasil bulat
  const divPairs: Array<[number, number]> = [
    // Positif ÷ Positif (25) — [divisor, quotient] -> dividend = divisor * quotient ∈ [1..100]
    [2, 18], [2, 27], [2, 39], [2, 46], [3, 14],
    [3, 21], [3, 28], [3, 32], [4, 9], [4, 15],
    [4, 21], [4, 24], [5, 11], [5, 16], [5, 19],
    [6, 8], [6, 13], [6, 16], [7, 8], [7, 13],
    [8, 9], [8, 12], [9, 7], [9, 11], [10, 9],
    // Negatif ÷ Positif (20) — dividend ∈ [-100..-1], divisor ∈ [2..10]
    [2, -19], [2, -34], [2, -48], [3, -15], [3, -24],
    [3, -31], [4, -13], [4, -18], [4, -25], [5, -14],
    [5, -18], [6, -9], [6, -14], [7, -9], [7, -14],
    [8, -7], [8, -11], [9, -8], [9, -10], [10, -8],
    // Positif ÷ Negatif (15) — dividend ∈ [1..100], divisor ∈ [-10..-2]
    [-2, -23], [-2, -45], [-3, -17], [-3, -29], [-4, -14],
    [-4, -22], [-5, -13], [-5, -20], [-6, -11], [-6, -15],
    [-7, -11], [-8, -8], [-8, -12], [-9, -9], [-10, -7],
    // Negatif ÷ Negatif (15, hasil positif) — dividend ∈ [-100..-1], divisor ∈ [-10..-2]
    [-2, 16], [-2, 37], [-3, 19], [-3, 33], [-4, 17],
    [-4, 23], [-5, 12], [-5, 17], [-6, 12], [-7, 12],
    [-8, 6], [-8, 10], [-9, 6], [-9, 11], [-10, 10],
  ];
  for (const [divisor, quotient] of divPairs) {
    const dividend = divisor * quotient;
    pushUnique(
      `${dividend} ÷ ${formatRightOperand(divisor)} = ?`,
      quotient,
      'div'
    );
  }

  return questions;
}

export const PRESET_300_QUESTIONS: CustomQuestionItem[] = createPreset300Questions();

export function generateAutoQuestion(
  difficulty: Difficulty,
  enabledOperations: Record<Operation, boolean>,
  previousPrompt?: string
): MathQuestion {
  const activeOps = (Object.keys(enabledOperations) as Operation[]).filter(
    (op) => enabledOperations[op]
  );
  const ops: Operation[] = activeOps.length > 0 ? activeOps : ['add'];

  for (let attempt = 0; attempt < 8; attempt++) {
    const op = ops[randInt(0, ops.length - 1)];
    const generated = buildQuestionByOp(op, difficulty);
    if (generated.prompt !== previousPrompt || attempt === 7) {
      return generated;
    }
  }

  return buildQuestionByOp(ops[0], difficulty);
}

/**
 * Generates a shuffled deck of `count` (default 300) unique questions
 * for Auto mode so questions never repeat until the entire deck is exhausted
 * and wraps back to the first question.
 */
export function generateUniqueAutoDeck(
  count: number,
  difficulty: Difficulty,
  enabledOperations: Record<Operation, boolean>
): MathQuestion[] {
  const activeOps = (Object.keys(enabledOperations) as Operation[]).filter(
    (op) => enabledOperations[op]
  );
  const ops: Operation[] = activeOps.length > 0 ? activeOps : ['add'];

  const seen = new Set<string>();
  const deck: MathQuestion[] = [];
  const maxAttempts = count * 25;

  for (let attempt = 0; attempt < maxAttempts && deck.length < count; attempt++) {
    const op = ops[attempt % ops.length];
    const q = buildQuestionByOp(op, difficulty);
    if (!seen.has(q.prompt)) {
      seen.add(q.prompt);
      deck.push(q);
    }
  }

  // Fallback within the same selected operations if a narrow difficulty tier runs out of unique pairs
  let fallbackAttempts = 0;
  while (deck.length < count && fallbackAttempts < count * 15) {
    fallbackAttempts++;
    const op = ops[fallbackAttempts % ops.length];
    const q = buildQuestionByOp(op, 'sulit');
    if (!seen.has(q.prompt)) {
      seen.add(q.prompt);
      deck.push(q);
    }
  }

  return shuffleArray(deck);
}

function buildQuestionByOp(op: Operation, difficulty: Difficulty): MathQuestion {
  let a = 0;
  let b = 0;
  let answer = 0;
  let symbol = '+';

  if (op === 'add') {
    // Penjumlahan: bilangan dari -50 sampai 50
    symbol = '+';
    const limit = difficulty === 'mudah' ? 15 : difficulty === 'sedang' ? 30 : 50;
    a = randNonZero(-limit, limit);
    b = randNonZero(-limit, limit);
    answer = a + b;
  } else if (op === 'sub') {
    // Pengurangan: bilangan dari -50 sampai 50
    symbol = '-';
    const limit = difficulty === 'mudah' ? 15 : difficulty === 'sedang' ? 30 : 50;
    a = randNonZero(-limit, limit);
    b = randNonZero(-limit, limit);
    answer = a - b;
  } else if (op === 'mul') {
    // Perkalian: bilangan dari -20 sampai 20
    symbol = '×';
    const limit = difficulty === 'mudah' ? 9 : difficulty === 'sedang' ? 15 : 20;
    a = randNonZero(-limit, limit);
    b = randNonZero(-limit, limit);
    answer = a * b;
  } else {
    // Pembagian bulat: angka yang dibagi (-100 s.d. 100), pembagi (-10 s.d. 10, bukan 0)
    symbol = '÷';
    const divLimit = difficulty === 'sulit' ? 10 : 9;
    let divisor = 2;
    if (difficulty === 'mudah') {
      divisor = randInt(2, divLimit);
    } else {
      const mag = randInt(2, divLimit);
      divisor = Math.random() < 0.5 ? -mag : mag;
    }

    const maxQuotient = Math.floor(100 / Math.abs(divisor));
    const cappedQuot =
      difficulty === 'mudah'
        ? Math.min(10, maxQuotient)
        : difficulty === 'sedang'
          ? Math.min(15, maxQuotient)
          : maxQuotient;

    let quotient = 2;
    if (difficulty === 'mudah') {
      quotient = randInt(2, Math.max(2, cappedQuot));
    } else {
      const qMag = randInt(2, Math.max(2, cappedQuot));
      quotient = Math.random() < 0.5 ? -qMag : qMag;
    }

    a = divisor * quotient;
    b = divisor;
    answer = quotient;
  }

  return {
    id: makeId('auto'),
    prompt: `${a} ${symbol} ${formatRightOperand(b)} = ?`,
    answer,
    operation: op,
    isCustom: false,
  };
}

/** Ensure custom prompt looks consistent on the big card */
export function formatQuestionPrompt(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  if (cleaned.includes('=')) return cleaned;
  return `${cleaned} = ?`;
}

export interface CsvParseResult {
  items: CustomQuestionItem[];
  skippedLines: number;
}

/** Parse CSV or multi-line text formatted as "soal,jawaban" or "soal;jawaban" */
export function parseQuestionsFromCsv(rawText: string): CsvParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const items: CustomQuestionItem[] = [];
  let skippedLines = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lastComma = line.lastIndexOf(',');
    const lastSemi = line.lastIndexOf(';');
    const sepIndex = Math.max(lastComma, lastSemi);

    if (sepIndex <= 0) {
      skippedLines++;
      continue;
    }

    const left = line.slice(0, sepIndex).replace(/^["']|["']$/g, '').trim();
    const right = line.slice(sepIndex + 1).replace(/^["']|["']$/g, '').trim();

    if (
      i === 0 &&
      /^(soal|pertanyaan|question)/i.test(left) &&
      /^(jawaban|answer|kunci)/i.test(right)
    ) {
      continue;
    }

    const numericAnswer = Number(right);
    if (!left || right === '' || !Number.isFinite(numericAnswer) || !Number.isInteger(numericAnswer)) {
      skippedLines++;
      continue;
    }

    items.push({
      id: makeId('csv'),
      prompt: formatQuestionPrompt(left),
      answer: numericAnswer,
    });
  }

  return { items, skippedLines };
}

export const SAMPLE_CSV_CONTENT = [
  'soal,jawaban',
  '35 + (-18),17',
  '-24 + 38,14',
  '25 - (-19),44',
  '-32 - 15,-47',
  '14 × (-6),-84',
  '-12 × (-8),96',
  '-72 ÷ 8,-9',
  '96 ÷ (-8),-12',
].join('\n');

export function downloadSampleCsv(): void {
  const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'contoh_soal_adu_cepat_berhitung.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
