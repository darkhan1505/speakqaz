export interface WordFeedback {
  word: string;
  ok: boolean;
  hintKk: string;
}

export function normalizeWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

/** Pure-code scoring: align each target word to its best unused transcript word. */
export function scorePronunciation(target: string, transcript: string): { score: number; wordFeedback: WordFeedback[] } {
  const targetWords = normalizeWords(target);
  const heard = normalizeWords(transcript);
  const used = new Set<number>();
  let total = 0;
  const wordFeedback = targetWords.map((word, ti) => {
    let best = -1;
    let bestSim = 0;
    // prefer candidates near the same position
    heard.forEach((h, hi) => {
      if (used.has(hi)) return;
      const s = similarity(word, h) - Math.abs(hi - ti) * 0.01;
      if (s > bestSim) {
        bestSim = s;
        best = hi;
      }
    });
    const sim = best >= 0 ? Math.max(0, similarity(word, heard[best])) : 0;
    if (best >= 0 && sim >= 0.5) used.add(best);
    total += sim;
    const ok = sim >= 0.8;
    let hintKk = 'Жарайсыз, дұрыс айттыңыз!';
    if (!ok) {
      hintKk =
        best < 0 || sim < 0.5
          ? `«${word}» сөзі естілмеді. Баяу әрі анық қайталап көріңіз.`
          : `Сіз «${heard[best]}» дедіңіз, ал дұрысы «${word}». Дыбыстарын анығырақ айтыңыз.`;
    }
    return { word, ok, hintKk };
  });
  const score = targetWords.length ? Math.round((total / targetWords.length) * 100) : 0;
  return { score: Math.max(0, Math.min(100, score)), wordFeedback };
}
