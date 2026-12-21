import { getStore } from "@netlify/blobs";

const STORE_NAME = "pai-benedito-ranking";
const VALID_DIFFICULTIES = {
  facil: 6,
  medio: 12,
  dificil: 23,
};
const MAX_ENTRIES = 10;
const MAX_SCORE = 25000;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function sanitizeName(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
    return a.moves - b.moves;
  });
}

async function readDifficultyEntries(store, difficulty) {
  const data = await store.get(`scores_${difficulty}`, { type: "json" });
  return Array.isArray(data) ? sortEntries(data).slice(0, MAX_ENTRIES) : [];
}

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore(STORE_NAME);

  if (req.method === "GET") {
    const diffParam = url.searchParams.get("difficulty");
    if (diffParam) {
      if (!(diffParam in VALID_DIFFICULTIES)) {
        return jsonResponse({ error: "Dificuldade inválida." }, 400);
      }
      const entries = await readDifficultyEntries(store, diffParam);
      return jsonResponse({ source: "netlify", rankings: { [diffParam]: entries } });
    }

    const [facil, medio, dificil] = await Promise.all([
      readDifficultyEntries(store, "facil"),
      readDifficultyEntries(store, "medio"),
      readDifficultyEntries(store, "dificil"),
    ]);
    return jsonResponse({
      source: "netlify",
      rankings: { facil, medio, dificil },
    });
  }

  if (req.method === "POST") {
    let payload;
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: "JSON inválido." }, 400);
    }

    const difficulty = payload?.difficulty;
    if (!(difficulty in VALID_DIFFICULTIES)) {
      return jsonResponse({ error: "Dificuldade inválida." }, 400);
    }

    const name = sanitizeName(payload?.name);
    if (name.length < 1) {
      return jsonResponse({ error: "Informe um nome válido (1 a 24 caracteres)." }, 400);
    }

    const pairs = VALID_DIFFICULTIES[difficulty];
    const score = Number(payload?.score);
    const moves = Number(payload?.moves);
    const timeMs = Number(payload?.timeMs);

    if (
      !Number.isInteger(score) ||
      score < 0 ||
      score > MAX_SCORE ||
      !Number.isInteger(moves) ||
      moves < pairs ||
      moves > 9999 ||
      !Number.isInteger(timeMs) ||
      timeMs < 1000 ||
      timeMs > 24 * 60 * 60 * 1000
    ) {
      return jsonResponse({ error: "Valores de pontuação inválidos." }, 400);
    }

    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      score,
      moves,
      timeMs,
      date: new Date().toISOString(),
    };

    const existing = await readDifficultyEntries(store, difficulty);
    const sorted = sortEntries([...existing, entry]);
    const idx = sorted.findIndex((item) => item.id === entry.id);
    const top10 = sorted.slice(0, MAX_ENTRIES);
    const enteredTop10 = idx >= 0 && idx < MAX_ENTRIES;

    if (enteredTop10) {
      await store.setJSON(`scores_${difficulty}`, top10);
    }

    return jsonResponse({
      source: "netlify",
      rank: idx + 1,
      enteredTop10,
      entries: top10,
    });
  }

  return jsonResponse({ error: "Método não permitido." }, 405);
};
