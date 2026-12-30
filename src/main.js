import "./styles/main.css";
import "./styles/cardNameStack.css";
import { DIFFICULTIES } from "./data/cards.js";
import { createCardNameStack } from "./components/cardNameStack.js";
import { createGameEngine, formatTime } from "./game/engine.js";
import { createAudioService } from "./services/audio.js";
import { fetchRankings, getSavedPlayerName, submitScore } from "./services/ranking.js";

const audio = createAudioService();
const cardNameStack = createCardNameStack(document.getElementById("card-name-stack"), {
  durationMs: 3000,
  maxVisible: 4,
  mobileMaxWidth: 768,
});

const els = {
  board: document.getElementById("board"),
  boardStage: document.querySelector(".board-stage"),
  hudMoves: document.getElementById("hud-moves"),
  hudScore: document.getElementById("hud-score"),
  hudMatches: document.getElementById("hud-matches"),
  hudTime: document.getElementById("hud-time"),
  btnNewGame: document.getElementById("btn-new-game"),
  btnOpenRanking: document.getElementById("btn-open-ranking"),
  btnMute: document.getElementById("btn-mute"),
  iconSoundOn: document.getElementById("icon-sound-on"),
  iconSoundOff: document.getElementById("icon-sound-off"),
  streakToast: document.getElementById("streak-toast"),

  modalDifficulty: document.getElementById("modal-difficulty"),
  btnDifficultyRanking: document.getElementById("btn-difficulty-ranking"),

  modalEdu: document.getElementById("modal-edu"),
  eduImage: document.getElementById("edu-image"),
  eduLine: document.getElementById("edu-line"),
  eduTitle: document.getElementById("edu-title"),
  eduGreeting: document.getElementById("edu-greeting"),
  eduDescription: document.getElementById("edu-description"),
  eduPointsEarned: document.getElementById("edu-points-earned"),
  btnEduContinue: document.getElementById("btn-edu-continue"),

  modalVictory: document.getElementById("modal-victory"),
  vicTotalScore: document.getElementById("vic-total-score"),
  vicDifficulty: document.getElementById("vic-difficulty"),
  vicMoves: document.getElementById("vic-moves"),
  vicTime: document.getElementById("vic-time"),
  vicEfficiency: document.getElementById("vic-efficiency"),
  vicTimeBonus: document.getElementById("vic-time-bonus"),
  vicBaseScore: document.getElementById("vic-base-score"),
  scoreForm: document.getElementById("score-form"),
  playerNameInput: document.getElementById("player-name"),
  btnSaveScore: document.getElementById("btn-save-score"),
  scoreFeedback: document.getElementById("score-feedback"),
  btnVicRanking: document.getElementById("btn-vic-ranking"),
  btnVicReplay: document.getElementById("btn-vic-replay"),

  modalRanking: document.getElementById("modal-ranking"),
  btnCloseRanking: document.getElementById("btn-close-ranking"),
  rankingSource: document.getElementById("ranking-source"),
  rankingListWrap: document.getElementById("ranking-list-wrap"),
  rankingTabs: Array.from(document.querySelectorAll("[data-rank-tab]")),
};

let engine = null;
let timerInterval = null;
let mismatchTimeout = null;
let eduTimeout = null;
let toastTimeout = null;
let pendingFinalVictory = false;
let animatingMatch = false;
let activeClones = [];
let lastSavedEntryId = null;
let currentRankTab = "facil";
let scoreSavedForRun = false;
let cachedRankings = { facil: [], medio: [], dificil: [] };
let rankingSourceLabel = "local";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function updateMuteUI() {
  const muted = audio.isMuted();
  els.btnMute.setAttribute("aria-pressed", String(muted));
  els.iconSoundOn.hidden = muted;
  els.iconSoundOff.hidden = !muted;
}

function cleanupMatchClones() {
  activeClones.forEach((clone) => {
    try {
      clone.getAnimations().forEach((anim) => anim.cancel());
      clone.remove();
    } catch {
      // Ignora caso já tenha sido removido
    }
  });
  activeClones = [];
  animatingMatch = false;
}

function clearPendingTimers() {
  if (mismatchTimeout) {
    clearTimeout(mismatchTimeout);
    mismatchTimeout = null;
  }
  if (eduTimeout) {
    clearTimeout(eduTimeout);
    eduTimeout = null;
  }
  cleanupMatchClones();
}

function stopHudTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startHudTimer() {
  stopHudTimer();
  timerInterval = setInterval(() => {
    if (!engine) return;
    els.hudTime.textContent = formatTime(engine.getElapsedMs());
  }, 250);
}

function showStreakToast(text) {
  if (toastTimeout) clearTimeout(toastTimeout);
  els.streakToast.textContent = text;
  els.streakToast.hidden = false;
  toastTimeout = setTimeout(() => {
    els.streakToast.hidden = true;
  }, 1900);
}

/**
 * Calcula dimensões ideais das cartas para caber entre o título e o HUD
 * sem colidir com os elementos laterais do altar no desktop.
 */
function layoutBoard(difficultyId) {
  const vw = window.innerWidth;
  const stageRect = els.boardStage.getBoundingClientRect();
  const availH = Math.max(240, stageRect.height - 14);
  const availW = Math.max(260, stageRect.width - 16);

  let cols;
  let rows;
  let gap;
  let maxSafeW;
  let scrollMode = false;

  if (vw <= 680) {
    gap = difficultyId === "dificil" ? 6 : 8;
    cols = difficultyId === "facil" ? 3 : 4;
    const total = DIFFICULTIES[difficultyId].totalCards;
    rows = Math.ceil(total / cols);

    const cs = getComputedStyle(els.boardStage);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const innerW = Math.max(240, els.boardStage.clientWidth - padX - 4);
    maxSafeW = Math.min(innerW, 440);

    let cardW = Math.floor((maxSafeW - gap * (cols - 1)) / cols);
    if (difficultyId === "facil") {
      // No Fácil mobile, garante que todas as 4 fileiras + HUD + selo caibam na altura da tela
      const topH = document.querySelector(".top-bar")?.getBoundingClientRect().height || 132;
      const bottomH = document.querySelector(".bottom-bar")?.getBoundingClientRect().height || 205;
      const innerH = Math.max(260, window.innerHeight - topH - bottomH - padY - 10);
      const maxWByHeight = Math.floor(((innerH - gap * (rows - 1)) / rows) * 0.75);
      cardW = Math.min(cardW, maxWByHeight);
    }
    cardW = Math.max(58, cardW);
    const cardH = Math.round(cardW * (4 / 3));
    const exactBoardW = cols * cardW + (cols - 1) * gap + 2;
    els.board.style.setProperty("--card-w", `${cardW}px`);
    els.board.style.setProperty("--card-h", `${cardH}px`);
    els.board.style.setProperty("--card-gap", `${gap}px`);
    els.board.style.setProperty("--board-max-w", `${exactBoardW}px`);
    return;
  }

  if (vw <= 900) {
    if (difficultyId === "facil") {
      cols = 4;
      rows = 3;
      gap = 10;
    } else if (difficultyId === "medio") {
      cols = 6;
      rows = 4;
      gap = 8;
    } else {
      cols = 8;
      rows = 6;
      gap = 6;
    }
    maxSafeW = availW * 0.92;
  } else {
    // Desktop widescreen: mantém cartas entre os objetos laterais do altar
    if (difficultyId === "facil") {
      cols = 4;
      rows = 3;
      gap = 14;
      maxSafeW = Math.min(availW, vw * 0.60);
    } else if (difficultyId === "medio") {
      cols = 6;
      rows = 4;
      gap = 10;
      maxSafeW = Math.min(availW, vw * 0.64);
    } else {
      cols = 10;
      rows = 5;
      gap = 7;
      maxSafeW = Math.min(availW, vw * 0.68);
    }
  }

  if (!scrollMode) {
    const maxWByWidth = (maxSafeW - gap * (cols - 1)) / cols;
    const maxWByHeight = ((availH - gap * (rows - 1)) / rows) * 0.75;
    const cardW = Math.max(54, Math.floor(Math.min(maxWByWidth, maxWByHeight)));
    const cardH = Math.round(cardW * (4 / 3));
    const totalW = cols * cardW + (cols - 1) * gap;

    els.board.style.setProperty("--card-w", `${cardW}px`);
    els.board.style.setProperty("--card-h", `${cardH}px`);
    els.board.style.setProperty("--card-gap", `${gap}px`);
    els.board.style.setProperty("--board-max-w", `${totalW}px`);
  }
}

