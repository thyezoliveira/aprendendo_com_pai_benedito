const LOCAL_KEY = "pai_benedito_ranking_v1";
const NAME_KEY = "pai_benedito_player_name";
const API_URL = "/api/ranking";
const MAX_ENTRIES = 10;

function emptyRankings() {
  return { facil: [], medio: [], dificil: [] };
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
    return a.moves - b.moves;
  });
}

function readLocalRankings() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return emptyRankings();
    const parsed = JSON.parse(raw);
    return {
      facil: Array.isArray(parsed?.facil) ? sortEntries(parsed.facil).slice(0, MAX_ENTRIES) : [],
      medio: Array.isArray(parsed?.medio) ? sortEntries(parsed.medio).slice(0, MAX_ENTRIES) : [],
      dificil: Array.isArray(parsed?.dificil) ? sortEntries(parsed.dificil).slice(0, MAX_ENTRIES) : [],
    };
  } catch {
    return emptyRankings();
  }
}

function writeLocalRankings(rankings) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(rankings));
  } catch {
    // Ignora quota/privacidade
  }
}

export function getSavedPlayerName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function savePlayerName(name) {
  try {
    localStorage.setItem(NAME_KEY, String(name || "").trim().slice(0, 24));
  } catch {
    // Ignora
  }
}

async function fetchJsonSafely(url, options) {
  const res = await fetch(url, options);
  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("application/json")) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchRankings(difficulty) {
  const query = difficulty ? `?difficulty=${encodeURIComponent(difficulty)}` : "";
  try {
    const data = await fetchJsonSafely(`${API_URL}${query}`, { method: "GET" });
    if (data?.rankings) {
      return { source: data.source || "netlify", rankings: data.rankings };
    }
    throw new Error("Resposta inválida");
  } catch {
    const local = readLocalRankings();
    return {
      source: "local",
      rankings: difficulty ? { [difficulty]: local[difficulty] || [] } : local,
    };
  }
}

export async function submitScore({ name, difficulty, score, moves, timeMs }) {
  const cleanName = String(name || "").replace(/\s+/g, " ").trim().slice(0, 24);
  savePlayerName(cleanName);

  const payload = {
    name: cleanName,
    difficulty,
    score: Math.round(score),
    moves: Math.round(moves),
    timeMs: Math.max(1000, Math.round(timeMs)),
  };

  try {
    const data = await fetchJsonSafely(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (Array.isArray(data?.entries)) {
      return {
        source: data.source || "netlify",
        rank: data.rank,
        enteredTop10: Boolean(data.enteredTop10),
        entries: data.entries,
      };
    }
    throw new Error("Resposta inválida");
  } catch {
    const local = readLocalRankings();
    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: cleanName,
      score: payload.score,
      moves: payload.moves,
      timeMs: payload.timeMs,
      date: new Date().toISOString(),
    };
    const sorted = sortEntries([...(local[difficulty] || []), entry]);
    const idx = sorted.findIndex((item) => item.id === entry.id);
    const top10 = sorted.slice(0, MAX_ENTRIES);
    local[difficulty] = top10;
    writeLocalRankings(local);

    return {
      source: "local",
      rank: idx + 1,
      enteredTop10: idx >= 0 && idx < MAX_ENTRIES,
      entries: top10,
    };
  }
}
