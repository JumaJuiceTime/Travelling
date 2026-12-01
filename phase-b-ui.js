"use strict";

(() => {
  const Store = window.CampaignStore;
  const Rules = window.PhaseBRules;
  if (!Store || !Rules) return;

  let psiFilterTalent = "";
  let psiFilterMaxCost = "";
  let psiFilterCombatOnly = false;
  let psiFilterQuery = "";
  let selectedPsionId = "";
  let selectedPsiTargetId = "";
  let psiVariablePoints = 2;
  let psiAlienTarget = false;
  let psiShieldedTarget = false;

  let selectedHazardTargetId = "party";
  let selectedPathogenId = "pneumonia";
  let selectedTempId = "mars";
  let selectedRadSourceId = "const-mod";
  let selectedFallMeters = 6;
  let selectedGravityG = "";

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[ch]);
  }

  function getItemById(id) {
    return window.WayfarerItems ? window.WayfarerItems.getById(id) : null;
  }

  function getBuiltInVehicles() {
    if (typeof BUILT_IN_ITEMS === "undefined") return [];
    return BUILT_IN_ITEMS.filter((i) => i.category === "Vehicles");
  }

  function getBuiltInCybernetics() {
    if (typeof BUILT_IN_ITEMS === "undefined") return [];
    return BUILT_IN_ITEMS.filter((i) => i.category === "Cybernetics");
  }

  // ---------------------------------------------------------------------------
  // 1. ACTIVE DESK: PSIONICS DRAWER
  // ---------------------------------------------------------------------------
  function renderActivePsionicsPanel(campaign, crew) {
    const psions = crew.filter((c) => {
      const p = Rules.normalizeCharacterPsionics(c);
      return p.trained || p.psi > 0 || (c.traits || []).includes("Latent Psion");
    });

    if (!psions.length) {
      return `<details class="weapon-rules-drawer phaseb-drawer" id="active-psionics-drawer">
        <summary>
          <span>Psionics Desk &amp; Powers (33 Powers · 5 Talents)</span>
          <small>No trained psions in active crew yet</small>
        </summary>
        <div class="phaseb-drawer-body">
          <p class="jump-ops-hint">Unlock psionic training via Life Event 12 (Unusual 2), Latent Psion trait, or enable PSI directly on a crew member's Character Sheet.</p>
        </div>
      </details>`;
    }

    if (!selectedPsionId || !psions.some((c) => c.id === selectedPsionId)) {
      selectedPsionId = psions[0].id;
    }
    const activePsion = psions.find((c) => c.id === selectedPsionId) || psions[0];
    const psiState = Rules.normalizeCharacterPsionics(activePsion);
    const equipState = Rules.getPsionicEquipState(activePsion, getItemById);
    const enc = Store.getEncounter(campaign.id);
    const targets = [
      ...crew.map((c) => ({ id: `char:${c.id}`, label: `${c.name} (Crew${c.psionics?.psi ? ` · PSI ${c.psionics.psiCurrent ?? c.psionics.psi}` : ""})`, char: c })),
      ...(enc.combatants || []).filter((u) => u.sourceType !== "character").map((u) => ({ id: `unit:${u.id}`, label: `${u.name} (${u.kind || "Threat"} · STA ${u.stamina} LB ${u.hp})`, unit: u }))
    ];

    const maxFilterNum = psiFilterMaxCost === "" ? Infinity : Number(psiFilterMaxCost);
    const q = psiFilterQuery.trim().toLocaleLowerCase();
    const filteredPowers = Rules.PSIONIC_POWERS.filter((pw) => {
      if (psiFilterTalent && pw.talent !== psiFilterTalent) return false;
      if (psiFilterCombatOnly && !pw.isCombat) return false;
      if (Number.isFinite(maxFilterNum) && pw.minPsi > maxFilterNum) return false;
      if (q && !`${pw.name} ${pw.talent} ${pw.description}`.toLocaleLowerCase().includes(q)) return false;
      return true;
    });

    const psionTalents = new Set(psiState.talents);

    return `<details class="weapon-rules-drawer phaseb-drawer" id="active-psionics-drawer" ${psions.length ? "open" : ""}>
      <summary>
        <span>Psionics Desk &amp; Overdraft Engine (${psions.length} Active Psion${psions.length === 1 ? "" : "s"})</span>
        <small>${escapeHtml(activePsion.name)} · PSI ${psiState.psiCurrent}/${psiState.psi} · Talents: ${psiState.talents.length ? escapeHtml(psiState.talents.join(", ")) : "Unassigned"}</small>
      </summary>
      <div class="phaseb-drawer-body">
        <div class="phaseb-psion-roster">
          ${psions.map((c) => {
            const p = Rules.normalizeCharacterPsionics(c);
            const eq = Rules.getPsionicEquipState(c, getItemById);
            const pct = p.psi > 0 ? Math.min(100, Math.round((p.psiCurrent / p.psi) * 100)) : 0;
            return `<div class="phaseb-psion-card ${c.id === activePsion.id ? "is-selected" : ""}">
              <div class="phaseb-psion-head">
                <button class="text-button" type="button" data-psi-select-actor="${escapeHtml(c.id)}"><strong>${escapeHtml(c.name)}</strong></button>
                <span class="world-trade-tag">PSI ${p.psiCurrent}/${p.psi} (DM ${Rules.getCharacteristicDm(p.psiCurrent) >= 0 ? "+" : ""}${Rules.getCharacteristicDm(p.psiCurrent)})</span>
              </div>
              <div class="vital-meter"><span class="vital-fill-psi" style="width:${pct}%"></span></div>
              <div class="vital-steppers">
                <button class="button button-quiet vital-btn" type="button" data-psi-delta="${escapeHtml(c.id)}" data-delta="-1">-1 PSI</button>
                <button class="button button-quiet vital-btn" type="button" data-psi-delta="${escapeHtml(c.id)}" data-delta="1">+1 PSI</button>
                <button class="button button-quiet vital-btn" type="button" data-psi-rest="${escapeHtml(c.id)}" title="8h rest restores full PSI unless inhibited">8h Rest PSI</button>
                ${eq.hasBoosterItem ? `<button class="button button-quiet vital-btn" type="button" data-psi-booster="${escapeHtml(c.id)}" title="+6 PSI (or +4 temp at full PSI)">Use Booster</button>` : ""}
                <button class="button button-quiet vital-btn ${eq.inhibited ? "is-warn-btn" : ""}" type="button" data-psi-toggle-inhibitor="${escapeHtml(c.id)}" title="Toggle Psionic Inhibitor (PSI 9+ check & prevents regeneration)">${eq.inhibited ? "Inhibited ×" : "Inhibitor"}</button>
              </div>
              ${eq.psionicsBlockedByShield ? `<p class="jump-ops-hint is-danger-text">Wearing/implanted Psionic Shield — telepathy blocked, psionics disabled.</p>` : ""}
              ${p.dissipateShield > 0 ? `<p class="jump-ops-hint">Active Dissipate Energy Shield: <strong>${p.dissipateShield} dmg</strong> remaining.</p>` : ""}
            </div>`;
          }).join("")}
        </div>

        <div class="phaseb-controls-bar">
          <label class="field">
            <span>Filter Talent</span>
            <select id="psi-filter-talent">
              <option value="">All 5 Talents</option>
              ${Rules.PSIONIC_TALENTS.map((t) => `<option value="${escapeHtml(t.id)}" ${psiFilterTalent === t.id ? "selected" : ""}>${escapeHtml(t.label)}${psionTalents.has(t.id) ? " ★" : ""}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span>Max Min-PSI</span>
            <select id="psi-filter-max">
              <option value="">Any PSI</option>
              ${[1, 3, 5, 7, 9, 10, 12].map((n) => `<option value="${n}" ${String(psiFilterMaxCost) === String(n) ? "selected" : ""}>PSI ≤ ${n}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span>Search Powers</span>
            <input id="psi-filter-query" value="${escapeHtml(psiFilterQuery)}" placeholder="e.g. Choke, Blink, Assault">
          </label>
          <label class="field">
            <span>Target</span>
            <select id="psi-target-select">
              <option value="">No specific target</option>
              ${targets.map((t) => `<option value="${escapeHtml(t.id)}" ${selectedPsiTargetId === t.id ? "selected" : ""}>${escapeHtml(t.label)}</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span>Var. PSI Spend</span>
            <input id="psi-variable-points" type="number" min="1" max="30" value="${psiVariablePoints}">
          </label>
        </div>

        <div class="phaseb-toggles-row">
          <label class="inline-check"><input type="checkbox" id="psi-filter-combat" ${psiFilterCombatOnly ? "checked" : ""}><span>Combat powers only</span></label>
          <label class="inline-check"><input type="checkbox" id="psi-shielded-target" ${psiShieldedTarget ? "checked" : ""}><span>Shielded Target (Opposed current-PSI throw)</span></label>
          <label class="inline-check"><input type="checkbox" id="psi-alien-target" ${psiAlienTarget ? "checked" : ""}><span>Alien Target (×2 Telepathy PSI cost)</span></label>
        </div>

        <div class="phaseb-powers-grid">
          ${filteredPowers.map((pw) => {
            const unlocked = psionTalents.size === 0 || psionTalents.has(pw.talent);
            const meetsMin = psiState.psi >= pw.minPsi;
            const costToSpend = pw.variableCost ? psiVariablePoints : (pw.costMin || pw.minPsi);
            const effCost = pw.isTelepathic && psiAlienTarget ? costToSpend * 2 : costToSpend;
            const willBurn = psiState.psiCurrent > 0 && effCost > psiState.psiCurrent;
            const blocked = equipState.psionicsBlockedByShield || psiState.psiCurrent <= 0 || !meetsMin;
            return `<div class="phaseb-power-row ${!unlocked ? "is-unlearned-talent" : ""}">
              <div class="phaseb-power-main">
                <div class="phaseb-power-title">
                  <strong>${escapeHtml(pw.name)}</strong>
                  <span class="world-trade-tag">${escapeHtml(pw.talent)}${unlocked ? "" : " (Unlearned)"}</span>
                  <span class="world-trade-tag">Min PSI ${pw.minPsi} · Cost ${escapeHtml(pw.costText)} · ${escapeHtml(pw.range)}</span>
                </div>
                <small>${escapeHtml(pw.description)}</small>
              </div>
              <div class="phaseb-power-actions">
                <button class="button ${willBurn ? "button-danger-quiet" : "button-primary"} vital-btn" type="button" data-psi-activate="${escapeHtml(pw.id)}" ${blocked ? "disabled" : ""} title="${blocked ? "Requires higher PSI / unblocked state" : willBurn ? `Overdraft will spill ${effCost - psiState.psiCurrent} damage into Stamina/Lifeblood` : "Activate power"}">
                  ${willBurn ? `Burn (${effCost} PSI)` : `Activate (${effCost} PSI)`}
                </button>
              </div>
            </div>`;
          }).join("")}
        </div>
      </div>
    </details>`;
  }

  // ---------------------------------------------------------------------------
  // 2. ACTIVE DESK: VEHICLES & VEHICLE COMBAT LANE
  // ---------------------------------------------------------------------------
  function renderVehicleCombatPanel(campaign, crew, encounter) {
    const isPlayer = Store.isPlayerView();
    const allVehicles = getBuiltInVehicles();
    const vehicles = (encounter.vehicles || []).filter((v) => !isPlayer || !v.hiddenFromPlayers);
    const mode = encounter.vehicleMode || "tactical";
    const sorted = mode === "tactical"
      ? vehicles
      : [...vehicles].sort((a, b) => Number(b.position || 0) - Number(a.position || 0));

    const logHtml = (encounter.vehicleLog || []).length
      ? `<div class="encounter-log">${encounter.vehicleLog.slice(0, 8).map((l) => `<div class="encounter-log-line">${escapeHtml(l)}</div>`).join("")}</div>`
      : "";

    return `<details class="weapon-rules-drawer phaseb-drawer" id="active-vehicle-combat-drawer" ${vehicles.length ? "open" : ""}>
      <summary>
        <span>Vehicle Combat &amp; Chase Runner (${vehicles.length} Vehicle${vehicles.length === 1 ? "" : "s"} · ${escapeHtml(mode.toUpperCase())})</span>
        <small>Position Ladder · Armor Penetration · Surface / Internal / Critical · Countermeasures</small>
      </summary>
      <div class="phaseb-drawer-body">
        <div class="phaseb-controls-bar">
          <label class="field">
            <span>Engagement Mode</span>
            <select id="veh-mode-select">
              <option value="tactical" ${mode === "tactical" ? "selected" : ""}>Tactical Combat (20m cautious move)</option>
              <option value="chase" ${mode === "chase" ? "selected" : ""}>High-Speed Chase (Turn ${encounter.vehicleChaseTurn || 1}/5)</option>
              <option value="dogfight" ${mode === "dogfight" ? "selected" : ""}>Dogfight (Unlimited turns)</option>
            </select>
          </label>
          <div class="encounter-toolbar-btns" style="align-self:flex-end;">
            <button class="button button-quiet vital-btn" type="button" id="veh-roll-positions" ${vehicles.length ? "" : "disabled"}>Roll Position Ladder</button>
            ${mode === "chase" ? `<button class="button button-quiet vital-btn" type="button" id="veh-next-chase-turn">Next Chase Turn (${encounter.vehicleChaseTurn || 1}/5)</button>` : ""}
            <button class="button button-quiet vital-btn" type="button" id="veh-ce-converter-toggle">CE Armor Converter</button>
          </div>
        </div>

        <div id="veh-ce-converter-box" class="world-presentation-box" hidden>
          <strong>Cepheus Engine SRD -> Cepheus Deluxe Armor Converter</strong>
          <div class="phaseb-controls-bar" style="margin-top:8px;">
            <label class="field"><span>Avg CE Armor</span><input id="ce-avg-armor" type="number" min="0" max="100" value="12"></label>
            <label class="field"><span>Max Hull/Struct</span><input id="ce-max-hull" type="number" min="0" max="200" value="20"></label>
            <div style="align-self:flex-end;"><strong id="ce-armor-result">Light</strong></div>
          </div>
          <small class="jump-ops-hint">≤6 = Unarmored · 7–24 = Light · 25+ or Hull/Struct ≥40 = Heavy</small>
        </div>

        <form class="phaseb-controls-bar" id="veh-add-form">
          <label class="field" style="flex:2 1 180px;">
            <span>Add Catalog Vehicle</span>
            <select id="veh-template-select">
              ${allVehicles.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} (${escapeHtml(v.group)} · Agi ${escapeHtml(v.agility)} · ${escapeHtml(v.protection)})</option>`).join("")}
            </select>
          </label>
          <label class="field" style="flex:1 1 140px;">
            <span>Pilot / Driver</span>
            <select id="veh-pilot-select">
              <option value="">NPC / Unassigned (+1)</option>
              ${crew.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")}
            </select>
          </label>
          <label class="field" style="flex:1 1 110px;">
            <span>Custom Label</span>
            <input id="veh-custom-name" maxlength="50" placeholder="e.g. Police-01">
          </label>
          <label class="inline-check" style="align-self:flex-end;">
            <input type="checkbox" id="veh-pursuer-flag">
            <span>Pursuer</span>
          </label>
          <button class="button button-primary vital-btn" type="submit" style="align-self:flex-end;">+ Deploy Vehicle</button>
        </form>

        <div class="encounter-list" style="margin-top:10px;">
          ${sorted.length ? sorted.map((v) => {
            const dmgBadges = [
              v.locomotionHits ? `Locomotion ×${v.locomotionHits}${v.locomotionHits >= 2 ? " (DISABLED)" : " (½ Speed)"}` : "",
              v.powerPlantHits ? `Power Plant ×${v.powerPlantHits}` : "",
              v.breaches ? `Breach ×${v.breaches}` : "",
              v.weaponsDisabled ? `Weapon Disabled ×${v.weaponsDisabled}` : "",
              v.electronicsDamaged ? "Electronics -2" : "",
              v.knockedOut ? "KNOCKED OUT" : "",
              v.destroyed ? "DESTROYED" : "",
              v.evasiveActive ? `Evasive (-${v.pilotSkill || 1} hit)` : "",
              v.nextPosBonus ? `Next Pos +${v.nextPosBonus}` : ""
            ].filter(Boolean);
            const targetOpts = sorted.filter((o) => o.id !== v.id);
            return `<div class="encounter-unit-card ${v.destroyed || v.knockedOut ? "is-down" : ""}">
              <div class="encounter-unit-top">
                <div class="encounter-unit-identity">
                  <span class="encounter-init-badge">Pos ${v.position ?? 0}</span>
                  <strong>${escapeHtml(v.name)}</strong>
                  <small>${escapeHtml(v.templateName)} · ${escapeHtml(v.skillName || "Driving")} ${v.pilotSkill ?? 1}${v.pilotName ? ` (${escapeHtml(v.pilotName)})` : ""}${v.pursuer ? " · PURSUER" : ""}</small>
                </div>
                <div class="encounter-unit-actions">
                  ${!isPlayer ? `<button class="text-button" type="button" data-veh-toggle-hidden="${escapeHtml(v.id)}">${v.hiddenFromPlayers ? "Show" : "Hide"}</button>` : ""}
                  <button class="text-button" type="button" data-veh-remove="${escapeHtml(v.id)}">×</button>
                </div>
              </div>
              <div class="encounter-badges">
                <span class="enc-badge">Armor: ${escapeHtml(v.armor)}</span>
                <span class="enc-badge">Agi ${v.agility >= 0 ? `+${v.agility}` : v.agility}</span>
                <span class="enc-badge">${escapeHtml(v.speed || "100 km/h")}</span>
                <span class="enc-badge">Weapons: ${escapeHtml(v.weapons || "None")}</span>
                ${v.activeCountermeasures ? `<button class="enc-badge enc-badge-btn is-ready" type="button" data-veh-countermeasure="${escapeHtml(v.id)}" title="Throw Active Countermeasures (2D 7+)">Countermeasures (2D 7+)</button>` : `<button class="enc-badge enc-badge-btn" type="button" data-veh-toggle-cm="${escapeHtml(v.id)}">+ Add CM</button>`}
                ${dmgBadges.map((b) => `<span class="enc-badge is-danger">${escapeHtml(b)}</span>`).join("")}
              </div>
              <div class="encounter-unit-controls">
                <select class="encounter-select" data-veh-scale="${escapeHtml(v.id)}" aria-label="Weapon Scale">
                  <option value="small" ${v.attackScale === "small" ? "selected" : ""}>Small Arms (1 AV)</option>
                  <option value="heavy" ${v.attackScale === "heavy" || !v.attackScale ? "selected" : ""}>Heavy Weapons (2 AV)</option>
                  <option value="gunnery" ${v.attackScale === "gunnery" ? "selected" : ""}>Gunnery Weapons (3 AV)</option>
                </select>
                <select class="encounter-select" data-veh-target="${escapeHtml(v.id)}" aria-label="Target Vehicle">
                  <option value="">Personnel / Open target (3D–6D)</option>
                  ${targetOpts.map((t) => `<option value="${escapeHtml(t.id)}" ${v.selectedTargetId === t.id ? "selected" : ""}>→ ${escapeHtml(t.name)} (Pos ${t.position ?? 0} · ${escapeHtml(t.armor)})</option>`).join("")}
                </select>
                <div class="encounter-attack-btns">
                  <button class="button button-quiet vital-btn" type="button" data-veh-evade="${escapeHtml(v.id)}" title="Evasive Maneuvers (8+)">Evade</button>
                  <button class="button button-quiet vital-btn" type="button" data-veh-better-pos="${escapeHtml(v.id)}" title="Better Position (8+ -> +1 Pos next turn)">+Pos</button>
                  <button class="button button-quiet vital-btn" type="button" data-veh-ram="${escapeHtml(v.id)}" title="Ram selected target vehicle (Collision Matrix)">Ram</button>
                  <button class="button button-primary vital-btn" type="button" data-veh-attack="${escapeHtml(v.id)}" ${v.destroyed || v.knockedOut ? "disabled" : ""}>Attack</button>
                </div>
              </div>
            </div>`;
          }).join("") : `<p class="jump-ops-hint">Deploy vehicles above to run Tactical Movement, 5-Turn Chases, Dogfights, Position Ladder rolls, Ramming Collisions, and Surface/Internal/Critical damage cascades.</p>`}
        </div>
        ${logHtml}
      </div>
    </details>`;
  }

  // ---------------------------------------------------------------------------
  // 3. ACTIVE DESK: ENVIRONMENTAL HAZARDS & SUIT BREACH TIMERS
  // ---------------------------------------------------------------------------
  function renderEnvironmentalHazardsPanel(campaign, crew, encounter) {
    const activeWorld = Store.getActiveWorld(campaign.id);
    const WR = window.WorldRules;
    const atmoInfo = activeWorld && WR ? WR.WORLD_ATMOSPHERES?.[activeWorld.atmosphere] : null;
    const sizeInfo = activeWorld && WR ? WR.WORLD_SIZES?.[activeWorld.size] : null;
    const defaultG = sizeInfo && Number.isFinite(sizeInfo.g) ? sizeInfo.g : 1.0;
    const currentG = selectedGravityG !== "" ? selectedGravityG : String(defaultG);
    const breachTimers = Array.isArray(encounter.suitBreachTimers) ? encounter.suitBreachTimers : [];

    return `<details class="weapon-rules-drawer phaseb-drawer" id="active-hazards-drawer">
      <summary>
        <span>Environmental Hazards, Radiation &amp; Suit Breaches</span>
        <small>${activeWorld ? `${escapeHtml(activeWorld.name)} · ${escapeHtml(sizeInfo?.gravity || "1.0g")} · Atmo ${activeWorld.atmosphere} (${escapeHtml(atmoInfo?.label || "Standard")})` : "Disease, Poison, Temps, Fire, Falling, Vacuum, Rads"}</small>
      </summary>
      <div class="phaseb-drawer-body">
        <div class="phaseb-controls-bar">
          <label class="field">
            <span>Affected Crew</span>
            <select id="hazard-target-select">
              <option value="party" ${selectedHazardTargetId === "party" ? "selected" : ""}>Entire Active Crew (${crew.length})</option>
              ${crew.map((c) => `<option value="${escapeHtml(c.id)}" ${selectedHazardTargetId === c.id ? "selected" : ""}>${escapeHtml(c.name)} (END ${c.attributes.end} · Rads ${c.playState?.rads || 0})</option>`).join("")}
            </select>
          </label>
          <label class="field">
            <span>Gravity (g)</span>
            <input id="hazard-gravity-input" type="number" min="0" max="5" step="0.05" value="${escapeHtml(currentG)}">
          </label>
          <button class="button button-quiet vital-btn" type="button" id="hazard-gravity-acclimate" style="align-self:flex-end;" ${crew.length ? "" : "disabled"}>Gravity Acclimatize (STR/DEX 8+)</button>
        </div>

        <div class="phaseb-hazards-grid">
          <div class="phaseb-hazard-card">
            <strong>Disease &amp; Poison (END Throw)</strong>
            <div class="phaseb-controls-bar">
              <select id="hazard-pathogen-select">
                ${Rules.SAMPLE_PATHOGENS.map((p) => `<option value="${escapeHtml(p.id)}" ${selectedPathogenId === p.id ? "selected" : ""}>${escapeHtml(p.name)} (${p.virulence}+ · ${p.damage}${p.stunOnly ? " Stun" : ""} · ${escapeHtml(p.interval)})</option>`).join("")}
              </select>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-pathogen" ${crew.length ? "" : "disabled"}>Roll Exposure</button>
            </div>
          </div>

          <div class="phaseb-hazard-card">
            <strong>Radiation Exposure &amp; Anti-Rad</strong>
            <div class="phaseb-controls-bar">
              <select id="hazard-rad-select">
                ${Rules.RADIATION_SOURCES.map((r) => `<option value="${escapeHtml(r.id)}" ${selectedRadSourceId === r.id ? "selected" : ""}>${escapeHtml(r.label)}</option>`).join("")}
              </select>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-rad" ${crew.length ? "" : "disabled"}>Irradiate</button>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-antirad" ${crew.length ? "" : "disabled"} title="Clears 100 rads per dose">-100 Rads (Anti-Rad)</button>
            </div>
          </div>

          <div class="phaseb-hazard-card">
            <strong>Extreme Temps &amp; Fire</strong>
            <div class="phaseb-controls-bar">
              <select id="hazard-temp-select">
                ${Rules.EXTREME_TEMP_LEVELS.map((t) => `<option value="${escapeHtml(t.id)}" ${selectedTempId === t.id ? "selected" : ""}>${escapeHtml(t.label)} (${t.damage}/${t.unit})</option>`).join("")}
              </select>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-temp" ${crew.length ? "" : "disabled"}>Apply Temp</button>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-fire" ${crew.length ? "" : "disabled"}>Fire (DEX 8+)</button>
            </div>
          </div>

          <div class="phaseb-hazard-card">
            <strong>Falling, Suffocation &amp; Vacuum</strong>
            <div class="phaseb-controls-bar">
              <label class="enc-mini-field"><span>Fall (m)</span><input id="hazard-fall-meters" type="number" min="2" max="500" value="${selectedFallMeters}"></label>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-fall" ${crew.length ? "" : "disabled"}>Fall Damage</button>
              <button class="button button-quiet vital-btn" type="button" id="hazard-apply-suffocate" ${crew.length ? "" : "disabled"}>Suffocate (1D)</button>
              <button class="button button-danger-quiet vital-btn" type="button" id="hazard-apply-vacuum" ${crew.length ? "" : "disabled"}>Vacuum Round (+3D×10 Rads)</button>
            </div>
          </div>
        </div>

        <div class="phaseb-breach-bar">
          <div>
            <strong>Suit Breach / Corrosive &amp; Insidious Timer</strong>
            <small class="jump-ops-hint">Corrosive (Atmo 11) breaches suits in 2D hours; Insidious (Atmo 12) breaches in 1D×10 min (2D hrs Hostile Env).</small>
          </div>
          <div class="encounter-toolbar-btns">
            <button class="button button-quiet vital-btn" type="button" data-breach-roll="11">Roll Corrosive (2D hrs)</button>
            <button class="button button-quiet vital-btn" type="button" data-breach-roll="12">Roll Insidious (1D×10 min)</button>
          </div>
        </div>
        ${breachTimers.length ? `<div class="beat-list" style="margin-top:8px;">
          ${breachTimers.map((t) => `<div class="beat-row">
            <span class="beat-title"><strong>${escapeHtml(t.label)}</strong> · ${t.remaining} ${escapeHtml(t.unit)} remaining</span>
            <button class="text-button" type="button" data-breach-tick="${escapeHtml(t.id)}" data-delta="-1">-1 ${escapeHtml(t.unit === "minutes" ? "10m" : "hr")}</button>
            <button class="text-button" type="button" data-breach-remove="${escapeHtml(t.id)}">×</button>
          </div>`).join("")}
        </div>` : ""}
      </div>
    </details>`;
  }

  // ---------------------------------------------------------------------------
  // 4. CHEATING DEATH! DIALOG (Appendix C)
  // ---------------------------------------------------------------------------
  let cheatingDeathCharId = "";
  let cheatingDeathResult = null;

  function ensureCheatingDeathDialog() {
    let dlg = document.querySelector("#cheating-death-dialog");
    if (dlg) return dlg;
    dlg = document.createElement("dialog");
    dlg.id = "cheating-death-dialog";
    dlg.className = "editor-dialog";
    dlg.setAttribute("aria-labelledby", "cheating-death-title");
    dlg.innerHTML = `<form class="editor-form" id="cheating-death-form">
      <div class="dialog-header">
        <div>
          <p class="eyebrow">APPENDIX C · EMERGENCY REVIVAL</p>
          <h2 id="cheating-death-title">Cheating Death!</h2>
        </div>
        <button class="icon-button" type="button" id="close-cheating-death-button" aria-label="Close">×</button>
      </div>
      <div id="cheating-death-body"></div>
    </form>`;
    document.body.appendChild(dlg);

    dlg.querySelector("#close-cheating-death-button").addEventListener("click", () => dlg.close());
    dlg.addEventListener("change", () => renderCheatingDeathBody());
    dlg.addEventListener("input", () => renderCheatingDeathBody());
    dlg.addEventListener("click", (event) => {
      if (event.target.id === "cd-close-btn") {
        dlg.close();
        return;
      }
      if (event.target.id === "cd-attempt-btn") {
        executeCheatingDeathAttempt();
      }
    });
    return dlg;
  }

  function readCheatingDeathFormInputs(char) {
    const dlg = document.querySelector("#cheating-death-dialog");
    const activeWorld = Store.getActiveWorld();
    const defaultTl = activeWorld?.techLevel ?? 12;
    const procedure = dlg?.querySelector("#cd-procedure")?.value || "cyborg";
    const hospitalTl = Number(dlg?.querySelector("#cd-hospital-tl")?.value ?? defaultTl);
    const timeSinceDeath = dlg?.querySelector("#cd-time-dead")?.value || "under24h";
    const cryoPreserved = Boolean(dlg?.querySelector("#cd-cryo")?.checked);
    const surgeonSkill = Number(dlg?.querySelector("#cd-surgeon-skill")?.value ?? 2);
    const surgeonStatDm = Number(dlg?.querySelector("#cd-surgeon-dm")?.value ?? 1);
    const paySource = dlg?.querySelector("#cd-pay-source")?.value || "debt";
    const selectedCyberIds = Array.from(dlg?.querySelectorAll("[data-cd-cyber-chk]:checked") || []).map((cb) => cb.value);
    return {
      procedure,
      hospitalTl,
      timeSinceDeath,
      cryoPreserved,
      surgeonSkill,
      surgeonStatDm,
      paySource,
      selectedCyberIds,
      previousFailedAttempts: Number(char?.playState?.cheatingDeathFailures || 0),
      previousCyborgs: Number(char?.playState?.cyborgConversions || 0),
      previousBios: Number(char?.playState?.bioReconstructions || 0)
    };
  }

  function openCheatingDeathDialog(charId) {
    cheatingDeathCharId = charId;
    cheatingDeathResult = null;
    const dlg = ensureCheatingDeathDialog();
    renderCheatingDeathBody(true);
    dlg.showModal();
  }

  function renderCheatingDeathBody(initial = false) {
    const dlg = document.querySelector("#cheating-death-dialog");
    const body = dlg?.querySelector("#cheating-death-body");
    const char = window.WayfarerCharacters?.getById(cheatingDeathCharId);
    if (!body || !char) return;

    const activeWorld = Store.getActiveWorld();
    const worldTl = activeWorld?.techLevel ?? 12;
    const opts = initial
      ? {
          procedure: worldTl >= 16 ? "bio" : "cyborg",
          hospitalTl: Math.max(9, worldTl),
          timeSinceDeath: "under24h",
          cryoPreserved: false,
          surgeonSkill: 2,
          surgeonStatDm: 1,
          paySource: "debt",
          selectedCyberIds: []
        }
      : readCheatingDeathFormInputs(char);

    const ctx = Rules.computeCheatingDeathContext(char, opts.procedure, opts);
    const cyberList = getBuiltInCybernetics();
    const selectedCyberCost = opts.procedure === "cyborg"
      ? opts.selectedCyberIds.reduce((sum, id) => {
          const item = cyberList.find((c) => c.id === id);
          return sum + Math.round((Number(item?.cost || 0)) * 0.75);
        }, 0)
      : 0;
    const totalCostCr = ctx.totalProcedureCost + selectedCyberCost;

    const existingValues = initial ? null : opts;
    body.innerHTML = `
      <p class="form-intro"><strong>${escapeHtml(char.name)}</strong> is at 0 Lifeblood. Attempt TL9+ Cyborg Conversion or TL16 Bio Reconstruction.</p>
      <div class="form-grid">
        <label class="field">
          <span>Procedure</span>
          <select id="cd-procedure">
            <option value="cyborg" ${(existingValues?.procedure ?? opts.procedure) === "cyborg" ? "selected" : ""}>Cyborg Conversion (TL9+ · MCr 6 · Medicine/INT 10+)</option>
            <option value="bio" ${(existingValues?.procedure ?? opts.procedure) === "bio" ? "selected" : ""}>Bio Reconstruction (TL16 · MCr 60 · Medicine/EDU 10+)</option>
          </select>
        </label>
        <label class="field">
          <span>Hospital Tech Level</span>
          <input id="cd-hospital-tl" type="number" min="0" max="20" value="${existingValues?.hospitalTl ?? opts.hospitalTl}">
        </label>
        <label class="field">
          <span>Time Since Death</span>
          <select id="cd-time-dead">
            <option value="under24h" ${(existingValues?.timeSinceDeath ?? "under24h") === "under24h" ? "selected" : ""}>Under 24 hours (DM 0)</option>
            <option value="gt24h" ${existingValues?.timeSinceDeath === "gt24h" ? "selected" : ""}>> 24 hours (Cyborg -1)</option>
            <option value="gt1w" ${existingValues?.timeSinceDeath === "gt1w" ? "selected" : ""}>> 1 week (Cyborg -3 / Bio -1)</option>
            <option value="gt1m" ${existingValues?.timeSinceDeath === "gt1m" ? "selected" : ""}>> 1 month (Cyborg Fail / Bio -3)</option>
            <option value="gt1y" ${existingValues?.timeSinceDeath === "gt1y" ? "selected" : ""}>> 1 year (Auto Fail unless Cryo)</option>
          </select>
        </label>
        <label class="field">
          <span>Surgeon Medicine Level</span>
          <input id="cd-surgeon-skill" type="number" min="0" max="6" value="${existingValues?.surgeonSkill ?? 2}">
        </label>
        <label class="field">
          <span>Surgeon INT/EDU DM</span>
          <input id="cd-surgeon-dm" type="number" min="-2" max="4" value="${existingValues?.surgeonStatDm ?? 1}">
        </label>
        <label class="field">
          <span>Funding Source</span>
          <select id="cd-pay-source">
            <option value="debt" ${(existingValues?.paySource ?? "debt") === "debt" ? "selected" : ""}>Add to Medical Debt (Sponsor / Hospital Loan)</option>
            <option value="credits" ${existingValues?.paySource === "credits" ? "selected" : ""}>Deduct Personal Credits (Has Cr ${Number(char.playState?.credits || 0).toLocaleString()})</option>
            <option value="patron" ${existingValues?.paySource === "patron" ? "selected" : ""}>Patron / Corp Subsidized (No Debt)</option>
          </select>
        </label>
      </div>

      <label class="custom-characteristics-toggle" style="margin:10px 0;">
        <input id="cd-cryo" type="checkbox" ${existingValues?.cryoPreserved ? "checked" : ""}>
        <span><strong>Cryogenically Preserved / Thawed Out (DM-2)</strong><small>Preserves body indefinitely past normal time limits.</small></span>
      </label>

      ${opts.procedure === "cyborg" ? `<details class="weapon-rules-drawer" style="margin:10px 0;">
        <summary><span>Optional 75%-Price Cybernetic Implants During Conversion</span><small>${opts.selectedCyberIds.length} selected (Cr ${selectedCyberCost.toLocaleString()})</small></summary>
        <div class="phaseb-cyber-bundle">
          ${cyberList.map((cy) => {
            const saleCr = Math.round(Number(cy.cost || 0) * 0.75);
            const checked = opts.selectedCyberIds.includes(cy.id);
            return `<label class="inline-check"><input type="checkbox" data-cd-cyber-chk value="${escapeHtml(cy.id)}" ${checked ? "checked" : ""}><span>${escapeHtml(cy.name)} (Grade ${escapeHtml(cy.cyberGrade || "B")} · Cr ${saleCr.toLocaleString()})</span></label>`;
          }).join("")}
        </div>
      </details>` : ""}

      <div class="world-presentation-box">
        <strong>Procedure Estimate:</strong> Total Cost <strong>Cr ${totalCostCr.toLocaleString()}</strong> · Net Throw <strong>2D ${ctx.dm >= 0 ? `+${ctx.dm}` : ctx.dm} vs 10+</strong>
        <p>${escapeHtml(ctx.dmNotes.join(" · "))}</p>
      </div>

      ${cheatingDeathResult ? `<div class="world-presentation-box" style="margin-top:10px;border-color:${cheatingDeathResult.outcome.startsWith("revived") ? "var(--accent)" : "var(--danger)"};">
        <strong>${escapeHtml(cheatingDeathResult.headline)}</strong>
        <p>${escapeHtml(cheatingDeathResult.detail)}</p>
      </div>` : ""}

      <div class="dialog-actions">
        <button class="button button-quiet" type="button" id="cd-close-btn">Close</button>
        <button class="button button-primary" type="button" id="cd-attempt-btn" ${ctx.autoFail ? "disabled" : ""}>Attempt ${opts.procedure === "bio" ? "Bio Reconstruction" : "Cyborg Conversion"}</button>
      </div>
    `;
  }

  function executeCheatingDeathAttempt() {
    const char = window.WayfarerCharacters?.getById(cheatingDeathCharId);
    if (!char) return;
    const opts = readCheatingDeathFormInputs(char);
    const res = Rules.rollCheatingDeathAttempt(char, opts.procedure, opts);
    cheatingDeathResult = res;

    const cyberList = getBuiltInCybernetics();
    const chosenCybers = opts.procedure === "cyborg"
      ? opts.selectedCyberIds.map((id) => cyberList.find((c) => c.id === id)).filter(Boolean)
      : [];
    const cyberCostCr = chosenCybers.reduce((s, c) => s + Math.round(Number(c.cost || 0) * 0.75), 0);
    const totalCostCr = res.totalProcedureCost + cyberCostCr;

    let nextCredits = Number(char.playState?.credits || 0);
    let nextDebt = Number(char.playState?.medicalDebt || 0);
    if (opts.paySource === "credits") {
      const paid = Math.min(nextCredits, totalCostCr);
      nextCredits -= paid;
      nextDebt += Math.max(0, totalCostCr - paid);
    } else if (opts.paySource === "debt") {
      nextDebt += totalCostCr;
    }

    const nextPlayState = {
      ...(char.playState || {}),
      credits: nextCredits,
      medicalDebt: nextDebt
    };
    let nextAttrs = { ...char.attributes };
    let nextSkills = [...(char.skills || [])];
    let nextTraits = [...(char.traits || [])];
    let nextInv = [...(char.inventory || [])];
    let nextNotes = char.notes || "";

    if (res.outcome === "failed_retryable") {
      nextPlayState.cheatingDeathFailures = (nextPlayState.cheatingDeathFailures || 0) + 1;
    } else if (res.outcome === "revived_1lb" || res.outcome === "revived_full") {
      nextPlayState.cheatingDeathFailures = 0;
      if (opts.procedure === "cyborg") nextPlayState.cyborgConversions = (nextPlayState.cyborgConversions || 0) + 1;
      else nextPlayState.bioReconstructions = (nextPlayState.bioReconstructions || 0) + 1;

      if (opts.procedure === "cyborg" && chosenCybers.length) {
        chosenCybers.forEach((cy) => {
          nextInv.push({
            itemId: cy.id,
            name: cy.name,
            category: "Cybernetics",
            encumbrance: 0,
            wornEncumbrance: null,
            cyberPoints: cy.cyberPoints,
            quantity: 1,
            worn: true
          });
        });
      }

      if (res.sideEffects.length) {
        const applied = Rules.applyCheatingDeathSideEffects({ ...char, attributes: nextAttrs, skills: nextSkills, traits: nextTraits }, res.sideEffects);
        nextAttrs = applied.attrs;
        nextSkills = applied.skills;
        nextTraits = applied.traits;
        if (applied.notesParts.length) {
          nextNotes = `${nextNotes ? `${nextNotes}\n` : ""}[${res.label}] ${applied.notesParts.join(" ")}`;
        }
        if (res.sideEffects.some((fx) => fx.id === "recurring_nightmares")) {
          nextPlayState.fatigued = true;
        }
      }

      const tempChar = { ...char, attributes: nextAttrs, skills: nextSkills, traits: nextTraits, inventory: nextInv, playState: nextPlayState };
      const d = Store.getCharacterDerivedHealth(tempChar, getItemById);
      nextPlayState.lifebloodCurrent = res.outcome === "revived_full" ? d.maxLifeblood : 1;
      nextPlayState.staminaCurrent = res.outcome === "revived_full" ? d.maxStamina : 0;
    }

    window.WayfarerCharacters.updateCharacter(char.id, {
      attributes: nextAttrs,
      skills: nextSkills,
      traits: nextTraits,
      inventory: nextInv,
      notes: nextNotes,
      playState: nextPlayState
    });

    Store.publishRoll({
      actorName: char.name,
      source: "personal",
      formula: `${res.label} (Medicine 10+)`,
      dice: res.dice,
      modifier: res.dm,
      total: res.total,
      target: 10,
      outcome: res.headline,
      summary: `${char.name} — ${res.label}: ${res.headline} · ${res.detail} (Cost Cr ${totalCostCr.toLocaleString()})`
    });
    renderCheatingDeathBody(false);
  }

  // ---------------------------------------------------------------------------
  // 5. EVENT HANDLERS (Active Desk Phase B Delegation)
  // ---------------------------------------------------------------------------
  function handleActiveViewClick(event, helpers) {
    const campaign = Store.getActiveCampaign();
    const crew = window.WayfarerCharacters ? window.WayfarerCharacters.getCampaignCharacters() : [];
    const { renderActiveView, toggleRollDrawer } = helpers;

    const cdBtn = event.target.closest("[data-open-cheating-death]");
    if (cdBtn) {
      openCheatingDeathDialog(cdBtn.dataset.openCheatingDeath);
      return true;
    }

    // Psionics handlers
    const selectActorBtn = event.target.closest("[data-psi-select-actor]");
    if (selectActorBtn) {
      selectedPsionId = selectActorBtn.dataset.psiSelectActor;
      renderActiveView();
      return true;
    }

    const psiDeltaBtn = event.target.closest("[data-psi-delta]");
    if (psiDeltaBtn) {
      const c = window.WayfarerCharacters?.getById(psiDeltaBtn.dataset.psiDelta);
      if (!c) return true;
      const p = Rules.normalizeCharacterPsionics(c);
      const next = Math.min(p.psi + 4, Math.max(0, p.psiCurrent + Number(psiDeltaBtn.dataset.delta || 0)));
      window.WayfarerCharacters.updateCharacter(c.id, { psionics: { ...p, psiCurrent: next } });
      return true;
    }

    const psiRestBtn = event.target.closest("[data-psi-rest]");
    if (psiRestBtn) {
      const c = window.WayfarerCharacters?.getById(psiRestBtn.dataset.psiRest);
      if (!c) return true;
      const p = Rules.normalizeCharacterPsionics(c);
      if (c.playState?.psionicInhibited) {
        window.WayfarerApp?.showNotice(`${c.name} cannot regenerate PSI while under a Psionic Inhibitor.`, true);
        return true;
      }
      window.WayfarerCharacters.updateCharacter(c.id, { psionics: { ...p, psiCurrent: p.psi } });
      window.WayfarerApp?.showNotice(`${c.name} completed an 8-hour rest and restored PSI to ${p.psi}/${p.psi}.`);
      return true;
    }

    const psiBoostBtn = event.target.closest("[data-psi-booster]");
    if (psiBoostBtn) {
      const c = window.WayfarerCharacters?.getById(psiBoostBtn.dataset.psiBooster);
      if (!c) return true;
      const p = Rules.normalizeCharacterPsionics(c);
      const nextPsi = p.psiCurrent >= p.psi ? p.psi + 4 : Math.min(p.psi, p.psiCurrent + 6);
      window.WayfarerCharacters.updateCharacter(c.id, { psionics: { ...p, psiCurrent: nextPsi } });
      window.WayfarerApp?.showNotice(`${c.name} used Psionic Booster -> PSI ${nextPsi}/${p.psi}. (>1/week requires END 6+ or 3D dmg & -1 permanent PSI.)`);
      return true;
    }

    const psiInhibBtn = event.target.closest("[data-psi-toggle-inhibitor]");
    if (psiInhibBtn) {
      const c = window.WayfarerCharacters?.getById(psiInhibBtn.dataset.psiToggleInhibitor);
      if (!c) return true;
      const nextInhib = !c.playState?.psionicInhibited;
      window.WayfarerCharacters.updateCharacter(c.id, { playState: { ...(c.playState || {}), psionicInhibited: nextInhib } });
      return true;
    }

    const psiActivateBtn = event.target.closest("[data-psi-activate]");
    if (psiActivateBtn) {
      const caster = crew.find((c) => c.id === selectedPsionId) || crew[0];
      if (!caster) return true;
      let targetChar = null;
      let targetUnit = null;
      if (selectedPsiTargetId.startsWith("char:")) {
        targetChar = window.WayfarerCharacters?.getById(selectedPsiTargetId.slice(5));
      } else if (selectedPsiTargetId.startsWith("unit:")) {
        const enc = Store.getEncounter(campaign.id);
        targetUnit = enc.combatants.find((u) => u.id === selectedPsiTargetId.slice(5));
      }
      const res = Rules.activatePsionicPower(caster, psiActivateBtn.dataset.psiActivate, {
        resolveItemFn: getItemById,
        pointsSpent: psiVariablePoints,
        alienTarget: psiAlienTarget,
        shieldedTarget: psiShieldedTarget,
        targetCharacter: targetChar,
        defenderPsiCurrent: targetChar ? Rules.normalizeCharacterPsionics(targetChar).psiCurrent : 0
      });

      if (!res.ok) {
        if (res.psiSpent > 0) {
          const p = Rules.normalizeCharacterPsionics(caster);
          window.WayfarerCharacters.updateCharacter(caster.id, { psionics: { ...p, psiCurrent: res.nextPsi } });
        }
        window.WayfarerApp?.showNotice(res.reason, true);
        Store.publishRoll({
          actorName: caster.name,
          source: "personal",
          formula: `Psionics · Failed`,
          dice: res.shieldCheck?.atkRoll?.dice || res.inhibitorCheck?.dice || [],
          modifier: 0,
          total: res.shieldCheck?.atkTotal || res.inhibitorCheck?.total || 0,
          outcome: "Blocked",
          summary: res.reason
        });
        return true;
      }

      const p = Rules.normalizeCharacterPsionics(caster);
      const nextPsionics = {
        ...p,
        psiCurrent: res.nextPsi,
        ...(res.dissipatePoints > 0 ? { dissipateShield: res.dissipatePoints } : {})
      };
      window.WayfarerCharacters.updateCharacter(caster.id, {
        psionics: nextPsionics,
        playState: { ...(caster.playState || {}), staminaCurrent: res.nextStamina, lifebloodCurrent: res.nextLifeblood }
      });

      if (res.defenderLostPsi > 0 && targetChar) {
        const tp = Rules.normalizeCharacterPsionics(targetChar);
        window.WayfarerCharacters.updateCharacter(targetChar.id, {
          psionics: { ...tp, psiCurrent: Math.max(0, tp.psiCurrent - 1) }
        });
      }

      // Apply target healing or damage if applicable
      if (targetChar) {
        const td = Store.getCharacterDerivedHealth(targetChar, getItemById);
        if (res.power.kind === "healOther") {
          window.WayfarerCharacters.updateCharacter(targetChar.id, {
            playState: { ...(targetChar.playState || {}), lifebloodCurrent: Math.min(td.maxLifeblood, td.lifeblood + res.healGain) }
          });
        } else if (res.power.kind === "drain") {
          const nextLb = Math.max(0, td.lifeblood - res.healGain);
          window.WayfarerCharacters.updateCharacter(targetChar.id, {
            playState: { ...(targetChar.playState || {}), lifebloodCurrent: nextLb }
          });
        } else if (res.power.kind === "psiAssault" && res.damageRoll) {
          const tp = Rules.normalizeCharacterPsionics(targetChar);
          let rem = res.damageRoll.total;
          const psiTake = Math.min(tp.psiCurrent, rem); rem -= psiTake;
          const staTake = Math.min(td.stamina, rem); rem -= staTake;
          const lbTake = Math.min(td.lifeblood, rem);
          window.WayfarerCharacters.updateCharacter(targetChar.id, {
            psionics: { ...tp, psiCurrent: tp.psiCurrent - psiTake },
            playState: { ...(targetChar.playState || {}), staminaCurrent: td.stamina - staTake, lifebloodCurrent: td.lifeblood - lbTake }
          });
        } else if ((res.power.kind === "tkAttack" || res.power.kind === "tkChoke") && res.damageRoll && (!res.attackRoll || res.attackRoll.hit)) {
          const hit = Rules.applyDirectCharacterHazardDamage(targetChar, res.damageRoll.total, { resolveItemFn: getItemById });
          window.WayfarerCharacters.updateCharacter(targetChar.id, {
            playState: { ...(targetChar.playState || {}), staminaCurrent: hit.nextStamina, lifebloodCurrent: hit.nextLifeblood }
          });
        }
      } else if (targetUnit && res.damageRoll && (!res.attackRoll || res.attackRoll.hit)) {
        const enc = Store.getEncounter(campaign.id);
        let rem = res.damageRoll.total;
        const staTake = Math.min(targetUnit.stamina, rem); rem -= staTake;
        const hpTake = Math.min(targetUnit.hp, rem);
        enc.combatants = enc.combatants.map((u) => u.id === targetUnit.id
          ? { ...u, stamina: u.stamina - staTake, hp: u.hp - hpTake }
          : u);
        Store.saveEncounter(campaign.id, enc);
      }

      const summary = `${caster.name} activated ${res.power.name} (-${res.psiSpent} PSI -> ${res.nextPsi}/${p.psi})${res.notes.length ? ` · ${res.notes.join("; ")}` : ""}`;
      Store.publishRoll({
        actorName: caster.name,
        source: "personal",
        formula: `${res.power.name} (${res.power.talent})`,
        dice: res.damageRoll?.dice || res.attackRoll?.dice || [],
        modifier: 0,
        total: res.damageRoll?.total ?? res.psiSpent,
        outcome: "Activated",
        summary
      });
      window.WayfarerApp?.showNotice(summary);
      return true;
    }

    // Vehicle Combat handlers
    if (event.target.id === "veh-ce-converter-toggle") {
      const box = document.querySelector("#veh-ce-converter-box");
      if (box) box.hidden = !box.hidden;
      return true;
    }

    if (event.target.id === "veh-roll-positions") {
      const enc = Store.getEncounter(campaign.id);
      const mode = enc.vehicleMode || "tactical";
      const lines = [];
      enc.vehicles = (enc.vehicles || []).map((v) => {
        if (v.destroyed || v.knockedOut) return v;
        const electronicsDm = v.electronicsDamaged ? -2 : 0;
        const bonus = Number(v.nextPosBonus || 0);
        const r = Rules.rollVehiclePosition(v.pilotSkill || 0, v.pilotStatDm || 0, v.agility || 0, electronicsDm + bonus);
        lines.push(`${v.name}: ${r.total} (1D=${r.die}+${r.skillLevel + r.attrDm + r.vehicleAgility}${bonus ? `+${bonus}` : ""})`);
        return { ...v, position: r.total, nextPosBonus: 0, evasiveActive: false };
      });
      enc.vehicleLog = [`${mode === "chase" ? `Turn ${enc.vehicleChaseTurn}` : "Round"} Position Ladder: ${lines.join(" · ")}`, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      Store.publishRoll({
        actorName: "Vehicle Combat",
        source: "personal",
        formula: "Position = 1D + Skill + DM + Agi",
        dice: [],
        modifier: 0,
        total: enc.vehicles[0]?.position || 0,
        outcome: "Position Set",
        summary: `Vehicle Position Ladder: ${lines.join(" · ")}`
      });
      renderActiveView();
      return true;
    }

    if (event.target.id === "veh-next-chase-turn") {
      const enc = Store.getEncounter(campaign.id);
      const nextTurn = (enc.vehicleChaseTurn || 1) + 1;
      if (nextTurn > 5) {
        enc.vehicleLog = [`End of Turn 5: Quarry escapes! Chase concluded.`, ...(enc.vehicleLog || [])].slice(0, 40);
        enc.vehicleChaseTurn = 1;
      } else {
        enc.vehicleChaseTurn = nextTurn;
        enc.vehicleLog = [`Chase Turn ${nextTurn}/5 started.`, ...(enc.vehicleLog || [])].slice(0, 40);
      }
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehToggleHidden = event.target.closest("[data-veh-toggle-hidden]");
    if (vehToggleHidden) {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicles = (enc.vehicles || []).map((v) => v.id === vehToggleHidden.dataset.vehToggleHidden ? { ...v, hiddenFromPlayers: !v.hiddenFromPlayers } : v);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehRem = event.target.closest("[data-veh-remove]");
    if (vehRem) {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicles = (enc.vehicles || []).filter((v) => v.id !== vehRem.dataset.vehRemove);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehToggleCm = event.target.closest("[data-veh-toggle-cm]");
    if (vehToggleCm) {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicles = (enc.vehicles || []).map((v) => v.id === vehToggleCm.dataset.vehToggleCm ? { ...v, activeCountermeasures: true } : v);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehCmBtn = event.target.closest("[data-veh-countermeasure]");
    if (vehCmBtn) {
      const enc = Store.getEncounter(campaign.id);
      const v = (enc.vehicles || []).find((x) => x.id === vehCmBtn.dataset.vehCountermeasure);
      if (!v) return true;
      const cm = Rules.rollActiveCountermeasures();
      const msg = `${v.name} Active Countermeasures: [${cm.dice.join("+")}] = ${cm.total} -> ${cm.intercepted ? "INTERCEPTED (7+)" : "Failed to intercept"}`;
      enc.vehicleLog = [msg, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      Store.publishRoll({ actorName: v.name, source: "personal", formula: "Active Countermeasures 2D 7+", dice: cm.dice, modifier: 0, total: cm.total, target: 7, outcome: cm.intercepted ? "Intercepted" : "Missed", summary: msg });
      renderActiveView();
      return true;
    }

    const vehEvade = event.target.closest("[data-veh-evade]");
    if (vehEvade) {
      const enc = Store.getEncounter(campaign.id);
      const v = (enc.vehicles || []).find((x) => x.id === vehEvade.dataset.vehEvade);
      if (!v) return true;
      const mod = (v.pilotSkill || 0) + (v.pilotStatDm || 0) + (v.electronicsDamaged ? -2 : 0);
      const r = Rules.rollD6(2);
      const total = r.total + mod;
      const ok = r.total === 12 || (r.total !== 2 && total >= 8);
      if (ok) {
        enc.vehicles = enc.vehicles.map((x) => x.id === v.id ? { ...x, evasiveActive: true } : x);
      }
      const msg = `${v.name} Evasive Maneuvers [${r.dice.join("+")}${mod >= 0 ? `+${mod}` : mod}=${total} vs 8+] -> ${ok ? `Success (DM-${v.pilotSkill || 1} to incoming hits)` : "Failed"}`;
      enc.vehicleLog = [msg, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehBetterPos = event.target.closest("[data-veh-better-pos]");
    if (vehBetterPos) {
      const enc = Store.getEncounter(campaign.id);
      const v = (enc.vehicles || []).find((x) => x.id === vehBetterPos.dataset.vehBetterPos);
      if (!v) return true;
      const mod = (v.pilotSkill || 0) + (v.pilotStatDm || 0);
      const r = Rules.rollD6(2);
      const total = r.total + mod;
      const ok = r.total === 12 || (r.total !== 2 && total >= 8);
      if (ok) {
        enc.vehicles = enc.vehicles.map((x) => x.id === v.id ? { ...x, nextPosBonus: (x.nextPosBonus || 0) + 1 } : x);
      }
      const msg = `${v.name} Better Position [${r.dice.join("+")}${mod >= 0 ? `+${mod}` : mod}=${total} vs 8+] -> ${ok ? "+1 Position next turn" : "Failed"}`;
      enc.vehicleLog = [msg, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehRamBtn = event.target.closest("[data-veh-ram]");
    if (vehRamBtn) {
      const enc = Store.getEncounter(campaign.id);
      const v = (enc.vehicles || []).find((x) => x.id === vehRamBtn.dataset.vehRam);
      const t = v?.selectedTargetId ? (enc.vehicles || []).find((x) => x.id === v.selectedTargetId) : null;
      if (!v || !t) {
        window.WayfarerApp?.showNotice("Select a target vehicle before attempting a Ram.", true);
        return true;
      }
      const modAtk = (v.pilotSkill || 0) + (v.pilotStatDm || 0) + (v.agility || 0);
      const modDef = (t.pilotSkill || 0) + (t.pilotStatDm || 0) + (t.agility || 0);
      const ra = Rules.rollD6(2);
      const rd = Rules.rollD6(2);
      const atkTotal = ra.total + modAtk;
      const defTotal = rd.total + modDef;
      const hit = atkTotal > defTotal;
      let summary = `${v.name} Rams ${t.name} (${atkTotal} vs ${defTotal}): ${hit ? "IMPACT!" : "Target evaded!"}`;
      if (hit) {
        const resName = Rules.VEHICLE_COLLISION_MATRIX[v.armor]?.[t.armor] || "Internal";
        summary += ` Collision Matrix (${v.armor} vs ${t.armor}) -> ${resName} Damage to ${t.name}!`;
      }
      enc.vehicleLog = [summary, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      Store.publishRoll({ actorName: v.name, source: "personal", formula: "Ramming Opposed", dice: ra.dice, modifier: modAtk, total: atkTotal, outcome: hit ? "Impact" : "Evaded", summary });
      renderActiveView();
      return true;
    }

    const vehAtkBtn = event.target.closest("[data-veh-attack]");
    if (vehAtkBtn) {
      const enc = Store.getEncounter(campaign.id);
      const v = (enc.vehicles || []).find((x) => x.id === vehAtkBtn.dataset.vehAttack);
      if (!v) return true;
      const target = v.selectedTargetId ? (enc.vehicles || []).find((x) => x.id === v.selectedTargetId) : null;
      const mode = enc.vehicleMode || "tactical";
      let posDm = 0;
      if (target && mode !== "tactical") {
        const diff = Number(v.position || 0) - Number(target.position || 0);
        const posSpec = Rules.getChasePositionDm(diff, false);
        if (!posSpec.allowed) {
          window.WayfarerApp?.showNotice(`${v.name} has lower Position (${v.position} < ${target.position}) and cannot attack directly without turret.`, true);
          return true;
        }
        posDm = posSpec.dm;
      }
      const evasiveDm = target?.evasiveActive ? -(target.pilotSkill || 1) : 0;
      const scale = v.attackScale || "heavy";
      const atkMod = (v.gunnerDm ?? v.pilotSkill ?? 1) + posDm + evasiveDm + (target ? 0 : (scale === "gunnery" ? -2 : 0));
      const r = Rules.rollD6(2);
      const total = r.total + atkMod;
      const hit = r.total === 12 || (r.total !== 2 && total >= 8);
      const effect = total - 8;
      let msg = `${v.name} fires (${scale.toUpperCase()})${target ? ` at ${target.name}` : ""} [${r.dice.join("+")}${atkMod >= 0 ? `+${atkMod}` : atkMod}=${total} vs 8+] -> ${hit ? `HIT (Eff ${effect >= 0 ? `+${effect}` : effect})` : "MISS"}`;

      if (hit && target) {
        const avHits = scale === "gunnery" ? 3 : scale === "heavy" ? 2 : 1;
        const dmgRes = Rules.resolveVehicleHit(scale, target.armor, effect, avHits);
        msg += ` · Penetration: ${dmgRes.penetration}${dmgRes.shiftedByEffect ? " (Eff 6+ Shift!)" : ""}`;
        let updatedTarget = { ...target };
        dmgRes.results.forEach((h) => {
          msg += ` -> [${h.stage}: ${h.result}]`;
          if (h.result === "Locomotion") updatedTarget.locomotionHits = (updatedTarget.locomotionHits || 0) + 1;
          else if (h.result === "Breach") updatedTarget.breaches = (updatedTarget.breaches || 0) + 1;
          else if (h.result === "Weapon") updatedTarget.weaponsDisabled = (updatedTarget.weaponsDisabled || 0) + 1;
          else if (h.result === "Electronics") updatedTarget.electronicsDamaged = true;
          else if (h.result === "Power Plant") updatedTarget.powerPlantHits = (updatedTarget.powerPlantHits || 0) + 1;
          else if (h.result === "Knocked Out") updatedTarget.knockedOut = true;
          else if (h.result === "Destroyed") updatedTarget.destroyed = true;
        });
        enc.vehicles = enc.vehicles.map((x) => x.id === target.id ? updatedTarget : x);
      } else if (hit && !target) {
        const pDmg = Rules.rollD6(scale === "gunnery" ? 6 : scale === "heavy" ? 4 : 3);
        msg += ` · Personnel Hit: ${pDmg.total} dmg [${pDmg.dice.join("+")}]`;
      }

      enc.vehicleLog = [msg, ...(enc.vehicleLog || [])].slice(0, 40);
      Store.saveEncounter(campaign.id, enc);
      Store.publishRoll({ actorName: v.name, source: "personal", formula: `Vehicle Attack (${scale})`, dice: r.dice, modifier: atkMod, total, target: 8, outcome: hit ? "Hit" : "Miss", summary: msg });
      renderActiveView();
      return true;
    }

    // Environmental Hazards handlers
    if (event.target.id === "hazard-gravity-acclimate") {
      const targets = getHazardTargets(crew);
      const grav = Number(document.querySelector("#hazard-gravity-input")?.value ?? 1);
      const summaryLines = [];
      targets.forEach((c) => {
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        if (grav < 1 && prot.lowGImmune) {
          summaryLines.push(`${c.name}: Low-G Immune (${c.species})`);
          return;
        }
        const d = Store.getCharacterDerivedHealth(c, getItemById);
        const statDm = Math.max(Rules.getCharacteristicDm(d.effective.str), Rules.getCharacteristicDm(d.effective.dex));
        const r = Rules.rollD6(2);
        const total = r.total + statDm;
        const ok = r.total === 12 || (r.total !== 2 && total >= 8);
        summaryLines.push(`${c.name}: ${total} (${ok ? "Acclimatized" : "Disoriented DM-2 until acclimatized"})`);
      });
      const msg = `Gravity Check (${grav}g): ${summaryLines.join(" · ")}`;
      Store.publishRoll({ actorName: "Gravity Hazard", source: "personal", formula: `${grav}g STR/DEX 8+`, dice: [], modifier: 0, total: grav, outcome: "Checked", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-pathogen") {
      const pat = Rules.SAMPLE_PATHOGENS.find((p) => p.id === selectedPathogenId) || Rules.SAMPLE_PATHOGENS[0];
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const d = Store.getCharacterDerivedHealth(c, getItemById);
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        const endDm = Rules.getCharacteristicDm(d.effective.end) + prot.bioSaveDm;
        const r = Rules.rollD6(2);
        const total = r.total + endDm;
        const saved = r.total === 12 || (r.total !== 2 && total >= pat.virulence);
        if (saved) {
          lines.push(`${c.name}: Resisted (${total} vs ${pat.virulence}+)`);
        } else {
          const dmgRoll = Rules.rollDiceExpr(pat.damage);
          const applied = Rules.applyDirectCharacterHazardDamage(c, dmgRoll.total, { stunOnly: pat.stunOnly, resolveItemFn: getItemById });
          window.WayfarerCharacters.updateCharacter(c.id, {
            playState: { ...(c.playState || {}), staminaCurrent: applied.nextStamina, lifebloodCurrent: applied.nextLifeblood }
          });
          lines.push(`${c.name}: FAILED (${total}) -${dmgRoll.total}${pat.stunOnly ? " Stun" : " dmg"}`);
        }
      });
      const msg = `${pat.name} (${pat.virulence}+): ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: pat.name, source: "personal", formula: `END ${pat.virulence}+`, dice: [], modifier: 0, total: pat.virulence, outcome: "Resolved", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-rad") {
      const src = Rules.RADIATION_SOURCES.find((r) => r.id === selectedRadSourceId) || Rules.RADIATION_SOURCES[0];
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        const radRoll = Rules.rollDiceExpr(src.dice);
        const dose = Math.max(0, radRoll.total * src.mult - prot.radMitigation);
        const prevRads = Number(c.playState?.rads || 0);
        const nextRads = prevRads + dose;
        const sick = Rules.lookupRadiationSickness(nextRads);
        let dmgNote = "";
        const nextPs = { ...(c.playState || {}), rads: nextRads };
        if (sick.target) {
          const d = Store.getCharacterDerivedHealth(c, getItemById);
          const endDm = Rules.getCharacteristicDm(d.effective.end) + prot.bioSaveDm + prot.radSaveDm;
          const save = Rules.rollD6(2);
          const ok = save.total === 12 || (save.total !== 2 && save.total + endDm >= sick.target);
          if (!ok) {
            const dmg = Rules.rollDiceExpr(sick.damage);
            const applied = Rules.applyDirectCharacterHazardDamage(c, dmg.total, { resolveItemFn: getItemById });
            nextPs.staminaCurrent = applied.nextStamina;
            nextPs.lifebloodCurrent = applied.nextLifeblood;
            dmgNote = ` · Sickness (${sick.label} ${sick.target}+) FAILED -${dmg.total}`;
          } else {
            dmgNote = ` · Sickness (${sick.label} ${sick.target}+) Resisted`;
          }
        }
        window.WayfarerCharacters.updateCharacter(c.id, { playState: nextPs });
        lines.push(`${c.name}: +${dose} rads (Total ${nextRads}, ${sick.label})${dmgNote}`);
      });
      const msg = `Radiation (${src.label}): ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: "Radiation", source: "personal", formula: src.label, dice: [], modifier: 0, total: 0, outcome: "Irradiated", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-antirad") {
      const targets = getHazardTargets(crew);
      targets.forEach((c) => {
        const cur = Number(c.playState?.rads || 0);
        window.WayfarerCharacters.updateCharacter(c.id, {
          playState: { ...(c.playState || {}), rads: Math.max(0, cur - 100) }
        });
      });
      window.WayfarerApp?.showNotice("Applied Anti-Radiation dose (-100 rads; >1 dose/day causes 1D permanent END loss).");
      return true;
    }

    if (event.target.id === "hazard-apply-temp") {
      const temp = Rules.EXTREME_TEMP_LEVELS.find((t) => t.id === selectedTempId) || Rules.EXTREME_TEMP_LEVELS[0];
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        if (temp.damage === "0" || (temp.cold && prot.coldGear) || (!temp.cold && temp.heatC <= 50 && prot.isReptiloid) || prot.spaceSuit) {
          lines.push(`${c.name}: Protected`);
          return;
        }
        const dmg = Rules.rollDiceExpr(temp.damage);
        const applied = Rules.applyDirectCharacterHazardDamage(c, dmg.total, { resolveItemFn: getItemById });
        window.WayfarerCharacters.updateCharacter(c.id, {
          playState: { ...(c.playState || {}), staminaCurrent: applied.nextStamina, lifebloodCurrent: applied.nextLifeblood }
        });
        lines.push(`${c.name}: -${dmg.total} dmg/${temp.unit}`);
      });
      const msg = `${temp.label}: ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: "Temperature", source: "personal", formula: temp.label, dice: [], modifier: 0, total: 0, outcome: "Resolved", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-fire") {
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        if (prot.fireImmune) {
          lines.push(`${c.name}: Fire Immune (Suit/Armor)`);
          return;
        }
        const d = Store.getCharacterDerivedHealth(c, getItemById);
        const r = Rules.rollD6(2);
        const total = r.total + Rules.getCharacteristicDm(d.effective.dex);
        const ok = r.total === 12 || (r.total !== 2 && total >= 8);
        if (ok) {
          lines.push(`${c.name}: Avoided fire (${total} vs DEX 8+)`);
        } else {
          const dmg = Rules.rollD6(1);
          const applied = Rules.applyDirectCharacterHazardDamage(c, dmg.total, { resolveItemFn: getItemById });
          window.WayfarerCharacters.updateCharacter(c.id, {
            playState: { ...(c.playState || {}), staminaCurrent: applied.nextStamina, lifebloodCurrent: applied.nextLifeblood }
          });
          lines.push(`${c.name}: BURNING! (${total}) -${dmg.total} dmg`);
        }
      });
      const msg = `Fire Exposure: ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: "Fire", source: "personal", formula: "DEX 8+ / 1D burn", dice: [], modifier: 0, total: 0, outcome: "Fire Check", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-fall") {
      const meters = Number(document.querySelector("#hazard-fall-meters")?.value || 6);
      const grav = Number(document.querySelector("#hazard-gravity-input")?.value ?? 1);
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const prot = Rules.getCharacterHazardProtections(c, getItemById);
        const fall = Rules.resolveFallingDamage(meters, grav, prot.hasCyberlegs);
        if (fall.total > 0) {
          const applied = Rules.applyDirectCharacterHazardDamage(c, fall.total, { resolveItemFn: getItemById });
          window.WayfarerCharacters.updateCharacter(c.id, {
            playState: { ...(c.playState || {}), staminaCurrent: applied.nextStamina, lifebloodCurrent: applied.nextLifeblood }
          });
        }
        lines.push(`${c.name}: ${fall.scaledDice}D = ${fall.total} dmg`);
      });
      const msg = `Falling (${meters}m @ ${grav}g): ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: "Falling", source: "personal", formula: `${meters}m × ${grav}g`, dice: [], modifier: 0, total: 0, outcome: "Resolved", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    if (event.target.id === "hazard-apply-suffocate" || event.target.id === "hazard-apply-vacuum") {
      const isVacuum = event.target.id === "hazard-apply-vacuum";
      const targets = getHazardTargets(crew);
      const lines = [];
      targets.forEach((c) => {
        const dmg = Rules.rollD6(1);
        const applied = Rules.applyDirectCharacterHazardDamage(c, dmg.total, { resolveItemFn: getItemById });
        const nextPs = { ...(c.playState || {}), staminaCurrent: applied.nextStamina, lifebloodCurrent: applied.nextLifeblood };
        let radNote = "";
        if (isVacuum) {
          const rads = Rules.rollD6(3).total * 10;
          nextPs.rads = Number(nextPs.rads || 0) + rads;
          radNote = `, +${rads} rads (Round 3+: END 10+ or KO)`;
        }
        window.WayfarerCharacters.updateCharacter(c.id, { playState: nextPs });
        lines.push(`${c.name}: -${dmg.total} dmg${radNote}`);
      });
      const msg = `${isVacuum ? "Vacuum Round" : "Suffocation"}: ${lines.join(" · ")}`;
      Store.publishRoll({ actorName: isVacuum ? "Vacuum" : "Suffocation", source: "personal", formula: isVacuum ? "1D + 3D×10 rads" : "1D suffocation", dice: [], modifier: 0, total: 0, outcome: "Hazard", summary: msg });
      window.WayfarerApp?.showNotice(msg);
      return true;
    }

    const breachRollBtn = event.target.closest("[data-breach-roll]");
    if (breachRollBtn) {
      const code = Number(breachRollBtn.dataset.breachRoll);
      const res = Rules.rollSuitBreachDuration(code, false);
      const enc = Store.getEncounter(campaign.id);
      enc.suitBreachTimers = [
        { id: crypto.randomUUID(), label: code === 12 ? "Insidious Suit Breach" : "Corrosive Suit Breach", remaining: res.total, unit: res.unit },
        ...(enc.suitBreachTimers || [])
      ];
      Store.saveEncounter(campaign.id, enc);
      Store.publishRoll({ actorName: "Suit Integrity", source: "personal", formula: res.label, dice: res.dice, modifier: 0, total: res.total, outcome: "Timer Started", summary: res.label });
      renderActiveView();
      return true;
    }

    const breachTickBtn = event.target.closest("[data-breach-tick]");
    if (breachTickBtn) {
      const enc = Store.getEncounter(campaign.id);
      enc.suitBreachTimers = (enc.suitBreachTimers || []).map((t) => {
        if (t.id !== breachTickBtn.dataset.breachTick) return t;
        const step = t.unit === "minutes" ? 10 : 1;
        return { ...t, remaining: Math.max(0, Number(t.remaining || 0) - step) };
      });
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const breachRemBtn = event.target.closest("[data-breach-remove]");
    if (breachRemBtn) {
      const enc = Store.getEncounter(campaign.id);
      enc.suitBreachTimers = (enc.suitBreachTimers || []).filter((t) => t.id !== breachRemBtn.dataset.breachRemove);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    if (event.target.id === "active-open-roll-feed") {
      toggleRollDrawer(true);
    }
    return false;
  }

  function getHazardTargets(crew) {
    if (selectedHazardTargetId === "party") return crew;
    const found = crew.find((c) => c.id === selectedHazardTargetId);
    return found ? [found] : crew;
  }

  function handleActiveViewChange(event, helpers) {
    const campaign = Store.getActiveCampaign();
    const { renderActiveView } = helpers;

    if (event.target.id === "psi-filter-talent") { psiFilterTalent = event.target.value; renderActiveView(); return true; }
    if (event.target.id === "psi-filter-max") { psiFilterMaxCost = event.target.value; renderActiveView(); return true; }
    if (event.target.id === "psi-filter-combat") { psiFilterCombatOnly = event.target.checked; renderActiveView(); return true; }
    if (event.target.id === "psi-target-select") { selectedPsiTargetId = event.target.value; return true; }
    if (event.target.id === "psi-shielded-target") { psiShieldedTarget = event.target.checked; return true; }
    if (event.target.id === "psi-alien-target") { psiAlienTarget = event.target.checked; renderActiveView(); return true; }
    if (event.target.id === "psi-variable-points") { psiVariablePoints = Math.max(1, Number(event.target.value || 1)); renderActiveView(); return true; }

    if (event.target.id === "veh-mode-select") {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicleMode = event.target.value;
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return true;
    }

    const vehScaleSel = event.target.closest("[data-veh-scale]");
    if (vehScaleSel) {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicles = (enc.vehicles || []).map((v) => v.id === vehScaleSel.dataset.vehScale ? { ...v, attackScale: vehScaleSel.value } : v);
      Store.saveEncounter(campaign.id, enc);
      return true;
    }

    const vehTargetSel = event.target.closest("[data-veh-target]");
    if (vehTargetSel) {
      const enc = Store.getEncounter(campaign.id);
      enc.vehicles = (enc.vehicles || []).map((v) => v.id === vehTargetSel.dataset.vehTarget ? { ...v, selectedTargetId: vehTargetSel.value } : v);
      Store.saveEncounter(campaign.id, enc);
      return true;
    }

    if (event.target.id === "hazard-target-select") { selectedHazardTargetId = event.target.value; return true; }
    if (event.target.id === "hazard-pathogen-select") { selectedPathogenId = event.target.value; return true; }
    if (event.target.id === "hazard-temp-select") { selectedTempId = event.target.value; return true; }
    if (event.target.id === "hazard-rad-select") { selectedRadSourceId = event.target.value; return true; }
    if (event.target.id === "hazard-fall-meters") { selectedFallMeters = Math.max(2, Number(event.target.value || 6)); return true; }
    if (event.target.id === "hazard-gravity-input") { selectedGravityG = event.target.value; return true; }
    return false;
  }

  function handleActiveViewInput(event, helpers) {
    if (event.target.id === "psi-filter-query") {
      psiFilterQuery = event.target.value;
      helpers.renderActiveView();
      const input = document.querySelector("#psi-filter-query");
      if (input) {
        input.focus();
        input.setSelectionRange(psiFilterQuery.length, psiFilterQuery.length);
      }
      return true;
    }
    if (event.target.id === "ce-avg-armor" || event.target.id === "ce-max-hull") {
      const avg = Number(document.querySelector("#ce-avg-armor")?.value || 0);
      const hull = Number(document.querySelector("#ce-max-hull")?.value || 0);
      const out = document.querySelector("#ce-armor-result");
      if (out) out.textContent = Rules.convertCeArmorRating(avg, hull);
      return true;
    }
    return false;
  }

  function handleActiveViewSubmit(event, helpers) {
    if (event.target.id !== "veh-add-form") return false;
    event.preventDefault();
    const campaign = Store.getActiveCampaign();
    const tplId = document.querySelector("#veh-template-select")?.value;
    const pilotId = document.querySelector("#veh-pilot-select")?.value;
    const customName = document.querySelector("#veh-custom-name")?.value.trim();
    const pursuer = Boolean(document.querySelector("#veh-pursuer-flag")?.checked);

    const tpl = getBuiltInVehicles().find((v) => v.id === tplId) || getBuiltInVehicles()[0];
    if (!tpl) return true;

    let pilotName = "";
    let pilotSkill = 1;
    let pilotStatDm = 0;
    let gunnerDm = 1;
    if (pilotId) {
      const char = window.WayfarerCharacters?.getById(pilotId);
      if (char) {
        pilotName = char.name;
        const skillMap = Store.parseSkillMap(char);
        const eff = Store.getEffectiveCharacteristics(char, getItemById).effective;
        const sk = skillMap.get(String(tpl.skill || "Driving").toLocaleLowerCase())?.level;
        pilotSkill = Number.isFinite(sk) ? sk : 0;
        pilotStatDm = Rules.getCharacteristicDm(eff.dex);
        const gSk = skillMap.get("gunnery")?.level ?? skillMap.get("heavy weapons")?.level ?? 0;
        gunnerDm = gSk + pilotStatDm;
      }
    }

    const hasCm = /active countermeasures/i.test(`${tpl.features || ""} ${tpl.description || ""}`);
    const enc = Store.getEncounter(campaign.id);
    enc.vehicles = [
      ...(enc.vehicles || []),
      {
        id: crypto.randomUUID(),
        templateId: tpl.id,
        templateName: tpl.name,
        name: customName || tpl.name,
        skillName: tpl.skill || "Driving",
        agility: Number(tpl.agility || 0),
        speed: tpl.speed || "100 km/h",
        armor: ["Unarmored", "Light", "Heavy"].includes(tpl.protection) ? tpl.protection : "Unarmored",
        weapons: tpl.weapons || "None",
        activeCountermeasures: hasCm,
        pilotId: pilotId || "",
        pilotName,
        pilotSkill,
        pilotStatDm,
        gunnerDm,
        pursuer,
        position: 0,
        attackScale: /cannon|fusion|plasma|railgun/i.test(tpl.weapons || "") ? "gunnery" : /machinegun|heavy/i.test(tpl.weapons || "") ? "heavy" : "small",
        hiddenFromPlayers: false
      }
    ];
    enc.vehicleLog = [`Deployed ${customName || tpl.name} (${tpl.protection} Armor, Agi ${tpl.agility}).`, ...(enc.vehicleLog || [])].slice(0, 40);
    Store.saveEncounter(campaign.id, enc);
    helpers.renderActiveView();
    return true;
  }

  window.WayfarerPhaseBUI = {
    renderActivePsionicsPanel,
    renderVehicleCombatPanel,
    renderEnvironmentalHazardsPanel,
    openCheatingDeathDialog,
    handleActiveViewClick,
    handleActiveViewChange,
    handleActiveViewInput,
    handleActiveViewSubmit
  };
})();
