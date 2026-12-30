const LEAVE_DURATION_MS = 260;

/**
 * Escapa caracteres HTML para renderização segura de textos dinâmicos.
 */
function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Cria a pilha móvel de nomes de cartas para acessibilidade em telas mobile.
 * Exibe o nome da carta recém-virada em destaque no rodapé e recua as anteriores
 * em camadas atrás dela, cada uma com timer independente de remoção.
 *
 * @param {HTMLElement | null} containerEl
 * @param {{ durationMs?: number, maxVisible?: number, mobileMaxWidth?: number }} [options]
 * @returns {{ push: (card: { id?: string, name?: string, line?: string }) => void, clear: () => void }}
 */
export function createCardNameStack(containerEl, options = {}) {
  const {
    durationMs = 3000,
    maxVisible = 4,
    mobileMaxWidth = 768,
  } = options ?? {};

  if (!containerEl || typeof containerEl.appendChild !== "function") {
    return {
      push() {},
      clear() {},
    };
  }

  const lifeMs = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 3000;
  const visibleLimit = Math.max(
    1,
    Number.isFinite(maxVisible) ? Math.floor(maxVisible) : 4
  );
  const mobileLimit = Number.isFinite(mobileMaxWidth) ? mobileMaxWidth : 768;

  containerEl.classList.add("card-name-stack");
  if (!containerEl.hasAttribute("aria-live")) {
    containerEl.setAttribute("aria-live", "polite");
  }
  if (!containerEl.hasAttribute("aria-atomic")) {
    containerEl.setAttribute("aria-atomic", "false");
  }

  /** @type {Array<{ el: HTMLElement, expireTimer: number | null, removeTimer: number | null, enterRaf: number | null, leaving: boolean }>} */
  const activeItems = [];
  const leavingItems = new Set();

  function isMobileViewport() {
    return typeof window !== "undefined" && window.innerWidth <= mobileLimit;
  }

  function cancelEnterFrame(item) {
    if (item.enterRaf === null) return;
    if (typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(item.enterRaf);
    }
    item.enterRaf = null;
  }

  function syncStackDepths() {
    activeItems.forEach((item, depth) => {
      item.el.style.setProperty("--depth", String(depth));
      item.el.dataset.depth = String(depth);
      item.el.style.zIndex = String(Math.max(1, visibleLimit - depth));
    });
  }

  function dismissItem(item, { sync = true } = {}) {
    if (item.leaving) return;
    item.leaving = true;

    if (item.expireTimer !== null) {
      clearTimeout(item.expireTimer);
      item.expireTimer = null;
    }
    cancelEnterFrame(item);

    const idx = activeItems.indexOf(item);
    if (idx !== -1) {
      activeItems.splice(idx, 1);
    }
    if (sync) {
      syncStackDepths();
    }

    leavingItems.add(item);
    item.el.style.zIndex = "0";
    item.el.classList.remove("is-entering");
    item.el.classList.add("is-leaving");

    item.removeTimer = setTimeout(() => {
      item.removeTimer = null;
      leavingItems.delete(item);
      item.el.remove();
    }, LEAVE_DURATION_MS);
  }

  function push(card) {
    if (!isMobileViewport()) return;
    if (!card || typeof card !== "object") return;

    const safeName = String(card.name ?? "").trim();
    const safeLine = String(card.line ?? "").trim();
    if (!safeName && !safeLine) return;

    // Dispensa antecipadamente a carta mais antiga se exceder o limite visível
    while (activeItems.length >= visibleLimit) {
      const oldest = activeItems[activeItems.length - 1];
      dismissItem(oldest, { sync: false });
    }

    const toastEl = document.createElement("div");
    toastEl.className = "card-name-toast is-entering";
    if (card.id) {
      toastEl.dataset.cardId = String(card.id);
    }

    const lineMarkup = safeLine
      ? `<span class="card-name-toast__line">${escapeHtml(safeLine)}</span>`
      : "";
    const nameMarkup = safeName
      ? `<span class="card-name-toast__name">${escapeHtml(safeName)}</span>`
      : "";
    toastEl.innerHTML = `${lineMarkup}${nameMarkup}`;

    const item = {
      el: toastEl,
      expireTimer: null,
      removeTimer: null,
      enterRaf: null,
      leaving: false,
    };

    activeItems.unshift(item);
    containerEl.appendChild(toastEl);
    syncStackDepths();

    // Garante que o estado inicial (.is-entering) seja aplicado antes da transição de entrada
    void toastEl.offsetHeight;
    if (typeof requestAnimationFrame === "function") {
      item.enterRaf = requestAnimationFrame(() => {
        item.enterRaf = null;
        if (!item.leaving && toastEl.isConnected) {
          toastEl.classList.remove("is-entering");
        }
      });
    } else {
      toastEl.classList.remove("is-entering");
    }

    item.expireTimer = setTimeout(() => {
      item.expireTimer = null;
      dismissItem(item);
    }, lifeMs);
  }

  function clear() {
    while (activeItems.length > 0) {
      const item = activeItems.pop();
      if (!item) continue;
      if (item.expireTimer !== null) {
        clearTimeout(item.expireTimer);
        item.expireTimer = null;
      }
      cancelEnterFrame(item);
      item.el.remove();
    }

    leavingItems.forEach((item) => {
      if (item.removeTimer !== null) {
        clearTimeout(item.removeTimer);
        item.removeTimer = null;
      }
      cancelEnterFrame(item);
      item.el.remove();
    });
    leavingItems.clear();
  }

  return { push, clear };
}