function updateHud() {
  if (!engine) return;
  const snap = engine.getSnapshot();
  els.hudMoves.textContent = String(snap.moves);
  els.hudScore.textContent = String(snap.liveScore);
  els.hudMatches.textContent = `${snap.matches}/${snap.config.pairs}`;
  els.hudTime.textContent = formatTime(snap.elapsedMs);
}

function renderBoard() {
  const snap = engine.getSnapshot();
  const frag = document.createDocumentFragment();

  snap.deck.forEach((slot, index) => {
    const cardEl = document.createElement("div");
    cardEl.className = "card";
    cardEl.dataset.index = String(index);
    cardEl.dataset.cardId = slot.cardId;
    cardEl.setAttribute("role", "button");
    cardEl.tabIndex = 0;
    cardEl.setAttribute("aria-label", `Carta ${index + 1}, virada para baixo`);

    cardEl.innerHTML = `
      <div class="card-shadow" aria-hidden="true"></div>
      <div class="card-stage-3d">
        <div class="card-inner">
          <div class="card-face card-back">
            <img src="/assets/verso_das_cartas.webp" alt="Verso da carta" class="protected-img" draggable="false" />
          </div>
          <div class="card-face card-front">
            <img src="${slot.card.image}" alt="${escapeHtml(slot.card.name)}" class="protected-img" draggable="false" loading="eager" />
          </div>
        </div>
      </div>
    `;

    cardEl.addEventListener("click", () => handleCardClick(index));
    cardEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleCardClick(index);
      }
    });
    frag.appendChild(cardEl);
  });

  els.board.innerHTML = "";
  els.board.appendChild(frag);
  layoutBoard(snap.difficulty);
  requestAnimationFrame(() => {
    if (engine) layoutBoard(engine.getSnapshot().difficulty);
  });
}

function getCardEl(index) {
  return els.board.querySelector(`.card[data-index="${index}"]`);
}

function openModal(modalEl) {
  modalEl.hidden = false;
  modalEl.classList.add("is-open");
}

function closeModal(modalEl) {
  modalEl.hidden = true;
  modalEl.classList.remove("is-open");
}

function openDifficultyModal() {
  clearPendingTimers();
  stopHudTimer();
  cardNameStack.clear();
  closeModal(els.modalEdu);
  closeModal(els.modalVictory);
  closeModal(els.modalRanking);
  openModal(els.modalDifficulty);
  els.btnNewGame.hidden = true;
}

function startGame(difficultyId) {
  audio.unlock();
  clearPendingTimers();
  cardNameStack.clear();
  pendingFinalVictory = false;
  scoreSavedForRun = false;
  lastSavedEntryId = null;

  engine = createGameEngine(difficultyId);
  currentRankTab = difficultyId;

  closeModal(els.modalDifficulty);
  closeModal(els.modalEdu);
  closeModal(els.modalVictory);
  closeModal(els.modalRanking);
  els.btnNewGame.hidden = false;

  renderBoard();
  updateHud();
  startHudTimer();
}

function openEducationalModal(result) {
  cardNameStack.clear();
  const { card, pointsEarned, streak, streakBonus } = result;
  els.eduImage.src = card.image;
  els.eduImage.alt = card.name;
  els.eduLine.textContent = card.line;
  els.eduTitle.textContent = card.name;
  els.eduGreeting.textContent = `“${card.greeting}”`;
  els.eduDescription.textContent = card.description;
  els.eduPointsEarned.textContent =
    streak > 1 ? `+${pointsEarned} pts (sequência ${streak}x!)` : `+${pointsEarned} pts`;
  els.btnEduContinue.textContent = result.isFinalMatch ? "Ver Resultado" : "Continuar";

  if (streak > 1) {
    showStreakToast(`Sequência ${streak}x! +${streakBonus} pts bônus`);
  }

  openModal(els.modalEdu);
  els.btnEduContinue.focus();
}

function handleEduContinue() {
  closeModal(els.modalEdu);
  if (!engine) return;
  if (pendingFinalVictory) {
    pendingFinalVictory = false;
    openVictoryModal();
    return;
  }
  engine.resumeTimer();
  startHudTimer();
}

