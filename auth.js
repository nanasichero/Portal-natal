window.TournamentAuth = (() => {
  const ADMIN_PASS = "Natal2026";
  const STORAGE_KEY = "switch_xmas_cup_started_v3";

  function safeRead() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function safeWrite(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Se o navegador bloquear localStorage, o torneio continua funcionando na sessão atual
    }
  }

  function checkPassword(inputValue) {
    return String(inputValue || "").trim() === ADMIN_PASS;
  }

  return {
    STORAGE_KEY,
    safeRead,
    safeWrite,
    checkPassword
  };
})();
