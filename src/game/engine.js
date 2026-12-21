import { CARDS, DIFFICULTIES } from "../data/cards.js";

/**
 * Embaralhamento Fisher-Yates (uniforme e imparcial).
 */
export function shuffleArray(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Monta o baralho embaralhado da dificuldade escolhida com 2 cópias de cada carta sorteada.
 */
export function buildDeck(difficultyId, rng = Math.random) {
  const config = DIFFICULTIES[difficultyId];
  if (!config) {
    throw new Error(`Dificuldade desconhecida: ${difficultyId}`);
  }
  const selected = shuffleArray(CARDS, rng).slice(0, config.pairs);
  const doubled = selected.flatMap((card, idx) => [
    { instanceId: `${card.id}-a-${idx}`, cardId: card.id, card, matched: false, flipped: false },
    { instanceId: `${card.id}-b-${idx}`, cardId: card.id, card, matched: false, flipped: false },
  ]);
  return shuffleArray(doubled, rng);
}

/**
 * Calcula bônus finais de eficiência (jogadas) e tempo ao concluir todos os pares.
 */
export function computeCompletionBonus(difficultyId, moves, elapsedMs) {
  const config = DIFFICULTIES[difficultyId];
  const pairs = config.pairs;
  const safeMoves = Math.max(pairs, moves);
  const elapsedSec = Math.max(1, elapsedMs / 1000);

  const efficiencyRatio = pairs / safeMoves;
  const efficiencyBonus = Math.round(efficiencyRatio * pairs * 45);
  const timeBonus = Math.max(0, Math.round((config.parTimeSec - elapsedSec) * 4));

  return { efficiencyBonus, timeBonus };
}

/**
 * Cronômetro pausável baseado em relógio monotônico (ou função de relógio injetável para testes).
 */
export function createTimer(nowFn = () => performance.now()) {
  let running = false;
  let startedAt = 0;
  let accumulatedMs = 0;

  function start() {
    if (running) return;
    running = true;
    startedAt = nowFn();
  }

  function pause() {
    if (!running) return;
    accumulatedMs += Math.max(0, nowFn() - startedAt);
    running = false;
  }

  function resume() {
    if (running) return;
    running = true;
    startedAt = nowFn();
  }

  function reset() {
    running = false;
    startedAt = 0;
    accumulatedMs = 0;
  }

  function getElapsedMs() {
    if (!running) return Math.round(accumulatedMs);
    return Math.round(accumulatedMs + Math.max(0, nowFn() - startedAt));
  }

  function isRunning() {
    return running;
  }

  return { start, pause, resume, reset, getElapsedMs, isRunning };
}

export function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Motor de estado puro do jogo da memória.
 */
export function createGameEngine(difficultyId = "facil", { rng = Math.random, nowFn } = {}) {
  const config = DIFFICULTIES[difficultyId];
  const timer = createTimer(nowFn);

  let state = {
    difficulty: difficultyId,
    config,
    deck: buildDeck(difficultyId, rng),
    firstIndex: null,
    secondIndex: null,
    locked: false,
    started: false,
    finished: false,
    moves: 0,
    matches: 0,
    streak: 0,
    liveScore: 0,
    efficiencyBonus: 0,
    timeBonus: 0,
    finalScore: 0,
  };

  function flip(index) {
    if (state.locked || state.finished) return { type: "ignored" };
    const slot = state.deck[index];
    if (!slot || slot.matched || slot.flipped) return { type: "ignored" };

    if (!state.started) {
      state.started = true;
      timer.start();
    }

    slot.flipped = true;

    if (state.firstIndex === null) {
      state.firstIndex = index;
      return { type: "first", index, slot };
    }

    state.secondIndex = index;
    state.moves += 1;
    state.locked = true;

    const first = state.deck[state.firstIndex];
    const second = state.deck[state.secondIndex];

    if (first.cardId === second.cardId) {
      first.matched = true;
      second.matched = true;
      state.matches += 1;
      state.streak += 1;

      const streakBonus = Math.min(125, 25 * (state.streak - 1));
      const pointsEarned = 100 + streakBonus;
      state.liveScore += pointsEarned;

      const indices = [state.firstIndex, state.secondIndex];
      state.firstIndex = null;
      state.secondIndex = null;
      state.locked = false;

      const isFinalMatch = state.matches >= state.config.pairs;
      if (isFinalMatch) {
        timer.pause();
        state.finished = true;
        const bonuses = computeCompletionBonus(state.difficulty, state.moves, timer.getElapsedMs());
        state.efficiencyBonus = bonuses.efficiencyBonus;
        state.timeBonus = bonuses.timeBonus;
        state.finalScore = state.liveScore + state.efficiencyBonus + state.timeBonus;
      }

      return {
        type: "match",
        indices,
        card: first.card,
        streak: state.streak,
        streakBonus,
        pointsEarned,
        isFinalMatch,
      };
    }

    state.streak = 0;
    state.liveScore = Math.max(0, state.liveScore - 10);

    return {
      type: "mismatch",
      indices: [state.firstIndex, state.secondIndex],
      penalty: 10,
    };
  }

  function resolveMismatch() {
    if (state.firstIndex !== null && state.deck[state.firstIndex]) {
      state.deck[state.firstIndex].flipped = false;
    }
    if (state.secondIndex !== null && state.deck[state.secondIndex]) {
      state.deck[state.secondIndex].flipped = false;
    }
    state.firstIndex = null;
    state.secondIndex = null;
    state.locked = false;
  }

  function getSnapshot() {
    return {
      ...state,
      elapsedMs: timer.getElapsedMs(),
    };
  }

  return {
    flip,
    resolveMismatch,
    getSnapshot,
    pauseTimer: () => timer.pause(),
    resumeTimer: () => {
      if (state.started && !state.finished) timer.resume();
    },
    getElapsedMs: () => timer.getElapsedMs(),
  };
}
