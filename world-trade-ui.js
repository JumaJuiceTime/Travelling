"use strict";

(() => {
  const WR = window.WorldRules;
  const Store = window.CampaignStore;
  if (!WR || !Store) return;

  // Ephemeral UI workbench state
  let selectedHex = "0101";
  let tradeOriginWorldId = "";
  let tradeDestWorldId = "";
  let tradeChannel = "corporate"; // "corporate" | "black" | "private"
  let tradeCharacterId = "";
  let tradeAttempts = 0;
  let tradeBuyBrokerDm = 0;
  let tradeSellBrokerDm = 0;
  let tradeLegalityDm = 0;
  let supplierMarket = null;
  let lastTradeHook = null;
  let lastCargoTag = null;
  let worldNoticeMsg = "";

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[ch]);
  }

  function rollD6(count = 1) {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function getShipyardCrew() {
    return window.WayfarerCharacters ? window.WayfarerCharacters.getCampaignCharacters() : [];
  }

  function getTraderStats(char) {
    if (!char) {
      return {
        name: "Captain / Purser",
        intDm: 0,
        socDm: 0,
        bestStatDm: 0,
        liaison: 0,
        streetwise: 0,
        carousing: 0
      };
    }
    const { effective } = Store.getEffectiveCharacteristics(char, window.WayfarerItems?.getById);
    const intDm = Store.getCharacteristicDm(effective.int);
    const socDm = Store.getCharacteristicDm(effective.soc);
    const sm = Store.parseSkillMap(char);
    const liaison = sm.get("liaison")?.level ?? 0;
    const streetwise = sm.get("streetwise")?.level ?? 0;
    const carousing = sm.get("carousing")?.level ?? 0;
    return {
      name: char.name,
      intDm,
      socDm,
      bestStatDm: Math.max(intDm, socDm),
      liaison,
      streetwise,
      carousing
    };
  }

  function starportRank(sp) {
    return ({ X: 0, E: 1, D: 2, C: 3, B: 4, A: 5 })[String(sp || "X").toUpperCase()] || 0;
  }

  // ---------------------------------------------------------------------------
  // 1. GM TOOLS -> WORLDS & SUBSECTOR WORKBENCH
  // ---------------------------------------------------------------------------
  function renderWorldsWorkbench(campaign) {
    const isPlayer = Store.isPlayerView();
    const sub = Store.getSubsector(campaign.id, !isPlayer);
    const worlds = sub.worlds || [];
    const routes = sub.routes || [];
    const activeWorld = Store.getActiveWorld(campaign.id);

    const worldByHex = new Map();
    worlds.forEach((w) => worldByHex.set(w.hex, w));

    if (!selectedHex) selectedHex = activeWorld?.hex || worlds[0]?.hex || "0101";
    const selectedWorld = worldByHex.get(selectedHex) || null;

    // SVG Hex Overlay geometry (8 cols x 10 rows, staggered even cols)
    // Cell pitch matches CSS grid: cellW = 72, cellH = 62, even col offset = 31
    const cellW = 74;
    const cellH = 62;
    const padX = 8;
    const padY = 8;
    const hexCenter = (hex) => {
      const col = Math.max(1, Math.min(8, Number(String(hex).slice(0, 2)) || 1));
      const row = Math.max(1, Math.min(10, Number(String(hex).slice(2, 4)) || 1));
      const cx = padX + (col - 1) * cellW + cellW / 2;
      const offsetY = (col % 2 === 0) ? cellH / 2 : 0;
      const cy = padY + (row - 1) * cellH + offsetY + cellH / 2;
      return { cx, cy };
    };
    const svgWidth = padX * 2 + 8 * cellW;
    const svgHeight = padY * 2 + 10 * cellH + cellH / 2;

    const routeLinesSvg = routes.map((r) => {
      const wA = worlds.find((w) => w.id === r.fromWorldId) || worldByHex.get(r.fromHex);
      const wB = worlds.find((w) => w.id === r.toWorldId) || worldByHex.get(r.toHex);
      if (!wA || !wB) return "";
      const p1 = hexCenter(wA.hex);
      const p2 = hexCenter(wB.hex);
      const cls = r.type === "comm" ? "subsector-route-comm" : "subsector-route-trade";
      return `<line x1="${p1.cx}" y1="${p1.cy}" x2="${p2.cx}" y2="${p2.cy}" class="${cls}" />`;
    }).join("");

    const hexCellsHtml = [];
    for (let col = 1; col <= 8; col += 1) {
      for (let row = 1; row <= 10; row += 1) {
        const hex = `${String(col).padStart(2, "0")}${String(row).padStart(2, "0")}`;
        const w = worldByHex.get(hex);
        const isSelected = hex === selectedHex;
        const isActive = activeWorld && w && activeWorld.id === w.id;
        const zoneCls = w?.travelZone === "Red" ? "zone-red" : w?.travelZone === "Amber" ? "zone-amber" : "";
        const hiddenCls = w?.hiddenFromPlayers ? "is-gm-hidden-card" : "";
        const basesBadge = w?.bases?.length ? w.bases.join("") : "";
        const hexLeft = padX + (col - 1) * cellW;
        const hexTop = padY + (row - 1) * cellH + (col % 2 === 0 ? cellH / 2 : 0);

        hexCellsHtml.push(`
          <button
            type="button"
            class="subsector-hex-cell ${w ? "has-world" : ""} ${isSelected ? "is-selected" : ""} ${isActive ? "is-active-world" : ""} ${zoneCls} ${hiddenCls}"
            style="left:${hexLeft}px;top:${hexTop}px;width:${cellW - 4}px;height:${cellH - 4}px;"
            data-select-hex="${hex}"
            title="${w ? `${escapeHtml(w.name)} (${WR.formatUwp(w)})` : `Empty hex ${hex}`}"
          >
            <span class="hex-coord">${hex}</span>
            ${w ? `
              <span class="hex-world-core">
                <span class="hex-starport">${escapeHtml(w.starport)}</span>
                ${w.gasGiant ? `<span class="hex-gas-giant" title="Gas Giant">◎</span>` : ""}
              </span>
              <span class="hex-world-name">${escapeHtml(w.name)}</span>
              ${basesBadge ? `<span class="hex-bases">${escapeHtml(basesBadge)}</span>` : ""}
            ` : `<span class="hex-empty-dot">·</span>`}
          </button>
        `);
      }
    }

    let inspectorHtml = "";
    if (!selectedWorld) {
      inspectorHtml = `
        <div class="jump-ops-fieldset">
          <div class="section-heading" style="margin-bottom:8px;">
            <div>
              <p class="eyebrow">EMPTY HEX · ${escapeHtml(selectedHex)}</p>
              <h2>Uncharted Space</h2>
            </div>
          </div>
          <p class="jump-ops-hint">No mainworld recorded in hex <strong>${escapeHtml(selectedHex)}</strong>. Roll a standard 12-step Cepheus Deluxe world or create one manually.</p>
          <div class="active-header-actions" style="margin-top:12px;">
            <button class="button button-primary" type="button" id="world-roll-in-hex">Roll 12-Step World in ${escapeHtml(selectedHex)}</button>
            <button class="button button-quiet" type="button" id="world-create-blank-hex">Create Custom World</button>
          </div>
        </div>
      `;
    } else {
      const w = selectedWorld;
      const uwp = WR.formatUwp(w);
      const sizeSpec = WR.WORLD_SIZES[Math.min(10, Math.max(0, w.size))] || WR.WORLD_SIZES[0];
      const atmoSpec = WR.WORLD_ATMOSPHERES[Math.min(15, Math.max(0, w.atmosphere))] || WR.WORLD_ATMOSPHERES[0];
      const govSpec = WR.WORLD_GOVERNMENTS[Math.min(15, Math.max(0, w.government))] || WR.WORLD_GOVERNMENTS[0];
      const lawSpec = WR.WORLD_LAW_LEVELS[Math.min(10, Math.max(0, w.lawLevel))] || WR.WORLD_LAW_LEVELS[0];
      const portSpec = WR.WORLD_STARPORTS[w.starport] || WR.WORLD_STARPORTS.X;
      const isActive = activeWorld && activeWorld.id === w.id;
      const minTl = WR.getMinimumTechLevel(w);
      const presentation = WR.formatWorldPresentation(w, sub.subsectorName);

      const neighbors = worlds
        .filter((other) => other.id !== w.id)
        .map((other) => ({ world: other, dist: WR.hexDistance(w.hex, other.hex) }))
        .filter((item) => item.dist <= 4)
        .sort((a, b) => a.dist - b.dist || a.world.name.localeCompare(b.world.name));

      inspectorHtml = `
        <form class="jump-ops-fieldset world-inspector-form" id="world-editor-form">
          <input type="hidden" id="world-edit-id" value="${escapeHtml(w.id)}">
          <div class="section-heading" style="margin-bottom:8px;">
            <div>
              <p class="eyebrow">HEX ${escapeHtml(w.hex)} · <span class="uwp-mono">${escapeHtml(uwp)}</span>${w.hiddenFromPlayers ? ` · <span class="gm-hidden-label">GM ONLY</span>` : ""}</p>
              <h2>${escapeHtml(w.name)}${isActive ? ` <span class="world-active-tag">ACTIVE WORLD</span>` : ""}</h2>
            </div>
            <div class="active-header-actions">
              <button class="button ${isActive ? "button-quiet" : "button-primary"}" type="button" id="world-set-active-btn" ${isActive ? "disabled" : ""}>${isActive ? "Active World" : "Set as Active World"}</button>
              <button class="button button-quiet" type="button" id="world-reroll-btn">Re-roll 12-Step</button>
              <button class="button button-danger-quiet" type="button" id="world-delete-btn">Delete</button>
            </div>
          </div>

          <div class="world-uwp-parser-bar">
            <label class="field">
              <span>Quick Parse UWP (e.g. E617311-8)</span>
              <input id="world-uwp-quick-input" value="${escapeHtml(uwp)}" placeholder="E617311-8">
            </label>
            <button class="button button-quiet" type="button" id="world-uwp-apply-btn">Apply UWP</button>
          </div>

          <div class="form-grid">
            <label class="field"><span>World Name</span><input id="world-name" required maxlength="60" value="${escapeHtml(w.name)}"></label>
            <label class="field"><span>Hex (0101–0810)</span><input id="world-hex" required maxlength="4" pattern="[0][1-8](0[1-9]|10)" value="${escapeHtml(w.hex)}"></label>
            <label class="field"><span>Starport</span>
              <select id="world-starport">
                ${["A", "B", "C", "D", "E", "X"].map((sp) => `<option value="${sp}" ${w.starport === sp ? "selected" : ""}>${sp} — ${WR.WORLD_STARPORTS[sp].description}</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Size (0–10)</span>
              <select id="world-size">
                ${WR.WORLD_SIZES.map((s) => `<option value="${s.rating}" ${w.size === s.rating ? "selected" : ""}>${WR.toUwpHex(s.rating)} (${s.diameter} · ${s.gravity})</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Atmosphere (0–15)</span>
              <select id="world-atmo">
                ${WR.WORLD_ATMOSPHERES.map((a) => `<option value="${a.rating}" ${w.atmosphere === a.rating ? "selected" : ""}>${WR.toUwpHex(a.rating)} — ${escapeHtml(a.label)}</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Hydrographics (0–10)</span>
              <select id="world-hydro">
                ${Array.from({ length: 11 }, (_, i) => `<option value="${i}" ${w.hydrographics === i ? "selected" : ""}>${WR.toUwpHex(i)} (${i * 10}%)</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Population (0–10)</span>
              <select id="world-pop">
                ${Array.from({ length: 11 }, (_, i) => `<option value="${i}" ${w.population === i ? "selected" : ""}>${WR.toUwpHex(i)} (10^${i === 0 ? "0 / None" : i})</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Government (0–15)</span>
              <select id="world-gov">
                ${WR.WORLD_GOVERNMENTS.map((g) => `<option value="${g.rating}" ${w.government === g.rating ? "selected" : ""}>${WR.toUwpHex(g.rating)} — ${escapeHtml(g.label)}</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Law Level (0–10)</span>
              <select id="world-law">
                ${WR.WORLD_LAW_LEVELS.map((l) => `<option value="${l.rating}" ${w.lawLevel === l.rating ? "selected" : ""}>${WR.toUwpHex(l.rating)} — Law ${l.rating}</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Tech Level (${w.population === 0 ? "None/0" : `Min ${minTl}`})</span>
              <input id="world-tl" type="number" min="0" max="16" value="${w.techLevel === null ? "" : w.techLevel}" placeholder="${w.population === 0 ? "None" : "7"}">
            </label>
            <label class="field"><span>Travel Zone</span>
              <select id="world-zone">
                ${["Normal", "Amber", "Red"].map((z) => `<option value="${z}" ${w.travelZone === z ? "selected" : ""}>${z}</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>Allegiance</span><input id="world-allegiance" maxlength="40" value="${escapeHtml(w.allegiance || "Independent")}"></label>
          </div>

          <div class="world-toggles-strip">
            <label class="field-check"><input type="checkbox" id="world-gas-giant" ${w.gasGiant ? "checked" : ""}><span>Gas Giant (Refuel Skimming)</span></label>
            ${["N", "S", "R", "P"].map((b) => `<label class="field-check"><input type="checkbox" data-world-base="${b}" ${(w.bases || []).includes(b) ? "checked" : ""}><span>${escapeHtml(WR.WORLD_BASES[b].label)} (${b})</span></label>`).join("")}
            <label class="field-check"><input type="checkbox" id="world-hidden" ${w.hiddenFromPlayers ? "checked" : ""}><span>Hide world from Player View</span></label>
          </div>

          <div class="world-derived-summary">
            <div><strong>Physical:</strong> ${escapeHtml(sizeSpec.diameter)} (${escapeHtml(sizeSpec.gravity)}) · ${escapeHtml(atmoSpec.label)} (Survival: <strong>${escapeHtml(atmoSpec.survivalGear)}</strong>) · ${w.hydrographics * 10}% surface liquid</div>
            <div><strong>Society:</strong> ${escapeHtml(govSpec.label)} · Law ${w.lawLevel} (${escapeHtml(lawSpec.forbidden)}) · Port Fuel: ${escapeHtml(portSpec.bestFuel)}${portSpec.annualMaint ? " · Annual Maint OK" : ""}</div>
            <div><strong>Trade Codes:</strong> ${(w.tradeCodes || []).length ? w.tradeCodes.map((c) => `<span class="world-trade-tag">${escapeHtml(c)} (${escapeHtml(WR.TRADE_CODE_DEFS[c]?.label || c)})</span>`).join(" ") : "None"}</div>
            <div><strong>Nearby Systems (<= 4 psc):</strong> ${neighbors.length ? neighbors.map((n) => `${escapeHtml(n.world.name)} (${n.world.hex}, ${n.dist} psc)`).join(" · ") : "None within 4 hexes"}</div>
          </div>

          <label class="field field-wide" style="margin-top:10px;">
            <span>GM &amp; Setting Notes</span>
            <textarea id="world-notes" rows="2" placeholder="Factions, starport town name, patron hooks, hazards...">${escapeHtml(w.notes || "")}</textarea>
          </label>

          <div class="world-presentation-box">
            <p class="eyebrow">FORMATTED WORLD PRESENTATION</p>
            <p>${escapeHtml(presentation)}</p>
          </div>

          <div class="dialog-actions">
            <button class="button button-quiet" type="button" id="world-log-presentation-btn">Log Presentation to Journal</button>
            <button class="button button-primary" type="submit">Save World Changes</button>
          </div>
        </form>
      `;
    }

    const directoryHtml = worlds.length
      ? worlds
          .slice()
          .sort((a, b) => a.hex.localeCompare(b.hex))
          .map((w) => {
            const isActive = activeWorld && activeWorld.id === w.id;
            return `<div class="ops-roster-row ${w.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
              <div>
                <strong>${escapeHtml(w.hex)} · ${escapeHtml(w.name)} (<span class="uwp-mono">${escapeHtml(WR.formatUwp(w))}</span>)${isActive ? " · ACTIVE" : ""}</strong>
                <small>${(w.tradeCodes || []).join(" ") || "No codes"}${w.bases?.length ? ` · Bases ${w.bases.join("")}` : ""}${w.gasGiant ? " · Gas Giant" : ""}${w.travelZone !== "Normal" ? ` · ${w.travelZone} Zone` : ""}</small>
              </div>
              <div class="active-header-actions">
                <button class="text-button" type="button" data-select-hex="${escapeHtml(w.hex)}">Inspect</button>
                <button class="text-button" type="button" data-quick-set-world="${escapeHtml(w.id)}">${isActive ? "Active" : "Set Active"}</button>
              </div>
            </div>`;
          }).join("")
      : `<p class="jump-ops-hint">No worlds in this subsector yet. Click <strong>Generate 8×10 Subsector</strong> above or click any hex cell to roll a world.</p>`;

    return `
      <div class="combat-runner-toolbar">
        <div>
          <p class="eyebrow">SUBSECTOR STARMAP · 8×10 PARSEC GRID</p>
          <h2>${escapeHtml(sub.subsectorName)} (${worlds.length} worlds)</h2>
        </div>
        <div class="combat-toolbar-actions">
          <input id="subsector-name-input" value="${escapeHtml(sub.subsectorName)}" maxlength="50" placeholder="Subsector name" style="max-width:190px;">
          <select id="subsector-density-select" title="World Presence Roll (1D)">
            <option value="3">Dense (3+ on 1D)</option>
            <option value="4" selected>Standard (4+ on 1D)</option>
            <option value="5">Sparse (5+ on 1D)</option>
          </select>
          <button class="button button-primary" type="button" id="subsector-generate-btn">Generate 8×10 Subsector</button>
          <button class="button button-quiet" type="button" id="subsector-rebuild-routes-btn">Rebuild Comm/Trade Routes</button>
        </div>
      </div>

      ${worldNoticeMsg ? `<p class="skill-check-result" style="margin-bottom:12px;">${escapeHtml(worldNoticeMsg)}</p>` : ""}

      <div class="worlds-workbench-grid">
        <div class="jump-ops-fieldset subsector-map-panel">
          <div class="section-heading" style="margin-bottom:8px;">
            <div><p class="eyebrow">ASTROGRAPHY</p><h2>Subsector Map</h2></div>
            <div class="subsector-legend">
              <span><i class="legend-comm"></i> Comm Line</span>
              <span><i class="legend-trade"></i> Trade Route</span>
              <span>◎ Gas Giant</span>
            </div>
          </div>
          <div class="subsector-hex-scroll">
            <div class="subsector-hex-canvas" style="width:${svgWidth}px;height:${svgHeight}px;">
              <svg class="subsector-routes-svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" aria-hidden="true">
                ${routeLinesSvg}
              </svg>
              ${hexCellsHtml.join("")}
            </div>
          </div>
        </div>

        <div class="worlds-inspector-col">
          ${inspectorHtml}
          <div class="jump-ops-fieldset" style="margin-top:14px;">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">SUBSECTOR ROSTER</p><h2>Worlds (${worlds.length})</h2></div>
            </div>
            <div class="ops-roster-list">${directoryHtml}</div>
          </div>
        </div>
      </div>
    `;
  }

  function handleWorldsClick(event, campaign, reRender) {
    const hexBtn = event.target.closest("[data-select-hex]");
    if (hexBtn) {
      selectedHex = hexBtn.dataset.selectHex;
      worldNoticeMsg = "";
      reRender();
      return true;
    }

    const quickSet = event.target.closest("[data-quick-set-world]");
    if (quickSet) {
      Store.setActiveWorld(campaign.id, quickSet.dataset.quickSetWorld);
      const w = Store.getWorldById(quickSet.dataset.quickSetWorld, campaign.id);
      if (w) selectedHex = w.hex;
      worldNoticeMsg = w ? `Active world set to ${w.name} (${WR.formatUwp(w)}).` : "";
      reRender();
      return true;
    }

    if (event.target.id === "subsector-generate-btn") {
      const name = document.querySelector("#subsector-name-input")?.value.trim() || "Frontier Subsector";
      const presenceTarget = Number(document.querySelector("#subsector-density-select")?.value || 4);
      const generated = WR.generateSubsector({ name, presenceTarget, gasGiantTarget: 5 });
      Store.saveSubsector(campaign.id, generated);
      if (generated.worlds.length) {
        selectedHex = generated.worlds[0].hex;
        Store.setActiveWorld(campaign.id, generated.worlds[0].id);
      }
      worldNoticeMsg = `Generated subsector "${generated.subsectorName}" with ${generated.worlds.length} worlds and ${generated.routes.length} comm/trade links.`;
      Store.publishRoll({
        actorName: "Subsector Gen",
        source: "world",
        formula: `8×10 Subsector (${presenceTarget}+ on 1D)`,
        dice: [],
        modifier: 0,
        total: generated.worlds.length,
        outcome: `${generated.worlds.length} worlds`,
        summary: `Generated ${generated.subsectorName}: ${generated.worlds.length} worlds, ${generated.routes.length} routes`
      });
      reRender();
      return true;
    }

    if (event.target.id === "subsector-rebuild-routes-btn") {
      const name = document.querySelector("#subsector-name-input")?.value.trim();
      const sub = Store.getSubsector(campaign.id, true);
      if (name) Store.saveSubsector(campaign.id, { ...sub, subsectorName: name });
      const routes = Store.rebuildSubsectorRoutes(campaign.id);
      worldNoticeMsg = `Rebuilt ${routes.length} communication & trade routes.`;
      reRender();
      return true;
    }

    if (event.target.id === "world-roll-in-hex") {
      const created = WR.generateRandomWorld({ hex: selectedHex });
      const saved = Store.saveWorld(campaign.id, created);
      worldNoticeMsg = `Rolled ${saved.name} (${WR.formatUwp(saved)}) in hex ${saved.hex}.`;
      Store.publishRoll({
        actorName: saved.name,
        source: "world",
        formula: `12-Step World (${saved.hex})`,
        dice: [],
        modifier: 0,
        total: saved.techLevel ?? 0,
        outcome: WR.formatUwp(saved),
        summary: `Generated ${saved.name} in ${saved.hex}: ${WR.formatUwp(saved)} [${(saved.tradeCodes || []).join(" ") || "No codes"}]`
      });
      reRender();
      return true;
    }

    if (event.target.id === "world-create-blank-hex") {
      const saved = Store.saveWorld(campaign.id, {
        hex: selectedHex,
        name: `New World ${selectedHex}`,
        starport: "C",
        size: 7,
        atmosphere: 6,
        hydrographics: 6,
        population: 6,
        government: 4,
        lawLevel: 4,
        techLevel: 9,
        gasGiant: true
      });
      worldNoticeMsg = `Created custom world ${saved.name} (${WR.formatUwp(saved)}) in hex ${saved.hex}.`;
      reRender();
      return true;
    }

    if (event.target.id === "world-set-active-btn") {
      const worldId = document.querySelector("#world-edit-id")?.value;
      if (worldId) {
        Store.setActiveWorld(campaign.id, worldId);
        const w = Store.getWorldById(worldId, campaign.id);
        worldNoticeMsg = w ? `Set ${w.name} (${WR.formatUwp(w)}) as the active campaign world.` : "";
        reRender();
      }
      return true;
    }

    if (event.target.id === "world-reroll-btn") {
      const worldId = document.querySelector("#world-edit-id")?.value;
      const existing = Store.getWorldById(worldId, campaign.id);
      if (existing) {
        const rerolled = WR.generateRandomWorld({
          id: existing.id,
          hex: existing.hex,
          name: existing.name,
          hiddenFromPlayers: existing.hiddenFromPlayers
        });
        Store.saveWorld(campaign.id, rerolled);
        worldNoticeMsg = `Re-rolled ${rerolled.name}: ${WR.formatUwp(rerolled)}.`;
        reRender();
      }
      return true;
    }

    if (event.target.id === "world-delete-btn") {
      const worldId = document.querySelector("#world-edit-id")?.value;
      if (worldId) {
        Store.deleteWorld(campaign.id, worldId);
        worldNoticeMsg = `Removed world from hex ${selectedHex}.`;
        reRender();
      }
      return true;
    }

    if (event.target.id === "world-uwp-apply-btn") {
      const raw = document.querySelector("#world-uwp-quick-input")?.value || "";
      const parsed = WR.parseUwpString(raw);
      if (!parsed) {
        worldNoticeMsg = "Invalid UWP format. Expected 7 chars + optional -TL (e.g. E617311-8).";
        reRender();
        return true;
      }
      const worldId = document.querySelector("#world-edit-id")?.value;
      const existing = Store.getWorldById(worldId, campaign.id);
      if (existing) {
        const updated = Store.saveWorld(campaign.id, {
          ...existing,
          ...parsed,
          techLevel: parsed.population === 0 && parsed.techLevel === 0 ? null : parsed.techLevel,
          travelZone: WR.suggestTravelZone(parsed)
        });
        worldNoticeMsg = `Applied UWP ${WR.formatUwp(updated)} to ${updated.name}.`;
        reRender();
      }
      return true;
    }

    if (event.target.id === "world-log-presentation-btn") {
      const worldId = document.querySelector("#world-edit-id")?.value;
      const world = Store.getWorldById(worldId, campaign.id);
      const sub = Store.getSubsector(campaign.id, true);
      if (world) {
        const text = WR.formatWorldPresentation(world, sub.subsectorName);
        Store.saveSessionEntry({
          campaignId: campaign.id,
          title: `Survey Report: ${world.name} (${world.hex})`,
          location: `${world.name} (${WR.formatUwp(world)})`,
          body: text,
          hiddenFromPlayers: Boolean(world.hiddenFromPlayers)
        });
        window.WayfarerApp?.showNotice(`Logged survey presentation for ${world.name} to Session Journal.`);
      }
      return true;
    }

    return false;
  }

  function handleWorldsSubmit(event, campaign, reRender) {
    if (event.target.id !== "world-editor-form") return false;
    const worldId = document.querySelector("#world-edit-id")?.value;
    const hex = String(document.querySelector("#world-hex")?.value || selectedHex).padStart(4, "0");
    const bases = Array.from(document.querySelectorAll("[data-world-base]:checked")).map((cb) => cb.dataset.worldBase);
    const pop = Number(document.querySelector("#world-pop")?.value || 0);
    const tlRaw = document.querySelector("#world-tl")?.value;
    const techLevel = pop === 0 && (tlRaw === "" || tlRaw === null) ? null : Number(tlRaw || 0);
    const saved = Store.saveWorld(campaign.id, {
      id: worldId,
      name: document.querySelector("#world-name")?.value.trim(),
      hex,
      starport: document.querySelector("#world-starport")?.value || "C",
      size: Number(document.querySelector("#world-size")?.value || 5),
      atmosphere: Number(document.querySelector("#world-atmo")?.value || 6),
      hydrographics: Number(document.querySelector("#world-hydro")?.value || 5),
      population: pop,
      government: Number(document.querySelector("#world-gov")?.value || 0),
      lawLevel: Number(document.querySelector("#world-law")?.value || 0),
      techLevel,
      travelZone: document.querySelector("#world-zone")?.value || "Normal",
      allegiance: document.querySelector("#world-allegiance")?.value.trim() || "Independent",
      gasGiant: Boolean(document.querySelector("#world-gas-giant")?.checked),
      bases,
      hiddenFromPlayers: Boolean(document.querySelector("#world-hidden")?.checked),
      notes: document.querySelector("#world-notes")?.value || ""
    });
    selectedHex = saved.hex;
    worldNoticeMsg = `Saved ${saved.name} (${WR.formatUwp(saved)}).`;
    reRender();
    return true;
  }

  // ---------------------------------------------------------------------------
  // 2. CAMPAIGN VIEW: ACTIVE WORLD BRIEFING & SUBSECTOR DIRECTORY
  // ---------------------------------------------------------------------------
  function renderActiveWorldBriefing(campaign) {
    const isPlayer = Store.isPlayerView();
    const sub = Store.getSubsector(campaign.id, !isPlayer);
    const worlds = sub.worlds || [];
    const activeWorld = Store.getActiveWorld(campaign.id);

    if (!worlds.length) {
      return isPlayer
        ? ""
        : `<section class="roster-section">
            <div class="section-heading">
              <div><p class="eyebrow">ACTIVE SYSTEM BRIEFING</p><h2>Subsector &amp; World UWP</h2></div>
              <button class="button button-quiet" type="button" id="open-gm-worlds-btn">Open Subsector &amp; Worlds →</button>
            </div>
            <p class="jump-ops-hint">No subsector generated yet. Open <strong>GM Tools → Worlds &amp; Subsector</strong> to roll an 8×10 starmap and sync planetary Law Level, Starport, Tech Level, and Trade Codes across the workspace.</p>
          </section>`;
    }

    const activeCardHtml = activeWorld
      ? (() => {
          const uwp = WR.formatUwp(activeWorld);
          const sizeSpec = WR.WORLD_SIZES[Math.min(10, Math.max(0, activeWorld.size))] || WR.WORLD_SIZES[0];
          const atmoSpec = WR.WORLD_ATMOSPHERES[Math.min(15, Math.max(0, activeWorld.atmosphere))] || WR.WORLD_ATMOSPHERES[0];
          const govSpec = WR.WORLD_GOVERNMENTS[Math.min(15, Math.max(0, activeWorld.government))] || WR.WORLD_GOVERNMENTS[0];
          const lawSpec = WR.WORLD_LAW_LEVELS[Math.min(10, Math.max(0, activeWorld.lawLevel))] || WR.WORLD_LAW_LEVELS[0];
          const portSpec = WR.WORLD_STARPORTS[activeWorld.starport] || WR.WORLD_STARPORTS.X;
          const neighbors = worlds
            .filter((o) => o.id !== activeWorld.id)
            .map((o) => ({ w: o, d: WR.hexDistance(activeWorld.hex, o.hex) }))
            .filter((item) => item.d <= 4)
            .sort((a, b) => a.d - b.d);

          return `<div class="world-briefing-card ${!isPlayer && activeWorld.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
            <div class="world-briefing-head">
              <div>
                <p class="card-label">HEX ${escapeHtml(activeWorld.hex)} · <span class="uwp-mono">${escapeHtml(uwp)}</span> · ${escapeHtml(activeWorld.travelZone.toUpperCase())} ZONE${activeWorld.gasGiant ? " · GAS GIANT" : ""}</p>
                <h3>${escapeHtml(activeWorld.name)}</h3>
              </div>
              <div class="world-briefing-badges">
                ${(activeWorld.tradeCodes || []).map((c) => `<span class="world-trade-tag">${escapeHtml(c)}</span>`).join("")}
                ${(activeWorld.bases || []).map((b) => `<span class="world-trade-tag">${escapeHtml(b)}</span>`).join("")}
              </div>
            </div>
            <p class="world-briefing-summary">${escapeHtml(WR.formatWorldPresentation(activeWorld, sub.subsectorName))}</p>
            <div class="world-briefing-grid">
              <div><small>Starport &amp; Fuel</small><strong>Class ${escapeHtml(activeWorld.starport)} (${escapeHtml(portSpec.bestFuel)})</strong></div>
              <div><small>Gravity &amp; Size</small><strong>${escapeHtml(sizeSpec.gravity)} (${escapeHtml(sizeSpec.diameter)})</strong></div>
              <div><small>Atmosphere Gear</small><strong>${escapeHtml(atmoSpec.label)} · ${escapeHtml(atmoSpec.survivalGear)}</strong></div>
              <div><small>Law Level ${activeWorld.lawLevel}</small><strong>${escapeHtml(lawSpec.forbidden)}</strong></div>
              <div><small>Government &amp; TL</small><strong>${escapeHtml(govSpec.label)} · TL ${activeWorld.techLevel ?? "None"}</strong></div>
              <div><small>Jump Neighbors (&lt;= 4 psc)</small><strong>${neighbors.length ? neighbors.slice(0, 4).map((n) => `${n.w.name} (${n.d}p)`).join(", ") : "None within 4 hexes"}</strong></div>
            </div>
          </div>`;
        })()
      : `<p class="jump-ops-hint">No active world selected. ${isPlayer ? "Ask the GM to set your current system." : "Pick a world below or in GM Tools → Worlds & Subsector."}</p>`;

    return `
      <section class="roster-section">
        <div class="section-heading">
          <div><p class="eyebrow">${escapeHtml(sub.subsectorName.toUpperCase())} · ${worlds.length} KNOWN WORLDS</p><h2>Active system briefing</h2></div>
          <div class="active-header-actions">
            ${!isPlayer ? `<select id="campaign-active-world-select" class="catalog-category-filter" aria-label="Select active world">
              <option value="">— No active world —</option>
              ${worlds.map((w) => `<option value="${escapeHtml(w.id)}" ${activeWorld?.id === w.id ? "selected" : ""}>${escapeHtml(w.hex)} · ${escapeHtml(w.name)} (${escapeHtml(WR.formatUwp(w))})</option>`).join("")}
            </select>
            <button class="button button-quiet" type="button" id="open-gm-worlds-btn">Open Subsector Map →</button>` : ""}
          </div>
        </div>
        ${activeCardHtml}
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 3. SHIPS -> CARGO & PAX: SPECULATIVE TRADE & SMUGGLING WORKBENCH
  // ---------------------------------------------------------------------------
  function renderSpeculativeTradeWorkbench(ship, calc, crew) {
    const isPlayer = Store.isPlayerView();
    const campaign = Store.getActiveCampaign();
    const worlds = Store.getWorlds(campaign.id, !isPlayer);
    const activeWorld = Store.getActiveWorld(campaign.id);

    if (worlds.length) {
      if (!tradeOriginWorldId || !worlds.some((w) => w.id === tradeOriginWorldId)) {
        tradeOriginWorldId = activeWorld?.id || worlds[0].id;
      }
      if (tradeDestWorldId && !worlds.some((w) => w.id === tradeDestWorldId)) {
        tradeDestWorldId = "";
      }
    }
    if (!tradeCharacterId || !crew.some((c) => c.id === tradeCharacterId)) {
      tradeCharacterId = crew[0]?.id || "";
    }

    const originWorld = worlds.find((w) => w.id === tradeOriginWorldId) || null;
    const destWorld = worlds.find((w) => w.id === tradeDestWorldId) || null;
    const trader = crew.find((c) => c.id === tradeCharacterId) || null;
    const traderStats = getTraderStats(trader);

    const originPort = originWorld?.starport || document.querySelector("#ops-starport-class")?.value || "C";
    const originZone = originWorld?.travelZone || "Normal";
    const destPort = destWorld?.starport || originPort;
    const destZone = destWorld?.travelZone || "Normal";

    const originTrafficDm = WR.WORLD_STARPORTS[originPort]?.purchaseDm ?? 0;
    const originSafetyDm = WR.ZONE_TRADE_MODIFIERS[originZone]?.purchaseDm ?? 0;
    const destTrafficDm = WR.WORLD_STARPORTS[destPort]?.saleDm ?? -1;
    const destSafetyDm = WR.ZONE_TRADE_MODIFIERS[destZone]?.saleDm ?? 0;

    const channelSkillMap = {
      corporate: { label: "Corporate (Liaison/SOC 8+)", skill: "Liaison", skillVal: traderStats.liaison, statVal: traderStats.socDm },
      black: { label: "Black-Market (Streetwise/INT 8+)", skill: "Streetwise", skillVal: traderStats.streetwise, statVal: traderStats.intDm },
      private: { label: "Private (Carousing/SOC 8+)", skill: "Carousing", skillVal: traderStats.carousing, statVal: traderStats.socDm }
    };
    const chSpec = channelSkillMap[tradeChannel] || channelSkillMap.corporate;
    const originPortFindDm = WR.WORLD_STARPORTS[originPort]?.findSupplierDm ?? 0;
    const destPortFindDm = WR.WORLD_STARPORTS[destPort]?.findSupplierDm ?? 0;

    const heldSpecLots = (ship.cargoManifest || []).filter((l) => l.status !== "sold" && l.kind === "spec");
    const totalCargoUsed = (ship.cargoManifest || []).filter((l) => l.status !== "sold").reduce((s, l) => s + (Number(l.tons) || 0), 0);
    const remainingCargo = Math.max(0, calc.cargoTonnage - totalCargoUsed);

    const originBuyModFixed = traderStats.bestStatDm + traderStats.liaison + originTrafficDm + originSafetyDm + tradeBuyBrokerDm;
    const destSellModFixed = traderStats.bestStatDm + traderStats.liaison + destTrafficDm + destSafetyDm + tradeSellBrokerDm + tradeLegalityDm;

    const buyBrokerCfg = WR.LOCAL_BROKERS.find((b) => b.dm === tradeBuyBrokerDm) || WR.LOCAL_BROKERS[0];
    const sellBrokerCfg = WR.LOCAL_BROKERS.find((b) => b.dm === tradeSellBrokerDm) || WR.LOCAL_BROKERS[0];

    const renderMarketRow = (lot, idx, isTradeGood) => {
      const originMatch = originWorld
        ? WR.getHighestTradeCodeDm(originWorld.tradeCodes, lot.purchaseDms)
        : { dm: 0, matchedCode: "" };
      const destMatch = destWorld
        ? WR.getHighestTradeCodeDm(destWorld.tradeCodes, lot.saleDms)
        : { dm: 0, matchedCode: "" };
      const pDms = Object.entries(lot.purchaseDms || {}).map(([k, v]) => `${k}+${v}`).join(", ") || "—";
      const sDms = Object.entries(lot.saleDms || {}).map(([k, v]) => `${k}+${v}`).join(", ") || "—";
      const totalBuyDm = originBuyModFixed + originMatch.dm;

      return `<div class="spec-lot-row ${lot.illegal ? "is-contraband-lot" : ""}">
        <div class="spec-lot-info">
          <strong>${lot.d66 ? `[${lot.d66}] ` : ""}${escapeHtml(lot.name)}${lot.illegal ? ` <span class="gm-hidden-label">CONTRABAND</span>` : ""}${lot.unusual ? ` <span class="world-trade-tag">UNUSUAL</span>` : ""}</strong>
          <small>Cr ${lot.basePrice.toLocaleString()}/t · Avail: <strong>${lot.tonsAvailable}t</strong>${isTradeGood ? " (Full lot)" : " (Partial ok)"} · Buy DMs: ${escapeHtml(pDms)}${originMatch.dm ? ` <strong>(${originMatch.matchedCode}+${originMatch.dm})</strong>` : ""} · Sell DMs: ${escapeHtml(sDms)}${destMatch.dm ? ` <strong>(${destMatch.matchedCode}+${destMatch.dm})</strong>` : ""}</small>
        </div>
        <div class="spec-lot-actions">
          ${!isTradeGood ? `<input class="spec-qty-input" type="number" min="1" max="${lot.tonsAvailable}" value="${Math.min(lot.tonsAvailable, Math.max(1, Math.floor(remainingCargo) || 5))}" data-spec-qty="${escapeHtml(lot.id)}" title="Tons to buy">` : ""}
          <button class="button button-quiet" type="button" data-spec-buy="${escapeHtml(lot.id)}" title="Purchase DM ${totalBuyDm >= 0 ? "+" : ""}${totalBuyDm}">Buy (DM ${totalBuyDm >= 0 ? "+" : ""}${totalBuyDm})</button>
        </div>
      </div>`;
    };

    const marketHtml = supplierMarket
      ? `<div class="spec-market-grid">
          <div>
            <h4>Common Goods (Partial Lots OK)</h4>
            <div class="ops-roster-list">${supplierMarket.commonLots.map((l, i) => renderMarketRow(l, i, false)).join("")}</div>
          </div>
          <div>
            <h4>Trade Goods Rolled (Port ${escapeHtml(supplierMarket.starportClass)} · ${supplierMarket.tradeLots.length} lots)</h4>
            <div class="ops-roster-list">${supplierMarket.tradeLots.map((l, i) => renderMarketRow(l, i, true)).join("")}</div>
          </div>
        </div>`
      : `<p class="jump-ops-hint">Choose an origin world (or Starport Class) and click <strong>Generate Supplier Market</strong> to roll available Common &amp; Trade Goods.</p>`;

    const heldSpecHtml = heldSpecLots.length
      ? heldSpecLots.map((lot) => {
          const destMatch = destWorld
            ? WR.getHighestTradeCodeDm(destWorld.tradeCodes, lot.saleDms)
            : { dm: 0, matchedCode: "" };
          const totalSellDm = destSellModFixed + destMatch.dm;
          const costPerTon = lot.tons > 0 ? Math.round((lot.costTotal || 0) / lot.tons) : 0;
          const showTag = !isPlayer || !lot.tagHiddenFromPlayers;
          return `<div class="spec-lot-row ${lot.illegal ? "is-contraband-lot" : ""}">
            <div class="spec-lot-info">
              <strong>${escapeHtml(lot.name)} (${lot.tons}t)${lot.illegal ? ` <span class="gm-hidden-label">CONTRABAND</span>` : ""}</strong>
              <small>Bought @ Cr ${costPerTon.toLocaleString()}/t (Total Cr ${Number(lot.costTotal || 0).toLocaleString()} · Base Cr ${Number(lot.basePrice || lot.costPerTon || 0).toLocaleString()}/t)${lot.originName ? ` on ${escapeHtml(lot.originName)}` : ""}${destMatch.dm ? ` · Dest match ${destMatch.matchedCode}+${destMatch.dm}` : ""}</small>
              ${lot.cargoTag && showTag ? `<small class="spec-tag-note"><strong>Tag [${escapeHtml(lot.cargoTag.d66)}]:</strong> ${escapeHtml(lot.cargoTag.text)}${!isPlayer && lot.tagHiddenFromPlayers ? ` <span class="gm-hidden-label">GM ONLY</span>` : ""}</small>` : ""}
              ${lot.complication && showTag ? `<small class="spec-tag-note"><strong>Complication:</strong> ${escapeHtml(lot.complication.summary)}</small>` : ""}
            </div>
            <div class="spec-lot-actions">
              ${!isPlayer && lastCargoTag ? `<button class="text-button" type="button" data-spec-attach-tag="${escapeHtml(lot.id)}">Attach Tag</button>` : ""}
              ${!isPlayer && lastTradeHook ? `<button class="text-button" type="button" data-spec-attach-hook="${escapeHtml(lot.id)}">Attach Problem</button>` : ""}
              <button class="button button-primary" type="button" data-spec-sell="${escapeHtml(lot.id)}" title="Sale DM ${totalSellDm >= 0 ? "+" : ""}${totalSellDm} · Broker ${Math.round(sellBrokerCfg.commission * 100)}%">Roll Sale (DM ${totalSellDm >= 0 ? "+" : ""}${totalSellDm})</button>
            </div>
          </div>`;
        }).join("")
      : `<p class="jump-ops-hint">No speculative cargo lots currently in the hold.</p>`;

    return `
      <div class="spec-trade-workbench">
        <div class="section-heading" style="margin-bottom:8px;">
          <div>
            <p class="eyebrow">MERCHANT &amp; CONTRABAND OPERATIONS</p>
            <h3>Speculative Trade &amp; Smuggling Workbench</h3>
          </div>
          <span class="combat-mono-tag">Hold free: ${remainingCargo.toFixed(1)}t · Ship Treasury: Cr ${Number(ship.treasuryCredits || 0).toLocaleString()}</span>
        </div>

        <div class="form-grid">
          <label class="field"><span>Origin World (Supplier)</span>
            <select id="spec-origin-world">
              ${worlds.length
                ? worlds.map((w) => `<option value="${escapeHtml(w.id)}" ${w.id === originWorld?.id ? "selected" : ""}>${escapeHtml(w.hex)} · ${escapeHtml(w.name)} (Port ${w.starport} · ${(w.tradeCodes || []).join(" ") || "—"})</option>`).join("")
                : `<option value="">Manual Starport (${escapeHtml(originPort)})</option>`}
            </select>
          </label>
          <label class="field"><span>Destination World (Buyer)</span>
            <select id="spec-dest-world">
              <option value="">— Same / Manual Starport —</option>
              ${worlds.map((w) => `<option value="${escapeHtml(w.id)}" ${w.id === destWorld?.id ? "selected" : ""}>${escapeHtml(w.hex)} · ${escapeHtml(w.name)} (Port ${w.starport} · ${(w.tradeCodes || []).join(" ") || "—"})</option>`).join("")}
            </select>
          </label>
          <label class="field"><span>Lead Trader (INT/SOC/Liaison)</span>
            <select id="spec-trader-char">
              <option value="">Default Crew (+0)</option>
              ${crew.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === tradeCharacterId ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}
            </select>
          </label>
          <label class="field"><span>Broker / Channel</span>
            <select id="spec-channel">
              <option value="corporate" ${tradeChannel === "corporate" ? "selected" : ""}>Corporate (Liaison/SOC 8+)</option>
              <option value="black" ${tradeChannel === "black" ? "selected" : ""}>Black-Market (Streetwise/INT 8+)</option>
              <option value="private" ${tradeChannel === "private" ? "selected" : ""}>Private (Carousing/SOC 8+)</option>
            </select>
          </label>
          <label class="field"><span>Origin Local Broker (Port ${escapeHtml(originPort)})</span>
            <select id="spec-buy-broker">
              ${WR.LOCAL_BROKERS.map((b) => `<option value="${b.dm}" ${tradeBuyBrokerDm === b.dm ? "selected" : ""} ${starportRank(originPort) < starportRank(b.minStarport) ? "disabled" : ""}>${escapeHtml(b.label)}</option>`).join("")}
            </select>
          </label>
          <label class="field"><span>Dest Local Broker (Port ${escapeHtml(destPort)})</span>
            <select id="spec-sell-broker">
              ${WR.LOCAL_BROKERS.map((b) => `<option value="${b.dm}" ${tradeSellBrokerDm === b.dm ? "selected" : ""} ${starportRank(destPort) < starportRank(b.minStarport) ? "disabled" : ""}>${escapeHtml(b.label)}</option>`).join("")}
            </select>
          </label>
          <label class="field"><span>Legality Price Bonus (Dest Sale)</span>
            <select id="spec-legality-dm">
              <option value="0" ${tradeLegalityDm === 0 ? "selected" : ""}>Legal (DM+0)</option>
              <option value="1" ${tradeLegalityDm === 1 ? "selected" : ""}>Slightly Illegal (DM+1)</option>
              <option value="2" ${tradeLegalityDm === 2 ? "selected" : ""}>Highly Illegal (DM+2)</option>
            </select>
          </label>
          <div class="field">
            <span>Weekly Search Penalty (DM-${tradeAttempts})</span>
            <div class="active-header-actions">
              <button class="button button-quiet" type="button" id="spec-reset-attempts">Reset Week</button>
              <button class="button button-quiet" type="button" id="spec-find-supplier">Find Supplier (${chSpec.skill} ${chSpec.skillVal + chSpec.statVal + originPortFindDm - tradeAttempts >= 0 ? "+" : ""}${chSpec.skillVal + chSpec.statVal + originPortFindDm - tradeAttempts})</button>
              <button class="button button-quiet" type="button" id="spec-find-buyer">Find Buyer (${chSpec.skill} ${chSpec.skillVal + chSpec.statVal + destPortFindDm - tradeAttempts >= 0 ? "+" : ""}${chSpec.skillVal + chSpec.statVal + destPortFindDm - tradeAttempts})</button>
            </div>
          </div>
        </div>

        <div class="ops-metrics-row" style="margin:10px 0;">
          <span>Trader Bonus: <strong>+${traderStats.bestStatDm} Stat · +${traderStats.liaison} Liaison</strong></span>
          <span>Origin Traffic/Safety: <strong>${originTrafficDm >= 0 ? "+" : ""}${originTrafficDm} / ${originSafetyDm >= 0 ? "+" : ""}${originSafetyDm}</strong> · Buy Broker: <strong>+${tradeBuyBrokerDm} (${Math.round(buyBrokerCfg.commission * 100)}%)</strong></span>
          <span>Dest Traffic/Safety: <strong>${destTrafficDm >= 0 ? "+" : ""}${destTrafficDm} / ${destSafetyDm >= 0 ? "+" : ""}${destSafetyDm}</strong> · Law Level: <strong>${destWorld?.lawLevel ?? originWorld?.lawLevel ?? 5}</strong></span>
        </div>

        <div class="active-header-actions" style="margin-bottom:12px;">
          <button class="button button-primary" type="button" id="spec-generate-market">Generate Supplier Market (Port ${escapeHtml(originPort)}${tradeChannel === "black" ? " · Black Market" : ""})</button>
          <button class="button button-quiet" type="button" id="spec-smuggle-check">Smuggling Check (2D ≥ Law ${destWorld?.lawLevel ?? originWorld?.lawLevel ?? 5})</button>
          ${!isPlayer ? `<button class="button button-quiet" type="button" id="spec-roll-problem">Roll Problem With Deal</button>
          <button class="button button-quiet" type="button" id="spec-roll-cargo-tag">Roll D66 Cargo Tag</button>` : ""}
        </div>

        ${!isPlayer && (lastTradeHook || lastCargoTag) ? `<div class="world-derived-summary" style="margin-bottom:12px;">
          ${lastTradeHook ? `<div><strong>There Is A Problem With The Deal!</strong> ${escapeHtml(lastTradeHook.summary)} <button class="text-button" type="button" id="spec-log-hook-journal">Log to Journal</button></div>` : ""}
          ${lastCargoTag ? `<div><strong>Cargo Tag [${escapeHtml(lastCargoTag.d66)}]:</strong> ${escapeHtml(lastCargoTag.text)} <button class="text-button" type="button" id="spec-log-tag-journal">Log to Journal</button></div>` : ""}
        </div>` : ""}

        ${marketHtml}

        <div style="margin-top:14px;">
          <h4>Speculative Cargo Held (${heldSpecLots.length} lots)</h4>
          <div class="ops-roster-list">${heldSpecHtml}</div>
        </div>
      </div>
    `;
  }

  function handleTradeChange(event, ship, reRender) {
    const id = event.target.id;
    if (id === "spec-origin-world") {
      tradeOriginWorldId = event.target.value;
      const origin = Store.getWorldById(tradeOriginWorldId);
      const dest = Store.getWorldById(tradeDestWorldId);
      if (origin && dest) {
        const dist = WR.hexDistance(origin.hex, dest.hex);
        const parsecsInput = document.querySelector("#ops-trade-parsecs");
        if (parsecsInput && dist > 0) parsecsInput.value = String(dist);
      }
      reRender();
      return true;
    }
    if (id === "spec-dest-world") {
      tradeDestWorldId = event.target.value;
      const origin = Store.getWorldById(tradeOriginWorldId);
      const dest = Store.getWorldById(tradeDestWorldId);
      if (origin && dest) {
        const dist = WR.hexDistance(origin.hex, dest.hex);
        const parsecsInput = document.querySelector("#ops-trade-parsecs");
        if (parsecsInput && dist > 0) parsecsInput.value = String(dist);
      }
      reRender();
      return true;
    }
    if (id === "spec-trader-char") { tradeCharacterId = event.target.value; reRender(); return true; }
    if (id === "spec-channel") { tradeChannel = event.target.value; reRender(); return true; }
    if (id === "spec-buy-broker") { tradeBuyBrokerDm = Number(event.target.value || 0); reRender(); return true; }
    if (id === "spec-sell-broker") { tradeSellBrokerDm = Number(event.target.value || 0); reRender(); return true; }
    if (id === "spec-legality-dm") { tradeLegalityDm = Number(event.target.value || 0); reRender(); return true; }
    return false;
  }

  function handleTradeClick(event, ship, calc, crew, recordShipLedger, reRender) {
    const campaign = Store.getActiveCampaign();
    const worlds = Store.getWorlds(campaign.id, true);
    const originWorld = worlds.find((w) => w.id === tradeOriginWorldId) || null;
    const destWorld = worlds.find((w) => w.id === tradeDestWorldId) || null;
    const trader = crew.find((c) => c.id === tradeCharacterId) || null;
    const traderStats = getTraderStats(trader);
    const originPort = originWorld?.starport || document.querySelector("#ops-starport-class")?.value || "C";
    const destPort = destWorld?.starport || originPort;

    if (event.target.id === "spec-reset-attempts") {
      tradeAttempts = 0;
      reRender();
      return true;
    }

    if (event.target.id === "spec-find-supplier" || event.target.id === "spec-find-buyer") {
      const isBuy = event.target.id === "spec-find-supplier";
      const port = isBuy ? originPort : destPort;
      const portDm = WR.WORLD_STARPORTS[port]?.findSupplierDm ?? 0;
      const skillName = tradeChannel === "black" ? "Streetwise/INT" : tradeChannel === "private" ? "Carousing/SOC" : "Liaison/SOC";
      const skillVal = tradeChannel === "black" ? traderStats.streetwise : tradeChannel === "private" ? traderStats.carousing : traderStats.liaison;
      const statVal = tradeChannel === "black" ? traderStats.intDm : traderStats.socDm;
      const retryPen = -tradeAttempts;
      const mod = skillVal + statVal + portDm + retryPen;
      const { dice, total: raw } = rollD6(2);
      const total = raw + mod;
      const ok = raw === 12 || (raw !== 2 && total >= 8);
      if (!ok) tradeAttempts += 1;
      Store.publishRoll({
        actorName: traderStats.name,
        source: "trade",
        formula: `${isBuy ? "Find Supplier" : "Find Buyer"} (${skillName} ${mod >= 0 ? "+" : ""}${mod} vs 8+)`,
        dice,
        modifier: mod,
        total,
        target: 8,
        outcome: ok ? "Found!" : `Failed (Next DM-${tradeAttempts})`,
        summary: `${isBuy ? "Supplier" : "Buyer"} on Port ${port} [${tradeChannel}]: [${dice.join("+")}]${mod >= 0 ? `+${mod}` : mod} = ${total} vs 8+ -> ${ok ? "Contact secured" : "No deal"}`
      });
      window.WayfarerApp?.showNotice(`${isBuy ? "Supplier" : "Buyer"} roll: ${total} vs 8+ (${ok ? "Success!" : `Failed, next try DM-${tradeAttempts}`}).`);
      reRender();
      return true;
    }

    if (event.target.id === "spec-generate-market") {
      supplierMarket = WR.generateSupplierMarket(originPort, tradeChannel === "black");
      Store.publishRoll({
        actorName: originWorld?.name || `Port ${originPort}`,
        source: "trade",
        formula: `Available Goods (Port ${originPort}${tradeChannel === "black" ? " Black Market" : ""})`,
        dice: [],
        modifier: 0,
        total: supplierMarket.tradeLots.length,
        outcome: `${supplierMarket.tradeLots.length} Trade Lots`,
        summary: `Market rolled: 6 Common + ${supplierMarket.tradeLots.length} Trade Goods (${supplierMarket.tradeLots.map((l) => l.name).join(", ")})`
      });
      reRender();
      return true;
    }

    if (event.target.id === "spec-smuggle-check") {
      const targetLaw = Number(destWorld?.lawLevel ?? originWorld?.lawLevel ?? 5);
      const { dice, total } = rollD6(2);
      const ok = total >= targetLaw;
      Store.publishRoll({
        actorName: ship.name,
        source: "trade",
        formula: `Smuggling Evasion (2D >= Law ${targetLaw})`,
        dice,
        modifier: 0,
        total,
        target: targetLaw,
        outcome: ok ? "Evaded Authorities" : "Police Harassment!",
        summary: `Smuggling check vs Law ${targetLaw}: [${dice.join("+")}] = ${total} -> ${ok ? "Clear" : "Customs/Police attention!"}`
      });
      window.WayfarerApp?.showNotice(`Smuggling 2D = ${total} vs Law ${targetLaw}: ${ok ? "Avoided authorities!" : "Police harassment encounter!"}`, !ok);
      return true;
    }

    if (event.target.id === "spec-roll-problem") {
      lastTradeHook = WR.rollProblemWithDeal();
      Store.publishRoll({
        actorName: "Trade Hook",
        source: "trade",
        formula: "There Is A Problem With The Deal!",
        dice: [],
        modifier: 0,
        total: 0,
        outcome: "Complication Rolled",
        summary: lastTradeHook.summary
      });
      reRender();
      return true;
    }

    if (event.target.id === "spec-roll-cargo-tag") {
      lastCargoTag = WR.rollCargoTag();
      Store.publishRoll({
        actorName: "Cargo Tag",
        source: "trade",
        formula: `D66 [${lastCargoTag.d66}]`,
        dice: [],
        modifier: 0,
        total: Number(lastCargoTag.d66),
        outcome: `Tag ${lastCargoTag.d66}`,
        summary: `Cargo Tag ${lastCargoTag.d66}: ${lastCargoTag.text}`
      });
      reRender();
      return true;
    }

    if (event.target.id === "spec-log-hook-journal" && lastTradeHook) {
      Store.saveSessionEntry({
        campaignId: campaign.id,
        title: "Trade Complication: Problem With The Deal",
        location: originWorld?.name || campaign.currentSystem,
        body: lastTradeHook.summary,
        hiddenFromPlayers: true
      });
      window.WayfarerApp?.showNotice("Trade complication saved as a GM-only journal draft.");
      return true;
    }

    if (event.target.id === "spec-log-tag-journal" && lastCargoTag) {
      Store.saveSessionEntry({
        campaignId: campaign.id,
        title: `Cargo Tag [${lastCargoTag.d66}]`,
        location: originWorld?.name || campaign.currentSystem,
        body: lastCargoTag.text,
        hiddenFromPlayers: true
      });
      window.WayfarerApp?.showNotice("Cargo tag saved as a GM-only journal draft.");
      return true;
    }

    const buyBtn = event.target.closest("[data-spec-buy]");
    if (buyBtn && supplierMarket) {
      const lotId = buyBtn.dataset.specBuy;
      const lot = [...supplierMarket.commonLots, ...supplierMarket.tradeLots].find((l) => l.id === lotId);
      if (!lot) return true;
      const totalCargoUsed = (ship.cargoManifest || []).filter((l) => l.status !== "sold").reduce((s, l) => s + (Number(l.tons) || 0), 0);
      const remainingCargo = Math.max(0, calc.cargoTonnage - totalCargoUsed);
      const qtyInput = document.querySelector(`[data-spec-qty="${lotId}"]`);
      const buyTons = lot.kind === "common" && qtyInput
        ? Math.min(lot.tonsAvailable, Math.max(1, Number(qtyInput.value || 1)))
        : lot.tonsAvailable;

      if (buyTons > remainingCargo) {
        window.WayfarerApp?.showNotice(`Not enough cargo space: need ${buyTons}t, only ${remainingCargo.toFixed(1)}t free.`, true);
        return true;
      }

      const originZone = originWorld?.travelZone || "Normal";
      const trafficDm = WR.WORLD_STARPORTS[originPort]?.purchaseDm ?? 0;
      const safetyDm = WR.ZONE_TRADE_MODIFIERS[originZone]?.purchaseDm ?? 0;
      const tcMatch = originWorld ? WR.getHighestTradeCodeDm(originWorld.tradeCodes, lot.purchaseDms) : { dm: 0, matchedCode: "" };
      const mod = traderStats.bestStatDm + traderStats.liaison + tcMatch.dm + trafficDm + safetyDm + tradeBuyBrokerDm;
      const { dice, total: raw } = rollD6(2);
      const moddedRoll = raw + mod;
      const pct = WR.getModifiedPricePercent(moddedRoll, "purchase");
      const pricePerTon = Math.round((lot.basePrice * pct) / 100);
      const goodsCost = pricePerTon * buyTons;
      const brokerCfg = WR.LOCAL_BROKERS.find((b) => b.dm === tradeBuyBrokerDm) || WR.LOCAL_BROKERS[0];
      const brokerFee = Math.round(goodsCost * brokerCfg.commission);
      const totalCost = goodsCost + brokerFee;

      const manifestEntry = {
        id: crypto.randomUUID(),
        name: lot.name,
        kind: "spec",
        tons: buyTons,
        basePrice: lot.basePrice,
        costPerTon: pricePerTon,
        costTotal: totalCost,
        expectedRevenue: lot.basePrice * buyTons,
        purchaseDms: lot.purchaseDms,
        saleDms: lot.saleDms,
        illegal: Boolean(lot.illegal),
        d66: lot.d66 || "",
        originName: originWorld?.name || `Port ${originPort}`,
        cargoTag: null,
        complication: null,
        tagHiddenFromPlayers: true,
        status: "loaded"
      };

      const updated = recordShipLedger(ship, -totalCost, `Bought ${buyTons}t ${lot.name} (${pct}%${brokerFee ? ` + Broker Cr ${brokerFee.toLocaleString()}` : ""})`);
      window.ShipManager.updateShip(updated.id, { cargoManifest: [...(ship.cargoManifest || []), manifestEntry] });

      if (lot.kind === "common") {
        lot.tonsAvailable = Math.max(0, lot.tonsAvailable - buyTons);
        if (lot.tonsAvailable <= 0) supplierMarket.commonLots = supplierMarket.commonLots.filter((l) => l.id !== lotId);
      } else {
        supplierMarket.tradeLots = supplierMarket.tradeLots.filter((l) => l.id !== lotId);
      }

      Store.publishRoll({
        actorName: traderStats.name,
        source: "trade",
        formula: `Purchase ${lot.name} (2D ${mod >= 0 ? "+" : ""}${mod})`,
        dice,
        modifier: mod,
        total: moddedRoll,
        outcome: `${pct}% (Cr ${pricePerTon.toLocaleString()}/t)`,
        summary: `Bought ${buyTons}t ${lot.name} at ${pct}% (${raw}${mod >= 0 ? `+${mod}` : mod}=${moddedRoll}) = Cr ${totalCost.toLocaleString()} incl. broker`
      });
      window.WayfarerApp?.showNotice(`Loaded ${buyTons}t ${lot.name} at ${pct}% (-Cr ${totalCost.toLocaleString()}).`);
      reRender();
      return true;
    }

    const attachTagBtn = event.target.closest("[data-spec-attach-tag]");
    if (attachTagBtn && lastCargoTag) {
      const lotId = attachTagBtn.dataset.specAttachTag;
      const nextManifest = (ship.cargoManifest || []).map((l) => l.id === lotId
        ? { ...l, cargoTag: lastCargoTag, tagHiddenFromPlayers: true }
        : l);
      window.ShipManager.updateShip(ship.id, { cargoManifest: nextManifest });
      reRender();
      return true;
    }

    const attachHookBtn = event.target.closest("[data-spec-attach-hook]");
    if (attachHookBtn && lastTradeHook) {
      const lotId = attachHookBtn.dataset.specAttachHook;
      const nextManifest = (ship.cargoManifest || []).map((l) => l.id === lotId
        ? { ...l, complication: lastTradeHook, tagHiddenFromPlayers: true }
        : l);
      window.ShipManager.updateShip(ship.id, { cargoManifest: nextManifest });
      reRender();
      return true;
    }

    const sellSpecBtn = event.target.closest("[data-spec-sell]");
    if (sellSpecBtn) {
      const lotId = sellSpecBtn.dataset.specSell;
      const lot = (ship.cargoManifest || []).find((l) => l.id === lotId);
      if (!lot) return true;

      const destZone = destWorld?.travelZone || "Normal";
      const trafficDm = WR.WORLD_STARPORTS[destPort]?.saleDm ?? -1;
      const safetyDm = WR.ZONE_TRADE_MODIFIERS[destZone]?.saleDm ?? 0;
      const tcMatch = destWorld ? WR.getHighestTradeCodeDm(destWorld.tradeCodes, lot.saleDms) : { dm: 0, matchedCode: "" };
      const mod = traderStats.bestStatDm + traderStats.liaison + tcMatch.dm + trafficDm + safetyDm + tradeSellBrokerDm + tradeLegalityDm;
      const { dice, total: raw } = rollD6(2);
      const moddedRoll = raw + mod;
      const pct = WR.getModifiedPricePercent(moddedRoll, "sale");
      const basePrice = Number(lot.basePrice || Math.round((lot.expectedRevenue || 10000) / Math.max(1, lot.tons)));
      const grossSale = Math.round((basePrice * pct) / 100) * lot.tons;
      const brokerCfg = WR.LOCAL_BROKERS.find((b) => b.dm === tradeSellBrokerDm) || WR.LOCAL_BROKERS[0];
      const brokerFee = Math.round(grossSale * brokerCfg.commission);
      const netSale = grossSale - brokerFee;
      const profit = netSale - Number(lot.costTotal || 0);

      const nextManifest = (ship.cargoManifest || []).map((l) => l.id === lot.id ? { ...l, status: "sold", actualSale: netSale } : l);
      const updated = recordShipLedger(ship, netSale, `Sold ${lot.tons}t ${lot.name} (${pct}% on ${destWorld?.name || `Port ${destPort}`}${brokerFee ? `, -Cr ${brokerFee.toLocaleString()} broker` : ""})`);
      window.ShipManager.updateShip(updated.id, { cargoManifest: nextManifest });

      Store.publishRoll({
        actorName: traderStats.name,
        source: "trade",
        formula: `Sell ${lot.name} (2D ${mod >= 0 ? "+" : ""}${mod})`,
        dice,
        modifier: mod,
        total: moddedRoll,
        outcome: `${pct}% (+Cr ${netSale.toLocaleString()})`,
        summary: `Sold ${lot.tons}t ${lot.name} at ${pct}% (${raw}${mod >= 0 ? `+${mod}` : mod}=${moddedRoll}) -> +Cr ${netSale.toLocaleString()} (Net profit ${profit >= 0 ? "+" : "-"}Cr ${Math.abs(profit).toLocaleString()})`
      });
      window.WayfarerApp?.showNotice(`Sold ${lot.tons}t ${lot.name} at ${pct}% (+Cr ${netSale.toLocaleString()} · Net ${profit >= 0 ? "+" : "-"}Cr ${Math.abs(profit).toLocaleString()}).`);
      reRender();
      return true;
    }

    return false;
  }

  window.WayfarerWorldsUI = {
    renderWorldsWorkbench,
    handleWorldsClick,
    handleWorldsSubmit,
    renderActiveWorldBriefing,
    renderSpeculativeTradeWorkbench,
    handleTradeChange,
    handleTradeClick
  };
})();