function openVictoryModal() {
  stopHudTimer();
  const snap = engine.getSnapshot();
  els.vicTotalScore.textContent = String(snap.finalScore);
  els.vicDifficulty.textContent = snap.config.label;
  els.vicMoves.textContent = String(snap.moves);
  els.vicTime.textContent = formatTime(snap.elapsedMs);
  els.vicEfficiency.textContent = `+${snap.efficiencyBonus}`;
  els.vicTimeBonus.textContent = `+${snap.timeBonus}`;
  els.vicBaseScore.textContent = String(snap.liveScore);

  els.playerNameInput.value = getSavedPlayerName();
  els.playerNameInput.disabled = false;
  els.btnSaveScore.disabled = false;
  els.btnSaveScore.textContent = "Salvar";
  els.scoreFeedback.textContent = "";
  els.scoreFeedback.classList.remove("is-error");

  audio.play("victory");
  openModal(els.modalVictory);
  setTimeout(() => els.playerNameInput.focus(), 80);
}

function animateMatchedPairToCenter(indices, card, onDone) {
  const elsPair = indices.map((i) => getCardEl(i)).filter(Boolean);
  const rects = elsPair.map((el) => el.getBoundingClientRect());

  // Libera os espaços originais mantendo o lugar vazio sem deslocar as demais cartas
  elsPair.forEach((el) => {
    el.classList.add("is-cleared");
    el.classList.remove("is-flipped", "is-returning");
    el.dataset.cleared = "1";
    el.tabIndex = -1;
    el.setAttribute("aria-hidden", "true");
  });

  if (elsPair.length < 2) {
    animatingMatch = false;
    onDone();
    return;
  }

  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;
  const clones = [];
  const animations = [];

  // Determina qual carta está à esquerda para aplicar inclinação oposta suave no voo
  const leftIdx = rects[0].left <= rects[1].left ? 0 : 1;

  elsPair.forEach((_, idx) => {
    const rect = rects[idx];
    const clone = document.createElement("div");
    clone.className = "card-fly-clone";
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.innerHTML = `<img src="${card.image}" alt="" class="protected-img" draggable="false" />`;
    document.body.appendChild(clone);
    clones.push(clone);

    const dx = centerX - (rect.left + rect.width / 2);
    const dy = centerY - (rect.top + rect.height / 2);
    const tilt = idx === leftIdx ? -8 : 8;
    const anim = clone.animate(
      [
        {
          offset: 0,
          transform: "translate3d(0, 0, 0) scale(1.02) rotate(0deg)",
          opacity: 1,
          filter: "drop-shadow(0 12px 18px rgba(30, 18, 10, 0.36))",
        },
        {
          offset: 0.25,
          transform: `translate3d(${dx * 0.45}px, ${dy * 0.45 - 14}px, 0) scale(1.16) rotate(${tilt}deg)`,
          opacity: 1,
          filter: "drop-shadow(0 24px 28px rgba(30, 18, 10, 0.44))",
        },
        {
          offset: 0.56,
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(1.26) rotate(0deg)`,
          opacity: 1,
          filter: "brightness(1.18) drop-shadow(0 26px 32px rgba(212, 169, 68, 0.75))",
        },
        {
          offset: 0.74,
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(1.32) rotate(0deg)`,
          opacity: 0.96,
          filter: "brightness(1.42) drop-shadow(0 0 36px rgba(235, 198, 105, 0.95))",
        },
        {
          offset: 1,
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.32) rotate(0deg)`,
          opacity: 0,
          filter: "brightness(1.6) drop-shadow(0 0 24px rgba(235, 198, 105, 0))",
        },
      ],
      {
        duration: 900,
        easing: "cubic-bezier(0.22, 0.85, 0.3, 1)",
        fill: "forwards",
      }
    );
    animations.push(anim.finished.catch(() => {}));
  });

  activeClones = clones;

  Promise.all(animations).then(() => {
    // Evita disparar callback caso o jogo tenha sido reiniciado durante a animação
    if (activeClones !== clones) return;
    cleanupMatchClones();
    onDone();
  });
}

function handleCardClick(index) {
  if (!engine || animatingMatch) return;
  if (!els.modalDifficulty.hidden || !els.modalEdu.hidden || !els.modalVictory.hidden || !els.modalRanking.hidden) {
    return;
  }

  const cardEl = getCardEl(index);
  if (!cardEl || cardEl.dataset.cleared === "1") return;

  const res = engine.flip(index);
  if (res.type === "ignored") return;

  const slot = engine.getSnapshot().deck[index];
  if (slot) {
    cardEl.classList.remove("is-returning");
    cardEl.classList.add("is-flipped");
    cardEl.setAttribute("aria-label", slot.card.name);
    cardNameStack.push(slot.card);
  }

  if (res.type === "first") {
    audio.play("flip");
    updateHud();
    return;
  }

  if (res.type === "match") {
    animatingMatch = true;
    audio.play("flip");
    res.indices.forEach((i) => {
      const el = getCardEl(i);
      if (el) el.classList.add("is-matched");
    });

    // Pausa o cronômetro imediatamente enquanto o par se une e exibe o cartão educativo
    engine.pauseTimer();
    stopHudTimer();
    updateHud();

    pendingFinalVictory = Boolean(res.isFinalMatch);
    eduTimeout = setTimeout(() => {
      audio.play("match");
      animateMatchedPairToCenter(res.indices, res.card, () => {
        openEducationalModal(res);
      });
    }, 620);
    return;
  }

  if (res.type === "mismatch") {
    audio.play("flip");
    updateHud();
    mismatchTimeout = setTimeout(() => {
      audio.play("error");
      res.indices.forEach((i) => {
        const el = getCardEl(i);
        if (el) el.classList.add("is-mismatch");
      });

      mismatchTimeout = setTimeout(() => {
        engine.resolveMismatch();
        res.indices.forEach((i) => {
          const el = getCardEl(i);
          if (el) {
            el.classList.remove("is-flipped", "is-mismatch");
            el.classList.add("is-returning");
            el.setAttribute("aria-label", `Carta ${i + 1}, virada para baixo`);
          }
        });

        mismatchTimeout = setTimeout(() => {
          res.indices.forEach((i) => {
            const el = getCardEl(i);
            if (el) el.classList.remove("is-returning");
          });
        }, 580);
      }, 520);
    }, 680);
  }
}

function renderRankingTab(diffId) {
  currentRankTab = diffId;
  els.rankingTabs.forEach((tab) => {
    const active = tab.dataset.rankTab === diffId;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  els.rankingSource.textContent =
    rankingSourceLabel === "netlify"
      ? "Ranking global online (Top 10 por dificuldade)"
      : "Ranking local deste dispositivo (na Netlify será global automaticamente)";

  const entries = cachedRankings[diffId] || [];
  if (!entries.length) {
    els.rankingListWrap.innerHTML =
      '<p class="ranking-empty">Ainda não há pontuações nesta dificuldade. Seja o primeiro a jogar!</p>';
    return;
  }

  const rowsHtml = entries
    .map((entry, idx) => {
      const pos = idx + 1;
      const badgeClass = pos === 1 ? "gold" : pos === 2 ? "silver" : pos === 3 ? "bronze" : "";
      const rowClasses = [
        pos === 1 ? "is-top1" : "",
        lastSavedEntryId && entry.id === lastSavedEntryId ? "is-highlight" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `
        <tr class="${rowClasses}">
          <td><span class="pos-badge ${badgeClass}">${pos}</span></td>
          <td>${escapeHtml(entry.name)}</td>
          <td class="num"><strong>${escapeHtml(entry.score)}</strong></td>
          <td class="num">${escapeHtml(entry.moves)}</td>
          <td class="num">${formatTime(Number(entry.timeMs) || 0)}</td>
        </tr>
      `;
    })
    .join("");

  els.rankingListWrap.innerHTML = `
    <table class="ranking-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Jogador</th>
          <th class="num">Pontos</th>
          <th class="num">Jogadas</th>
          <th class="num">Tempo</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

async function openRankingModal(initialTab) {
  const targetTab = initialTab || (engine ? engine.getSnapshot().difficulty : "facil");
  if (engine && !engine.getSnapshot().finished && els.modalDifficulty.hidden && els.modalEdu.hidden) {
    engine.pauseTimer();
    stopHudTimer();
  }
  openModal(els.modalRanking);
  els.rankingListWrap.innerHTML = '<p class="ranking-empty">Carregando ranking…</p>';

  const result = await fetchRankings();
  rankingSourceLabel = result.source;
  cachedRankings = {
    facil: result.rankings.facil || [],
    medio: result.rankings.medio || [],
    dificil: result.rankings.dificil || [],
  };
  renderRankingTab(targetTab);
}

function closeRankingModal() {
  closeModal(els.modalRanking);
  if (
    engine &&
    !engine.getSnapshot().finished &&
    els.modalDifficulty.hidden &&
    els.modalEdu.hidden &&
    els.modalVictory.hidden
  ) {
    engine.resumeTimer();
    startHudTimer();
  }
}

async function handleSaveScore(event) {
  event.preventDefault();
  if (!engine || scoreSavedForRun) return;

  const rawName = els.playerNameInput.value.trim();
  if (!rawName) {
    els.scoreFeedback.textContent = "Digite seu nome ou apelido para salvar.";
    els.scoreFeedback.classList.add("is-error");
    els.playerNameInput.focus();
    return;
  }

  const snap = engine.getSnapshot();
  els.btnSaveScore.disabled = true;
  els.btnSaveScore.textContent = "Salvando…";
  els.scoreFeedback.classList.remove("is-error");
  els.scoreFeedback.textContent = "";

  const res = await submitScore({
    name: rawName,
    difficulty: snap.difficulty,
    score: snap.finalScore,
    moves: snap.moves,
    timeMs: snap.elapsedMs,
  });

  scoreSavedForRun = true;
  rankingSourceLabel = res.source;
  cachedRankings[snap.difficulty] = res.entries;
  const matched = res.entries.find(
    (item) => item.name === rawName && item.score === snap.finalScore && item.moves === snap.moves
  );
  lastSavedEntryId = matched?.id || null;

  els.playerNameInput.disabled = true;
  els.btnSaveScore.textContent = "Salvo!";

  const where = res.source === "netlify" ? "no ranking global" : "no ranking local";
  els.scoreFeedback.textContent = res.enteredTop10
    ? `Axé! Você entrou em ${res.rank}º lugar ${where}.`
    : `Boa partida! Você ficou em ${res.rank}º lugar (fora do Top 10 ${where}).`;
}

// Proteção básica contra clique direito / arraste em imagens protegidas e cartas
document.addEventListener("contextmenu", (event) => {
  if (event.target.closest(".protected-img, .card, .bg-watermark")) {
    event.preventDefault();
  }
});

document.addEventListener("dragstart", (event) => {
  if (event.target.closest(".protected-img, .card, .bg-watermark")) {
    event.preventDefault();
  }
});

// Desbloqueio de áudio na primeira interação do usuário
document.addEventListener("pointerdown", () => audio.unlock(), { once: true });

// Eventos de UI
document.querySelectorAll("[data-difficulty]").forEach((btn) => {
  btn.addEventListener("click", () => startGame(btn.dataset.difficulty));
});

els.btnNewGame.addEventListener("click", openDifficultyModal);
els.btnMute.addEventListener("click", () => {
  audio.toggleMute();
  updateMuteUI();
});
els.btnOpenRanking.addEventListener("click", () => openRankingModal());
els.btnDifficultyRanking.addEventListener("click", () => openRankingModal("facil"));
els.btnCloseRanking.addEventListener("click", closeRankingModal);
els.modalRanking.addEventListener("click", (event) => {
  if (event.target === els.modalRanking) closeRankingModal();
});
els.rankingTabs.forEach((tab) => {
  tab.addEventListener("click", () => renderRankingTab(tab.dataset.rankTab));
});

els.btnEduContinue.addEventListener("click", handleEduContinue);
els.scoreForm.addEventListener("submit", handleSaveScore);
els.btnVicRanking.addEventListener("click", () => {
  const diff = engine ? engine.getSnapshot().difficulty : "facil";
  openRankingModal(diff);
});
els.btnVicReplay.addEventListener("click", openDifficultyModal);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!els.modalRanking.hidden) {
      closeRankingModal();
    } else if (!els.modalEdu.hidden) {
      handleEduContinue();
    }
  }
});

window.addEventListener("resize", () => {
  if (engine) layoutBoard(engine.getSnapshot().difficulty);
});

const titleBanner = document.querySelector(".title-banner");
if (titleBanner && !titleBanner.complete) {
  titleBanner.addEventListener("load", () => {
    if (engine) layoutBoard(engine.getSnapshot().difficulty);
  });
}

// Inicialização: mostra o tabuleiro de prévia (Fácil) virado para baixo atrás do modal de dificuldade
function init() {
  updateMuteUI();
  engine = createGameEngine("facil");
  renderBoard();
  updateHud();
  els.hudMatches.textContent = "0";
}

init();
