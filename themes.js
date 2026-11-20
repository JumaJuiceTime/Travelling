"use strict";

(() => {
  const THEME_STORAGE_KEY = "wayfarer.theme.v1";
  const CUSTOM_THEMES_STORAGE_KEY = "wayfarer.customThemes.v1";

  const FONT_PRESETS = {
    wayfarer: {
      label: "Wayfarer Sans (Space Grotesk + DM Sans)",
      display: '"Space Grotesk", "Segoe UI", sans-serif',
      body: '"DM Sans", "Segoe UI", sans-serif',
      mono: '"DM Mono", Consolas, monospace'
    },
    terminal: {
      label: "Terminal Tech (Outfit + DM Sans + IBM Plex Mono)",
      display: '"Outfit", "Segoe UI", sans-serif',
      body: '"DM Sans", "Segoe UI", sans-serif',
      mono: '"IBM Plex Mono", Consolas, monospace'
    },
    orbital: {
      label: "Orbital Bridge (Plus Jakarta Sans + JetBrains Mono)",
      display: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
      body: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
      mono: '"JetBrains Mono", Consolas, monospace'
    },
    editorial: {
      label: "Editorial Atlas (Fraunces + Plus Jakarta Sans)",
      display: '"Fraunces", Georgia, serif',
      body: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
      mono: '"IBM Plex Mono", Consolas, monospace'
    },
    tactical: {
      label: "Tactical Condensed (Barlow Condensed + DM Sans)",
      display: '"Barlow Condensed", "Space Grotesk", sans-serif',
      body: '"DM Sans", "Segoe UI", sans-serif',
      mono: '"DM Mono", Consolas, monospace'
    },
    cerberus: {
      label: "Cerberus HUD (Orbitron + DM Sans)",
      display: '"Orbitron", "Outfit", sans-serif',
      body: '"DM Sans", "Segoe UI", sans-serif',
      mono: '"IBM Plex Mono", Consolas, monospace'
    }
  };

  const RADIUS_PRESETS = {
    sharp: {
      label: "Sharp (4px)",
      sm: "3px",
      md: "4px",
      lg: "5px",
      xl: "6px",
      dialog: "6px"
    },
    balanced: {
      label: "Balanced (8px)",
      sm: "6px",
      md: "7px",
      lg: "9px",
      xl: "10px",
      dialog: "12px"
    },
    soft: {
      label: "Soft (12px)",
      sm: "8px",
      md: "10px",
      lg: "12px",
      xl: "14px",
      dialog: "16px"
    }
  };

  const BUILT_IN_THEMES = [
    {
      id: "frontier",
      name: "Frontier Olive",
      mode: "dark",
      builtIn: true,
      description: "The original Wayfarer campaign desk: deep forest-slate canvas with verdant lime highlights.",
      fontPreset: "wayfarer",
      radiusPreset: "balanced",
      palette: {
        page: "#101512",
        sidebar: "#101613",
        surface: "#171e1a",
        text: "#edf2e8",
        muted: "#9aa79b",
        accent: "#b6e577",
        accentInk: "#172116",
        amber: "#e6b76c",
        blue: "#84b9d1",
        danger: "#ee9384"
      }
    },
    {
      id: "amber-crt",
      name: "Nostromo Amber",
      mode: "dark",
      builtIn: true,
      description: "Cassette-futurism terminal aesthetic with obsidian charcoal surfaces and warm phosphor amber.",
      fontPreset: "terminal",
      radiusPreset: "sharp",
      palette: {
        page: "#0e0c09",
        sidebar: "#110e0a",
        surface: "#18140f",
        text: "#f5ebd8",
        muted: "#ab987d",
        accent: "#f5b041",
        accentInk: "#1a1207",
        amber: "#f29559",
        blue: "#7dc4bd",
        danger: "#f08072"
      }
    },
    {
      id: "orbital-bridge",
      name: "Orbital Bridge",
      mode: "dark",
      builtIn: true,
      description: "High-discipline naval command deck in midnight navy slate, ice cyan, and warm brass alerts.",
      fontPreset: "orbital",
      radiusPreset: "balanced",
      palette: {
        page: "#0b111a",
        sidebar: "#0d1420",
        surface: "#131d2c",
        text: "#eaf2fb",
        muted: "#8ea3bc",
        accent: "#5ed4f3",
        accentInk: "#071924",
        amber: "#f0c46c",
        blue: "#9bb4f5",
        danger: "#f08a8a"
      }
    },
    {
      id: "red-horizon",
      name: "Red Horizon",
      mode: "dark",
      builtIn: true,
      description: "Industrial gunmetal and signal crimson built for pirate crews, mercenaries, and tactical ops.",
      fontPreset: "tactical",
      radiusPreset: "sharp",
      palette: {
        page: "#120d0e",
        sidebar: "#140e10",
        surface: "#1d1416",
        text: "#f5ebec",
        muted: "#a68e92",
        accent: "#f27461",
        accentInk: "#1f0a07",
        amber: "#e8b85a",
        blue: "#85bed9",
        danger: "#ff8f85"
      }
    },
    {
      id: "subsector-atlas",
      name: "Subsector Atlas",
      mode: "light",
      builtIn: true,
      description: "Crisp daylight chartroom in warm mineral paper, alabaster cards, and deep signal teal.",
      fontPreset: "wayfarer",
      radiusPreset: "balanced",
      palette: {
        page: "#f3f1eb",
        sidebar: "#ebe8e0",
        surface: "#ffffff",
        text: "#191c18",
        muted: "#565c53",
        accent: "#146c53",
        accentInk: "#ffffff",
        amber: "#995314",
        blue: "#1c5e85",
        danger: "#b42318"
      }
    },
    {
      id: "imperial-ledger",
      name: "Imperial Ledger",
      mode: "light",
      builtIn: true,
      description: "Archival parchment, editorial serif headings, and royal garnet ink for long-form campaigns.",
      fontPreset: "editorial",
      radiusPreset: "balanced",
      palette: {
        page: "#f7f2e7",
        sidebar: "#efe8da",
        surface: "#fffdf8",
        text: "#1f1a17",
        muted: "#5e5148",
        accent: "#8b2635",
        accentInk: "#fffaf7",
        amber: "#8a5a10",
        blue: "#245673",
        danger: "#b42318"
      }
    },
    {
      id: "cerberus",
      name: "Cerberus",
      mode: "dark",
      builtIn: true,
      description: "Cerberus mission computer HUD: smoked espresso chassis, burnt orange trim, and green selection highlights.",
      fontPreset: "cerberus",
      radiusPreset: "sharp",
      palette: {
        page: "#120b08",
        sidebar: "#160f0b",
        surface: "#1e140e",
        text: "#f5e6cc",
        muted: "#b89a78",
        accent: "#ee8a3e",
        accentInk: "#1a0d05",
        amber: "#f2c66d",
        blue: "#8ab0cc",
        danger: "#f07160"
      }
    }
  ];

  const BUILT_IN_IDS = new Set(BUILT_IN_THEMES.map((t) => t.id));

  let activeFilter = "all";
  let customThemes = loadCustomThemes();
  let activeThemeId = loadActiveThemeId();
  let pendingDeleteId = null;
  let editingThemeId = null;
  let themeBeforeStudio = null;

  const themeGrid = document.querySelector("#theme-grid");
  const themeNotice = document.querySelector("#theme-notice");
  const themeEmptyState = document.querySelector("#theme-empty-state");
  const themeCountEl = document.querySelector("#theme-count");
  const themeFilterTabs = document.querySelector("#theme-filter-tabs");
  const sidebarThemeChip = document.querySelector("#sidebar-theme-chip");
  const sidebarThemeName = document.querySelector("#sidebar-theme-name");

  const themeDialog = document.querySelector("#theme-dialog");
  const themeForm = document.querySelector("#theme-form");
  const themeDialogTitle = document.querySelector("#theme-dialog-title");
  const themeFormError = document.querySelector("#theme-form-error");
  const themeCssPreview = document.querySelector("#theme-css-preview");

  function normalizeHex(value, fallback = "#000000") {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    const match3 = /^#([0-9a-f]{3})$/i.exec(trimmed);
    if (match3) {
      const [r, g, b] = match3[1].split("");
      return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
    }
    if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
    return fallback;
  }

  function hexToRgb(hex) {
    const clean = normalizeHex(hex).slice(1);
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }

  function mixHex(hexA, hexB, weightB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    return rgbToHex({
      r: a.r + (b.r - a.r) * w,
      g: a.g + (b.g - a.g) * w,
      b: a.b + (b.b - a.b) * w
    });
  }

  function hexToRgbTuple(hex) {
    const { r, g, b } = hexToRgb(hex);
    return `${r} ${g} ${b}`;
  }

  function getLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const channel = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }

  function getContrastRatio(hexA, hexB) {
    const l1 = getLuminance(hexA);
    const l2 = getLuminance(hexB);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function deriveThemeTokens(theme) {
    const p = theme.palette;
    const isLight = theme.mode === "light";
    const fonts = FONT_PRESETS[theme.fontPreset] || FONT_PRESETS.wayfarer;
    const radius = RADIUS_PRESETS[theme.radiusPreset] || RADIUS_PRESETS.balanced;

    const page = normalizeHex(p.page);
    const sidebar = normalizeHex(p.sidebar);
    const surface = normalizeHex(p.surface);
    const text = normalizeHex(p.text);
    const muted = normalizeHex(p.muted);
    const accent = normalizeHex(p.accent);
    const accentInk = normalizeHex(p.accentInk);
    const amber = normalizeHex(p.amber);
    const blue = normalizeHex(p.blue);
    const danger = normalizeHex(p.danger);

    const inkTarget = isLight ? "#000000" : "#ffffff";
    const bgTarget = isLight ? "#ffffff" : "#000000";

    const surfaceAlt = isLight ? mixHex(surface, page, 0.55) : mixHex(page, surface, 0.45);
    const surfaceInput = isLight ? surface : mixHex(page, surface, 0.72);
    const surfaceDeep = isLight ? surface : mixHex(page, bgTarget, 0.14);
    const surfaceRaised = isLight ? mixHex(page, text, 0.06) : mixHex(surface, text, 0.06);
    const surfaceActive = isLight ? mixHex(surface, accent, 0.12) : mixHex(surface, accent, 0.13);
    const surfaceHover = isLight ? mixHex(page, text, 0.09) : mixHex(surface, text, 0.09);
    const surfaceQuietHover = isLight ? mixHex(page, text, 0.06) : mixHex(surface, text, 0.04);

    const line = isLight ? mixHex(page, text, 0.16) : mixHex(surface, text, 0.14);
    const lineSoft = isLight ? mixHex(page, text, 0.1) : mixHex(surface, text, 0.08);
    const lineStrong = isLight ? mixHex(page, text, 0.34) : mixHex(surface, text, 0.28);
    const lineFocus = accent;
    const inputBorder = isLight ? mixHex(page, text, 0.22) : mixHex(surface, text, 0.18);
    const readonlyBg = isLight ? mixHex(page, text, 0.04) : mixHex(page, surface, 0.55);
    const readonlyBorder = lineSoft;

    const subtle = mixHex(muted, page, 0.24);
    const placeholder = mixHex(muted, page, 0.34);
    const textStrong = mixHex(text, inkTarget, isLight ? 0.25 : 0.2);
    const textValue = mixHex(text, muted, 0.16);
    const textSecondary = mixHex(text, muted, 0.34);
    const textLabel = mixHex(text, muted, 0.44);
    const textMeta = mixHex(text, muted, 0.54);
    const iconMuted = mixHex(muted, subtle, 0.45);
    const dividerMuted = mixHex(line, subtle, 0.4);

    const accentStrong = isLight ? mixHex(accent, "#000000", 0.14) : mixHex(accent, "#000000", 0.12);
    const accentHover = isLight ? mixHex(accent, "#000000", 0.2) : mixHex(accent, "#ffffff", 0.2);
    const accentSurface = isLight ? mixHex(surface, accent, 0.12) : mixHex(page, accent, 0.14);
    const accentBorder = isLight ? mixHex(surface, accent, 0.42) : mixHex(page, accent, 0.42);
    const accentNavBorder = isLight ? mixHex(surface, accent, 0.32) : mixHex(page, accent, 0.32);
    const accentText = isLight ? mixHex(accent, "#000000", 0.28) : mixHex(accent, "#ffffff", 0.38);
    const accentSoftInk = isLight ? mixHex(accent, text, 0.18) : mixHex(accent, muted, 0.35);

    const dangerStrong = isLight ? mixHex(danger, "#000000", 0.18) : mixHex(danger, "#ffffff", 0.18);
    const dangerBg = isLight ? mixHex("#ffffff", danger, 0.11) : mixHex(page, danger, 0.14);
    const dangerInjuryBg = isLight ? mixHex("#ffffff", danger, 0.08) : mixHex(page, danger, 0.1);
    const dangerDeathBg = isLight ? mixHex("#ffffff", danger, 0.16) : mixHex(page, danger, 0.18);
    const dangerBorder = isLight ? mixHex("#ffffff", danger, 0.38) : mixHex(page, danger, 0.45);
    const dangerText = isLight ? mixHex(danger, "#000000", 0.25) : mixHex(danger, "#ffffff", 0.38);
    const dangerDetail = isLight ? mixHex(danger, "#000000", 0.3) : mixHex(danger, "#ffffff", 0.44);

    const cardTop = isLight ? surface : mixHex(surface, text, 0.03);
    const cardBottom = isLight ? mixHex(surface, page, 0.38) : mixHex(page, surface, 0.72);
    const avatarBg1 = isLight ? mixHex(surface, accent, 0.15) : mixHex(page, accent, 0.26);
    const avatarBg2 = isLight ? mixHex(surface, accent, 0.25) : mixHex(page, accent, 0.13);
    const itemBg1 = isLight ? mixHex(surface, blue, 0.15) : mixHex(page, blue, 0.22);
    const itemBg2 = isLight ? mixHex(surface, blue, 0.24) : mixHex(page, blue, 0.11);

    const backdropAlpha = isLight ? "42%" : "78%";
    const backdropRgb = isLight ? hexToRgbTuple(text) : "4 7 6";
    const glowRgb = hexToRgbTuple(accent);

    return {
      "color-scheme": isLight ? "light" : "dark",
      "--page": page,
      "--page-glow": `rgb(${glowRgb} / ${isLight ? "7%" : "10%"})`,
      "--sidebar": sidebar,
      "--surface": surface,
      "--surface-alt": surfaceAlt,
      "--surface-input": surfaceInput,
      "--surface-deep": surfaceDeep,
      "--surface-raised": surfaceRaised,
      "--surface-active": surfaceActive,
      "--surface-hover": surfaceHover,
      "--surface-quiet-hover": surfaceQuietHover,
      "--card-gradient": `linear-gradient(155deg, ${cardTop}, ${cardBottom})`,
      "--stat-gradient": `linear-gradient(120deg, ${cardTop}, ${cardBottom})`,
      "--empty-glow": `rgb(${glowRgb} / ${isLight ? "6%" : "10%"})`,
      "--empty-ring": `rgb(${glowRgb} / 10%)`,
      "--empty-inset": `rgb(${glowRgb} / 10%)`,
      "--empty-border": lineStrong,
      "--empty-orbit-border": accentBorder,

      "--line": line,
      "--line-soft": lineSoft,
      "--line-strong": lineStrong,
      "--line-focus": lineFocus,
      "--input-border": inputBorder,
      "--readonly-bg": readonlyBg,
      "--readonly-border": readonlyBorder,

      "--text": text,
      "--text-strong": textStrong,
      "--text-value": textValue,
      "--text-secondary": textSecondary,
      "--text-label": textLabel,
      "--text-meta": textMeta,
      "--muted": muted,
      "--subtle": subtle,
      "--placeholder": placeholder,
      "--icon-muted": iconMuted,
      "--divider-muted": dividerMuted,

      "--green": accent,
      "--green-strong": accentStrong,
      "--accent": accent,
      "--accent-strong": accentStrong,
      "--accent-hover": accentHover,
      "--accent-ink": accentInk,
      "--accent-glow": `rgb(${glowRgb} / ${isLight ? "28%" : "42%"})`,
      "--accent-surface": accentSurface,
      "--accent-border": accentBorder,
      "--accent-nav-border": accentNavBorder,
      "--accent-text": accentText,
      "--accent-soft-ink": accentSoftInk,
      "--pill-bg": accentSurface,
      "--pill-border": accentNavBorder,
      "--pill-text": accentText,

      "--amber": amber,
      "--blue": blue,
      "--danger": danger,
      "--danger-strong": dangerStrong,
      "--danger-bg": dangerBg,
      "--danger-injury-bg": dangerInjuryBg,
      "--danger-death-bg": dangerDeathBg,
      "--danger-border": dangerBorder,
      "--danger-injury-border": dangerBorder,
      "--danger-text": dangerText,
      "--danger-detail": dangerDetail,
      "--ironman-ink": amber,

      "--avatar-border": accentBorder,
      "--avatar-bg": `linear-gradient(145deg, ${avatarBg1}, ${avatarBg2})`,
      "--avatar-ink": accentText,
      "--brand-bg": `linear-gradient(145deg, ${avatarBg1}, ${avatarBg2})`,
      "--item-avatar-border": isLight ? mixHex(surface, blue, 0.38) : mixHex(page, blue, 0.38),
      "--item-avatar-bg": `linear-gradient(145deg, ${itemBg1}, ${itemBg2})`,
      "--ship-avatar-border": accentBorder,
      "--ship-avatar-bg": `linear-gradient(145deg, ${avatarBg1}, ${avatarBg2})`,
      "--life-event-border": lineStrong,
      "--life-event-bg": surfaceAlt,

      "--dialog-bg": surface,
      "--dialog-border": lineStrong,
      "--dialog-backdrop": `rgb(${backdropRgb} / ${backdropAlpha})`,
      "--dialog-shadow": isLight ? "0 24px 80px rgb(20 22 18 / 22%)" : "0 24px 100px rgb(0 0 0 / 60%)",
      "--sticky-bg": surfaceAlt,
      "--sticky-shadow": isLight ? "0 -10px 24px rgb(20 22 18 / 10%)" : "0 -12px 24px rgb(0 0 0 / 70%)",

      "--font-display": fonts.display,
      "--font-body": fonts.body,
      "--font-mono": fonts.mono,

      "--radius-sm": radius.sm,
      "--radius-md": radius.md,
      "--radius-lg": radius.lg,
      "--radius-xl": radius.xl,
      "--radius-dialog": radius.dialog
    };
  }

  function loadCustomThemes() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((t) => t && t.id && t.palette) : [];
    } catch {
      return [];
    }
  }

  function saveCustomThemes() {
    try {
      window.localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(customThemes));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function loadActiveThemeId() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // Ignore
    }
    return "frontier";
  }

  function allThemes() {
    return [...BUILT_IN_THEMES, ...customThemes];
  }

  function getThemeById(id) {
    return allThemes().find((t) => t.id === id) || BUILT_IN_THEMES[0];
  }

  function getCustomStyleElement() {
    let styleEl = document.querySelector("#wayfarer-custom-theme-vars");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "wayfarer-custom-theme-vars";
      document.head.append(styleEl);
    }
    return styleEl;
  }

  function buildCssTextForTheme(theme, selector = `:root[data-theme="${slugify(theme.name || theme.id)}"]`) {
    const tokens = deriveThemeTokens(theme);
    const lines = Object.entries(tokens).map(([key, value]) => `  ${key}: ${value};`);
    return `${selector} {\n${lines.join("\n")}\n}`;
  }

  function applyThemeObject(theme, persist = true) {
    const resolved = theme || BUILT_IN_THEMES[0];
    const styleEl = getCustomStyleElement();

    if (BUILT_IN_IDS.has(resolved.id)) {
      styleEl.textContent = "";
    } else {
      styleEl.textContent = buildCssTextForTheme(resolved, `:root[data-theme="${resolved.id}"]`);
    }

    document.documentElement.setAttribute("data-theme", resolved.id);
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor && resolved.palette?.page) {
      metaThemeColor.setAttribute("content", resolved.palette.page);
    }

    if (persist) {
      activeThemeId = resolved.id;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, resolved.id);
        if (!BUILT_IN_IDS.has(resolved.id)) {
          window.localStorage.setItem("wayfarer.activeCustomThemeCss.v1", styleEl.textContent);
        } else {
          window.localStorage.removeItem("wayfarer.activeCustomThemeCss.v1");
        }
      } catch {
        // Ignore
      }
    }

    updateSidebarThemeChip(resolved);
    renderThemes();
  }

  function applyTheme(themeId, persist = true) {
    const theme = getThemeById(themeId);
    applyThemeObject(theme, persist);
  }

  function updateSidebarThemeChip(theme) {
    if (!sidebarThemeChip || !sidebarThemeName) return;
    sidebarThemeName.textContent = theme.name;
    const swatch = sidebarThemeChip.querySelector(".sidebar-theme-swatch");
    if (swatch) {
      swatch.style.background = theme.palette.accent;
    }
  }

  function slugify(value) {
    return String(value || "custom-theme")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "custom-theme";
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function showThemeNotice(message, isError = false) {
    if (!themeNotice) return;
    themeNotice.textContent = message;
    themeNotice.classList.toggle("error", isError);
    themeNotice.hidden = false;
    window.clearTimeout(showThemeNotice.timer);
    showThemeNotice.timer = window.setTimeout(() => {
      themeNotice.hidden = true;
    }, 5000);
  }

  function renderThemeCard(theme) {
    const isActive = theme.id === activeThemeId;
    const p = theme.palette;
    const fonts = FONT_PRESETS[theme.fontPreset] || FONT_PRESETS.wayfarer;
    const modeLabel = theme.mode === "light" ? "Light" : "Dark";
    const originLabel = theme.builtIn ? "Built-in" : "Custom";
    const borderSample = theme.mode === "light" ? mixHex(p.page, p.text, 0.16) : mixHex(p.surface, p.text, 0.14);
    const isConfirmingDelete = pendingDeleteId === theme.id;

    return `
      <article class="theme-card${isActive ? " is-active" : ""}" data-theme-card="${escapeHtml(theme.id)}">
        <div class="theme-preview-stage" style="background:${escapeHtml(p.page)};color:${escapeHtml(p.text)};font-family:${escapeHtml(fonts.body)};">
          <div class="theme-preview-sidebar" style="background:${escapeHtml(p.sidebar)};border:1px solid ${escapeHtml(borderSample)};">
            <div class="theme-preview-bar is-accent" style="background:${escapeHtml(p.accent)};width:72%;"></div>
            <div class="theme-preview-bar" style="background:${escapeHtml(p.muted)};width:85%;"></div>
            <div class="theme-preview-bar" style="background:${escapeHtml(p.muted)};width:65%;"></div>
            <div class="theme-preview-bar" style="background:${escapeHtml(p.muted)};width:78%;"></div>
          </div>
          <div class="theme-preview-body">
            <div class="theme-preview-header">
              <span class="theme-preview-title" style="font-family:${escapeHtml(fonts.display)};">Crew Roster</span>
            </div>
            <div class="theme-preview-card" style="background:${escapeHtml(p.surface)};border:1px solid ${escapeHtml(borderSample)};">
              <div class="theme-preview-meta" style="color:${escapeHtml(p.muted)};">Scout · Term 3 · TL 12</div>
              <div class="theme-preview-chips">
                <span class="theme-preview-dot" style="background:${escapeHtml(p.accent)};"></span>
                <span class="theme-preview-dot" style="background:${escapeHtml(p.amber)};"></span>
                <span class="theme-preview-dot" style="background:${escapeHtml(p.blue)};"></span>
                <span class="theme-preview-dot" style="background:${escapeHtml(p.danger)};"></span>
              </div>
            </div>
          </div>
        </div>

        <div class="theme-card-body">
          <div class="theme-card-head">
            <h3 class="theme-card-title">${escapeHtml(theme.name)}</h3>
            <span class="theme-card-meta${isActive ? " theme-card-meta-active" : ""}">${isActive ? "Active · " : ""}${modeLabel} · ${originLabel}</span>
          </div>
          <p class="theme-card-description">${escapeHtml(theme.description || "Custom campaign workspace theme.")}</p>
          <div class="theme-swatch-row" aria-label="Theme color swatches">
            <span class="theme-swatch" style="background:${escapeHtml(p.page)};" title="Canvas ${escapeHtml(p.page)}"></span>
            <span class="theme-swatch" style="background:${escapeHtml(p.surface)};" title="Surface ${escapeHtml(p.surface)}"></span>
            <span class="theme-swatch" style="background:${escapeHtml(p.text)};" title="Text ${escapeHtml(p.text)}"></span>
            <span class="theme-swatch" style="background:${escapeHtml(p.accent)};" title="Accent ${escapeHtml(p.accent)}"></span>
            <span class="theme-swatch" style="background:${escapeHtml(p.amber)};" title="Warning ${escapeHtml(p.amber)}"></span>
            <span class="theme-swatch" style="background:${escapeHtml(p.blue)};" title="Info ${escapeHtml(p.blue)}"></span>
            <span class="theme-swatch-label">${escapeHtml(theme.radiusPreset || "balanced")}</span>
          </div>
        </div>

        <div class="theme-card-actions">
          <button class="button ${isActive ? "button-quiet" : "button-primary"} theme-card-action-btn" type="button" data-apply-theme="${escapeHtml(theme.id)}" ${isActive ? "disabled" : ""}>
            ${isActive ? "Active" : "Apply"}
          </button>
          <div class="theme-card-actions-group">
            ${theme.builtIn
              ? `<button class="text-button" type="button" data-customize-theme="${escapeHtml(theme.id)}">Customize</button>`
              : `<button class="text-button" type="button" data-edit-theme="${escapeHtml(theme.id)}">Edit</button>`}
            ${!theme.builtIn
              ? (isConfirmingDelete
                ? `<button class="text-button" type="button" style="color:var(--danger-strong);" data-confirm-delete-theme="${escapeHtml(theme.id)}">Confirm</button>
                   <button class="text-button" type="button" data-cancel-delete-theme>Cancel</button>`
                : `<button class="text-button" type="button" data-delete-theme="${escapeHtml(theme.id)}">Delete</button>`)
              : ""}
          </div>
        </div>
      </article>
    `;
  }

  function renderThemes() {
    if (!themeGrid) return;
    const themes = allThemes();
    const filtered = themes.filter((theme) => {
      if (activeFilter === "dark") return theme.mode === "dark";
      if (activeFilter === "light") return theme.mode === "light";
      if (activeFilter === "custom") return !theme.builtIn;
      return true;
    });

    if (themeCountEl) themeCountEl.textContent = String(themes.length);
    themeGrid.innerHTML = filtered.map(renderThemeCard).join("");
    if (themeEmptyState) themeEmptyState.hidden = filtered.length > 0;
  }

  // Theme Studio Modal
  const COLOR_FIELDS = [
    ["page", "Canvas background", "--page"],
    ["sidebar", "Sidebar surface", "--sidebar"],
    ["surface", "Card surface", "--surface"],
    ["text", "Primary text", "--text"],
    ["muted", "Muted text", "--muted"],
    ["accent", "Primary accent", "--accent"],
    ["accentInk", "Button ink on accent", "--accent-ink"],
    ["amber", "Warning / highlight", "--amber"],
    ["blue", "Info / catalog", "--blue"],
    ["danger", "Danger / alert", "--danger"]
  ];

  function readStudioTheme() {
    const name = themeForm.elements.namedItem("name").value.trim() || "Custom Theme";
    const mode = themeForm.elements.namedItem("mode").value === "light" ? "light" : "dark";
    const description = themeForm.elements.namedItem("description").value.trim();
    const fontPreset = themeForm.elements.namedItem("fontPreset").value;
    const radiusPreset = themeForm.elements.namedItem("radiusPreset").value;

    const palette = {};
    COLOR_FIELDS.forEach(([key]) => {
      const hexInput = themeForm.querySelector(`[data-color-hex="${key}"]`);
      palette[key] = normalizeHex(hexInput?.value, "#000000");
    });

    return {
      id: editingThemeId || `custom-${slugify(name)}-${Date.now().toString(36)}`,
      name,
      mode,
      builtIn: false,
      description: description || "Custom campaign theme.",
      fontPreset,
      radiusPreset,
      palette
    };
  }

  function updateContrastReadout(theme) {
    const p = theme.palette;
    const pairs = [
      ["#contrast-text-page", getContrastRatio(p.text, p.page)],
      ["#contrast-text-surface", getContrastRatio(p.text, p.surface)],
      ["#contrast-ink-accent", getContrastRatio(p.accentInk, p.accent)]
    ];

    pairs.forEach(([selector, ratio]) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const grade = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA Large" : "Low";
      el.textContent = `${ratio.toFixed(1)}:1 · ${grade}`;
      el.classList.toggle("is-warn", ratio >= 3 && ratio < 4.5);
      el.classList.toggle("is-fail", ratio < 3);
    });
  }

  function refreshStudioPreview() {
    if (!themeDialog || !themeDialog.open) return;
    const draft = readStudioTheme();
    updateContrastReadout(draft);
    if (themeCssPreview) {
      themeCssPreview.textContent = buildCssTextForTheme(draft);
    }
    if (document.querySelector("#theme-live-preview")?.checked) {
      applyThemeObject(draft, false);
    }
  }

  function populateStudioForm(theme) {
    themeForm.elements.namedItem("name").value = theme.name;
    themeForm.elements.namedItem("mode").value = theme.mode;
    themeForm.elements.namedItem("description").value = theme.description || "";
    themeForm.elements.namedItem("fontPreset").value = theme.fontPreset || "wayfarer";
    themeForm.elements.namedItem("radiusPreset").value = theme.radiusPreset || "balanced";

    COLOR_FIELDS.forEach(([key]) => {
      const val = normalizeHex(theme.palette[key], "#000000");
      const picker = themeForm.querySelector(`[data-color-picker="${key}"]`);
      const hex = themeForm.querySelector(`[data-color-hex="${key}"]`);
      if (picker) picker.value = val;
      if (hex) hex.value = val;
    });

    if (themeFormError) themeFormError.hidden = true;
    refreshStudioPreview();
  }

  function openThemeStudio(sourceTheme = null) {
    if (!themeDialog) return;
    themeBeforeStudio = activeThemeId;

    const base = sourceTheme || getThemeById(activeThemeId);
    const isEditingCustom = Boolean(sourceTheme && !sourceTheme.builtIn);

    editingThemeId = isEditingCustom ? sourceTheme.id : null;
    themeDialogTitle.textContent = isEditingCustom ? `Edit ${sourceTheme.name}` : "Create custom theme";

    const draft = isEditingCustom
      ? structuredClone(sourceTheme)
      : {
          ...structuredClone(base),
          id: "",
          builtIn: false,
          name: sourceTheme ? `${base.name} Remix` : "Custom Campaign",
          description: sourceTheme ? `Custom variation based on ${base.name}.` : "Custom campaign workspace theme."
        };

    const cssDetails = document.querySelector("#theme-css-details");
    if (cssDetails) cssDetails.open = false;

    themeDialog.showModal();
    populateStudioForm(draft);
  }

  function closeThemeStudio(restore = true) {
    if (restore && themeBeforeStudio) {
      applyTheme(themeBeforeStudio, false);
    }
    themeBeforeStudio = null;
    editingThemeId = null;
    if (themeDialog && themeDialog.open) {
      themeDialog.close();
    }
  }

  function autoFixContrast() {
    const p = readStudioTheme().palette;
    const darkInk = "#111613";
    const lightInk = "#ffffff";
    const bestInk = getContrastRatio(lightInk, p.accent) >= getContrastRatio(darkInk, p.accent) ? lightInk : darkInk;

    const picker = themeForm.querySelector('[data-color-picker="accentInk"]');
    const hex = themeForm.querySelector('[data-color-hex="accentInk"]');
    if (picker) picker.value = bestInk;
    if (hex) hex.value = bestInk;

    if (getContrastRatio(p.text, p.page) < 4.5 || getContrastRatio(p.text, p.surface) < 4.5) {
      const mode = themeForm.elements.namedItem("mode").value;
      const safeText = mode === "light" ? "#161915" : "#f2f5ef";
      const textPicker = themeForm.querySelector('[data-color-picker="text"]');
      const textHex = themeForm.querySelector('[data-color-hex="text"]');
      if (textPicker) textPicker.value = safeText;
      if (textHex) textHex.value = safeText;
    }
    refreshStudioPreview();
  }

  function buildStudioColorInputs() {
    const container = document.querySelector("#theme-color-grid");
    if (!container) return;
    container.innerHTML = COLOR_FIELDS.map(([key, label, cssVar]) => `
      <div class="theme-color-field">
        <div class="theme-color-field-top">
          <span>${escapeHtml(label)}</span>
          <small>${escapeHtml(cssVar)}</small>
        </div>
        <div class="theme-color-inputs">
          <input type="color" data-color-picker="${escapeHtml(key)}" aria-label="${escapeHtml(label)} color picker">
          <input type="text" data-color-hex="${escapeHtml(key)}" maxlength="7" spellcheck="false" aria-label="${escapeHtml(label)} hex value">
        </div>
      </div>
    `).join("");

    container.addEventListener("input", (event) => {
      const target = event.target;
      if (target.matches("[data-color-picker]")) {
        const key = target.dataset.colorPicker;
        const hex = container.querySelector(`[data-color-hex="${key}"]`);
        if (hex) hex.value = target.value;
        refreshStudioPreview();
      } else if (target.matches("[data-color-hex]")) {
        const key = target.dataset.colorHex;
        const normalized = normalizeHex(target.value, "");
        if (normalized) {
          const picker = container.querySelector(`[data-color-picker="${key}"]`);
          if (picker) picker.value = normalized;
          refreshStudioPreview();
        }
      }
    });
  }

  function init() {
    buildStudioColorInputs();

    if (themeFilterTabs) {
      themeFilterTabs.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-theme-filter]");
        if (!tab) return;
        activeFilter = tab.dataset.themeFilter;
        themeFilterTabs.querySelectorAll("[data-theme-filter]").forEach((btn) => {
          btn.classList.toggle("active", btn === tab);
          btn.setAttribute("aria-pressed", String(btn === tab));
        });
        renderThemes();
      });
    }

    if (themeGrid) {
      themeGrid.addEventListener("click", (event) => {
        const applyBtn = event.target.closest("[data-apply-theme]");
        if (applyBtn) {
          pendingDeleteId = null;
          const id = applyBtn.dataset.applyTheme;
          applyTheme(id, true);
          showThemeNotice(`Applied theme "${getThemeById(id).name}".`);
          return;
        }

        const customizeBtn = event.target.closest("[data-customize-theme]");
        if (customizeBtn) {
          pendingDeleteId = null;
          openThemeStudio(getThemeById(customizeBtn.dataset.customizeTheme));
          return;
        }

        const editBtn = event.target.closest("[data-edit-theme]");
        if (editBtn) {
          pendingDeleteId = null;
          openThemeStudio(getThemeById(editBtn.dataset.editTheme));
          return;
        }

        const delBtn = event.target.closest("[data-delete-theme]");
        if (delBtn) {
          pendingDeleteId = delBtn.dataset.deleteTheme;
          renderThemes();
          return;
        }

        const cancelDelBtn = event.target.closest("[data-cancel-delete-theme]");
        if (cancelDelBtn) {
          pendingDeleteId = null;
          renderThemes();
          return;
        }

        const confirmDelBtn = event.target.closest("[data-confirm-delete-theme]");
        if (confirmDelBtn) {
          const targetId = confirmDelBtn.dataset.confirmDeleteTheme;
          const removed = getThemeById(targetId);
          customThemes = customThemes.filter((t) => t.id !== targetId);
          pendingDeleteId = null;
          saveCustomThemes();
          if (activeThemeId === targetId) {
            applyTheme("frontier", true);
          } else {
            renderThemes();
          }
          showThemeNotice(`Deleted custom theme "${removed.name}".`);
        }
      });
    }

    document.querySelector("#new-theme-button")?.addEventListener("click", () => openThemeStudio(null));
    document.querySelector("#empty-new-theme-button")?.addEventListener("click", () => openThemeStudio(null));
    document.querySelector("#close-theme-dialog-button")?.addEventListener("click", () => closeThemeStudio(true));
    document.querySelector("#cancel-theme-dialog-button")?.addEventListener("click", () => closeThemeStudio(true));
    document.querySelector("#auto-contrast-button")?.addEventListener("click", autoFixContrast);

    if (themeDialog) {
      themeDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeThemeStudio(true);
      });
    }

    if (themeForm) {
      themeForm.addEventListener("input", refreshStudioPreview);
      themeForm.addEventListener("change", (event) => {
        if (event.target.name === "mode" && !editingThemeId) {
          const targetMode = event.target.value;
          const baseTemplate = BUILT_IN_THEMES.find((t) => t.mode === targetMode) || BUILT_IN_THEMES[0];
          const currentName = themeForm.elements.namedItem("name").value;
          const currentDesc = themeForm.elements.namedItem("description").value;
          populateStudioForm({
            ...baseTemplate,
            name: currentName,
            description: currentDesc,
            fontPreset: themeForm.elements.namedItem("fontPreset").value,
            radiusPreset: themeForm.elements.namedItem("radiusPreset").value
          });
          return;
        }
        refreshStudioPreview();
      });

      themeForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const saved = readStudioTheme();
        if (!saved.name.trim()) {
          if (themeFormError) {
            themeFormError.textContent = "Please provide a theme name.";
            themeFormError.hidden = false;
          }
          return;
        }

        const existingIndex = customThemes.findIndex((t) => t.id === saved.id);
        if (existingIndex === -1) {
          customThemes = [saved, ...customThemes];
        } else {
          customThemes[existingIndex] = saved;
        }
        saveCustomThemes();
        themeBeforeStudio = null;
        editingThemeId = null;
        themeDialog.close();
        applyThemeObject(saved, true);
        showThemeNotice(existingIndex === -1 ? `Saved and applied "${saved.name}".` : `Updated "${saved.name}".`);
      });
    }

    if (sidebarThemeChip) {
      sidebarThemeChip.addEventListener("click", () => {
        document.querySelector("#themes-nav-button")?.click();
      });
    }

    applyTheme(activeThemeId, false);
  }

  window.WayfarerThemes = {
    applyTheme,
    getActiveThemeId: () => activeThemeId,
    getAllThemes: allThemes
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
