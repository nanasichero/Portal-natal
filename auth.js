(() => {
  const ADMIN_PASS = "Natal2026";
  const STORAGE_KEY = "switch_xmas_cup_final_state";
  const CHANNEL_NAME = "switch_xmas_cup_final_channel";
  const SYNC_MS = 3000;
  const PLAYER_COUNT = 3;

  const DEFAULT_STATE = {
    started: false,
    activeGameId: "jd",
    syncEnabled: true,
    updatedAt: Date.now(),
    games: [
      {
        id: "jd",
        name: "Just Dance",
        img: "https://assets.nintendo.com/image/upload/c_fill,f_auto,q_auto,w_400/v1/ncom/en_US/games/switch/j/just-dance-2024-edition-switch/boxart",
        players: ["Jogador 1", "Jogador 2", "Jogador 3"],
        score: [0, 0, 0]
      },
      {
        id: "nsmb",
        name: "New Super Mario Bros. U Deluxe",
        img: "https://assets.nintendo.com/image/upload/c_fill,f_auto,q_auto,w_400/v1/ncom/en_US/games/switch/n/new-super-mario-bros-u-deluxe-switch/boxart",
        players: ["Jogador 1", "Jogador 2", "Jogador 3"],
        score: [0, 0, 0]
      },
      {
        id: "mpj",
        name: "Mario Party Jamboree",
        img: "https://assets.nintendo.com/image/upload/c_fill,f_auto,q_auto,w_400/v1/ncom/en_US/games/switch/s/super-mario-party-jamboree-switch/boxart",
        players: ["Jogador 1", "Jogador 2", "Jogador 3"],
        score: [0, 0, 0]
      },
      {
        id: "mk8",
        name: "Mario Kart 8 Deluxe",
        img: "https://assets.nintendo.com/image/upload/c_fill,f_auto,q_auto,w_400/v1/ncom/en_US/games/switch/m/mario-kart-8-deluxe-switch/boxart",
        players: ["Jogador 1", "Jogador 2", "Jogador 3"],
        score: [0, 0, 0]
      }
    ]
  };

  const ui = {
    adminUnlocked: false,
    menuOpen: false,
    editingScores: false
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    lockScreen: $("lockScreen"),
    lockPassInput: $("lockPassInput"),
    btnUnlockStart: $("btnUnlockStart"),
    lockError: $("lockError"),
    appShell: $("appShell"),
    syncPill: $("syncPill"),
    activeGamePill: $("activeGamePill"),
    syncStatus: $("syncStatus"),
    tournamentStatus: $("tournamentStatus"),
    syncGamesContainer: $("syncGamesContainer"),
    btnOpenAdminMenu: $("btnOpenAdminMenu"),
    adminMenuOverlay: $("adminMenuOverlay"),
    gameSelect: $("gameSelect"),
    p1ScoreInput: $("p1ScoreInput"),
    p2ScoreInput: $("p2ScoreInput"),
    p3ScoreInput: $("p3ScoreInput"),
    btnSetActiveGame: $("btnSetActiveGame"),
    btnSaveScores: $("btnSaveScores"),
    btnToggleSync: $("btnToggleSync"),
    btnForceSync: $("btnForceSync"),
    btnLockTournament: $("btnLockTournament"),
    btnCloseAdminMenu: $("btnCloseAdminMenu")
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function normalizeThreePlayers(players, fallbackPlayers) {
    return Array.from({ length: PLAYER_COUNT }, (_, i) => {
      const val = Array.isArray(players) ? players[i] : undefined;
      return typeof val === "string" && val.trim() ? val.trim() : fallbackPlayers[i];
    });
  }

  function normalizeThreeScores(score) {
    return Array.from({ length: PLAYER_COUNT }, (_, i) => {
      const val = Array.isArray(score) ? score[i] : 0;
      return Math.max(0, Number(val) || 0);
    });
  }

  function normalizeState(parsed) {
    const base = cloneDefault();
    if (!parsed || typeof parsed !== "object") return base;

    const savedGames = Array.isArray(parsed.games) ? parsed.games : [];
    const games = base.games.map((defGame) => {
      const match = savedGames.find((g) => g && g.id === defGame.id);
      if (!match) return defGame;
      return {
        id: defGame.id,
        name: typeof match.name === "string" && match.name.trim() ? match.name : defGame.name,
        img: typeof match.img === "string" && match.img.trim() ? match.img : defGame.img,
        players: normalizeThreePlayers(match.players, defGame.players),
        score: normalizeThreeScores(match.score)
      };
    });

    const activeValid = games.some((g) => g.id === parsed.activeGameId);
    return {
      started: Boolean(parsed.started),
      activeGameId: activeValid ? parsed.activeGameId : base.activeGameId,
      syncEnabled: parsed.syncEnabled !== false,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
      games
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      return normalizeState(JSON.parse(raw));
    } catch {
      return cloneDefault();
    }
  }

  let state = loadState();
  let bc = null;
  try {
    if ("BroadcastChannel" in window) {
      bc = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch {}

  function saveState(nextState) {
    state = normalizeState({ ...nextState, updatedAt: Date.now() });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    try {
      if (bc) bc.postMessage(state);
    } catch {}
    renderAll({ forceInputs: true });
  }

  function esc(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function fallbackCoverUrl(name) {
    return `https://placehold.co/240x360/102920/f4f7f5?text=${encodeURIComponent(name)}`;
  }

  function renderGames() {
    if (!els.syncGamesContainer) return;
    els.syncGamesContainer.innerHTML = state.games.map((g) => {
      const isActive = g.id === state.activeGameId;
      const fallback = esc(fallbackCoverUrl(g.name));
      const scoreRows = Array.from({ length: PLAYER_COUNT }, (_, i) => `
        <div class="score-row">
          <span>${esc(g.players[i])}</span>
          <strong>${g.score[i]}</strong>
        </div>
      `).join("");

      return `
        <article class="card ${isActive ? "active-game" : ""}">
          <div class="game-cover-container">
            <div class="switch-banner">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#ffffff" style="vertical-align:middle;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-4.08 3.05-7.44 7-7.93v15.86zm2 0V4.07c3.95.49 7 3.85 7 7.93 0 4.08-3.05 7.44-7 7.93z"/></svg>
              <span>NINTENDO SWITCH</span>
            </div>
            <img class="game-cover-img" src="${esc(g.img)}" alt="${esc(g.name)}" data-fallback="${fallback}">
            ${isActive ? `<span class="active-tag">JOGO ATIVO</span>` : ""}
          </div>
          <div class="card-body">
            <h3>${esc(g.name)}</h3>
            <div>${scoreRows}</div>
          </div>
        </article>
      `;
    }).join("");

    els.syncGamesContainer.querySelectorAll("img.game-cover-img").forEach((img) => {
      img.addEventListener("error", () => {
        const fb = img.getAttribute("data-fallback");
        if (fb && img.src !== fb) img.src = fb;
      }, { once: true });
    });
  }

  function updateAdminScoreInputs() {
    if (!els.gameSelect) return;
    const selected = state.games.find((g) => g.id === els.gameSelect.value) || state.games[0];
    if (!selected) return;
    if (els.p1ScoreInput) els.p1ScoreInput.value = selected.score[0];
    if (els.p2ScoreInput) els.p2ScoreInput.value = selected.score[1];
    if (els.p3ScoreInput) els.p3ScoreInput.value = selected.score[2];
  }

  function renderAdminSelect(forceInputs = false) {
    if (!els.gameSelect) return;
    const current = els.gameSelect.value || state.activeGameId;
    els.gameSelect.innerHTML = state.games
      .map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`)
      .join("");
    if (state.games.some((g) => g.id === current)) {
      els.gameSelect.value = current;
    }
    if (forceInputs || !ui.editingScores) {
      updateAdminScoreInputs();
    }
  }

  function renderAll(options = {}) {
    const { forceInputs = false } = options;
    const activeGame = state.games.find((g) => g.id === state.activeGameId) || state.games[0];
    const hora = new Date(state.updatedAt).toLocaleTimeString("pt-BR");

    if (els.lockScreen && els.appShell) {
      els.lockScreen.classList.toggle("hidden", state.started);
      els.appShell.classList.toggle("active", state.started);
    }

    if (els.adminMenuOverlay) {
      els.adminMenuOverlay.classList.toggle("open", ui.menuOpen && ui.adminUnlocked && state.started);
    }

    if (els.syncPill) els.syncPill.textContent = state.syncEnabled ? "Sync ON" : "Sync OFF";
    if (els.activeGamePill) {
      els.activeGamePill.textContent = `Jogo: ${activeGame ? activeGame.name : "Just Dance"}`;
    }
    if (els.syncStatus) {
      els.syncStatus.textContent = state.syncEnabled
        ? `Sincronizado às ${hora}`
        : `Sync pausado (${hora})`;
    }
    if (els.tournamentStatus) {
      els.tournamentStatus.textContent = state.started
        ? "Torneio em Andamento"
        : "Aguardando Administrador";
    }

    renderGames();
    renderAdminSelect(forceInputs);
  }

  function handleStart() {
    const pass = (els.lockPassInput ? els.lockPassInput.value : "").trim();
    if (pass === ADMIN_PASS) {
      ui.adminUnlocked = true;
      ui.menuOpen = false;
      if (els.lockError) els.lockError.textContent = "";
      if (els.lockPassInput) els.lockPassInput.value = "";
      saveState({ ...state, started: true });
    } else if (els.lockError) {
      els.lockError.textContent = "Senha incorreta.";
    }
  }

  els.btnUnlockStart?.addEventListener("click", handleStart);
  els.lockPassInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleStart();
  });

  els.btnOpenAdminMenu?.addEventListener("click", () => {
    if (!ui.adminUnlocked) {
      ui.menuOpen = false;
      if (els.lockError) els.lockError.textContent = "Digite a senha para abrir o menu.";
      saveState({ ...state, started: false });
      els.lockPassInput?.focus();
      return;
    }
    ui.menuOpen = true;
    renderAll({ forceInputs: true });
  });

  els.gameSelect?.addEventListener("change", () => {
    ui.editingScores = false;
    updateAdminScoreInputs();
  });

  [els.p1ScoreInput, els.p2ScoreInput, els.p3ScoreInput].forEach((input) => {
    input?.addEventListener("focus", () => { ui.editingScores = true; });
    input?.addEventListener("blur", () => { ui.editingScores = false; });
  });

  els.btnSetActiveGame?.addEventListener("click", () => {
    if (!els.gameSelect) return;
    saveState({ ...state, activeGameId: els.gameSelect.value });
  });

  els.btnSaveScores?.addEventListener("click", () => {
    if (!els.gameSelect) return;
    const id = els.gameSelect.value;
    const p1 = Math.max(0, Number(els.p1ScoreInput?.value) || 0);
    const p2 = Math.max(0, Number(els.p2ScoreInput?.value) || 0);
    const p3 = Math.max(0, Number(els.p3ScoreInput?.value) || 0);
    const games = state.games.map((g) => (g.id === id ? { ...g, score: [p1, p2, p3] } : g));
    ui.editingScores = false;
    saveState({ ...state, games });
  });

  els.btnToggleSync?.addEventListener("click", () => {
    saveState({ ...state, syncEnabled: !state.syncEnabled });
  });

  els.btnForceSync?.addEventListener("click", () => {
    state = loadState();
    renderAll({ forceInputs: !ui.editingScores });
  });

  els.btnLockTournament?.addEventListener("click", () => {
    ui.adminUnlocked = false;
    ui.menuOpen = false;
    ui.editingScores = false;
    if (els.lockPassInput) els.lockPassInput.value = "";
    if (els.lockError) els.lockError.textContent = "";
    saveState({ ...state, started: false });
  });

  els.btnCloseAdminMenu?.addEventListener("click", () => {
    ui.menuOpen = false;
    ui.editingScores = false;
    renderAll();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ui.menuOpen) {
      ui.menuOpen = false;
      ui.editingScores = false;
      renderAll();
    }
  });

  if (bc) {
    bc.onmessage = (ev) => {
      if (!state.syncEnabled || !ev.data) return;
      state = normalizeState(ev.data);
      renderAll();
    };
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY && state.syncEnabled) {
      state = loadState();
      renderAll();
    }
  });

  setInterval(() => {
    if (!state.syncEnabled) return;
    const latest = loadState();
    if (latest.updatedAt !== state.updatedAt) {
      state = latest;
      renderAll();
    }
  }, SYNC_MS);

  renderAll({ forceInputs: true });
})();
