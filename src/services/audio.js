const MUTE_KEY = "pai_benedito_muted";

const SOUND_URLS = {
  flip: "/assets/sfx/virar_carta.mp3",
  error: "/assets/sfx/erro.mp3",
  match: "/assets/sfx/axe_comemoracao.mp3",
  victory: "/assets/sfx/vitoria.mp3",
};

const SOUND_VOLUMES = {
  flip: 0.72,
  error: 0.65,
  match: 0.92,
  victory: 0.85,
};

export function createAudioService() {
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    muted = false;
  }

  let ctx = null;
  let loadingPromise = null;
  const buffers = new Map();
  const fallbackElements = new Map();

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function preloadFallbacks() {
    for (const [key, url] of Object.entries(SOUND_URLS)) {
      if (fallbackElements.has(key)) continue;
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.volume = SOUND_VOLUMES[key] ?? 0.8;
      fallbackElements.set(key, audio);
    }
  }

  async function loadBuffers() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    await Promise.all(
      Object.entries(SOUND_URLS).map(async ([key, url]) => {
        if (buffers.has(key)) return;
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arrayBuf = await res.arrayBuffer();
          const decoded = await audioCtx.decodeAudioData(arrayBuf);
          buffers.set(key, decoded);
        } catch {
          // Fallback HTMLAudio cuidará da reprodução
        }
      })
    );
  }

  function unlock() {
    preloadFallbacks();
    const audioCtx = ensureContext();
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!loadingPromise) {
      loadingPromise = loadBuffers();
    }
  }

  function play(name) {
    if (muted || !(name in SOUND_URLS)) return;
    unlock();

    const volume = SOUND_VOLUMES[name] ?? 0.8;
    const audioCtx = ensureContext();
    const buffer = buffers.get(name);

    if (audioCtx && buffer && audioCtx.state === "running") {
      const source = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(audioCtx.destination);
      source.start(0);
      return;
    }

    const base = fallbackElements.get(name);
    if (!base) return;
    try {
      const node = name === "flip" ? base.cloneNode(true) : base;
      node.currentTime = 0;
      node.volume = volume;
      node.play().catch(() => {});
    } catch {
      // Silencioso caso o navegador bloqueie autoplay
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      // Ignora erro de armazenamento
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  return {
    unlock,
    play,
    isMuted,
    setMuted,
    toggleMute,
  };
}
