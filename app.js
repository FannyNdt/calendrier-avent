// ─────────────────────────────────────────────────────────────
//  Calendrier de l'avent podcastique — logique de la page
//  Contenu (textes, liens) : data.js · Illustrations : assets/illustrations/
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";

  const config = window.CALENDAR_CONFIG || {};
  const days = (window.CALENDAR_DAYS || []).slice().sort((a, b) => a.day - b.day);
  const grid = document.getElementById("grid");
  const progressEl = document.getElementById("progress");
  const previewBtn = document.getElementById("previewToggle");
  const toastEl = document.getElementById("toast");
  const backdrop = document.getElementById("modalBackdrop");
  const modalImg = document.getElementById("modalImg");
  const modalKicker = document.getElementById("modalKicker");
  const modalTitle = document.getElementById("modalTitle");
  const modalIntro = document.getElementById("modalIntro");
  const podcastList = document.getElementById("podcastList");
  const prevBtn = document.getElementById("prevDay");
  const nextBtn = document.getElementById("nextDay");

  // Couleur de porte de chaque case : crème papier dominante, bordeaux / sapin /
  // nuit en alternance — et le 24 en bordeaux (case précieuse, comme son illustration).
  const DOOR_COLORS = [
    "#F2E9D8", "#762F3D", "#F2E9D8", "#29483D", "#F2E9D8", "#27364D",
    "#F2E9D8", "#762F3D", "#F2E9D8", "#29483D", "#F2E9D8", "#27364D",
    "#F2E9D8", "#762F3D", "#F2E9D8", "#29483D", "#F2E9D8", "#27364D",
    "#F2E9D8", "#762F3D", "#F2E9D8", "#29483D", "#F2E9D8", "#762F3D",
  ];

  const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin",
                     "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  // Année fixe du calendrier : 2026. Après le 24 décembre 2026, toutes les
  // cases restent accessibles (aucune bascule automatique vers 2027).
  const CALENDAR_YEAR = 2026;
  const now = new Date();
  const year = CALENDAR_YEAR;

  const reached = (day) =>
    state.preview || now.getTime() >= new Date(year, 11, day).getTime();
  const isToday = (day) =>
    now.getFullYear() === year && now.getMonth() === 11 && now.getDate() === day;

  // ── État ──────────────────────────────────────────────────
  // Le mode aperçu (déblocage total) n'existe que si l'URL contient ?apercu=1
  // (ou ?preview=1) : c'est ton accès de vérification, invisible pour la destinataire.
  const params = new URLSearchParams(window.location.search);
  const previewEnabled = params.has("apercu") || params.has("preview");
  const STORAGE_KEY = "advent-podcasts-opened-v1";
  const state = {
    preview: previewEnabled,
    opened: new Set(loadOpened()),
    currentDay: null,
    lastFocus: null,
    toastTimer: null,
  };

  function loadOpened() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((n) => Number.isInteger(n)) : [];
    } catch (e) { return []; }
  }
  function saveOpened() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.opened])); } catch (e) { /* stockage indisponible */ }
  }

  // ── Petits helpers ────────────────────────────────────────
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }

  function textColorFor(bgHex) {
    const h = bgHex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum < 0.45 ? "#F2E9D8" : "#762F3D";
  }

  const LOCK_SVG =
    '<svg class="door-lock" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
    '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2.5" fill="currentColor" stroke="none"/>' +
    '<path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>' +
    '<circle cx="12" cy="15.2" r="1.8" fill="#fff" stroke="none"/></svg>';

  function platformClass(platform) {
    const p = (platform || "").toLowerCase();
    if (p.includes("spotify")) return "badge-spotify";
    if (p.includes("youtube")) return "badge-youtube";
    if (p.includes("arte")) return "badge-arte";
    return "badge-radio";
  }

  // ── En-tête personnalisé ──────────────────────────────────
  if (config.recipient) {
    document.getElementById("recipientLine").textContent = " — pour " + config.recipient;
  }
  if (config.greeting) document.getElementById("greetingText").textContent = config.greeting;
  document.getElementById("seasonLabel").textContent = "décembre " + year;
  if (config.sender) {
    document.getElementById("senderLine").textContent = "Fait avec amour " + config.sender;
  }

  // ── Rendu de la grille ────────────────────────────────────
  function updateProgress() {
    progressEl.textContent = state.preview
      ? "Aperçu complet (24 cases visibles)"
      : state.opened.size + " / 24 cases ouvertes";
  }

  function renderGrid() {
    grid.innerHTML = "";
    for (const dayData of days) {
      const day = dayData.day;
      const unlocked = reached(day);
      const opened = unlocked && (state.opened.has(day) || state.preview);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile" + (opened ? " is-open" : "") + (!unlocked ? " is-locked" : "") +
                       (isToday(day) ? " is-today" : "");
      tile.dataset.day = String(day);

      const todayLabel = isToday(day) ? " (aujourd’hui)" : "";
      tile.setAttribute("aria-label",
        opened ? `Case ${day}${todayLabel} : ${dayData.title}. Ouvrir les podcasts.`
        : unlocked ? `Case ${day}${todayLabel}. Ouvrir la porte.`
        : `Case ${day} verrouillée, s’ouvrira le ${day} décembre.`);

      const inner = document.createElement("span");
      inner.className = "tile-inner";

      // Face avant : la porte
      const front = document.createElement("span");
      front.className = "face door";
      const bg = DOOR_COLORS[day - 1] || "#E9A820";
      front.style.backgroundColor = bg;
      front.style.color = textColorFor(bg);
      front.innerHTML =
        `<span class="door-number">${day}</span>` +
        `<span class="door-month">décembre</span>` +
        (unlocked
          ? '<span class="door-cta">À ouvrir</span>'
          : LOCK_SVG);

      // Face arrière : l’illustration
      const back = document.createElement("span");
      back.className = "face back";
      const img = document.createElement("img");
      img.src = dayData.illustration;
      img.alt = "";
      img.loading = "lazy";
      back.appendChild(img);
      if (opened) {
        const chip = document.createElement("span");
        chip.className = "discover-chip";
        chip.textContent = "Écouter les podcasts";
        back.appendChild(chip);
      }

      inner.appendChild(front);
      inner.appendChild(back);
      tile.appendChild(inner);

      if (isToday(day)) {
        const badge = document.createElement("span");
        badge.className = "today-badge";
        badge.textContent = "Aujourd’hui";
        tile.appendChild(badge);
      }

      tile.addEventListener("click", () => onTileClick(tile, dayData));
      grid.appendChild(tile);
    }
    updateProgress();
  }

  function onTileClick(tile, dayData) {
    const day = dayData.day;
    if (!reached(day)) {
      tile.classList.remove("shake");
      void tile.offsetWidth; // relance l’animation
      tile.classList.add("shake");
      toast(`Pas encore ! La case ${day} s’ouvrira le ${day} décembre.`);
      return;
    }
    if (!state.opened.has(day) && !state.preview) {
      // Premier clic : on ouvre la porte
      state.opened.add(day);
      saveOpened();
      tile.classList.add("is-open", "just-opened");
      tile.setAttribute("aria-label", `Case ${day} : ${dayData.title}. Ouvrir les podcasts.`);
      const chip = document.createElement("span");
      chip.className = "discover-chip";
      chip.textContent = "Écouter les podcasts";
      tile.querySelector(".face.back").appendChild(chip);
      updateProgress();
      toast(`Case ${day} ouverte ! Clique l’illustration pour découvrir les podcasts.`);
      setTimeout(() => tile.classList.remove("just-opened"), 600);
      return;
    }
    openModal(day);
  }

  // ── Fenêtre modale ────────────────────────────────────────
  function openModal(day) {
    const dayData = days.find((d) => d.day === day);
    if (!dayData) return;
    state.currentDay = day;
    state.lastFocus = document.activeElement;

    modalImg.src = dayData.illustration;
    modalImg.alt = "Illustration de la case " + day + " : " + dayData.title;
    modalKicker.textContent = `Case ${day} · ${day} décembre ${year}`;
    modalTitle.textContent = dayData.title;
    modalIntro.textContent = dayData.intro || "";

    podcastList.innerHTML = "";
    for (const p of dayData.podcasts || []) {
      const card = document.createElement("article");
      card.className = "podcast-card";

      const meta = document.createElement("div");
      meta.className = "podcast-meta";
      const badge = document.createElement("span");
      badge.className = "badge " + platformClass(p.platform);
      badge.textContent = p.platform || "Podcast";
      meta.appendChild(badge);
      if (p.format) {
        const fmt = document.createElement("span");
        fmt.className = "format";
        fmt.textContent = p.format;
        meta.appendChild(fmt);
      }
      card.appendChild(meta);

      const h = document.createElement("h3");
      h.textContent = p.title;
      card.appendChild(h);

      if (p.show) {
        const show = document.createElement("p");
        show.className = "show";
        show.textContent = p.show;
        card.appendChild(show);
      }
      if (p.desc) {
        const desc = document.createElement("p");
        desc.className = "desc";
        desc.textContent = p.desc;
        card.appendChild(desc);
      }
      if (p.url) {
        const a = document.createElement("a");
        a.className = "cta";
        a.href = p.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `Écouter sur ${p.platform || "le site du podcast"} ↗`;
        card.appendChild(a);
      }
      podcastList.appendChild(card);
    }

    prevBtn.disabled = day <= 1;
    nextBtn.disabled = day >= 24;

    backdrop.hidden = false;
    // Laisse la transition d’ouverture se jouer
    requestAnimationFrame(() => backdrop.classList.add("show"));
    document.body.style.overflow = "hidden";
    document.getElementById("modalClose").focus();
  }

  function closeModal() {
    backdrop.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(() => { backdrop.hidden = true; }, 260);
    state.currentDay = null;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  document.getElementById("modalClose").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
  prevBtn.addEventListener("click", () => { if (state.currentDay > 1) openModal(state.currentDay - 1); });
  nextBtn.addEventListener("click", () => { if (state.currentDay < 24) openModal(state.currentDay + 1); });

  document.addEventListener("keydown", (e) => {
    if (state.currentDay === null) return;
    if (e.key === "Escape") closeModal();
    else if (e.key === "ArrowLeft" && state.currentDay > 1) openModal(state.currentDay - 1);
    else if (e.key === "ArrowRight" && state.currentDay < 24) openModal(state.currentDay + 1);
  });

  // ── Mode aperçu (pour la personne qui offre, via ?apercu=1) ──
  if (previewEnabled) {
    previewBtn.hidden = false;
    previewBtn.setAttribute("aria-pressed", "true");
  }
  previewBtn.addEventListener("click", () => {
    state.preview = !state.preview;
    previewBtn.setAttribute("aria-pressed", String(state.preview));
    renderGrid();
    toast(state.preview
      ? "Aperçu complet activé : toutes les cases sont débloquées (rien n’est enregistré)."
      : "Aperçu désactivé : retour au calendrier normal.");
  });

  renderGrid();
})();
