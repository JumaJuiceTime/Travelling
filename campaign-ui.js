"use strict";

(() => {
  const Store = window.CampaignStore;
  if (!Store) return;

  let activeShipOpsId = "";
  let activeShipOpsTab = "crew";
  let activeGmTab = "calendar";
  let selectedQuickActorId = "";
  let editingSessionId = "";
  let editingRobotId = "";
  let editingEventId = "";
  let calendarViewYear = null;
  let calendarViewMonth = null;
  let calendarSelectedDay = null;
  let calendarFilter = "upcoming";
  let robotDraft = {
    name: "Security Unit",
    chassisId: "100kg",
    cpuId: "basic",
    typeId: "security",
    mods: {},
    hiddenFromPlayers: false,
    notes: ""
  };
  let starportAvailability = null;
  const shipSettlementOpts = {
    parsecs: null,
    settleFreight: true,
    settlePassengers: true,
    clearPassengers: true,
    settleLiving: true,
    payPcSalaries: true,
    advanceCalendar: true,
    logToJournal: true
  };
  let combatTargetShipId = "";
  let combatCapSpend = 0;
  let combatVecSpend = 0;
  let combatMissileNuclear = false;
  let combatMissileSmart = false;
  let combatLastDamageLog = "";
  let combatTargetSystemPick = "Weapons";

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

  function getCampaignCrew() {
    return window.WayfarerCharacters ? window.WayfarerCharacters.getCampaignCharacters() : [];
  }

  function getCampaignShips() {
    return window.ShipManager ? window.ShipManager.getSaved() : [];
  }

  function getItemById(id) {
    return window.WayfarerItems ? window.WayfarerItems.getById(id) : null;
  }

  // ---------------------------------------------------------------------------
  // 1. SIDEBAR CAMPAIGN SWITCHER & CAMPAIGN DIALOG
  // ---------------------------------------------------------------------------
  const switcherSelect = document.querySelector("#campaign-switcher-select");
  const switcherMeta = document.querySelector("#sidebar-campaign-meta");
  const topbarCampaignName = document.querySelector("#topbar-campaign-name");
  const campaignDialog = document.querySelector("#campaign-dialog");
  const campaignForm = document.querySelector("#campaign-form");
  const xpDialog = document.querySelector("#xp-dialog");

  function renderCampaignSwitcher() {
    const all = Store.getCampaigns();
    const active = Store.getActiveCampaign();
    const isPlayer = Store.isPlayerView();
    if (switcherSelect) {
      switcherSelect.innerHTML = all.map((c) => (
        `<option value="${escapeHtml(c.id)}" ${c.id === active.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`
      )).join("");
    }
    if (switcherMeta) {
      switcherMeta.textContent = `${active.currentSystem || "Uncharted"} · ${active.inGameDate || "1105-001"}`;
    }
    if (topbarCampaignName) {
      topbarCampaignName.textContent = isPlayer
        ? `${active.name.toUpperCase()} (PLAYER VIEW)`
        : active.name.toUpperCase();
    }
    document.body.dataset.viewMode = Store.getViewMode();
    const gmBtn = document.querySelector("#view-mode-gm");
    const playerBtn = document.querySelector("#view-mode-player");
    if (gmBtn) {
      gmBtn.classList.toggle("active", !isPlayer);
      gmBtn.setAttribute("aria-pressed", String(!isPlayer));
    }
    if (playerBtn) {
      playerBtn.classList.toggle("active", isPlayer);
      playerBtn.setAttribute("aria-pressed", String(isPlayer));
    }
    const gmNavBtn = document.querySelector("#gm-nav-button");
    if (gmNavBtn) gmNavBtn.hidden = isPlayer;
    const sidebarNewBtn = document.querySelector("#sidebar-campaign-new");
    if (sidebarNewBtn) sidebarNewBtn.hidden = isPlayer;
    const exportBtn = document.querySelector("#export-button");
    if (exportBtn) {
      exportBtn.innerHTML = isPlayer
        ? `<span aria-hidden="true">↓</span> Export player pack`
        : `<span aria-hidden="true">↓</span> Export pack`;
    }
    if (isPlayer && gmViewEl && !gmViewEl.hidden) {
      window.WayfarerApp?.showView("active");
    }

    const navActiveCount = document.querySelector("#nav-active-count");
    const navSessionCount = document.querySelector("#nav-session-count");
    const navGmCount = document.querySelector("#nav-gm-count");
    if (navActiveCount) navActiveCount.textContent = String(getCampaignCrew().length);
    if (navSessionCount) navSessionCount.textContent = String(Store.getSessions(active.id).length);
    if (navGmCount) navGmCount.textContent = String(Store.getCalendarEvents(active.id, true).length);
  }

  document.querySelectorAll("[data-set-view-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Store.setViewMode(btn.dataset.setViewMode);
    });
  });

  function openCampaignDialog(campaign = null) {
    if (!campaignDialog || !campaignForm) return;
    const pkgSelect = document.querySelector("#campaign-form-package");
    if (pkgSelect) {
      pkgSelect.innerHTML = Object.entries(Store.CAMPAIGN_SKILL_PACKAGES)
        .map(([key, pkg]) => `<option value="${escapeHtml(key)}">${escapeHtml(pkg.label)}</option>`)
        .join("");
    }
    document.querySelector("#campaign-dialog-title").textContent = campaign ? "Edit campaign" : "New campaign";
    document.querySelector("#campaign-form-id").value = campaign?.id || "";
    document.querySelector("#campaign-form-name").value = campaign?.name || "";
    document.querySelector("#campaign-form-system").value = campaign?.currentSystem || "";
    document.querySelector("#campaign-form-date").value = campaign?.inGameDate || Store.formatCampaignDate(1105, 1, 1);
    document.querySelector("#campaign-form-package").value = campaign?.skillPackage || "";
    document.querySelector("#campaign-form-summary").value = campaign?.summary || "";
    const powerfulPsiEl = document.querySelector("#campaign-form-powerful-psions");
    if (powerfulPsiEl) powerfulPsiEl.checked = Boolean(campaign?.optionalRules?.powerfulPsions);
    const classicCareersEl = document.querySelector("#campaign-form-classic-careers");
    if (classicCareersEl) classicCareersEl.checked = Boolean(campaign?.optionalRules?.classicCareerRolls);
    campaignDialog.showModal();
    document.querySelector("#campaign-form-name").focus();
  }

  if (switcherSelect) {
    switcherSelect.addEventListener("change", () => {
      calendarViewYear = null;
      calendarViewMonth = null;
      calendarSelectedDay = null;
      Store.setActiveCampaign(switcherSelect.value);
    });
  }
  document.querySelector("#sidebar-campaign-new")?.addEventListener("click", () => openCampaignDialog(null));
  document.querySelector("#close-campaign-dialog-button")?.addEventListener("click", () => campaignDialog.close());
  document.querySelector("#cancel-campaign-dialog-button")?.addEventListener("click", () => campaignDialog.close());
  if (campaignForm) {
    campaignForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const id = document.querySelector("#campaign-form-id").value;
      const existing = id ? Store.getCampaigns().find((c) => c.id === id) : null;
      const powerfulPsions = Boolean(document.querySelector("#campaign-form-powerful-psions")?.checked);
      const classicCareerRolls = Boolean(document.querySelector("#campaign-form-classic-careers")?.checked);
      const data = {
        name: document.querySelector("#campaign-form-name").value.trim(),
        currentSystem: document.querySelector("#campaign-form-system").value.trim(),
        inGameDate: document.querySelector("#campaign-form-date").value.trim(),
        skillPackage: document.querySelector("#campaign-form-package").value,
        summary: document.querySelector("#campaign-form-summary").value.trim(),
        optionalRules: { ...(existing?.optionalRules || {}), powerfulPsions, classicCareerRolls }
      };
      if (id) Store.updateCampaign(id, data);
      else Store.addCampaign(data);
      campaignDialog.close();
      renderAllCampaignViews();
    });
  }

  // ---------------------------------------------------------------------------
  // 2. GLOBAL ROLL FEED DRAWER
  // ---------------------------------------------------------------------------
  const rollDrawer = document.querySelector("#roll-feed-drawer");
  const rollToggleBtn = document.querySelector("#roll-feed-toggle-button");
  const rollBadge = document.querySelector("#roll-feed-badge");
  const rollList = document.querySelector("#roll-feed-list");
  const rollFilterSelect = document.querySelector("#roll-feed-filter");

  function toggleRollDrawer(forceOpen) {
    if (!rollDrawer) return;
    const nextOpen = typeof forceOpen === "boolean" ? forceOpen : rollDrawer.hidden;
    rollDrawer.hidden = !nextOpen;
    rollToggleBtn?.setAttribute("aria-expanded", String(nextOpen));
    if (nextOpen) renderRollFeed();
  }

  function renderRollFeed() {
    const campaign = Store.getActiveCampaign();
    const filter = rollFilterSelect?.value || "";
    const allRolls = Store.getRollsForCampaign(campaign.id);
    if (rollBadge) rollBadge.textContent = String(allRolls.length);
    if (!rollList) return;
    const filtered = filter ? allRolls.filter((r) => r.source === filter) : allRolls;
    if (!filtered.length) {
      rollList.innerHTML = `<p class="jump-ops-hint">No rolls logged in ${escapeHtml(campaign.name)} yet. Throw dice above or roll a skill, career event, jump, or combat check.</p>`;
      return;
    }
    rollList.innerHTML = filtered.slice(0, 80).map((roll) => {
      const time = new Date(roll.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const outcomeClass = /fail|misjump|destroyed|critical/i.test(roll.outcome)
        ? "is-fail"
        : /success|ready|engaged/i.test(roll.outcome)
          ? "is-ok"
          : "";
      return `<article class="roll-feed-item">
        <div class="roll-feed-item-top">
          <strong>${escapeHtml(roll.actorName)}</strong>
          <span class="roll-feed-meta">${escapeHtml(roll.source.toUpperCase())} · ${escapeHtml(time)}</span>
        </div>
        <p class="roll-feed-summary">${escapeHtml(roll.summary || `${roll.formula} = ${roll.total}`)}</p>
        <div class="roll-feed-item-bottom">
          <span class="roll-feed-formula">${escapeHtml(roll.formula)}${roll.dice?.length ? ` [${roll.dice.join(", ")}]` : ""}${roll.modifier ? ` ${roll.modifier >= 0 ? "+" : ""}${roll.modifier}` : ""}</span>
          <strong class="roll-feed-total ${outcomeClass}">${escapeHtml(String(roll.total))}</strong>
          <button class="text-button" type="button" data-log-roll="${escapeHtml(roll.id)}">Log to journal</button>
        </div>
      </article>`;
    }).join("");
  }

  rollToggleBtn?.addEventListener("click", () => toggleRollDrawer());
  document.querySelector("#close-roll-feed-button")?.addEventListener("click", () => toggleRollDrawer(false));
  rollDrawer?.querySelector("[data-close-roll-feed]")?.addEventListener("click", () => toggleRollDrawer(false));
  rollFilterSelect?.addEventListener("change", renderRollFeed);
  document.querySelector("#clear-roll-feed-button")?.addEventListener("click", () => {
    Store.clearRollsForCampaign(Store.getActiveCampaign().id);
    renderRollFeed();
  });
  rollDrawer?.addEventListener("click", (event) => {
    const quickBtn = event.target.closest("[data-quick-roll]");
    if (quickBtn) {
      const kind = quickBtn.dataset.quickRoll;
      const actor = document.querySelector("#quick-roll-actor")?.value.trim() || "Table";
      const dm = Number(document.querySelector("#quick-roll-dm")?.value || 0);
      if (kind === "D66") {
        const { dice } = rollD6(2);
        const total = Number(`${dice[0]}${dice[1]}`);
        Store.publishRoll({ actorName: actor, source: "quick", formula: "D66", dice, modifier: 0, total, outcome: `D66 ${total}`, summary: `D66 roll = ${total}` });
      } else {
        const count = kind === "1D6" ? 1 : 2;
        const { dice, total: raw } = rollD6(count);
        const total = raw + dm;
        Store.publishRoll({
          actorName: actor,
          source: "quick",
          formula: `${count}D6`,
          dice,
          modifier: dm,
          total,
          outcome: `Total ${total}`,
          summary: `${count}D6 (${dice.join("+")})${dm ? ` ${dm >= 0 ? "+" : ""}${dm}` : ""} = ${total}`
        });
      }
      return;
    }
    const logBtn = event.target.closest("[data-log-roll]");
    if (logBtn) {
      const roll = Store.getRollsForCampaign().find((r) => r.id === logBtn.dataset.logRoll);
      if (roll) {
        Store.appendRollToLatestJournal(roll);
        logBtn.textContent = "Logged";
        logBtn.disabled = true;
        renderCampaignView();
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 3. ACTIVE MISSION DESK (#active-view) + XP DIALOG
  // ---------------------------------------------------------------------------
  const activeViewEl = document.querySelector("#active-view");

  function resolveUnitRuntime(unit, crewList, robotList, campaign) {
    const isChar = unit.sourceType === "character" || (!unit.sourceType && unit.sourceId && crewList.some((c) => c.id === unit.sourceId));
    const isBot = unit.sourceType === "robot" || (!unit.sourceType && unit.sourceId && robotList.some((r) => r.id === unit.sourceId));
    const char = isChar ? crewList.find((c) => c.id === unit.sourceId) : null;
    if (char) {
      const loadout = Store.getCharacterCombatLoadout(char, getItemById);
      const d = loadout.derived;
      const validWeaponIds = new Set(loadout.weapons.map((w) => w.id));
      const selectedWeaponId = unit.selectedWeaponId && validWeaponIds.has(unit.selectedWeaponId)
        ? unit.selectedWeaponId
        : (loadout.weapons[0]?.id || "");
      const hasEnergyShield = d.hasEnergyShield;
      return {
        ...unit,
        sourceType: "character",
        sourceId: char.id,
        name: char.name,
        kind: char.career || "Crew",
        stamina: d.stamina,
        maxStamina: d.maxStamina,
        hp: d.lifeblood,
        maxHp: d.maxLifeblood,
        armor: d.totalArmor,
        wornArmorName: d.wornArmorName,
        hasEnergyShield,
        energyShieldReady: hasEnergyShield ? (unit.hasEnergyShield ? unit.energyShieldReady !== false : true) : false,
        hasMeleeShield: d.hasMeleeShield,
        wearingPoweredArmor: d.wearingPoweredArmor,
        hasHoloCamo: false,
        hitModAgainst: d.hasMeleeShield ? -1 : 0,
        weapons: loadout.weapons,
        selectedWeaponId,
        loadout,
        initiativeBonus: loadout.initiativeBonus,
        initiativeAdvantage: loadout.initiativeAdvantage,
        hiddenFromPlayers: Boolean(char.hiddenFromPlayers)
      };
    }
    const bot = isBot ? robotList.find((r) => r.id === unit.sourceId) : null;
    if (bot) {
      const loadout = Store.getRobotCombatLoadout(bot);
      const validWeaponIds = new Set(loadout.weapons.map((w) => w.id));
      const selectedWeaponId = unit.selectedWeaponId && validWeaponIds.has(unit.selectedWeaponId)
        ? unit.selectedWeaponId
        : (loadout.weapons[0]?.id || "");
      return {
        ...unit,
        sourceType: "robot",
        sourceId: bot.id,
        name: bot.name,
        kind: loadout.calc.type.label,
        stamina: loadout.stamina,
        maxStamina: loadout.staminaMax,
        hp: loadout.lifeblood,
        maxHp: loadout.lifebloodMax,
        armor: loadout.armor,
        hasEnergyShield: false,
        energyShieldReady: false,
        hasMeleeShield: false,
        wearingPoweredArmor: false,
        hasHoloCamo: loadout.hasHoloCamo,
        hasSelfRepair: loadout.hasSelfRepair,
        hitModAgainst: loadout.hitModAgainst,
        weapons: loadout.weapons,
        selectedWeaponId,
        loadout,
        initiativeBonus: loadout.initiativeBonus,
        initiativeAdvantage: false,
        hiddenFromPlayers: Boolean(bot.hiddenFromPlayers)
      };
    }
    const threatDamage = unit.weaponDamage || "2D";
    const threatDm = Number(unit.weaponAttackDm || 0);
    const threatWeapon = {
      id: "custom-threat-weapon",
      name: unit.weaponName || "Weapon",
      group: "Projectile Weapons",
      equipped: true,
      skill: "Combat",
      attackDm: threatDm,
      damage: threatDamage,
      range: "10/50",
      maxAmmo: null,
      aspectsText: "",
      aspects: Store.parseWeaponAspects(""),
      isMelee: /melee|claw|blade|bite/i.test(unit.weaponName || "")
    };
    return {
      ...unit,
      sourceType: "custom",
      weapons: [threatWeapon],
      selectedWeaponId: threatWeapon.id,
      initiativeBonus: threatDm,
      initiativeAdvantage: false
    };
  }

  function pushEncounterLog(enc, message) {
    enc.combatLog = [`R${enc.round || 1}: ${message}`, ...(enc.combatLog || [])].slice(0, 40);
  }

  function syncUnitVitalsBack(campaignId, enc, unitId, nextStamina, nextHp) {
    const crew = getCampaignCrew();
    const bots = Store.getRobots(campaignId, true);
    const raw = enc.combatants.find((u) => u.id === unitId);
    if (!raw) return;
    const resolved = resolveUnitRuntime(raw, crew, bots);
    const boundedSta = Math.min(resolved.maxStamina, Math.max(0, Math.round(nextStamina)));
    const boundedHp = Math.min(resolved.maxHp, Math.max(0, Math.round(nextHp)));
    enc.combatants = enc.combatants.map((u) => u.id === unitId ? { ...u, stamina: boundedSta, hp: boundedHp } : u);
    Store.saveEncounter(campaignId, enc);
    if (resolved.sourceType === "character" && resolved.sourceId) {
      const char = crew.find((c) => c.id === resolved.sourceId);
      if (char) {
        window.WayfarerCharacters?.updateCharacter(char.id, {
          playState: { ...(char.playState || {}), staminaCurrent: boundedSta, lifebloodCurrent: boundedHp }
        });
      }
    } else if (resolved.sourceType === "robot" && resolved.sourceId) {
      const bot = bots.find((r) => r.id === resolved.sourceId);
      if (bot) {
        Store.saveRobot({ ...bot, staminaCurrent: boundedSta, lifebloodCurrent: boundedHp });
      }
    }
  }

  function renderActiveView() {
    if (!activeViewEl) return;
    const campaign = Store.getActiveCampaign();
    const crew = getCampaignCrew();
    const ships = getCampaignShips();
    const activeShip = ships.find((s) => s.id === campaign.activeShipId) || ships[0] || null;
    const beats = Store.getBeats(campaign.id);
    const encounter = Store.getEncounter(campaign.id);
    const allBots = Store.getRobots(campaign.id, true);
    const robots = Store.getRobots(campaign.id);
    const encSourceIds = new Set(encounter.combatants.map((u) => u.sourceId).filter(Boolean));

    const crewCardsHtml = crew.length
      ? crew.map((c) => {
          const loadout = Store.getCharacterCombatLoadout(c, getItemById);
          const derived = loadout.derived;
          const xpTotal = Number(c.xp?.total || 0);
          const xpSpent = Number(c.xp?.spent || 0);
          const xpAvail = Math.max(0, xpTotal - xpSpent);
          const contactCount = (c.contacts || []).length;
          const enemyCount = (c.enemies || []).length;
          const hasPsi = Boolean(c.psionics?.trained || Number(c.psionics?.psi) > 0 || (c.traits || []).includes("Latent Psion"));
          const psiStr = hasPsi
            ? `<span>PSI <strong>${Number(c.psionics?.psiCurrent ?? c.psionics?.psi ?? 1)}/${Number(c.psionics?.psi || 1)}</strong></span>`
            : "";
          const connStr = (contactCount || enemyCount)
            ? `<span>${contactCount}c / ${enemyCount}e</span>`
            : "";
          const cyberWarn = derived.effects.cyberDissociation
            ? `CP ${derived.effects.cyberPoints} (Dissociation DM-2 social)`
            : `CP ${derived.effects.cyberPoints} / 6`;
          const tier = Store.LIVING_EXPENSE_TIERS[derived.livingTier] || Store.LIVING_EXPENSE_TIERS.shipboard;
          const staPct = Math.round((derived.stamina / derived.maxStamina) * 100);
          const lbPct = Math.round((derived.lifeblood / derived.maxLifeblood) * 100);
          const topSkills = [...Store.parseSkillMap(c).values()]
            .filter((s) => s.level > 0)
            .sort((a, b) => b.level - a.level)
            .slice(0, 6);

          return `<article class="active-crew-card" data-active-char="${escapeHtml(c.id)}">
            <div class="active-crew-head">
              <div>
                <p class="card-label">${escapeHtml((c.career || "FREE TRADER").toUpperCase())}</p>
                <h3>${escapeHtml(c.name)}</h3>
              </div>
              <div class="active-crew-head-actions">
                <button class="text-button" type="button" data-open-xp="${escapeHtml(c.id)}">XP: ${xpAvail} avail</button>
                <button class="text-button" type="button" data-edit-char-sheet="${escapeHtml(c.id)}">Full sheet ↗</button>
              </div>
            </div>

            <div class="active-bars">
              <div class="vital-control">
                <div class="vital-label-row">
                  <span>Stamina</span>
                  <strong>${derived.stamina} / ${derived.maxStamina}</strong>
                </div>
                <div class="vital-meter"><span class="vital-fill-stamina" style="width:${staPct}%"></span></div>
                <div class="vital-steppers">
                  <button class="button button-quiet vital-btn" type="button" data-delta-sta="${escapeHtml(c.id)}" data-delta="-1">-1</button>
                  <button class="button button-quiet vital-btn" type="button" data-delta-sta="${escapeHtml(c.id)}" data-delta="1">+1</button>
                  <button class="button button-quiet vital-btn" type="button" data-rest-breather="${escapeHtml(c.id)}" title="10 min breather restores Stamina">Breather</button>
                </div>
              </div>

              <div class="vital-control">
                <div class="vital-label-row">
                  <span>Lifeblood</span>
                  <strong class="${derived.lifeblood <= 0 ? "is-danger" : ""}">${derived.lifeblood} / ${derived.maxLifeblood}</strong>
                </div>
                <div class="vital-meter"><span class="vital-fill-lifeblood" style="width:${lbPct}%"></span></div>
                <div class="vital-steppers">
                  <button class="button button-quiet vital-btn" type="button" data-delta-lb="${escapeHtml(c.id)}" data-delta="-1">-1</button>
                  <button class="button button-quiet vital-btn" type="button" data-delta-lb="${escapeHtml(c.id)}" data-delta="1">+1</button>
                  <button class="button button-quiet vital-btn" type="button" data-rest-full="${escapeHtml(c.id)}" title="8h rest clears Fatigue and heals Stamina + END/day Lifeblood + PSI">8h Rest</button>
                  ${derived.lifeblood <= 0 ? `<button class="button button-danger-quiet vital-btn" type="button" data-open-cheating-death="${escapeHtml(c.id)}">Cheating Death!</button>` : ""}
                </div>
              </div>
            </div>

            <div class="active-crew-telemetry">
              <span>AR <strong>${derived.totalArmor}</strong>${derived.wornArmorName ? ` (${escapeHtml(derived.wornArmorName)}${derived.effects.cyberArmor ? ` +${derived.effects.cyberArmor} cyber` : ""})` : (derived.effects.cyberArmor ? ` (Cyber +${derived.effects.cyberArmor})` : "")}</span>
              <span>STR ${derived.effective.str} · DEX ${derived.effective.dex} · END ${derived.effective.end}</span>
              ${psiStr}
              ${connStr}
              <span>${escapeHtml(cyberWarn)}</span>
            </div>

            ${derived.statusTags.length ? `<p class="active-status-warning">${derived.statusTags.map(escapeHtml).join(" · ")}</p>` : ""}

            ${(() => {
              const inv = c.inventory || [];
              const armorEntries = inv.map((entry, idx) => ({ entry, idx, item: getItemById(entry.itemId) }))
                .filter(({ entry, item }) => (item?.category || entry.category) === "Armor");
              const suitEntries = armorEntries.filter(({ entry, item }) => !/energy shield/i.test(item?.name || entry.name || ""));
              const energyShieldEntry = armorEntries.find(({ entry, item }) => /energy shield/i.test(item?.name || entry.name || ""));
              const currentSuitIdx = suitEntries.find(({ entry }) => entry.worn)?.idx ?? "";
              const weaponEntries = inv.map((entry, idx) => ({ entry, idx, item: getItemById(entry.itemId) }))
                .filter(({ entry, item }) => (item?.category || entry.category) === "Weapons" && !(item?.group === "Small Arm Accessories" && !item?.damage));
              const inEncounter = encSourceIds.has(c.id);
              return `<div class="active-loadout-box">
                <div class="active-loadout-row">
                  <span class="active-loadout-label">Loadout &amp; Sync</span>
                  <button class="text-button" type="button" data-enc-add-one="${escapeHtml(c.id)}" ${inEncounter ? "disabled" : ""}>${inEncounter ? "Synced in combat" : "+ Add to combat"}</button>
                </div>
                ${(suitEntries.length || energyShieldEntry) ? `<div class="active-loadout-controls">
                  ${suitEntries.length ? `<label class="active-loadout-select">
                    <span>Armor</span>
                    <select data-crew-equip-armor="${escapeHtml(c.id)}">
                      <option value="">Unarmored${derived.effects.cyberArmor ? ` (Cyber AR ${derived.effects.cyberArmor})` : ""}</option>
                      ${suitEntries.map(({ entry, idx, item }) => {
                        const nm = item?.name || entry.name;
                        const pr = item?.protection || entry.protection || "0";
                        return `<option value="${idx}" ${idx === currentSuitIdx ? "selected" : ""}>${escapeHtml(nm)} (AR ${escapeHtml(String(pr))})</option>`;
                      }).join("")}
                    </select>
                  </label>` : ""}
                  ${energyShieldEntry ? `<label class="active-fatigue-toggle">
                    <input type="checkbox" data-crew-toggle-shield="${escapeHtml(c.id)}" data-inv-idx="${energyShieldEntry.idx}" ${energyShieldEntry.entry.worn ? "checked" : ""}>
                    <span>Energy shield</span>
                  </label>` : ""}
                </div>` : ""}
                ${weaponEntries.length ? `<div class="active-weapon-chips">
                  ${weaponEntries.map(({ entry, idx, item }) => {
                    const nm = item?.name || entry.name;
                    const dmg = item?.damage ? ` ${item.damage}` : "";
                    return `<button class="weapon-chip ${entry.worn ? "is-equipped" : ""}" type="button" data-crew-toggle-weapon="${escapeHtml(c.id)}" data-inv-idx="${idx}" title="Click to toggle Equipped status">${entry.worn ? "⚔ " : ""}${escapeHtml(nm)}${escapeHtml(dmg)}</button>`;
                  }).join("")}
                </div>` : `<span class="jump-ops-hint">No inventory weapons — add gear in character sheet (Unarmed ready).</span>`}
              </div>`;
            })()}

            <div class="active-finances-row">
              <div class="active-credits-box">
                <span>Credits: <strong>Cr ${derived.credits.toLocaleString()}</strong></span>
                <div class="active-credit-btns">
                  <button class="text-button" type="button" data-delta-cr="${escapeHtml(c.id)}" data-delta="-100">-100</button>
                  <button class="text-button" type="button" data-delta-cr="${escapeHtml(c.id)}" data-delta="100">+100</button>
                  <button class="text-button" type="button" data-delta-cr="${escapeHtml(c.id)}" data-delta="1000">+1k</button>
                </div>
              </div>
              ${derived.medicalDebt > 0 ? `<div class="active-debt-box">
                <span>Medical Debt: <strong>Cr ${derived.medicalDebt.toLocaleString()}</strong></span>
                <div class="active-credit-btns">
                  <button class="text-button" type="button" data-pay-debt="${escapeHtml(c.id)}" data-amount="1000" title="Pay up to Cr 1,000 toward debt using Credits">Pay 1k</button>
                  <button class="text-button" type="button" data-pay-debt="${escapeHtml(c.id)}" data-amount="all" title="Pay as much debt as possible from Credits">Pay all</button>
                  <button class="text-button" type="button" data-delta-debt="${escapeHtml(c.id)}" data-delta="1000">+1k</button>
                </div>
              </div>` : ""}
              <label class="active-living-select">
                <span>Cost of living</span>
                <select data-living-tier="${escapeHtml(c.id)}">
                  ${Object.values(Store.LIVING_EXPENSE_TIERS).map((t) => (
                    `<option value="${escapeHtml(t.id)}" ${t.id === derived.livingTier ? "selected" : ""}>${escapeHtml(t.id.charAt(0).toUpperCase() + t.id.slice(1))} (Cr ${t.monthlyCr.toLocaleString()}/mo)</option>`
                  )).join("")}
                </select>
              </label>
              ${tier.monthlyCr > 0 ? `<button class="button button-quiet vital-btn" type="button" data-pay-living="${escapeHtml(c.id)}">Pay Cr ${tier.monthlyCr.toLocaleString()}</button>` : ""}
              <label class="active-fatigue-toggle">
                <input type="checkbox" data-toggle-fatigue="${escapeHtml(c.id)}" ${c.playState?.fatigued ? "checked" : ""}>
                <span>Fatigued (DM-2)</span>
              </label>
            </div>

            <div class="active-quick-skills">
              ${topSkills.length ? topSkills.map((sk) => (
                `<button class="button button-quiet active-skill-btn" type="button" data-quick-skill="${escapeHtml(sk.name)}" data-char-id="${escapeHtml(c.id)}">${escapeHtml(sk.name)} ${sk.level}</button>`
              )).join("") : `<span class="jump-ops-hint">No level 1+ skills yet</span>`}
            </div>
          </article>`;
        }).join("")
      : `<div class="empty-state">
          <div class="empty-orbit" aria-hidden="true"><span>⌖</span></div>
          <p class="eyebrow">ACTIVE MISSION DESK</p>
          <h3>No crew in ${escapeHtml(campaign.name)} yet.</h3>
          <p>Create characters in the Characters tab or import a campaign pack JSON to run active play from this desk.</p>
          <button class="button button-primary" type="button" data-go-view="characters">Go to Characters</button>
        </div>`;

    let shipStripHtml = `<p class="jump-ops-hint">No saved starship linked to this campaign yet. Design one in Ships to track crew berths, hold, and upkeep.</p>`;
    if (activeShip && window.ShipManager) {
      const calc = window.ShipManager.calculateDesign(activeShip.design);
      const cargoUsed = (activeShip.cargoManifest || []).filter((i) => i.status !== "sold").reduce((s, i) => s + (Number(i.tons) || 0), 0);
      const fuelHave = Number(activeShip.fuelTons?.refined || 0) + Number(activeShip.fuelTons?.unrefined || 0);
      shipStripHtml = `<div class="active-ship-bar">
        <div class="active-ship-select-group">
          <label class="field">
            <span>Active ship</span>
            <select id="active-desk-ship-select">
              ${ships.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === activeShip.id ? "selected" : ""}>${escapeHtml(s.name)} (${s.design.tonnage}t)</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="active-ship-metrics">
          <span>Treasury <strong>Cr ${Number(activeShip.treasuryCredits || 0).toLocaleString()}</strong></span>
          <span>Fuel <strong>${fuelHave.toFixed(1)} / ${calc.fuelTonnage.toFixed(1)}t</strong></span>
          <span>Hold <strong>${cargoUsed.toFixed(1)} / ${Math.max(0, calc.cargoTonnage).toFixed(1)}t</strong></span>
          <span>Crew <strong>${(activeShip.crewAssignments || []).length}</strong></span>
        </div>
        <div class="active-header-actions">
          <button class="button button-quiet" type="button" data-open-ship-console="${escapeHtml(activeShip.id)}" data-open-ship-tab="upkeep">Settle Month (+30d)</button>
          <button class="button button-quiet" type="button" data-open-ship-console="${escapeHtml(activeShip.id)}" data-open-ship-tab="crew">Ship Ops Console</button>
        </div>
      </div>`;
    }

    const isPlayer = Store.isPlayerView();
    const visibleBeats = beats;
    const beatsHtml = visibleBeats.length
      ? visibleBeats.map((b) => `<div class="beat-row ${!isPlayer && b.hiddenFromPlayers ? "is-gm-hidden-card" : ""}" data-beat-id="${escapeHtml(b.id)}">
          <select class="beat-status-select" data-beat-status="${escapeHtml(b.id)}" aria-label="Beat status">
            <option value="planned" ${b.status === "planned" ? "selected" : ""}>Planned</option>
            <option value="active" ${b.status === "active" ? "selected" : ""}>Active</option>
            <option value="done" ${b.status === "done" ? "selected" : ""}>Done</option>
          </select>
          <span class="beat-title ${b.status === "done" ? "is-done" : ""}">${escapeHtml(b.title)}${!isPlayer && b.hiddenFromPlayers ? ` <span class="gm-hidden-label">· GM ONLY</span>` : ""}</span>
          ${!isPlayer ? `<button class="text-button" type="button" data-toggle-beat-hidden="${escapeHtml(b.id)}">${b.hiddenFromPlayers ? "Show" : "Hide"}</button>` : ""}
          <button class="text-button" type="button" data-delete-beat="${escapeHtml(b.id)}" aria-label="Delete beat">×</button>
        </div>`).join("")
      : `<p class="jump-ops-hint">No mission beats queued. Add objectives, scenes, or patrol leads below.</p>`;

    const resolvedCombatants = encounter.combatants
      .map((u) => resolveUnitRuntime(u, crew, allBots, campaign))
      .filter((u) => !isPlayer || !u.hiddenFromPlayers);

    const encounterHtml = resolvedCombatants.length
      ? resolvedCombatants.map((unit) => {
          const activeWeapon = unit.weapons.find((w) => w.id === unit.selectedWeaponId) || unit.weapons[0];
          const maxAmmo = activeWeapon?.maxAmmo ?? null;
          const ammoRemaining = maxAmmo !== null
            ? (Number.isFinite(Number(unit.ammoByWeapon?.[activeWeapon.id])) ? Number(unit.ammoByWeapon[activeWeapon.id]) : maxAmmo)
            : null;
          const modes = activeWeapon?.isMelee
            ? [{ id: "eff", label: "Melee (8+)" }]
            : [
                { id: "eff", label: "Effective (8+)" },
                { id: "aim_eff", label: `Aimed (8+, DM+${unit.loadout?.hasLaserSight ? 2 : 1})` },
                ...(unit.loadout?.hasScope ? [{ id: "aim_max", label: `Aimed Max (8+, Scope · DM+${unit.loadout?.hasLaserSight ? 2 : 1})` }] : []),
                { id: "max", label: "Max Range (10+)" },
                ...(activeWeapon?.aspects?.doubleTap ? [{ id: "double_tap", label: "Double Tap (+1D, DM-2)" }] : []),
                ...(activeWeapon?.aspects?.auto ? [{ id: "auto_burst", label: `Burst (+${activeWeapon.aspects.auto} DM, ${activeWeapon.aspects.auto} rds)` }] : [])
              ];
          const selectedMode = modes.some((m) => m.id === unit.selectedMode) ? unit.selectedMode : modes[0].id;
          const targetCandidates = resolvedCombatants.filter((other) => other.id !== unit.id);
          const selectedTargetId = unit.selectedTargetId && targetCandidates.some((t) => t.id === unit.selectedTargetId)
            ? unit.selectedTargetId
            : "";
          const downState = unit.hp <= 0 ? "INCAPACITATED" : (unit.stamina <= 0 ? "WINDED" : "");
          return `<div class="encounter-unit-card ${!isPlayer && unit.hiddenFromPlayers ? "is-gm-hidden-card" : ""} ${unit.hp <= 0 ? "is-down" : ""}">
            <div class="encounter-unit-top">
              <div class="encounter-unit-identity">
                <span class="encounter-init-badge" title="Initiative">${unit.initiative !== null && unit.initiative !== undefined ? `Init ${unit.initiative}` : "Init —"}</span>
                <label class="encounter-acted">
                  <input type="checkbox" data-enc-acted="${escapeHtml(unit.id)}" ${unit.acted ? "checked" : ""}>
                  <strong>${escapeHtml(unit.name)}</strong>
                  <small>${escapeHtml(unit.kind || "Combatant")}${unit.sourceType === "character" ? " · Synced" : ""}${!isPlayer && unit.hiddenFromPlayers ? " · GM ONLY" : ""}</small>
                </label>
              </div>
              <div class="encounter-unit-actions">
                ${!isPlayer ? `<button class="text-button" type="button" data-toggle-enc-hidden="${escapeHtml(unit.id)}">${unit.hiddenFromPlayers ? "Show" : "Hide"}</button>` : ""}
                <button class="text-button" type="button" data-enc-remove="${escapeHtml(unit.id)}" aria-label="Remove combatant">×</button>
              </div>
            </div>

            <div class="encounter-badges">
              <span class="enc-badge">AR ${unit.armor}</span>
              ${unit.hasEnergyShield ? `<button class="enc-badge enc-badge-btn ${unit.energyShieldReady ? "is-ready" : "is-depleted"}" type="button" data-enc-toggle-shield="${escapeHtml(unit.id)}" title="Click to toggle Energy Shield ready/depleted">${unit.energyShieldReady ? "⚡ Shield Ready" : "⚡ Shield Depleted (4-6)"}</button>` : ""}
              ${unit.hasMeleeShield ? `<span class="enc-badge">Melee Shield (-1 hit)</span>` : ""}
              ${unit.wearingPoweredArmor ? `<span class="enc-badge">Powered (+4 melee)</span>` : ""}
              ${unit.hasHoloCamo ? `<span class="enc-badge">Holo-Camo (-2 hit)</span>` : ""}
              ${unit.conditions?.stunned ? `<button class="enc-badge enc-badge-btn is-warn" type="button" data-enc-clear-cond="${escapeHtml(unit.id)}" data-cond="stunned" title="Click to clear Stunned">Stunned ×</button>` : ""}
              ${unit.conditions?.burning ? `<button class="enc-badge enc-badge-btn is-warn" type="button" data-enc-clear-cond="${escapeHtml(unit.id)}" data-cond="burning" title="Click to extinguish Fire">Burning ×</button>` : ""}
              ${downState ? `<span class="enc-badge is-danger">${downState}</span>` : ""}
            </div>

            <div class="encounter-vitals-pair">
              <div class="encounter-hp">
                <small>STA</small>
                <button class="text-button" type="button" data-enc-sta="${escapeHtml(unit.id)}" data-delta="-1">-1</button>
                <span>${unit.stamina}/${unit.maxStamina}</span>
                <button class="text-button" type="button" data-enc-sta="${escapeHtml(unit.id)}" data-delta="1">+1</button>
              </div>
              <div class="encounter-hp">
                <small>LB</small>
                <button class="text-button" type="button" data-enc-dmg="${escapeHtml(unit.id)}" data-delta="-1">-1</button>
                <span>${unit.hp}/${unit.maxHp}</span>
                <button class="text-button" type="button" data-enc-dmg="${escapeHtml(unit.id)}" data-delta="1">+1</button>
              </div>
            </div>

            <div class="encounter-unit-controls">
              <select class="encounter-select" data-enc-weapon="${escapeHtml(unit.id)}" aria-label="Weapon for ${escapeHtml(unit.name)}">
                ${unit.weapons.map((w) => {
                  const tag = unit.sourceType === "character" && w.equipped ? "★ " : "";
                  const dmTxt = w.attackDm >= 0 ? `+${w.attackDm}` : `${w.attackDm}`;
                  return `<option value="${escapeHtml(w.id)}" ${w.id === activeWeapon?.id ? "selected" : ""}>${tag}${escapeHtml(w.name)} (${escapeHtml(w.damage)} · DM${dmTxt})</option>`;
                }).join("")}
              </select>
              <select class="encounter-select" data-enc-mode="${escapeHtml(unit.id)}" aria-label="Range or fire mode">
                ${modes.map((m) => `<option value="${escapeHtml(m.id)}" ${m.id === selectedMode ? "selected" : ""}>${escapeHtml(m.label)}</option>`).join("")}
              </select>
              <select class="encounter-select" data-enc-target="${escapeHtml(unit.id)}" aria-label="Target">
                <option value="">Open roll (no target)</option>
                ${targetCandidates.map((t) => `<option value="${escapeHtml(t.id)}" ${t.id === selectedTargetId ? "selected" : ""}>→ ${escapeHtml(t.name)} (AR ${t.armor}${t.energyShieldReady ? " ⚡" : ""})</option>`).join("")}
              </select>
              <div class="encounter-attack-btns">
                ${maxAmmo !== null ? `<span class="enc-ammo-pill" title="Magazine remaining">${ammoRemaining}/${maxAmmo}</span>` : ""}
                ${maxAmmo !== null && ammoRemaining < maxAmmo ? `<button class="button button-quiet vital-btn" type="button" data-enc-reload="${escapeHtml(unit.id)}">Reload</button>` : ""}
                <button class="button button-primary vital-btn" type="button" data-enc-attack="${escapeHtml(unit.id)}" ${unit.hp <= 0 ? "disabled" : ""}>Attack</button>
              </div>
            </div>
          </div>`;
        }).join("")
      : `<p class="jump-ops-hint">No active personal encounter. Add synced crew, saved bots, or custom threats.</p>`;

    const encounterLogHtml = (encounter.combatLog || []).length
      ? `<div class="encounter-log">
          ${encounter.combatLog.slice(0, 8).map((line) => `<div class="encounter-log-line">${escapeHtml(line)}</div>`).join("")}
        </div>`
      : "";

    activeViewEl.innerHTML = `
      <section class="page-heading" aria-labelledby="active-title">
        <div>
          <p class="eyebrow">${escapeHtml(campaign.currentSystem || "FRONTIER")} · ${escapeHtml(campaign.inGameDate || "1105-001")}${isPlayer ? " · PLAYER VIEW" : ""}</p>
          <h1 id="active-title">Active desk<span class="heading-period">.</span></h1>
          <p class="page-description">Live Stamina, Lifeblood, equipped loadout sync, cost of living, and personal combat tracking for ${escapeHtml(campaign.name)}.</p>
        </div>
        <div class="active-header-actions">
          <button class="button button-quiet" type="button" data-go-view="campaign">Campaign &amp; log</button>
          <button class="button button-primary" type="button" id="active-open-roll-feed">Open roll feed</button>
        </div>
      </section>

      <section class="active-ship-strip">${shipStripHtml}</section>

      <section class="roster-section">
        <div class="section-heading">
          <div><p class="eyebrow">ACTIVE CREW</p><h2>Party vitals, loadouts &amp; play controls</h2></div>
        </div>
        <div class="active-crew-grid">${crewCardsHtml}</div>
      </section>

      <section class="roster-section active-ops-columns">
        <article class="active-ops-panel">
          <div class="section-heading">
            <div><p class="eyebrow">MISSION BEATS</p><h2>Scene checklist</h2></div>
          </div>
          <div class="beat-list">${beatsHtml}</div>
          <form class="inline-add-form" id="add-beat-form">
            <input id="new-beat-title" maxlength="100" placeholder="Add beat or objective..." required>
            ${!isPlayer ? `<label class="inline-check"><input type="checkbox" id="new-beat-hidden"><span>GM only</span></label>` : ""}
            <button class="button button-quiet" type="submit">Add beat</button>
          </form>

          <div class="quick-journal-box">
            <p class="eyebrow">QUICK LOG SNIPPET</p>
            <form class="inline-add-form" id="quick-journal-form">
              <input id="quick-journal-input" maxlength="300" placeholder="Append note to latest session..." required>
              <button class="button button-quiet" type="submit">Log</button>
            </form>
          </div>
        </article>

        <article class="active-ops-panel">
          <div class="section-heading">
            <div><p class="eyebrow">PERSONAL COMBAT · INVENTORY SYNCED</p><h2>Encounter round ${encounter.round || 1}</h2></div>
            <div class="encounter-toolbar-btns">
              <button class="button button-quiet" type="button" id="enc-roll-initiative" ${resolvedCombatants.length ? "" : "disabled"}>Roll Initiative</button>
              <button class="button button-quiet" type="button" id="enc-next-round">Next round</button>
            </div>
          </div>
          <div class="encounter-list">${encounterHtml}</div>
          <div class="encounter-add-controls">
            <button class="button button-quiet" type="button" id="enc-add-crew">Add / Sync campaign crew</button>
            ${robots.length ? `<button class="button button-quiet" type="button" id="enc-add-robots">Add saved bots (${robots.length})</button>` : ""}
          </div>
          <form class="inline-add-form encounter-threat-form" id="add-threat-form">
            <input class="enc-threat-name" id="new-threat-name" maxlength="60" placeholder="Hostile (e.g. Raider)" required>
            <label class="enc-mini-field"><span>STA</span><input id="new-threat-sta" type="number" min="0" max="500" value="7"></label>
            <label class="enc-mini-field"><span>LB</span><input id="new-threat-hp" type="number" min="1" max="500" value="14"></label>
            <label class="enc-mini-field"><span>AR</span><input id="new-threat-armor" type="number" min="0" max="30" value="2"></label>
            <input class="enc-threat-weapon" id="new-threat-weapon" maxlength="40" value="Autopistol" placeholder="Weapon" aria-label="Weapon name">
            <input class="enc-threat-dmg" id="new-threat-dmg" maxlength="16" value="2D" placeholder="2D" aria-label="Damage formula">
            <label class="enc-mini-field"><span>Atk</span><input id="new-threat-dm" type="number" min="-6" max="12" value="1"></label>
            ${!isPlayer ? `<label class="inline-check"><input type="checkbox" id="new-threat-hidden"><span>Hide</span></label>` : ""}
            <button class="button button-quiet" type="submit">Add threat</button>
          </form>
          ${encounterLogHtml}
        </article>
      </section>

      <section class="roster-section phaseb-active-stack">
        ${window.WayfarerPhaseBUI ? window.WayfarerPhaseBUI.renderActivePsionicsPanel(campaign, crew) : ""}
        ${window.WayfarerPhaseBUI ? window.WayfarerPhaseBUI.renderVehicleCombatPanel(campaign, crew, encounter) : ""}
        ${window.WayfarerPhaseBUI ? window.WayfarerPhaseBUI.renderEnvironmentalHazardsPanel(campaign, crew, encounter) : ""}
      </section>
    `;
  }

  function openXpDialog(charId) {
    const c = window.WayfarerCharacters?.getById(charId);
    if (!c || !xpDialog) return;
    document.querySelector("#xp-character-id").value = c.id;
    renderXpDialogContent(c);
    xpDialog.showModal();
  }

  function renderXpDialogContent(c) {
    const xpTotal = Number(c.xp?.total || 0);
    const xpSpent = Number(c.xp?.spent || 0);
    const xpAvail = Math.max(0, xpTotal - xpSpent);
    document.querySelector("#xp-dialog-title").textContent = `${c.name} — Advancement`;
    document.querySelector("#xp-dialog-balance").textContent = `Available XP: ${xpAvail} (Total earned ${xpTotal} · Spent ${xpSpent}). Cepheus Deluxe costs: Level 0 = 2 XP, Level 1 = 10, Level 2 = 20, Level 3 = 20, Level 4 = 30, Level 5 = 40; Language = 8 XP; Trait = 30 XP; Characteristic +1 = 3 × new value (max 15).`;

    const skillMap = Store.parseSkillMap(c);
    const totalSkillRanks = [...skillMap.values()].reduce((s, sk) => s + sk.level, 0);
    const intEduLimit = Number(c.attributes.int || 0) + Number(c.attributes.edu || 0);
    const allSkillOpts = (typeof SKILL_NAMES !== "undefined" ? SKILL_NAMES : []).map((name) => {
      const cur = skillMap.get(name.toLocaleLowerCase())?.level ?? -1;
      const next = Store.getXpSkillUpgradeCost(cur);
      const label = next
        ? `${name} (${cur < 0 ? "Untrained" : `L${cur}`} → L${next.targetLevel}: ${next.cost} XP)`
        : `${name} (Max L5)`;
      return `<option value="${escapeHtml(name)}" ${!next ? "disabled" : ""}>${escapeHtml(label)}</option>`;
    }).join("");

    const traitNames = typeof TRAIT_DETAILS !== "undefined" ? Object.keys(TRAIT_DETAILS) : [];
    const charTraits = new Set([...(c.traits || []), ...(c.generation?.traits || [])]);
    const availableTraits = traitNames.filter((t) => !charTraits.has(t));

    document.querySelector("#xp-dialog-body").innerHTML = `
      <div class="xp-adjust-row">
        <label class="field"><span>Adjust total XP</span><input id="xp-grant-amount" type="number" value="10" min="-100" max="500"></label>
        <button class="button button-quiet" type="button" id="xp-grant-button">Add XP</button>
      </div>

      <div class="xp-upgrade-block">
        <h4>Upgrade or learn skill <small>(Ranks ${totalSkillRanks} / ${intEduLimit} INT+EDU cap)</small></h4>
        <div class="inline-add-form">
          <select id="xp-skill-select">${allSkillOpts}</select>
          <button class="button button-primary" type="button" id="xp-buy-skill">Train skill</button>
        </div>
      </div>

      <div class="xp-upgrade-block">
        <h4>Learn language (8 XP)</h4>
        <div class="inline-add-form">
          <input id="xp-language-input" maxlength="50" placeholder="Language name">
          <button class="button button-quiet" type="button" id="xp-buy-language">Learn (8 XP)</button>
        </div>
        <p class="jump-ops-hint">Known: ${(c.languages || []).length ? c.languages.map(escapeHtml).join(", ") : "Standard only"}</p>
      </div>

      <div class="xp-upgrade-block">
        <h4>Acquire trait (30 XP)</h4>
        <div class="inline-add-form">
          <select id="xp-trait-select">
            ${availableTraits.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")}
          </select>
          <button class="button button-quiet" type="button" id="xp-buy-trait">Gain trait (30 XP)</button>
        </div>
        <p class="jump-ops-hint">Traits: ${charTraits.size ? [...charTraits].map(escapeHtml).join(", ") : "None"}</p>
      </div>

      <div class="xp-upgrade-block">
        <h4>Raise characteristic (3 × new score XP, max 15)</h4>
        <div class="inline-add-form">
          <select id="xp-stat-select">
            ${["str", "dex", "end", "int", "edu", "soc"].map((k) => {
              const cur = Number(c.attributes[k] || 0);
              const cost = (cur + 1) * 3;
              return `<option value="${k}" ${cur >= 15 ? "disabled" : ""}>${k.toUpperCase()} (${cur} → ${cur + 1}: ${cost} XP)</option>`;
            }).join("")}
          </select>
          <button class="button button-quiet" type="button" id="xp-buy-stat">Raise stat</button>
        </div>
      </div>
    `;
  }

  document.querySelector("#close-xp-dialog-button")?.addEventListener("click", () => xpDialog.close());
  document.querySelector("#close-xp-dialog-footer")?.addEventListener("click", () => xpDialog.close());

  xpDialog?.addEventListener("click", (event) => {
    const charId = document.querySelector("#xp-character-id")?.value;
    const c = charId ? window.WayfarerCharacters?.getById(charId) : null;
    if (!c) return;
    const xpObj = { total: Number(c.xp?.total || 0), spent: Number(c.xp?.spent || 0), log: [...(c.xp?.log || [])] };
    const avail = Math.max(0, xpObj.total - xpObj.spent);

    if (event.target.id === "xp-grant-button") {
      const delta = Number(document.querySelector("#xp-grant-amount")?.value || 0);
      if (!delta) return;
      xpObj.total = Math.max(xpObj.spent, xpObj.total + delta);
      xpObj.log.unshift(`${delta >= 0 ? "+" : ""}${delta} XP adjusted`);
      const updated = window.WayfarerCharacters.updateCharacter(c.id, { xp: xpObj });
      renderXpDialogContent(updated);
      return;
    }

    if (event.target.id === "xp-buy-skill") {
      const skillName = document.querySelector("#xp-skill-select")?.value;
      if (!skillName) return;
      const skillMap = Store.parseSkillMap(c);
      const key = skillName.toLocaleLowerCase();
      const curLevel = skillMap.get(key)?.level ?? -1;
      const upgrade = Store.getXpSkillUpgradeCost(curLevel);
      if (!upgrade) return;
      const totalRanks = [...skillMap.values()].reduce((s, sk) => s + sk.level, 0);
      const limit = Number(c.attributes.int || 0) + Number(c.attributes.edu || 0);
      if (upgrade.targetLevel > 0 && totalRanks >= limit) {
        window.WayfarerApp?.showNotice(`${c.name} is at the INT + EDU (${limit}) total skill rank cap.`, true);
        return;
      }
      if (avail < upgrade.cost) {
        window.WayfarerApp?.showNotice(`Need ${upgrade.cost} XP (only ${avail} available).`, true);
        return;
      }
      skillMap.set(key, { name: skillName, level: upgrade.targetLevel });
      const nextSkills = [...skillMap.values()].map((sk) => `${sk.name} ${sk.level}`).sort((a, b) => a.localeCompare(b));
      xpObj.spent += upgrade.cost;
      xpObj.log.unshift(`-${upgrade.cost} XP: ${skillName} ${upgrade.targetLevel}`);
      const updated = window.WayfarerCharacters.updateCharacter(c.id, { skills: nextSkills, xp: xpObj });
      renderXpDialogContent(updated);
      return;
    }

    if (event.target.id === "xp-buy-language") {
      const lang = document.querySelector("#xp-language-input")?.value.trim();
      if (!lang) return;
      if (avail < Store.XP_LANGUAGE_COST) {
        window.WayfarerApp?.showNotice(`Need ${Store.XP_LANGUAGE_COST} XP for a language.`, true);
        return;
      }
      const nextLangs = [...new Set([...(c.languages || []), lang])];
      xpObj.spent += Store.XP_LANGUAGE_COST;
      xpObj.log.unshift(`-${Store.XP_LANGUAGE_COST} XP: Language (${lang})`);
      const updated = window.WayfarerCharacters.updateCharacter(c.id, { languages: nextLangs, xp: xpObj });
      renderXpDialogContent(updated);
      return;
    }

    if (event.target.id === "xp-buy-trait") {
      const trait = document.querySelector("#xp-trait-select")?.value;
      if (!trait) return;
      if (avail < Store.XP_TRAIT_COST) {
        window.WayfarerApp?.showNotice(`Need ${Store.XP_TRAIT_COST} XP for a trait.`, true);
        return;
      }
      const nextTraits = [...new Set([...(c.traits || []), trait])];
      xpObj.spent += Store.XP_TRAIT_COST;
      xpObj.log.unshift(`-${Store.XP_TRAIT_COST} XP: Trait (${trait})`);
      const updated = window.WayfarerCharacters.updateCharacter(c.id, { traits: nextTraits, xp: xpObj });
      renderXpDialogContent(updated);
      return;
    }

    if (event.target.id === "xp-buy-stat") {
      const key = document.querySelector("#xp-stat-select")?.value;
      if (!key) return;
      const cur = Number(c.attributes[key] || 0);
      if (cur >= 15) return;
      const nextVal = cur + 1;
      const cost = nextVal * 3;
      if (avail < cost) {
        window.WayfarerApp?.showNotice(`Need ${cost} XP to raise ${key.toUpperCase()} to ${nextVal}.`, true);
        return;
      }
      const nextAttrs = { ...c.attributes, [key]: String(nextVal) };
      xpObj.spent += cost;
      xpObj.log.unshift(`-${cost} XP: ${key.toUpperCase()} ${nextVal}`);
      const updated = window.WayfarerCharacters.updateCharacter(c.id, { attributes: nextAttrs, xp: xpObj });
      renderXpDialogContent(updated);
    }
  });

  activeViewEl?.addEventListener("click", (event) => {
    if (window.WayfarerPhaseBUI?.handleActiveViewClick(event, { renderActiveView, toggleRollDrawer })) {
      return;
    }
    const goView = event.target.closest("[data-go-view]");
    if (goView) {
      window.WayfarerApp?.showView(goView.dataset.goView);
      return;
    }
    if (event.target.closest("#active-open-roll-feed")) {
      toggleRollDrawer(true);
      return;
    }
    const openShipBtn = event.target.closest("[data-open-ship-console]");
    if (openShipBtn) {
      activeShipOpsId = openShipBtn.dataset.openShipConsole;
      if (openShipBtn.dataset.openShipTab) activeShipOpsTab = openShipBtn.dataset.openShipTab;
      window.WayfarerApp?.showView("ships");
      renderShipOpsConsole();
      document.querySelector("#ship-ops-console")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const editSheetBtn = event.target.closest("[data-edit-char-sheet]");
    if (editSheetBtn) {
      const c = window.WayfarerCharacters?.getById(editSheetBtn.dataset.editCharSheet);
      if (c) window.WayfarerApp?.openEditor(c);
      return;
    }
    const xpBtn = event.target.closest("[data-open-xp]");
    if (xpBtn) {
      openXpDialog(xpBtn.dataset.openXp);
      return;
    }

    const staBtn = event.target.closest("[data-delta-sta]");
    if (staBtn) {
      const c = window.WayfarerCharacters?.getById(staBtn.dataset.deltaSta);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const nextSta = Math.min(d.maxStamina, Math.max(0, d.stamina + Number(staBtn.dataset.delta)));
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), staminaCurrent: nextSta, lifebloodCurrent: d.lifeblood }
      });
      return;
    }

    const lbBtn = event.target.closest("[data-delta-lb]");
    if (lbBtn) {
      const c = window.WayfarerCharacters?.getById(lbBtn.dataset.deltaLb);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const nextLb = Math.min(d.maxLifeblood, Math.max(0, d.lifeblood + Number(lbBtn.dataset.delta)));
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), staminaCurrent: d.stamina, lifebloodCurrent: nextLb }
      });
      return;
    }

    const breatherBtn = event.target.closest("[data-rest-breather]");
    if (breatherBtn) {
      const c = window.WayfarerCharacters?.getById(breatherBtn.dataset.restBreather);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), staminaCurrent: d.maxStamina, lifebloodCurrent: d.lifeblood }
      });
      return;
    }

    const fullRestBtn = event.target.closest("[data-rest-full]");
    if (fullRestBtn) {
      const c = window.WayfarerCharacters?.getById(fullRestBtn.dataset.restFull);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const healAmount = Math.max(1, d.effective.end);
      const nextLb = Math.min(d.maxLifeblood, d.lifeblood + healAmount);
      const patch = {
        playState: { ...(c.playState || {}), staminaCurrent: d.maxStamina, lifebloodCurrent: nextLb, fatigued: false }
      };
      if (c.psionics && !c.playState?.psionicInhibited) {
        const psiMax = Number(c.psionics.psi || 0);
        if (psiMax > 0) patch.psionics = { ...c.psionics, psiCurrent: psiMax };
      }
      window.WayfarerCharacters.updateCharacter(c.id, patch);
      return;
    }

    const crBtn = event.target.closest("[data-delta-cr]");
    if (crBtn) {
      const c = window.WayfarerCharacters?.getById(crBtn.dataset.deltaCr);
      if (!c) return;
      const cur = Number(c.playState?.credits || 0);
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), credits: Math.max(0, cur + Number(crBtn.dataset.delta)) }
      });
      return;
    }

    const payBtn = event.target.closest("[data-pay-living]");
    if (payBtn) {
      const c = window.WayfarerCharacters?.getById(payBtn.dataset.payLiving);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const tier = Store.LIVING_EXPENSE_TIERS[d.livingTier];
      if (!tier) return;
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), credits: Math.max(0, d.credits - tier.monthlyCr) }
      });
      return;
    }

    const payDebtBtn = event.target.closest("[data-pay-debt]");
    if (payDebtBtn) {
      const c = window.WayfarerCharacters?.getById(payDebtBtn.dataset.payDebt);
      if (!c) return;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const rawAmt = payDebtBtn.dataset.amount === "all" ? d.medicalDebt : Number(payDebtBtn.dataset.amount || 0);
      const payment = Math.min(d.credits, d.medicalDebt, Math.max(0, rawAmt));
      if (payment <= 0) {
        window.WayfarerApp?.showNotice(`${c.name} does not have enough Credits to pay toward Medical Debt.`, true);
        return;
      }
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: {
          ...(c.playState || {}),
          credits: d.credits - payment,
          medicalDebt: Math.max(0, d.medicalDebt - payment)
        }
      });
      window.WayfarerApp?.showNotice(`Paid Cr ${payment.toLocaleString()} toward ${c.name}'s Medical Debt.`);
      return;
    }

    const deltaDebtBtn = event.target.closest("[data-delta-debt]");
    if (deltaDebtBtn) {
      const c = window.WayfarerCharacters?.getById(deltaDebtBtn.dataset.deltaDebt);
      if (!c) return;
      const curDebt = Number(c.playState?.medicalDebt || 0);
      window.WayfarerCharacters.updateCharacter(c.id, {
        playState: { ...(c.playState || {}), medicalDebt: Math.max(0, curDebt + Number(deltaDebtBtn.dataset.delta || 0)) }
      });
      return;
    }

    const skillBtn = event.target.closest("[data-quick-skill]");
    if (skillBtn) {
      const c = window.WayfarerCharacters?.getById(skillBtn.dataset.charId);
      if (!c) return;
      const skillName = skillBtn.dataset.quickSkill;
      const skillMap = Store.parseSkillMap(c);
      const level = skillMap.get(skillName.toLocaleLowerCase())?.level ?? -1;
      const d = Store.getCharacterDerivedHealth(c, getItemById);
      const statDm = Store.getCharacteristicDm(d.effective.int);
      const fatDm = d.fatigued ? -2 : 0;
      const { dice, total: raw } = rollD6(2);
      const mod = (level > 0 ? level : 0) + statDm + fatDm;
      const total = raw + mod;
      const success = raw === 12 || (raw !== 2 && total >= 8);
      Store.publishRoll({
        actorName: c.name,
        source: "skill",
        formula: `${skillName} ${level} + INT DM`,
        dice,
        modifier: mod,
        total,
        target: 8,
        outcome: success ? "Success" : "Failure",
        summary: `${skillName} (vs 8+): ${dice.join("+")} ${mod >= 0 ? "+" : ""}${mod} = ${total} (${success ? "Success" : "Failure"})`
      });
      toggleRollDrawer(true);
      return;
    }

    const toggleBeatHidden = event.target.closest("[data-toggle-beat-hidden]");
    if (toggleBeatHidden) {
      const beat = Store.getBeats(Store.getActiveCampaign().id, true).find((b) => b.id === toggleBeatHidden.dataset.toggleBeatHidden);
      if (beat) Store.saveBeat({ ...beat, hiddenFromPlayers: !beat.hiddenFromPlayers });
      renderActiveView();
      return;
    }

    const delBeat = event.target.closest("[data-delete-beat]");
    if (delBeat) {
      Store.deleteBeat(delBeat.dataset.deleteBeat);
      renderActiveView();
      return;
    }

    const campaignId = Store.getActiveCampaign().id;

    const crewWeaponToggle = event.target.closest("[data-crew-toggle-weapon]");
    if (crewWeaponToggle) {
      const charId = crewWeaponToggle.dataset.crewToggleWeapon;
      const invIdx = Number(crewWeaponToggle.dataset.invIdx);
      const char = window.WayfarerCharacters?.getById(charId);
      if (char && Array.isArray(char.inventory) && char.inventory[invIdx]) {
        const nextInv = char.inventory.map((entry, idx) => idx === invIdx ? { ...entry, worn: !entry.worn } : entry);
        window.WayfarerCharacters.updateCharacter(charId, { inventory: nextInv });
      }
      return;
    }

    const addOneBtn = event.target.closest("[data-enc-add-one]");
    if (addOneBtn) {
      const char = window.WayfarerCharacters?.getById(addOneBtn.dataset.encAddOne);
      if (!char) return;
      const enc = Store.getEncounter(campaignId);
      if (!enc.combatants.some((u) => u.sourceId === char.id)) {
        const loadout = Store.getCharacterCombatLoadout(char, getItemById);
        const d = loadout.derived;
        enc.combatants.push({
          id: crypto.randomUUID(),
          sourceType: "character",
          sourceId: char.id,
          name: char.name,
          kind: char.career || "Crew",
          stamina: d.stamina,
          maxStamina: d.maxStamina,
          hp: d.lifeblood,
          maxHp: d.maxLifeblood,
          armor: d.totalArmor,
          hasEnergyShield: d.hasEnergyShield,
          energyShieldReady: d.hasEnergyShield,
          hasMeleeShield: d.hasMeleeShield,
          wearingPoweredArmor: d.wearingPoweredArmor,
          selectedWeaponId: loadout.weapons[0]?.id || "",
          acted: false,
          hiddenFromPlayers: Boolean(char.hiddenFromPlayers)
        });
        pushEncounterLog(enc, `${char.name} joined combat (AR ${d.totalArmor}, STA ${d.stamina}/${d.maxStamina}, LB ${d.lifeblood}/${d.maxLifeblood}).`);
        Store.saveEncounter(campaignId, enc);
        renderActiveView();
      }
      return;
    }

    if (event.target.id === "enc-roll-initiative") {
      const enc = Store.getEncounter(campaignId);
      const crew = getCampaignCrew();
      const bots = Store.getRobots(campaignId, true);
      const summaryParts = [];
      enc.combatants = enc.combatants.map((unit) => {
        const r = resolveUnitRuntime(unit, crew, bots);
        const mod = Number(r.initiativeBonus || 0);
        let dice;
        if (r.initiativeAdvantage) {
          const three = rollD6(3).dice.sort((a, b) => b - a);
          dice = three.slice(0, 2);
        } else {
          dice = rollD6(2).dice;
        }
        const total = dice[0] + dice[1] + mod;
        summaryParts.push(`${r.name} ${total}`);
        return { ...unit, initiative: total };
      }).sort((a, b) => (b.initiative ?? -99) - (a.initiative ?? -99));
      pushEncounterLog(enc, `Initiative rolled: ${summaryParts.join(" · ")}`);
      Store.saveEncounter(campaignId, enc);
      Store.publishRoll({
        actorName: "Personal Combat",
        source: "personal",
        formula: "Initiative (2D + Tactics/INT)",
        dice: [],
        modifier: 0,
        total: enc.combatants[0]?.initiative ?? 0,
        outcome: "Order Set",
        summary: `Initiative: ${summaryParts.join(" · ")}`
      });
      renderActiveView();
      return;
    }

    if (event.target.id === "enc-next-round") {
      const enc = Store.getEncounter(campaignId);
      const crew = getCampaignCrew();
      const bots = Store.getRobots(campaignId, true);
      enc.round = (enc.round || 1) + 1;
      const roundNotes = [];
      enc.combatants = enc.combatants.map((u) => {
        const r = resolveUnitRuntime(u, crew, bots);
        let energyShieldReady = r.energyShieldReady;
        if (r.hasEnergyShield && !energyShieldReady) {
          const recharge = rollD6(1).total;
          if (recharge >= 4) {
            energyShieldReady = true;
            roundNotes.push(`${r.name} Energy Shield recharged (${recharge})`);
          } else {
            roundNotes.push(`${r.name} shield still depleted (${recharge})`);
          }
        }
        if (r.hasSelfRepair && r.hp > 0 && r.hp < r.maxHp) {
          const heal = rollD6(1).total;
          const nextHp = Math.min(r.maxHp, r.hp + heal);
          roundNotes.push(`${r.name} Self-Repair +${nextHp - r.hp} LB`);
          const bot = bots.find((b) => b.id === r.sourceId);
          if (bot) Store.saveRobot({ ...bot, lifebloodCurrent: nextHp });
        }
        return { ...u, acted: false, energyShieldReady };
      });
      pushEncounterLog(enc, `Round ${enc.round} begun.${roundNotes.length ? ` ${roundNotes.join("; ")}.` : ""}`);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    if (event.target.id === "enc-add-crew") {
      const enc = Store.getEncounter(campaignId);
      const existingIds = new Set(enc.combatants.map((u) => u.sourceId));
      let added = 0;
      getCampaignCrew().forEach((c) => {
        if (existingIds.has(c.id)) return;
        const loadout = Store.getCharacterCombatLoadout(c, getItemById);
        const d = loadout.derived;
        enc.combatants.push({
          id: crypto.randomUUID(),
          sourceType: "character",
          sourceId: c.id,
          name: c.name,
          kind: c.career || "Crew",
          stamina: d.stamina,
          maxStamina: d.maxStamina,
          hp: d.lifeblood,
          maxHp: d.maxLifeblood,
          armor: d.totalArmor,
          hasEnergyShield: d.hasEnergyShield,
          energyShieldReady: d.hasEnergyShield,
          hasMeleeShield: d.hasMeleeShield,
          wearingPoweredArmor: d.wearingPoweredArmor,
          selectedWeaponId: loadout.weapons[0]?.id || "",
          acted: false,
          hiddenFromPlayers: Boolean(c.hiddenFromPlayers)
        });
        added += 1;
      });
      if (added > 0) pushEncounterLog(enc, `Added & synced ${added} campaign crew member${added === 1 ? "" : "s"}.`);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    if (event.target.id === "enc-add-robots") {
      const enc = Store.getEncounter(campaignId);
      const existingIds = new Set(enc.combatants.map((u) => u.sourceId));
      let added = 0;
      Store.getRobots(campaignId).forEach((r) => {
        if (existingIds.has(r.id)) return;
        const loadout = Store.getRobotCombatLoadout(r);
        enc.combatants.push({
          id: crypto.randomUUID(),
          sourceType: "robot",
          sourceId: r.id,
          name: r.name,
          kind: loadout.calc.type.label,
          stamina: loadout.stamina,
          maxStamina: loadout.staminaMax,
          hp: loadout.lifeblood,
          maxHp: loadout.lifebloodMax,
          armor: loadout.armor,
          hasHoloCamo: loadout.hasHoloCamo,
          hitModAgainst: loadout.hitModAgainst,
          selectedWeaponId: loadout.weapons[0]?.id || "",
          acted: false,
          hiddenFromPlayers: Boolean(r.hiddenFromPlayers)
        });
        added += 1;
      });
      if (added > 0) pushEncounterLog(enc, `Deployed ${added} saved robot${added === 1 ? "" : "s"}.`);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    const toggleShieldBtn = event.target.closest("[data-enc-toggle-shield]");
    if (toggleShieldBtn) {
      const enc = Store.getEncounter(campaignId);
      enc.combatants = enc.combatants.map((u) => u.id === toggleShieldBtn.dataset.encToggleShield
        ? { ...u, energyShieldReady: !u.energyShieldReady }
        : u);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    const clearCondBtn = event.target.closest("[data-enc-clear-cond]");
    if (clearCondBtn) {
      const cond = clearCondBtn.dataset.cond;
      const enc = Store.getEncounter(campaignId);
      enc.combatants = enc.combatants.map((u) => u.id === clearCondBtn.dataset.encClearCond
        ? { ...u, conditions: { ...(u.conditions || {}), [cond]: false } }
        : u);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    const toggleEncHidden = event.target.closest("[data-toggle-enc-hidden]");
    if (toggleEncHidden) {
      const enc = Store.getEncounter(campaignId);
      enc.combatants = enc.combatants.map((u) => u.id === toggleEncHidden.dataset.toggleEncHidden
        ? { ...u, hiddenFromPlayers: !u.hiddenFromPlayers }
        : u);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
      return;
    }

    const encSta = event.target.closest("[data-enc-sta]");
    if (encSta) {
      const enc = Store.getEncounter(campaignId);
      const raw = enc.combatants.find((u) => u.id === encSta.dataset.encSta);
      if (!raw) return;
      const resolved = resolveUnitRuntime(raw, getCampaignCrew(), Store.getRobots(campaignId, true));
      syncUnitVitalsBack(campaignId, enc, raw.id, resolved.stamina + Number(encSta.dataset.delta), resolved.hp);
      renderActiveView();
      return;
    }

    const encDmg = event.target.closest("[data-enc-dmg]");
    if (encDmg) {
      const enc = Store.getEncounter(campaignId);
      const raw = enc.combatants.find((u) => u.id === encDmg.dataset.encDmg);
      if (!raw) return;
      const resolved = resolveUnitRuntime(raw, getCampaignCrew(), Store.getRobots(campaignId, true));
      syncUnitVitalsBack(campaignId, enc, raw.id, resolved.stamina, resolved.hp + Number(encDmg.dataset.delta));
      renderActiveView();
      return;
    }

    const reloadBtn = event.target.closest("[data-enc-reload]");
    if (reloadBtn) {
      const enc = Store.getEncounter(campaignId);
      const crew = getCampaignCrew();
      const bots = Store.getRobots(campaignId, true);
      const raw = enc.combatants.find((u) => u.id === reloadBtn.dataset.encReload);
      if (!raw) return;
      const r = resolveUnitRuntime(raw, crew, bots);
      const wpn = r.weapons.find((w) => w.id === r.selectedWeaponId) || r.weapons[0];
      if (wpn && wpn.maxAmmo !== null) {
        enc.combatants = enc.combatants.map((u) => u.id === r.id
          ? { ...u, ammoByWeapon: { ...(u.ammoByWeapon || {}), [wpn.id]: wpn.maxAmmo } }
          : u);
        pushEncounterLog(enc, `${r.name} reloaded ${wpn.name} (${wpn.maxAmmo}/${wpn.maxAmmo}).`);
        Store.saveEncounter(campaignId, enc);
        renderActiveView();
      }
      return;
    }

    const attackBtn = event.target.closest("[data-enc-attack]");
    if (attackBtn) {
      const enc = Store.getEncounter(campaignId);
      const crew = getCampaignCrew();
      const bots = Store.getRobots(campaignId, true);
      const rawAttacker = enc.combatants.find((u) => u.id === attackBtn.dataset.encAttack);
      if (!rawAttacker) return;
      const attacker = resolveUnitRuntime(rawAttacker, crew, bots);
      const wpn = attacker.weapons.find((w) => w.id === attacker.selectedWeaponId) || attacker.weapons[0];
      if (!wpn) return;

      const mode = rawAttacker.selectedMode || "eff";
      const ammoCost = mode === "double_tap" ? 2 : (mode === "auto_burst" ? Math.max(1, wpn.aspects?.auto || 1) : 1);
      if (wpn.maxAmmo !== null) {
        const currentAmmo = Number.isFinite(Number(rawAttacker.ammoByWeapon?.[wpn.id]))
          ? Number(rawAttacker.ammoByWeapon[wpn.id])
          : wpn.maxAmmo;
        if (currentAmmo < ammoCost) {
          window.WayfarerApp?.showNotice(`${attacker.name}'s ${wpn.name} needs Reload (${currentAmmo}/${wpn.maxAmmo} left).`, true);
          return;
        }
        enc.combatants = enc.combatants.map((u) => u.id === attacker.id
          ? { ...u, ammoByWeapon: { ...(u.ammoByWeapon || {}), [wpn.id]: currentAmmo - ammoCost } }
          : u);
      }

      const rawTarget = rawAttacker.selectedTargetId ? enc.combatants.find((u) => u.id === rawAttacker.selectedTargetId) : null;
      const target = rawTarget ? resolveUnitRuntime(rawTarget, crew, bots) : null;

      const targetNumber = mode === "max" && !wpn.isMelee ? 10 : 8;
      let modeDm = 0;
      let extraDice = 0;
      if (mode === "aim_eff" || mode === "aim_max") modeDm += attacker.loadout?.hasLaserSight ? 2 : 1;
      if (mode === "double_tap") {
        modeDm -= 2;
        extraDice += 1;
      }
      if (mode === "auto_burst") modeDm += Math.max(1, wpn.aspects?.auto || 1);
      if (wpn.aspects?.scattergun && mode !== "max" && mode !== "aim_max") modeDm += 1;
      if (target) modeDm += Number(target.hitModAgainst || 0);

      const atkMod = Number(wpn.attackDm || 0) + modeDm;
      const { dice: atkDice, total: atkRaw } = rollD6(2);
      const atkTotal = atkRaw + atkMod;
      const isHit = atkRaw === 12 || (atkRaw !== 2 && atkTotal >= targetNumber);
      const effect = atkTotal - targetNumber;

      let outcomeText = isHit ? `Hit (Eff ${effect >= 0 ? `+${effect}` : effect})` : "Miss";
      let logLine = `${attacker.name} attacks${target ? ` ${target.name}` : ""} with ${wpn.name} [${atkDice.join("+")}${atkMod >= 0 ? `+${atkMod}` : atkMod}=${atkTotal} vs ${targetNumber}+] -> ${outcomeText}`;

      if (isHit) {
        const dmgSpec = Store.parsePersonalDamageSpec(wpn.damage);
        let rawDmg = 0;
        let dmgDetail = wpn.damage;
        if (dmgSpec.rollable) {
          const diceCount = dmgSpec.count + extraDice;
          const dmgRoll = rollD6(diceCount);
          rawDmg = Math.max(0, dmgRoll.total + dmgSpec.mod);
          dmgDetail = `[${dmgRoll.dice.join("+")}]${dmgSpec.mod ? (dmgSpec.mod > 0 ? `+${dmgSpec.mod}` : dmgSpec.mod) : ""}=${rawDmg}`;
        } else if (dmgSpec.flat > 0) {
          rawDmg = dmgSpec.flat;
          dmgDetail = `${rawDmg}`;
        }

        if (target && rawDmg > 0) {
          if (target.energyShieldReady) {
            enc.combatants = enc.combatants.map((u) => u.id === target.id ? { ...u, energyShieldReady: false } : u);
            outcomeText = "Energy Shield Negated!";
            logLine += ` · ${dmgDetail} -> ⚡ Energy Shield absorbed hit & depleted!`;
          } else if (wpn.aspects?.emp) {
            if (target.sourceType === "robot") {
              const afterArmor = Math.max(0, rawDmg - target.armor);
              const fromSta = Math.min(target.stamina, afterArmor);
              const fromHp = afterArmor - fromSta;
              syncUnitVitalsBack(campaignId, enc, target.id, target.stamina - fromSta, target.hp - fromHp);
              outcomeText = `EMP ${afterArmor} dmg`;
              logLine += ` · EMP ${dmgDetail} - AR ${target.armor} = ${afterArmor} dmg to bot`;
            } else if (target.loadout?.isCybered) {
              const stunDmg = Math.ceil(Math.max(0, rawDmg - target.armor) / 2);
              const nextSta = Math.max(0, target.stamina - stunDmg);
              const stunned = stunDmg > target.stamina;
              if (stunned) {
                enc.combatants = enc.combatants.map((u) => u.id === target.id ? { ...u, conditions: { ...(u.conditions || {}), stunned: true } } : u);
              }
              syncUnitVitalsBack(campaignId, enc, target.id, nextSta, target.hp);
              outcomeText = `EMP Stun ${stunDmg}`;
              logLine += ` · EMP cyber shock ${stunDmg} Stamina${stunned ? " (STUNNED)" : ""}`;
            } else {
              outcomeText = "EMP Harmless";
              logLine += ` · EMP harmless to uncybered target`;
            }
          } else {
            const isAimedMode = mode === "aim_eff" || mode === "aim_max";
            const bypassArmor = (wpn.isMelee && attacker.loadout?.hasArmorBreaker && effect >= 6)
              || (!wpn.isMelee && isAimedMode && attacker.loadout?.hasDefeatArmor && effect >= 6);
            const armorApplied = bypassArmor ? 0 : target.armor;
            const netDmg = Math.max(0, rawDmg - armorApplied);
            if (wpn.aspects?.stun) {
              const nextSta = Math.max(0, target.stamina - netDmg);
              const excess = Math.max(0, netDmg - target.stamina);
              if (excess > 0) {
                enc.combatants = enc.combatants.map((u) => u.id === target.id ? { ...u, conditions: { ...(u.conditions || {}), stunned: true } } : u);
              }
              syncUnitVitalsBack(campaignId, enc, target.id, nextSta, target.hp);
              outcomeText = `Stun ${netDmg}${excess > 0 ? ` (${excess}r)` : ""}`;
              logLine += ` · Stun ${dmgDetail} - AR ${armorApplied} = ${netDmg} STA${excess > 0 ? ` (Stunned ${excess} rds)` : ""}`;
            } else {
              const fromSta = Math.min(target.stamina, netDmg);
              const fromHp = netDmg - fromSta;
              syncUnitVitalsBack(campaignId, enc, target.id, target.stamina - fromSta, target.hp - fromHp);
              outcomeText = `${netDmg} dmg`;
              logLine += ` · ${dmgDetail}${bypassArmor ? " (Armor ignored!)" : ` - AR ${armorApplied}`} = ${netDmg} dmg (STA -${fromSta}${fromHp ? `, LB -${fromHp}` : ""})`;
            }
            if (wpn.aspects?.fire && rollD6(1).total >= 6) {
              enc.combatants = enc.combatants.map((u) => u.id === target.id ? { ...u, conditions: { ...(u.conditions || {}), burning: true } } : u);
              logLine += " · Target caught FIRE!";
            }
          }
        } else if (rawDmg > 0) {
          outcomeText = `Hit · ${rawDmg} dmg`;
          logLine += ` · Damage ${dmgDetail}`;
        }
      }

      enc.combatants = enc.combatants.map((u) => u.id === attacker.id ? { ...u, acted: true } : u);
      pushEncounterLog(enc, logLine);
      Store.saveEncounter(campaignId, enc);
      Store.publishRoll({
        actorName: attacker.name,
        source: "personal",
        formula: `${wpn.name} (${wpn.skill}) vs ${targetNumber}+`,
        dice: atkDice,
        modifier: atkMod,
        total: atkTotal,
        target: targetNumber,
        outcome: outcomeText,
        summary: logLine
      });
      renderActiveView();
      return;
    }

    const encRem = event.target.closest("[data-enc-remove]");
    if (encRem) {
      const enc = Store.getEncounter(campaignId);
      enc.combatants = enc.combatants.filter((u) => u.id !== encRem.dataset.encRemove);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
    }
  });

  activeViewEl?.addEventListener("change", (event) => {
    if (window.WayfarerPhaseBUI?.handleActiveViewChange(event, { renderActiveView, toggleRollDrawer })) {
      return;
    }
    const campaign = Store.getActiveCampaign();
    if (event.target.id === "active-desk-ship-select") {
      Store.updateCampaign(campaign.id, { activeShipId: event.target.value });
      return;
    }
    const armorSel = event.target.closest("[data-crew-equip-armor]");
    if (armorSel) {
      const charId = armorSel.dataset.crewEquipArmor;
      const chosenIdx = armorSel.value === "" ? -1 : Number(armorSel.value);
      const char = window.WayfarerCharacters?.getById(charId);
      if (char && Array.isArray(char.inventory)) {
        const nextInv = char.inventory.map((entry, idx) => {
          const item = getItemById(entry.itemId);
          const cat = item?.category || entry.category;
          const nm = item?.name || entry.name || "";
          if (cat !== "Armor" || /energy shield/i.test(nm)) return entry;
          return { ...entry, worn: idx === chosenIdx };
        });
        window.WayfarerCharacters.updateCharacter(charId, { inventory: nextInv });
      }
      return;
    }
    const shieldChk = event.target.closest("[data-crew-toggle-shield]");
    if (shieldChk) {
      const charId = shieldChk.dataset.crewToggleShield;
      const invIdx = Number(shieldChk.dataset.invIdx);
      const char = window.WayfarerCharacters?.getById(charId);
      if (char && Array.isArray(char.inventory) && char.inventory[invIdx]) {
        const nextInv = char.inventory.map((entry, idx) => idx === invIdx ? { ...entry, worn: shieldChk.checked } : entry);
        window.WayfarerCharacters.updateCharacter(charId, { inventory: nextInv });
      }
      return;
    }
    const tierSel = event.target.closest("[data-living-tier]");
    if (tierSel) {
      const c = window.WayfarerCharacters?.getById(tierSel.dataset.livingTier);
      if (c) window.WayfarerCharacters.updateCharacter(c.id, { playState: { ...(c.playState || {}), livingTier: tierSel.value } });
      return;
    }
    const fatChk = event.target.closest("[data-toggle-fatigue]");
    if (fatChk) {
      const c = window.WayfarerCharacters?.getById(fatChk.dataset.toggleFatigue);
      if (c) window.WayfarerCharacters.updateCharacter(c.id, { playState: { ...(c.playState || {}), fatigued: fatChk.checked } });
      return;
    }
    const beatSel = event.target.closest("[data-beat-status]");
    if (beatSel) {
      Store.saveBeat({ id: beatSel.dataset.beatStatus, status: beatSel.value });
      renderActiveView();
      return;
    }
    const encAct = event.target.closest("[data-enc-acted]");
    if (encAct) {
      const enc = Store.getEncounter(campaign.id);
      enc.combatants = enc.combatants.map((u) => u.id === encAct.dataset.encActed ? { ...u, acted: encAct.checked } : u);
      Store.saveEncounter(campaign.id, enc);
      return;
    }
    const encWeaponSel = event.target.closest("[data-enc-weapon]");
    if (encWeaponSel) {
      const enc = Store.getEncounter(campaign.id);
      enc.combatants = enc.combatants.map((u) => u.id === encWeaponSel.dataset.encWeapon ? { ...u, selectedWeaponId: encWeaponSel.value } : u);
      Store.saveEncounter(campaign.id, enc);
      renderActiveView();
      return;
    }
    const encModeSel = event.target.closest("[data-enc-mode]");
    if (encModeSel) {
      const enc = Store.getEncounter(campaign.id);
      enc.combatants = enc.combatants.map((u) => u.id === encModeSel.dataset.encMode ? { ...u, selectedMode: encModeSel.value } : u);
      Store.saveEncounter(campaign.id, enc);
      return;
    }
    const encTargetSel = event.target.closest("[data-enc-target]");
    if (encTargetSel) {
      const enc = Store.getEncounter(campaign.id);
      enc.combatants = enc.combatants.map((u) => u.id === encTargetSel.dataset.encTarget ? { ...u, selectedTargetId: encTargetSel.value } : u);
      Store.saveEncounter(campaign.id, enc);
    }
  });

  activeViewEl?.addEventListener("input", (event) => {
    window.WayfarerPhaseBUI?.handleActiveViewInput(event, { renderActiveView, toggleRollDrawer });
  });

  activeViewEl?.addEventListener("submit", (event) => {
    if (window.WayfarerPhaseBUI?.handleActiveViewSubmit(event, { renderActiveView, toggleRollDrawer })) {
      return;
    }
    event.preventDefault();
    if (event.target.id === "add-beat-form") {
      const input = activeViewEl.querySelector("#new-beat-title");
      const title = input?.value.trim();
      if (!title) return;
      const hiddenFromPlayers = Boolean(activeViewEl.querySelector("#new-beat-hidden")?.checked);
      Store.saveBeat({ title, status: "planned", hiddenFromPlayers });
      renderActiveView();
      return;
    }
    if (event.target.id === "quick-journal-form") {
      const input = activeViewEl.querySelector("#quick-journal-input");
      const text = input?.value.trim();
      if (!text) return;
      const campaign = Store.getActiveCampaign();
      const sessions = Store.getSessions(campaign.id, true);
      if (sessions.length) {
        const latest = sessions[0];
        Store.saveSessionEntry({ ...latest, body: latest.body ? `${latest.body.trimEnd()}\n- ${text}` : `- ${text}` });
      } else {
        Store.saveSessionEntry({ title: "Session 1 — Field Notes", body: `- ${text}` });
      }
      input.value = "";
      window.WayfarerApp?.showNotice("Appended note to latest session log.");
      renderCampaignView();
      return;
    }
    if (event.target.id === "add-threat-form") {
      const name = activeViewEl.querySelector("#new-threat-name")?.value.trim();
      const stamina = Math.max(0, Number(activeViewEl.querySelector("#new-threat-sta")?.value || 7));
      const hp = Math.max(1, Number(activeViewEl.querySelector("#new-threat-hp")?.value || 14));
      const armor = Math.max(0, Number(activeViewEl.querySelector("#new-threat-armor")?.value || 0));
      const weaponName = activeViewEl.querySelector("#new-threat-weapon")?.value.trim() || "Autopistol";
      const weaponDamage = activeViewEl.querySelector("#new-threat-dmg")?.value.trim() || "2D";
      const weaponAttackDm = Number(activeViewEl.querySelector("#new-threat-dm")?.value || 0);
      const hiddenFromPlayers = Boolean(activeViewEl.querySelector("#new-threat-hidden")?.checked);
      if (!name) return;
      const campaignId = Store.getActiveCampaign().id;
      const enc = Store.getEncounter(campaignId);
      enc.combatants.push({
        id: crypto.randomUUID(),
        sourceType: "custom",
        name,
        kind: "Threat",
        stamina,
        maxStamina: stamina,
        hp,
        maxHp: hp,
        armor,
        weaponName,
        weaponDamage,
        weaponAttackDm,
        acted: false,
        hiddenFromPlayers
      });
      pushEncounterLog(enc, `Added threat ${name} (AR ${armor}, STA ${stamina}, LB ${hp}, ${weaponName} ${weaponDamage}).`);
      Store.saveEncounter(campaignId, enc);
      renderActiveView();
    }
  });

  // ---------------------------------------------------------------------------
  // 4. CAMPAIGN WORKSPACE & SESSION JOURNAL (#campaign-view)
  // ---------------------------------------------------------------------------
  const campaignViewEl = document.querySelector("#campaign-view");

  function renderCampaignView() {
    if (!campaignViewEl) return;
    const isPlayer = Store.isPlayerView();
    const campaign = Store.getActiveCampaign();
    const sessions = Store.getSessions(campaign.id);
    const editing = !isPlayer && editingSessionId ? sessions.find((s) => s.id === editingSessionId) : null;
    const pkg = Store.CAMPAIGN_SKILL_PACKAGES[campaign.skillPackage || ""] || Store.CAMPAIGN_SKILL_PACKAGES[""];
    const allClocks = Array.isArray(campaign.clocks) ? campaign.clocks : [];
    const clocks = isPlayer ? allClocks.filter((cl) => !cl.hiddenFromPlayers) : allClocks;
    const events = Store.getCalendarEvents(campaign.id);
    const curScore = (Number(campaign.calendarYear) || 1105) * 360 + ((Number(campaign.calendarMonth) || 1) - 1) * 30 + (Number(campaign.calendarDay) || 1);
    const upcomingEvents = events.filter((ev) => !ev.completed).slice(0, 8);

    const scheduleHtml = upcomingEvents.length
      ? upcomingEvents.map((ev) => {
          const evScore = (Number(ev.year) || 1105) * 360 + ((Number(ev.month) || 1) - 1) * 30 + (Number(ev.day) || 1);
          const diff = evScore - curScore;
          const timing = diff === 0 ? "Today" : diff > 0 ? `In ${diff}d` : `${Math.abs(diff)}d overdue`;
          return `<div class="beat-row ${!isPlayer && ev.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
            <div>
              <strong>${escapeHtml(ev.title)}</strong>
              <div class="schedule-meta-line">${escapeHtml(Store.formatCampaignDate(ev.year, ev.month, ev.day))} · ${escapeHtml(ev.category)} · ${timing}${!isPlayer && ev.hiddenFromPlayers ? ` · <span class="gm-hidden-label">GM ONLY</span>` : ""}</div>
              ${ev.notes ? `<p class="schedule-note">${escapeHtml(ev.notes)}</p>` : ""}
            </div>
            ${!isPlayer ? `<button class="text-button" type="button" data-toggle-camp-event-hidden="${escapeHtml(ev.id)}">${ev.hiddenFromPlayers ? "Show" : "Hide"}</button>` : ""}
          </div>`;
        }).join("")
      : `<p class="jump-ops-hint">${isPlayer ? "No public calendar events scheduled yet." : "No calendar events scheduled yet. Open GM Tools → Campaign Calendar to schedule mission dates, jump arrivals, or upkeep."}</p>`;

    const clocksHtml = clocks.length
      ? clocks.map((cl) => {
          const pips = Array.from({ length: cl.segments }, (_, i) => (
            `<span class="clock-pip ${i < cl.filled ? "is-filled" : ""}"></span>`
          )).join("");
          return `<div class="clock-card ${!isPlayer && cl.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
            <div class="clock-card-head">
              <strong>${escapeHtml(cl.label)}${!isPlayer && cl.hiddenFromPlayers ? ` <span class="gm-hidden-label">· GM ONLY</span>` : ""}</strong>
              <span>${cl.filled} / ${cl.segments}</span>
            </div>
            <div class="clock-pips">${pips}</div>
            ${!isPlayer ? `<div class="clock-actions">
              <button class="text-button" type="button" data-clock-hidden="${escapeHtml(cl.id)}">${cl.hiddenFromPlayers ? "Show" : "Hide"}</button>
              <button class="text-button" type="button" data-clock-delta="${escapeHtml(cl.id)}" data-delta="-1">-1</button>
              <button class="text-button" type="button" data-clock-delta="${escapeHtml(cl.id)}" data-delta="1">+1</button>
              <button class="text-button" type="button" data-clock-delete="${escapeHtml(cl.id)}">Remove</button>
            </div>` : ""}
          </div>`;
        }).join("")
      : `<p class="jump-ops-hint">No visible campaign clocks active.</p>`;

    const sessionsHtml = sessions.length
      ? sessions.map((s) => `<article class="session-card ${!isPlayer && s.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
          <div class="session-card-head">
            <div>
              <p class="card-label">SESSION ${s.sessionNumber} · ${escapeHtml(s.inGameDate || "NO DATE")} · ${escapeHtml(s.location || "UNKNOWN")}${!isPlayer && s.hiddenFromPlayers ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>` : ""}</p>
              <h3>${escapeHtml(s.title)}</h3>
            </div>
            ${!isPlayer ? `<div class="session-card-actions">
              <button class="text-button" type="button" data-toggle-session-hidden="${escapeHtml(s.id)}">${s.hiddenFromPlayers ? "Show to players" : "Hide from players"}</button>
              ${s.xpAwarded ? `<button class="text-button" type="button" data-award-session-xp="${s.xpAwarded}">Award +${s.xpAwarded} XP to crew</button>` : ""}
              <button class="text-button" type="button" data-edit-session="${escapeHtml(s.id)}">Edit</button>
              <button class="text-button" type="button" data-delete-session="${escapeHtml(s.id)}">Delete</button>
            </div>` : ""}
          </div>
          <p class="item-description">${escapeHtml(s.body || "No summary recorded yet.")}</p>
          ${!isPlayer && s.gmNotes ? `<div class="session-gm-notes"><p class="eyebrow">GM PRIVATE NOTES</p><p>${escapeHtml(s.gmNotes)}</p></div>` : ""}
        </article>`).join("")
      : `<div class="empty-state">
          <div class="empty-orbit" aria-hidden="true"><span>☰</span></div>
          <p class="eyebrow">SESSION JOURNAL</p>
          <h3>No sessions logged yet.</h3>
          <p>${isPlayer ? "Public session recaps recorded by the GM will appear here." : "Record session summaries, in-game dates, locations, XP awards, and roll feed highlights."}</p>
        </div>`;

    campaignViewEl.innerHTML = `
      <section class="page-heading" aria-labelledby="campaign-view-title">
        <div>
          <p class="eyebrow">${escapeHtml(campaign.currentSystem || "SUBSECTOR")} · ${escapeHtml(campaign.inGameDate || "1105-001")}${isPlayer ? " · PLAYER VIEW" : ""}</p>
          <h1 id="campaign-view-title">${escapeHtml(campaign.name)}<span class="heading-period">.</span></h1>
          <p class="page-description">${escapeHtml(campaign.summary || "Campaign workspace, progress clocks, and session history.")}</p>
        </div>
        ${!isPlayer ? `<div class="active-header-actions">
          <button class="button button-quiet" type="button" id="edit-active-campaign-btn">Edit campaign</button>
          ${Store.getCampaigns().length > 1 ? `<button class="button button-danger-quiet" type="button" id="delete-active-campaign-btn">Delete campaign</button>` : ""}
          <button class="button button-primary" type="button" id="new-active-campaign-btn">+ New campaign</button>
        </div>` : ""}
      </section>

      <section class="campaign-meta-strip">
        <span>Skill package: <strong>${escapeHtml(pkg.label)}</strong></span>
        <span>Crew: <strong>${getCampaignCrew().length}</strong></span>
        <span>Ships: <strong>${getCampaignShips().length}</strong></span>
        <span>Sessions: <strong>${sessions.length}</strong></span>
      </section>

      ${window.WayfarerWorldsUI ? window.WayfarerWorldsUI.renderActiveWorldBriefing(campaign) : ""}

      <section class="roster-section">
        <div class="section-heading">
          <div><p class="eyebrow">CAMPAIGN TIMELINE</p><h2>Upcoming schedule</h2></div>
          ${!isPlayer ? `<button class="button button-quiet" type="button" id="open-gm-calendar-btn">Open GM Calendar →</button>` : ""}
        </div>
        <div class="beat-list">${scheduleHtml}</div>
      </section>

      <section class="roster-section">
        <div class="section-heading">
          <div><p class="eyebrow">THREAT &amp; PATRON CLOCKS</p><h2>Campaign clocks</h2></div>
        </div>
        <div class="clock-grid">${clocksHtml}</div>
        ${!isPlayer ? `<form class="inline-add-form clock-add-form" id="add-clock-form">
          <input id="new-clock-label" maxlength="60" placeholder="New clock label (e.g. Subsector Alert)" required>
          <select id="new-clock-segments">
            <option value="4">4 segments</option>
            <option value="6" selected>6 segments</option>
            <option value="8">8 segments</option>
          </select>
          <label class="inline-check"><input type="checkbox" id="new-clock-hidden"><span>GM only</span></label>
          <button class="button button-quiet" type="submit">Add clock</button>
        </form>` : ""}
      </section>

      <section class="roster-section ${isPlayer ? "" : "campaign-journal-grid"}">
        ${!isPlayer ? `<form class="session-editor-form" id="session-editor-form">
          <div class="section-heading">
            <div><p class="eyebrow">${editing ? "EDIT ENTRY" : "LOG NEW SESSION"}</p><h2>${editing ? `Session ${editing.sessionNumber}` : "Session entry"}</h2></div>
            ${editing ? `<button class="text-button" type="button" id="cancel-edit-session">Cancel edit</button>` : ""}
          </div>
          <div class="form-grid">
            <label class="field"><span>Session #</span><input id="session-number" type="number" min="1" max="999" value="${editing ? editing.sessionNumber : (sessions.length ? Math.max(...sessions.map((s) => s.sessionNumber)) + 1 : 1)}"></label>
            <label class="field"><span>In-game date</span><input id="session-date" value="${escapeHtml(editing ? editing.inGameDate : campaign.inGameDate)}"></label>
            <label class="field"><span>Location / World</span><input id="session-location" value="${escapeHtml(editing ? editing.location : campaign.currentSystem)}"></label>
            <label class="field"><span>XP Awarded</span><input id="session-xp" type="number" min="0" max="200" value="${editing ? (editing.xpAwarded || 0) : 2}"></label>
            <label class="field field-wide"><span>Title</span><input id="session-title" required maxlength="100" value="${escapeHtml(editing?.title || "")}" placeholder="e.g. Trouble at Tarkine Highport"></label>
            <label class="field field-wide"><span>Player-Visible Summary</span><textarea id="session-body" rows="5" placeholder="Events, NPC contacts, cargo manifests, and outcomes...">${escapeHtml(editing?.body || "")}</textarea></label>
            <label class="field field-wide"><span>GM Private Notes (hidden in Player View)</span><textarea id="session-gm-notes" rows="3" placeholder="Secrets, behind-the-scenes faction moves, ambush triggers...">${escapeHtml(editing?.gmNotes || "")}</textarea></label>
            <label class="custom-characteristics-toggle field-wide">
              <input id="session-hidden-from-players" type="checkbox" ${editing?.hiddenFromPlayers ? "checked" : ""}>
              <span><strong>Hide entire session draft from players</strong><small>Only visible when GM View is active.</small></span>
            </label>
          </div>
          <div class="dialog-actions">
            <button class="button button-quiet" type="button" id="insert-latest-roll-btn">Insert latest roll</button>
            <button class="button button-primary" type="submit">${editing ? "Update session" : "Save session entry"}</button>
          </div>
        </form>` : ""}

        <div class="session-log-list">${sessionsHtml}</div>
      </section>
    `;
  }

  campaignViewEl?.addEventListener("change", (event) => {
    const campaign = Store.getActiveCampaign();
    if (event.target.id === "campaign-active-world-select") {
      Store.setActiveWorld(campaign.id, event.target.value);
      renderAllCampaignViews();
    }
  });

  campaignViewEl?.addEventListener("click", (event) => {
    const campaign = Store.getActiveCampaign();
    if (event.target.id === "open-gm-calendar-btn") {
      activeGmTab = "calendar";
      window.WayfarerApp?.showView("gm");
      return;
    }
    if (event.target.id === "open-gm-worlds-btn") {
      activeGmTab = "worlds";
      window.WayfarerApp?.showView("gm");
      return;
    }
    const toggleCampEvent = event.target.closest("[data-toggle-camp-event-hidden]");
    if (toggleCampEvent) {
      const ev = Store.getCalendarEvents(campaign.id, true).find((e) => e.id === toggleCampEvent.dataset.toggleCampEventHidden);
      if (ev) Store.saveCalendarEvent({ ...ev, hiddenFromPlayers: !ev.hiddenFromPlayers });
      renderCampaignView();
      return;
    }
    if (event.target.id === "edit-active-campaign-btn") {
      openCampaignDialog(campaign);
      return;
    }
    if (event.target.id === "new-active-campaign-btn") {
      openCampaignDialog(null);
      return;
    }
    if (event.target.id === "delete-active-campaign-btn") {
      if (window.confirm(`Delete campaign "${campaign.name}" and its journal entries?`)) {
        Store.deleteCampaign(campaign.id);
      }
      return;
    }
    const clockHidden = event.target.closest("[data-clock-hidden]");
    if (clockHidden) {
      const clocks = (campaign.clocks || []).map((cl) => cl.id === clockHidden.dataset.clockHidden
        ? { ...cl, hiddenFromPlayers: !cl.hiddenFromPlayers }
        : cl);
      Store.updateCampaign(campaign.id, { clocks });
      return;
    }
    const clockDelta = event.target.closest("[data-clock-delta]");
    if (clockDelta) {
      const clocks = (campaign.clocks || []).map((cl) => cl.id === clockDelta.dataset.clockDelta
        ? { ...cl, filled: Math.max(0, Math.min(cl.segments, cl.filled + Number(clockDelta.dataset.delta))) }
        : cl);
      Store.updateCampaign(campaign.id, { clocks });
      return;
    }
    const clockDel = event.target.closest("[data-clock-delete]");
    if (clockDel) {
      const clocks = (campaign.clocks || []).filter((cl) => cl.id !== clockDel.dataset.clockDelete);
      Store.updateCampaign(campaign.id, { clocks });
      return;
    }
    if (event.target.id === "cancel-edit-session") {
      editingSessionId = "";
      renderCampaignView();
      return;
    }
    if (event.target.id === "insert-latest-roll-btn") {
      const latest = Store.getRollsForCampaign(campaign.id)[0];
      const body = document.querySelector("#session-body");
      if (!latest || !body) {
        window.WayfarerApp?.showNotice("No rolls logged yet to insert.", true);
        return;
      }
      const line = `[Roll: ${latest.actorName} · ${latest.summary || `${latest.formula} = ${latest.total}`}]`;
      body.value = body.value ? `${body.value.trimEnd()}\n${line}` : line;
      return;
    }
    const toggleSessHidden = event.target.closest("[data-toggle-session-hidden]");
    if (toggleSessHidden) {
      const sess = Store.getSessions(campaign.id, true).find((s) => s.id === toggleSessHidden.dataset.toggleSessionHidden);
      if (sess) Store.saveSessionEntry({ ...sess, hiddenFromPlayers: !sess.hiddenFromPlayers });
      renderCampaignView();
      return;
    }
    const editSess = event.target.closest("[data-edit-session]");
    if (editSess) {
      editingSessionId = editSess.dataset.editSession;
      renderCampaignView();
      return;
    }
    const delSess = event.target.closest("[data-delete-session]");
    if (delSess) {
      Store.deleteSessionEntry(delSess.dataset.deleteSession);
      if (editingSessionId === delSess.dataset.deleteSession) editingSessionId = "";
      renderCampaignView();
      return;
    }
    const awardBtn = event.target.closest("[data-award-session-xp]");
    if (awardBtn) {
      const amount = Number(awardBtn.dataset.awardSessionXp || 0);
      if (!amount) return;
      getCampaignCrew().forEach((c) => {
        const xpObj = { total: Number(c.xp?.total || 0) + amount, spent: Number(c.xp?.spent || 0), log: [`+${amount} XP (Session reward)`, ...(c.xp?.log || [])] };
        window.WayfarerCharacters.updateCharacter(c.id, { xp: xpObj });
      });
      window.WayfarerApp?.showNotice(`Awarded +${amount} XP to ${getCampaignCrew().length} active crew members.`);
    }
  });

  campaignViewEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    const campaign = Store.getActiveCampaign();
    if (event.target.id === "add-clock-form") {
      const label = document.querySelector("#new-clock-label")?.value.trim();
      const segments = Number(document.querySelector("#new-clock-segments")?.value || 6);
      const hiddenFromPlayers = Boolean(document.querySelector("#new-clock-hidden")?.checked);
      if (!label) return;
      const clocks = [...(campaign.clocks || []), { id: crypto.randomUUID(), label, segments, filled: 0, hiddenFromPlayers }];
      Store.updateCampaign(campaign.id, { clocks });
      return;
    }
    if (event.target.id === "session-editor-form") {
      Store.saveSessionEntry({
        id: editingSessionId || undefined,
        campaignId: campaign.id,
        sessionNumber: Number(document.querySelector("#session-number").value || 1),
        inGameDate: document.querySelector("#session-date").value.trim(),
        location: document.querySelector("#session-location").value.trim(),
        xpAwarded: Number(document.querySelector("#session-xp").value || 0),
        title: document.querySelector("#session-title").value.trim(),
        body: document.querySelector("#session-body").value,
        gmNotes: document.querySelector("#session-gm-notes")?.value || "",
        hiddenFromPlayers: Boolean(document.querySelector("#session-hidden-from-players")?.checked)
      });
      editingSessionId = "";
      renderCampaignView();
      window.WayfarerApp?.showNotice("Session journal saved.");
    }
  });

  // ---------------------------------------------------------------------------
  // 5. SHIP OPERATIONS CONSOLE (#ship-ops-console in #ships-view)
  // ---------------------------------------------------------------------------
  const shipOpsConsoleEl = document.querySelector("#ship-ops-console");

  function recordShipLedger(ship, amount, description) {
    const treasuryCredits = Number(ship.treasuryCredits || 0) + amount;
    const ledger = [{ id: crypto.randomUUID(), date: Store.getActiveCampaign().inGameDate || "Day 001", amount, description }, ...(ship.ledger || [])].slice(0, 60);
    return window.ShipManager.updateShip(ship.id, { treasuryCredits, ledger });
  }

  function renderShipOpsConsole() {
    if (!shipOpsConsoleEl || !window.ShipManager) return;
    const ships = getCampaignShips();
    if (!ships.length) {
      shipOpsConsoleEl.innerHTML = "";
      return;
    }
    const ship = ships.find((s) => s.id === activeShipOpsId) || ships[0];
    activeShipOpsId = ship.id;
    const calc = window.ShipManager.calculateDesign(ship.design);
    const crew = getCampaignCrew();
    const robots = Store.getRobots(Store.getActiveCampaign().id);
    const assignments = Array.isArray(ship.crewAssignments) ? ship.crewAssignments : [];

    // Engineering check: 1 level per 35t of drives (ships >= 35t)
    const driveTons = calc.driveTonnage ?? (calc.maneuverTonnage + calc.jumpTonnage + calc.powerPlantTonnage);
    const engReq = calc.recommendedCrew ? calc.recommendedCrew.engineers : (driveTons >= 35 ? Math.ceil(driveTons / 35) : 0);
    const engTotal = assignments.filter((a) => a.role === "engineer").reduce((sum, a) => {
      const c = crew.find((ch) => ch.id === a.characterId);
      const lvl = c ? (Store.parseSkillMap(c).get("engineering")?.level || 0) : 0;
      return sum + lvl;
    }, 0);

    const pax = ship.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 };
    const totalCargoUsed = (ship.cargoManifest || []).filter((l) => l.status !== "sold").reduce((s, l) => s + (Number(l.tons) || 0), 0);
    const remainingCargo = Math.max(0, calc.cargoTonnage - totalCargoUsed);

    let tabBodyHtml = "";
    if (activeShipOpsTab === "crew") {
      const actorOptions = [
        `<option value="">— Unassigned —</option>`,
        ...crew.map((c) => `<option value="char:${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.career || "Crew")})</option>`),
        ...robots.map((r) => `<option value="bot:${escapeHtml(r.id)}">[Bot] ${escapeHtml(r.name)}</option>`)
      ].join("");

      const rosterHtml = assignments.length
        ? assignments.map((a) => {
            const roleSpec = Store.SHIP_ROLES.find((r) => r.id === a.role) || Store.SHIP_ROLES[0];
            const actor = a.characterId
              ? crew.find((c) => c.id === a.characterId)
              : robots.find((r) => r.id === a.robotId);
            const lvl = a.characterId && actor
              ? (Store.parseSkillMap(actor).get(roleSpec.requiredSkill.toLocaleLowerCase())?.level ?? "Untrained")
              : "Automated";
            return `<div class="ops-roster-row">
              <div>
                <strong>${escapeHtml(actor?.name || "Vacant")}</strong>
                <small>${escapeHtml(roleSpec.label)} · ${escapeHtml(roleSpec.requiredSkill)} ${escapeHtml(String(lvl))} · ${a.owner ? "Owner (Cr 0)" : a.robotId ? "Robot (Cr 0)" : `Cr ${roleSpec.salaryMonthly.toLocaleString()}/mo`}</small>
              </div>
              <button class="text-button" type="button" data-unassign-crew="${escapeHtml(a.id)}">Remove</button>
            </div>`;
          }).join("")
        : `<p class="jump-ops-hint">No crew linked yet. Assign campaign characters or autonomous robots below.</p>`;

      const rc = calc.recommendedCrew;
      const gunnersAssigned = assignments.filter((a) => a.role === "gunner").length;
      const cryoNote = ship.design.emergencyCryotubes ? ` · Emergency Cryo: <strong>${ship.design.emergencyCryotubes * 4} berths</strong>` : "";
      const recNote = rc ? `<span>Crew Req: <strong>Eng ${engTotal}/${engReq}</strong> · <strong>Gunner ${gunnersAssigned}/${rc.gunners}</strong>${calc.automatedTurretsCount ? ` (${calc.automatedTurretsCount} auto)` : ""} · Sensor ${rc.sensorOps} · Medic ${rc.medics}</span>` : `<span>Drives: <strong>${driveTons.toFixed(1)}t</strong> (Need Eng ${engReq}, Assigned Eng ${engTotal})</span>`;
      tabBodyHtml = `<div class="ops-subpanel">
        <div class="ops-metrics-row">
          <span>Staterooms: <strong>${ship.design.staterooms}</strong> (max ${ship.design.staterooms * 2} double-occ.)${cryoNote}</span>
          ${recNote}
        </div>
        <div class="ops-roster-list">${rosterHtml}</div>
        <form class="ops-assign-form" id="ops-assign-crew-form">
          <select id="ops-crew-actor">${actorOptions}</select>
          <select id="ops-crew-role">
            ${Store.SHIP_ROLES.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.label)} (${escapeHtml(r.requiredSkill)}, Cr ${r.salaryMonthly.toLocaleString()})</option>`).join("")}
          </select>
          <label class="field-check"><input type="checkbox" id="ops-crew-owner"><span>Owner/operator</span></label>
          <button class="button button-quiet" type="submit">Assign billet</button>
          <button class="button button-primary" type="button" id="ops-sync-jump">Sync crew to Jump Calc</button>
        </form>
      </div>`;
    } else if (activeShipOpsTab === "trade") {
      const availHtml = starportAvailability
        ? `<p class="ops-availability-readout">Starport ${escapeHtml(starportAvailability.port)} Availability: Freight <strong>${starportAvailability.freight}t</strong> · High <strong>${starportAvailability.high}</strong> · Mid <strong>${starportAvailability.middle}</strong> · Steerage <strong>${starportAvailability.steerage}</strong> · Low <strong>${starportAvailability.low}</strong></p>`
        : "";
      const lots = (ship.cargoManifest || []).filter((l) => l.status !== "sold");
      const lotsHtml = lots.length
        ? lots.map((lot) => `<div class="ops-roster-row">
            <div>
              <strong>${escapeHtml(lot.name)} (${lot.tons}t · ${escapeHtml(lot.kind)})</strong>
              <small>Cost Cr ${Number(lot.costTotal || 0).toLocaleString()} · Expected Sale Cr ${Number(lot.expectedRevenue || 0).toLocaleString()}</small>
            </div>
            <button class="button button-quiet vital-btn" type="button" data-sell-lot="${escapeHtml(lot.id)}">Deliver / Sell (+Cr ${Number(lot.expectedRevenue || 0).toLocaleString()})</button>
          </div>`).join("")
        : `<p class="jump-ops-hint">Cargo hold empty (${remainingCargo.toFixed(1)}t free).</p>`;

      const activeWorld = Store.getActiveWorld();
      const defaultPort = ["A", "B", "C", "D", "E"].includes(activeWorld?.starport) ? activeWorld.starport : "C";
      const specTradeHtml = window.WayfarerWorldsUI
        ? window.WayfarerWorldsUI.renderSpeculativeTradeWorkbench(ship, calc, crew)
        : "";

      tabBodyHtml = `<div class="ops-subpanel">
        <div class="ops-starport-bar">
          <label class="field"><span>Starport Class${activeWorld ? ` (Active: ${escapeHtml(activeWorld.name)})` : ""}</span>
            <select id="ops-starport-class">
              <option value="A" ${defaultPort === "A" ? "selected" : ""}>Class A (Excellent)</option>
              <option value="B" ${defaultPort === "B" ? "selected" : ""}>Class B (Good)</option>
              <option value="C" ${defaultPort === "C" ? "selected" : ""}>Class C (Routine)</option>
              <option value="D" ${defaultPort === "D" ? "selected" : ""}>Class D (Poor)</option>
              <option value="E" ${defaultPort === "E" ? "selected" : ""}>Class E (Frontier)</option>
            </select>
          </label>
          <label class="field"><span>Trip Parsecs</span><input id="ops-trade-parsecs" type="number" min="1" max="6" value="${Math.max(1, ship.design.jump || 1)}"></label>
          <button class="button button-quiet" type="button" id="ops-roll-port">Roll port availability</button>
        </div>
        ${availHtml}
        <div class="ops-split-grid">
          <div>
            <h4>Cargo hold (${totalCargoUsed.toFixed(1)} / ${Math.max(0, calc.cargoTonnage).toFixed(1)}t)</h4>
            <div class="ops-roster-list">${lotsHtml}</div>
            <form class="ops-assign-form" id="ops-add-cargo-form">
              <input id="ops-cargo-name" maxlength="60" placeholder="Lot / freight description" required>
              <select id="ops-cargo-kind">
                <option value="freight">Freight (Cr 1,000/t/psc)</option>
                <option value="mail">Mail Contract (Cr 25,000/t/psc)</option>
                <option value="spec">Speculative Trade</option>
              </select>
              <input id="ops-cargo-tons" type="number" min="1" max="5000" value="10" title="Tons">
              <input id="ops-cargo-sale" type="number" min="0" value="10000" title="Sale Cr (Speculative)">
              <button class="button button-quiet" type="submit">Load cargo</button>
            </form>
          </div>
          <div>
            <h4>Passenger manifest (Staterooms ${ship.design.staterooms} · Low Berths ${ship.design.lowBerths})</h4>
            <div class="form-grid">
              <label class="field"><span>High (Cr 10k/psc)</span><input type="number" min="0" data-pax-tier="high" value="${pax.high || 0}"></label>
              <label class="field"><span>Middle (Cr 8k/psc)</span><input type="number" min="0" data-pax-tier="middle" value="${pax.middle || 0}"></label>
              <label class="field"><span>Steerage (Cr 3k/psc)</span><input type="number" min="0" data-pax-tier="steerage" value="${pax.steerage || 0}"></label>
              <label class="field"><span>Low Berth (Cr 1k/psc)</span><input type="number" min="0" data-pax-tier="low" value="${pax.low || 0}"></label>
            </div>
            <div class="active-header-actions" style="margin-top:10px;">
              <button class="button button-primary" type="button" id="ops-collect-pax">Collect passage fares</button>
              <button class="button button-quiet" type="button" id="ops-thaw-low">Thaw Low Berths</button>
            </div>
          </div>
        </div>
        ${specTradeHtml}
      </div>`;
    } else {
      const parsecsVal = shipSettlementOpts.parsecs ?? Math.max(1, Number(ship.design.jump || 1));
      const econ = Store.computeMonthlyShipEconomics(ship, calc, crew, { ...shipSettlementOpts, parsecs: parsecsVal });
      const refFuel = Number(ship.fuelTons?.refined || 0);
      const unrefFuel = Number(ship.fuelTons?.unrefined || 0);
      const processorRate = calc.fuelProcessorTonsPerDay || 0;
      const refineDays = processorRate > 0 && unrefFuel > 0 ? Math.ceil(unrefFuel / processorRate) : 0;
      const scoopLabel = calc.hasFuelScoops ? "Scoops Fitted" : (ship.design.configuration === "distributed" ? "No Scoops (Distributed)" : "No Scoops");
      const netSign = econ.netShipChange >= 0 ? "+" : "-";
      const netClass = econ.netShipChange >= 0 ? "load-light" : "load-over";
      const curDateLabel = Store.getActiveCampaign().inGameDate || "1105-001";

      tabBodyHtml = `<div class="ops-subpanel">
        <div class="ops-metrics-row">
          <span>Treasury: <strong>Cr ${econ.startingTreasury.toLocaleString()}</strong></span>
          <span>Date: <strong>${escapeHtml(curDateLabel)}</strong></span>
          <span>Refined: <strong>${refFuel.toFixed(1)}t</strong> · Unrefined: <strong>${unrefFuel.toFixed(1)}t</strong> (Tank ${calc.fuelTonnage.toFixed(1)}t) · <strong>${processorRate ? `${processorRate}t/day` : "No processor"}</strong>${refineDays ? ` (~${refineDays}d to refine)` : ""} · ${scoopLabel}</span>
        </div>

        <div class="ops-settlement-card">
          <div class="ops-settlement-head">
            <div>
              <h4>Monthly Settlement Loop (+30 Days)</h4>
              <p class="jump-ops-hint">Settle freight/mail &amp; passage revenue, deduct mortgage/salaries/life support &amp; crew cost of living, advance the campaign calendar, and log to Session Journal.</p>
            </div>
            <label class="enc-mini-field"><span>Parsecs</span><input id="ops-settle-parsecs" type="number" min="1" max="12" value="${parsecsVal}"></label>
          </div>

          <div class="ops-settlement-options">
            <label class="field-check"><input type="checkbox" id="ops-ship-financed" ${ship.financed ? "checked" : ""}><span>Financed (1/320th cost/mo)</span></label>
            <label class="field-check"><input type="checkbox" id="ops-ship-luxury" ${ship.luxuryLifeSupport ? "checked" : ""}><span>Luxury Life Support (Cr 4k/mo, +1D High Pax A–C)</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-freight" ${shipSettlementOpts.settleFreight ? "checked" : ""}><span>Settle Freight/Mail (${econ.freightLotsCount})</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-pax" ${shipSettlementOpts.settlePassengers ? "checked" : ""}><span>Collect Passage (${econ.paxCount})</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-clear-pax" ${shipSettlementOpts.clearPassengers ? "checked" : ""}><span>Disembark Pax</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-living" ${shipSettlementOpts.settleLiving ? "checked" : ""}><span>Pay Crew Living</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-pc-sal" ${shipSettlementOpts.payPcSalaries ? "checked" : ""}><span>Credit PC Salaries</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-calendar" ${shipSettlementOpts.advanceCalendar ? "checked" : ""}><span>Advance Calendar +30d</span></label>
            <label class="field-check"><input type="checkbox" id="ops-settle-journal" ${shipSettlementOpts.logToJournal ? "checked" : ""}><span>Log to Session Journal</span></label>
          </div>

          <div class="ops-settlement-grid">
            <div class="ops-settlement-metric">
              <small>Revenue (${parsecsVal} psc)</small>
              <strong class="load-light">+Cr ${econ.totalRevenue.toLocaleString()}</strong>
              <span>Freight/Mail +Cr ${econ.freightRevenue.toLocaleString()} · Pax +Cr ${econ.paxRevenue.toLocaleString()}${econ.specLotsCount ? ` · ${econ.specLotsCount} spec held` : ""}</span>
            </div>
            <div class="ops-settlement-metric">
              <small>Ship Upkeep</small>
              <strong class="load-over">-Cr ${econ.totalUpkeep.toLocaleString()}</strong>
              <span>Sal Cr ${econ.salaries.toLocaleString()} · Mortg Cr ${econ.mortgage.toLocaleString()}${ship.financed ? ` (${econ.monthsPaidCurrent}/480)` : ""} · LS Cr ${econ.lifeSupport.toLocaleString()}</span>
            </div>
            <div class="ops-settlement-metric">
              <small>Net Ship Treasury</small>
              <strong class="${netClass}">${netSign}Cr ${Math.abs(econ.netShipChange).toLocaleString()}</strong>
              <span>After settlement: Cr ${econ.projectedTreasury.toLocaleString()}</span>
            </div>
            <div class="ops-settlement-metric">
              <small>Crew Cost of Living (${econ.crewLivingRows.length})</small>
              <strong>-Cr ${econ.totalLivingCost.toLocaleString()}</strong>
              <span>${econ.totalPcSalariesCredited > 0 ? `PC Salaries +Cr ${econ.totalPcSalariesCredited.toLocaleString()} · ` : ""}${econ.totalShortfall > 0 ? `Shortfall Cr ${econ.totalShortfall.toLocaleString()}!` : "All tiers covered"}</span>
            </div>
          </div>

          <p class="jump-ops-hint">Maintenance: <strong>${econ.monthsSinceMaintenance}/12 mo</strong> since service (Annual overhaul Cr ${econ.annualMaint.toLocaleString()}/yr)${econ.maintenanceOverdue ? ` · <strong class="load-over">OVERDUE CHECK DUE</strong>: 2D ${econ.engineerCheckDm >= 0 ? "+" : ""}${econ.engineerCheckDm} vs 8+ (${escapeHtml(econ.engineerLabel)})` : ""}.</p>

          <div class="ops-settlement-actions">
            <button class="button button-primary" type="button" id="ops-settle-month">Settle Month (${shipSettlementOpts.advanceCalendar ? "+30 Days" : "No Clock Advance"})</button>
            <button class="button button-quiet" type="button" id="ops-record-upkeep">Record Upkeep Only (-Cr ${econ.totalUpkeep.toLocaleString()})</button>
            <button class="button button-quiet" type="button" id="ops-annual-maint">Perform Annual Maint. (-Cr ${econ.annualMaint.toLocaleString()})</button>
          </div>
        </div>

        <div class="ops-split-grid">
          <div>
            <h4>Refueling &amp; Fuel Reserve</h4>
            <div class="ops-assign-form">
              <input id="ops-fuel-tons" type="number" min="1" max="2000" value="20" title="Fuel tons">
              <button class="button button-quiet" type="button" data-refuel="refined">Buy Refined (Cr 500/t)</button>
              <button class="button button-quiet" type="button" data-refuel="unrefined">Buy Unrefined (Cr 100/t)</button>
              <button class="button button-quiet" type="button" data-refuel="skim" ${ship.design.configuration === "distributed" ? "disabled title=\"Distributed hulls cannot skim gas giants\"" : (Store.getActiveWorld() && !Store.getActiveWorld().gasGiant ? `title="No gas giant charted in ${escapeHtml(Store.getActiveWorld().name)}"` : "")}>Gas Giant Skim${Store.getActiveWorld() && !Store.getActiveWorld().gasGiant ? " (None charted)" : " (Free)"}</button>
            </div>
          </div>
          <div>
            <h4>Treasury ledger</h4>
            <div class="ops-assign-form">
              <input id="ops-ledger-amt" type="number" value="5000">
              <input id="ops-ledger-desc" maxlength="60" placeholder="Reason (e.g. Patron retainer)">
              <button class="button button-quiet" type="button" id="ops-ledger-add">Post entry</button>
            </div>
            <div class="ops-roster-list" style="margin-top:8px;">
              ${(ship.ledger || []).slice(0, 8).map((row) => `<div class="ops-roster-row">
                <small>${escapeHtml(row.date)} · ${escapeHtml(row.description)}</small>
                <strong class="${row.amount >= 0 ? "load-light" : "load-over"}">${row.amount >= 0 ? "+" : ""}Cr ${row.amount.toLocaleString()}</strong>
              </div>`).join("") || `<p class="jump-ops-hint">No ledger transactions yet.</p>`}
            </div>
          </div>
        </div>
      </div>`;
    }

    shipOpsConsoleEl.innerHTML = `
      <div class="section-heading">
        <div>
          <p class="eyebrow">SHIP OPERATIONS CONSOLE</p>
          <h2 id="ship-ops-console-title">${escapeHtml(ship.name)}</h2>
        </div>
        <div class="ops-header-controls">
          <select id="ops-ship-select" class="catalog-category-filter" aria-label="Select ship for operations">
            ${ships.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === ship.id ? "selected" : ""}>${escapeHtml(s.name)} (${s.design.tonnage}t)</option>`).join("")}
          </select>
          <div class="theme-filter-tabs" role="group" aria-label="Ship operations tabs">
            <button class="theme-filter-tab ${activeShipOpsTab === "crew" ? "active" : ""}" type="button" data-ops-tab="crew">Crew</button>
            <button class="theme-filter-tab ${activeShipOpsTab === "trade" ? "active" : ""}" type="button" data-ops-tab="trade">Cargo &amp; Pax</button>
            <button class="theme-filter-tab ${activeShipOpsTab === "upkeep" ? "active" : ""}" type="button" data-ops-tab="upkeep">Treasury &amp; Fuel</button>
          </div>
        </div>
      </div>
      ${tabBodyHtml}
    `;
  }

  shipOpsConsoleEl?.addEventListener("change", (event) => {
    const ships = getCampaignShips();
    const ship = ships.find((s) => s.id === activeShipOpsId) || ships[0];
    if (!ship) return;
    if (event.target.id === "ops-ship-select") {
      activeShipOpsId = event.target.value;
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-ship-financed") {
      window.ShipManager.updateShip(ship.id, { financed: event.target.checked });
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-ship-luxury") {
      window.ShipManager.updateShip(ship.id, { luxuryLifeSupport: event.target.checked });
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-settle-parsecs") {
      shipSettlementOpts.parsecs = Math.max(1, Math.min(12, Number(event.target.value || 1)));
      renderShipOpsConsole();
      return;
    }
    const settleBoolMap = {
      "ops-settle-freight": "settleFreight",
      "ops-settle-pax": "settlePassengers",
      "ops-settle-clear-pax": "clearPassengers",
      "ops-settle-living": "settleLiving",
      "ops-settle-pc-sal": "payPcSalaries",
      "ops-settle-calendar": "advanceCalendar",
      "ops-settle-journal": "logToJournal"
    };
    if (settleBoolMap[event.target.id]) {
      shipSettlementOpts[settleBoolMap[event.target.id]] = event.target.checked;
      renderShipOpsConsole();
      return;
    }
    const paxInput = event.target.closest("[data-pax-tier]");
    if (paxInput) {
      const nextPax = { ...(ship.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 }), [paxInput.dataset.paxTier]: Math.max(0, Number(paxInput.value) || 0) };
      window.ShipManager.updateShip(ship.id, { passengerManifest: nextPax });
      renderShipOpsConsole();
      return;
    }
    window.WayfarerWorldsUI?.handleTradeChange(event, ship, renderShipOpsConsole);
  });

  shipOpsConsoleEl?.addEventListener("click", (event) => {
    const tabBtn = event.target.closest("[data-ops-tab]");
    if (tabBtn) {
      activeShipOpsTab = tabBtn.dataset.opsTab;
      renderShipOpsConsole();
      return;
    }
    const ships = getCampaignShips();
    const ship = ships.find((s) => s.id === activeShipOpsId) || ships[0];
    if (!ship) return;
    const calc = window.ShipManager.calculateDesign(ship.design);
    const crew = getCampaignCrew();
    if (window.WayfarerWorldsUI?.handleTradeClick(event, ship, calc, crew, recordShipLedger, renderShipOpsConsole)) {
      return;
    }

    if (event.target.id === "ops-sync-jump") {
      window.syncShipCrewToJump?.(ship.id);
      window.WayfarerApp?.showNotice(`Synced ${ship.name} specs & assigned crew to Jump Calculator.`);
      document.querySelector("#jump-ops-form")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const unassign = event.target.closest("[data-unassign-crew]");
    if (unassign) {
      const crewAssignments = (ship.crewAssignments || []).filter((a) => a.id !== unassign.dataset.unassignCrew);
      window.ShipManager.updateShip(ship.id, { crewAssignments });
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-roll-port") {
      const port = document.querySelector("#ops-starport-class")?.value || "C";
      const avail = typeof getAvailableFreightPassengers === "function" ? getAvailableFreightPassengers(port) : { freight: 0, high: 0, middle: 0, steerage: 0, low: 0 };
      let luxuryBonus = false;
      if (ship.luxuryLifeSupport && ["A", "B", "C"].includes(port)) {
        avail.high += rollD6(1).total;
        luxuryBonus = true;
      }
      starportAvailability = { port, ...avail };
      Store.publishRoll({ actorName: ship.name, source: "ship", formula: `Starport ${port} Traffic${luxuryBonus ? " (+Luxury)" : ""}`, dice: [], modifier: 0, total: avail.freight, outcome: `${avail.freight}t freight`, summary: `Port ${port}: ${avail.freight}t freight · H:${avail.high}${luxuryBonus ? "(+1D)" : ""} M:${avail.middle} S:${avail.steerage} L:${avail.low}` });
      renderShipOpsConsole();
      return;
    }
    const sellBtn = event.target.closest("[data-sell-lot]");
    if (sellBtn) {
      const lot = (ship.cargoManifest || []).find((l) => l.id === sellBtn.dataset.sellLot);
      if (!lot) return;
      const manifest = (ship.cargoManifest || []).map((l) => l.id === lot.id ? { ...l, status: "sold" } : l);
      const updated = recordShipLedger(ship, Number(lot.expectedRevenue || 0), `Delivered/Sold ${lot.name} (${lot.tons}t)`);
      window.ShipManager.updateShip(updated.id, { cargoManifest: manifest });
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-collect-pax") {
      const parsecs = Math.max(1, Number(document.querySelector("#ops-trade-parsecs")?.value || 1));
      const pax = ship.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 };
      const rev = typeof getPassengerRevenue === "function" ? getPassengerRevenue({ parsecs, ...pax }) : 0;
      if (rev > 0) recordShipLedger(ship, rev, `Passage fares (${parsecs} psc)`);
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-thaw-low") {
      const lowCount = Number(ship.passengerManifest?.low || 0);
      if (!lowCount) return;
      const { dice, total } = rollD6(2);
      const success = total >= 6;
      Store.publishRoll({ actorName: ship.name, source: "ship", formula: "2D Low Berth Revival (6+)", dice, modifier: 0, total, target: 6, outcome: success ? `${lowCount} Revived` : "Casualty!", summary: `Low Berth thaw (${lowCount} berths): ${total} vs 6+` });
      toggleRollDrawer(true);
      return;
    }
    if (event.target.id === "ops-settle-month") {
      const campaign = Store.getActiveCampaign();
      const crew = getCampaignCrew();
      const parsecsVal = shipSettlementOpts.parsecs ?? Math.max(1, Number(ship.design.jump || 1));
      const econ = Store.computeMonthlyShipEconomics(ship, calc, crew, { ...shipSettlementOpts, parsecs: parsecsVal });
      const beforeDate = campaign.inGameDate || Store.formatCampaignDate(campaign.calendarYear, campaign.calendarMonth, campaign.calendarDay);
      const updatedCamp = shipSettlementOpts.advanceCalendar
        ? Store.advanceCampaignCalendar(campaign.id, 30)
        : campaign;
      const afterDate = updatedCamp.inGameDate || beforeDate;

      let maintenanceNote = "";
      if (econ.maintenanceOverdue) {
        const { dice, total: raw } = rollD6(2);
        const mod = econ.engineerCheckDm;
        const total = raw + mod;
        const ok = raw === 12 || (raw !== 2 && total >= 8);
        maintenanceNote = ok
          ? `Overdue check passed (${total} vs 8+)`
          : `SYSTEM MISHAP (${total} vs 8+ — roll 1 ship Hit!)`;
        Store.publishRoll({
          actorName: ship.name,
          source: "ship",
          formula: `Overdue Maint. (Eng ${mod >= 0 ? `+${mod}` : mod} vs 8+)`,
          dice,
          modifier: mod,
          total,
          target: 8,
          outcome: ok ? "Held together" : "System Mishap!",
          summary: `Overdue maintenance (${econ.nextMonthsSinceMaintenance} mo): [${dice.join("+")}]${mod >= 0 ? `+${mod}` : mod} = ${total} vs 8+ -> ${maintenanceNote}`
        });
      }

      const nextManifest = shipSettlementOpts.settleFreight
        ? (ship.cargoManifest || []).map((l) => (l.status !== "sold" && (l.kind === "freight" || l.kind === "mail")) ? { ...l, status: "sold" } : l)
        : (ship.cargoManifest || []);
      const nextPax = (shipSettlementOpts.settlePassengers && shipSettlementOpts.clearPassengers)
        ? { high: 0, middle: 0, steerage: 0, low: 0 }
        : (ship.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 });

      const newLedgerRows = [];
      if (econ.totalRevenue > 0) {
        newLedgerRows.push({
          id: crypto.randomUUID(),
          date: afterDate,
          amount: econ.totalRevenue,
          description: `Monthly Settlement Revenue (Freight/Mail Cr ${econ.freightRevenue.toLocaleString()}, Pax Cr ${econ.paxRevenue.toLocaleString()})`
        });
      }
      if (econ.totalUpkeep > 0) {
        newLedgerRows.push({
          id: crypto.randomUUID(),
          date: afterDate,
          amount: -econ.totalUpkeep,
          description: `Monthly Upkeep (Sal ${econ.salaries.toLocaleString()}, Mortg ${econ.mortgage.toLocaleString()}, LS ${econ.lifeSupport.toLocaleString()})`
        });
      }

      window.ShipManager.updateShip(ship.id, {
        treasuryCredits: econ.projectedTreasury,
        monthsPaid: econ.nextMonthsPaid,
        monthsSinceMaintenance: econ.nextMonthsSinceMaintenance,
        cargoManifest: nextManifest,
        passengerManifest: nextPax,
        ledger: [...newLedgerRows, ...(ship.ledger || [])].slice(0, 60)
      });

      econ.crewLivingRows.forEach((row) => {
        if (row.salaryIncome === 0 && row.livingCost === 0) return;
        const char = crew.find((c) => c.id === row.characterId);
        if (!char) return;
        window.WayfarerCharacters?.updateCharacter(char.id, {
          playState: { ...(char.playState || {}), credits: row.nextCredits }
        });
      });

      const netSign = econ.netShipChange >= 0 ? "+" : "-";
      Store.publishRoll({
        actorName: ship.name,
        source: "ship",
        formula: "Monthly Settlement (+30d)",
        dice: [],
        modifier: 0,
        total: econ.netShipChange,
        outcome: `${netSign}Cr ${Math.abs(econ.netShipChange).toLocaleString()}`,
        summary: `Settled ${ship.name} (${beforeDate} -> ${afterDate}): Rev +Cr ${econ.totalRevenue.toLocaleString()}, Upkeep -Cr ${econ.totalUpkeep.toLocaleString()}, Crew Living -Cr ${econ.totalLivingCost.toLocaleString()} · Treasury Cr ${econ.projectedTreasury.toLocaleString()}`
      });

      if (shipSettlementOpts.logToJournal) {
        Store.appendMonthlySettlementToJournal(campaign.id, {
          ...econ,
          shipName: ship.name,
          financed: Boolean(ship.financed),
          beforeDate,
          afterDate,
          maintenanceNote
        });
      }

      renderShipOpsConsole();
      renderCampaignView();
      renderActiveView();
      window.WayfarerApp?.showNotice(`Settled month for ${ship.name}: Net ${netSign}Cr ${Math.abs(econ.netShipChange).toLocaleString()}${shipSettlementOpts.advanceCalendar ? ` · Date ${afterDate}` : ""}.`);
      return;
    }
    if (event.target.id === "ops-record-upkeep") {
      const crew = getCampaignCrew();
      const econ = Store.computeMonthlyShipEconomics(ship, calc, crew, { settleFreight: false, settlePassengers: false, settleLiving: false });
      const updated = recordShipLedger(ship, -econ.totalUpkeep, `Monthly Upkeep (Sal ${econ.salaries.toLocaleString()}, Mortg ${econ.mortgage.toLocaleString()}, LS ${econ.lifeSupport.toLocaleString()})`);
      window.ShipManager.updateShip(updated.id, { monthsPaid: econ.nextMonthsPaid, monthsSinceMaintenance: econ.nextMonthsSinceMaintenance });
      if (econ.maintenanceOverdue) {
        const { dice, total: raw } = rollD6(2);
        const mod = econ.engineerCheckDm;
        const total = raw + mod;
        const ok = raw === 12 || (raw !== 2 && total >= 8);
        Store.publishRoll({ actorName: ship.name, source: "ship", formula: `Overdue Maint. (Eng ${mod >= 0 ? `+${mod}` : mod} vs 8+)`, dice, modifier: mod, total, target: 8, outcome: ok ? "Held together" : "System Failure!", summary: `Skipped annual maintenance (${econ.nextMonthsSinceMaintenance} mo): [${dice.join("+")}]${mod >= 0 ? `+${mod}` : mod} = ${total} vs 8+` });
      }
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-annual-maint") {
      const annualMaint = typeof getAnnualMaintenance === "function" ? Math.round(getAnnualMaintenance(calc.totalCost)) : 0;
      const updated = recordShipLedger(ship, -annualMaint, "Annual Maintenance Overhaul");
      window.ShipManager.updateShip(updated.id, { monthsSinceMaintenance: 0 });
      renderShipOpsConsole();
      return;
    }
    const refuelBtn = event.target.closest("[data-refuel]");
    if (refuelBtn) {
      const kind = refuelBtn.dataset.refuel;
      const tons = Math.max(1, Number(document.querySelector("#ops-fuel-tons")?.value || 0));
      const nextFuel = { refined: Number(ship.fuelTons?.refined || 0), unrefined: Number(ship.fuelTons?.unrefined || 0) };
      if (kind === "refined") {
        nextFuel.refined += tons;
        const updated = recordShipLedger(ship, -(tons * 500), `Purchased ${tons}t Refined Fuel`);
        window.ShipManager.updateShip(updated.id, { fuelTons: nextFuel });
      } else if (kind === "unrefined") {
        nextFuel.unrefined += tons;
        const updated = recordShipLedger(ship, -(tons * 100), `Purchased ${tons}t Unrefined Fuel`);
        window.ShipManager.updateShip(updated.id, { fuelTons: nextFuel });
      } else {
        nextFuel.unrefined += tons;
        window.ShipManager.updateShip(ship.id, { fuelTons: nextFuel });
      }
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-ledger-add") {
      const amt = Number(document.querySelector("#ops-ledger-amt")?.value || 0);
      const desc = document.querySelector("#ops-ledger-desc")?.value.trim() || "Ship transaction";
      if (!amt) return;
      recordShipLedger(ship, amt, desc);
      renderShipOpsConsole();
    }
  });

  shipOpsConsoleEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    const ships = getCampaignShips();
    const ship = ships.find((s) => s.id === activeShipOpsId) || ships[0];
    if (!ship) return;
    if (event.target.id === "ops-assign-crew-form") {
      const val = document.querySelector("#ops-crew-actor")?.value;
      const role = document.querySelector("#ops-crew-role")?.value;
      const owner = document.querySelector("#ops-crew-owner")?.checked || false;
      if (!val || !role) return;
      const [kind, id] = val.split(":");
      const assignment = { id: crypto.randomUUID(), role, owner, characterId: kind === "char" ? id : "", robotId: kind === "bot" ? id : "" };
      window.ShipManager.updateShip(ship.id, { crewAssignments: [...(ship.crewAssignments || []), assignment] });
      renderShipOpsConsole();
      return;
    }
    if (event.target.id === "ops-add-cargo-form") {
      const name = document.querySelector("#ops-cargo-name")?.value.trim();
      const kind = document.querySelector("#ops-cargo-kind")?.value || "freight";
      const tons = Math.max(1, Number(document.querySelector("#ops-cargo-tons")?.value || 1));
      const parsecs = Math.max(1, Number(document.querySelector("#ops-trade-parsecs")?.value || 1));
      const expectedRevenue = kind === "freight"
        ? (typeof getFreightRevenue === "function" ? getFreightRevenue(parsecs, tons) : tons * 1000 * parsecs)
        : kind === "mail"
          ? (typeof getMailRevenue === "function" ? getMailRevenue(parsecs, tons) : tons * 25000 * parsecs)
          : Number(document.querySelector("#ops-cargo-sale")?.value || 0);
      const lot = { id: crypto.randomUUID(), name, kind, tons, costTotal: 0, expectedRevenue, status: "loaded" };
      window.ShipManager.updateShip(ship.id, { cargoManifest: [...(ship.cargoManifest || []), lot] });
      renderShipOpsConsole();
    }
  });

  // ---------------------------------------------------------------------------
  // 6. GM TOOLS (#gm-view: Robot Designer + Space Combat Runner)
  // ---------------------------------------------------------------------------
  const gmViewEl = document.querySelector("#gm-view");

  function renderGmView() {
    if (!gmViewEl) return;
    const campaign = Store.getActiveCampaign();
    let bodyHtml = "";

    if (activeGmTab === "robots") {
      const calc = Store.calculateRobotDesign(robotDraft);
      const savedBots = Store.getRobots(campaign.id);
      const modsHtml = Store.ROBOT_MODIFICATIONS.map((m) => {
        const count = Number(robotDraft.mods?.[m.id] || 0);
        return `<div class="robot-mod-row">
          <div>
            <strong>${escapeHtml(m.label)}</strong>
            <small>${m.bp} BP · TL${m.tl} · Cr ${m.cost.toLocaleString()} · Max ${m.max}</small>
          </div>
          <div class="vital-steppers">
            <button class="text-button" type="button" data-bot-mod="${escapeHtml(m.id)}" data-delta="-1" ${count <= 0 ? "disabled" : ""}>-</button>
            <span>${count}</span>
            <button class="text-button" type="button" data-bot-mod="${escapeHtml(m.id)}" data-delta="1" ${count >= m.max ? "disabled" : ""}>+</button>
          </div>
        </div>`;
      }).join("");

      const savedBotsHtml = savedBots.length
        ? savedBots.map((bot) => {
            const d = Store.calculateRobotDesign(bot);
            return `<article class="character-card ${bot.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
              <div class="item-card-content">
                <div class="card-top">
                  <span class="avatar item-avatar" aria-hidden="true">✳</span>
                  <span class="item-title-group">
                    <span class="card-label">${escapeHtml(d.type.label.toUpperCase())} · TL${d.tl}${bot.hiddenFromPlayers ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>` : ""}</span>
                    <strong class="character-name">${escapeHtml(bot.name)}</strong>
                  </span>
                </div>
                <div class="item-meta"><span>${d.chassis.massKg}kg</span><span>STA ${d.chassis.stamina} / LB ${d.chassis.lifeblood}</span><span>AR ${d.totalArmor}</span><span>${d.totalCost === null ? "Priceless" : `Cr ${d.totalCost.toLocaleString()}`}</span></div>
                <p class="item-description">${escapeHtml(d.cpu.label)} · Speed ${d.speed}m · Sensors ${d.sensors >= 0 ? "+" : ""}${d.sensors}</p>
              </div>
              <div class="card-actions">
                <button class="text-button" type="button" data-deploy-bot="${escapeHtml(bot.id)}">Deploy to Encounter</button>
                <button class="text-button" type="button" data-toggle-bot-hidden="${escapeHtml(bot.id)}">${bot.hiddenFromPlayers ? "Show" : "Hide"}</button>
                <button class="text-button" type="button" data-load-bot="${escapeHtml(bot.id)}">Edit</button>
                <button class="text-button" type="button" data-delete-bot="${escapeHtml(bot.id)}">Delete</button>
              </div>
            </article>`;
          }).join("")
        : `<p class="jump-ops-hint">No robots saved in ${escapeHtml(campaign.name)} yet.</p>`;

      bodyHtml = `<div class="gm-robot-layout">
        <div class="jump-ops-fieldset">
          <div class="section-heading" style="margin-bottom:8px;">
            <div><p class="eyebrow">5-STEP ROBOT CONSTRUCTOR</p><h2>Build robot or drone</h2></div>
            <div class="robot-presets">
              ${Store.SAMPLE_BOTS.map((b, i) => `<button class="text-button" type="button" data-sample-bot="${i}">${escapeHtml(b.name)}</button>`).join("")}
            </div>
          </div>
          <div class="form-grid">
            <label class="field"><span>Unit name</span><input id="bot-name" value="${escapeHtml(robotDraft.name)}"></label>
            <label class="field"><span>1. Chassis size</span>
              <select id="bot-chassis">
                ${Store.ROBOT_CHASSIS.map((ch) => `<option value="${escapeHtml(ch.id)}" ${ch.id === robotDraft.chassisId ? "selected" : ""}>${escapeHtml(ch.label)} (${ch.buildPoints} BP, Cr ${ch.cost.toLocaleString()})</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>2. CPU</span>
              <select id="bot-cpu">
                ${Store.ROBOT_CPUS.map((cpu) => `<option value="${escapeHtml(cpu.id)}" ${cpu.id === robotDraft.cpuId ? "selected" : ""}>${escapeHtml(cpu.label)} (TL${cpu.tl}, ${cpu.priceless ? "Priceless" : `Cr ${cpu.cost.toLocaleString()}`})</option>`).join("")}
              </select>
            </label>
            <label class="field"><span>3. Robot type</span>
              <select id="bot-type">
                ${Store.ROBOT_TYPES.map((t) => `<option value="${escapeHtml(t.id)}" ${t.id === robotDraft.typeId ? "selected" : ""}>${escapeHtml(t.label)} (TL${t.tl}, ×${t.multiplier})</option>`).join("")}
              </select>
            </label>
            <label class="custom-characteristics-toggle field-wide">
              <input id="bot-hidden" type="checkbox" ${robotDraft.hiddenFromPlayers ? "checked" : ""}>
              <span><strong>Hide unit from players (GM only)</strong><small>Omit hostile drones or ambush bots in Player View.</small></span>
            </label>
          </div>
          <p class="eyebrow" style="margin-top:10px;">4. MODIFICATIONS (${calc.usedBp} / ${calc.maxBp} BP)</p>
          <div class="robot-mod-grid">${modsHtml}</div>
          <div class="derived-characteristics">
            <span>Tech Level <strong>TL${calc.tl}</strong></span>
            <span>Stamina / Lifeblood <strong>${calc.chassis.stamina} / ${calc.chassis.lifeblood}</strong></span>
            <span>Armor <strong>${calc.totalArmor}</strong></span>
            <span>Speed <strong>${calc.speed}m</strong></span>
            <span>Cost <strong>${calc.totalCost === null ? "Priceless" : `Cr ${calc.totalCost.toLocaleString()}`}</strong></span>
          </div>
          ${calc.errors.length ? `<p class="character-form-error" style="margin-top:8px;">${calc.errors.map(escapeHtml).join(" ")}</p>` : ""}
          <div class="dialog-actions">
            <button class="button button-primary" type="button" id="save-bot-button" ${calc.errors.length ? "disabled" : ""}>${editingRobotId ? "Update saved bot" : "Save robot to campaign"}</button>
          </div>
        </div>
        <section class="roster-section">
          <div class="section-heading"><div><p class="eyebrow">CAMPAIGN ROBOTS</p><h2>Saved units</h2></div></div>
          <div class="character-grid">${savedBotsHtml}</div>
        </section>
      </div>`;
    } else if (activeGmTab === "calendar") {
      const curYear = Number(campaign.calendarYear) || 1105;
      const curMonth = Math.min(12, Math.max(1, Number(campaign.calendarMonth) || 1));
      const curDay = Math.min(30, Math.max(1, Number(campaign.calendarDay) || 1));
      const viewYear = calendarViewYear ?? curYear;
      const viewMonth = calendarViewMonth ?? curMonth;
      const selectedDay = calendarSelectedDay ?? curDay;
      const allEvents = Store.getCalendarEvents(campaign.id, true);
      const editingEv = editingEventId ? allEvents.find((e) => e.id === editingEventId) : null;
      const curScore = curYear * 360 + (curMonth - 1) * 30 + curDay;

      const dayCellsHtml = Array.from({ length: 30 }, (_, idx) => {
        const d = idx + 1;
        const dayEvents = allEvents.filter((e) => Number(e.year) === viewYear && Number(e.month) === viewMonth && Number(e.day) === d);
        const isToday = viewYear === curYear && viewMonth === curMonth && d === curDay;
        const isSelected = d === selectedDay;
        const previewHtml = dayEvents.slice(0, 2).map((ev) => (
          `<span class="cal-event-dot ${ev.completed ? "is-done" : ""} ${ev.hiddenFromPlayers ? "is-gm-only" : ""}">${ev.hiddenFromPlayers ? "[GM] " : ""}${escapeHtml(ev.title)}</span>`
        )).join("") + (dayEvents.length > 2 ? `<span class="cal-more">+${dayEvents.length - 2} more</span>` : "");

        return `<button class="calendar-day-cell ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" type="button" data-cal-select-day="${d}">
          <span class="cal-day-num">${String(d).padStart(2, "0")}${isToday ? " · NOW" : ""}</span>
          <span class="cal-day-events">${previewHtml}</span>
        </button>`;
      }).join("");

      const filteredEvents = allEvents.filter((ev) => {
        const evScore = (Number(ev.year) || 0) * 360 + ((Number(ev.month) || 1) - 1) * 30 + (Number(ev.day) || 1);
        if (calendarFilter === "upcoming") return !ev.completed && evScore >= curScore;
        if (calendarFilter === "today") return evScore === curScore;
        if (calendarFilter === "hidden") return Boolean(ev.hiddenFromPlayers);
        if (calendarFilter === "completed") return Boolean(ev.completed);
        return true;
      });

      const agendaHtml = filteredEvents.length
        ? filteredEvents.map((ev) => {
            const evScore = (Number(ev.year) || 0) * 360 + ((Number(ev.month) || 1) - 1) * 30 + (Number(ev.day) || 1);
            const diff = evScore - curScore;
            const timing = diff === 0 ? "Today" : diff > 0 ? `+${diff}d` : `${diff}d`;
            return `<article class="beat-row ${ev.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
              <div>
                <strong class="${ev.completed ? "is-done" : ""}">${escapeHtml(ev.title)}</strong>
                <div class="schedule-meta-line">${escapeHtml(Store.formatCampaignDate(ev.year, ev.month, ev.day))} (${timing}) · ${escapeHtml(ev.category)}${ev.hiddenFromPlayers ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>` : " · Public"}</div>
                ${ev.notes ? `<p class="schedule-note">${escapeHtml(ev.notes)}</p>` : ""}
              </div>
              <div class="session-card-actions">
                <button class="text-button" type="button" data-cal-done="${escapeHtml(ev.id)}">${ev.completed ? "Reopen" : "Complete"}</button>
                <button class="text-button" type="button" data-cal-toggle-hidden="${escapeHtml(ev.id)}">${ev.hiddenFromPlayers ? "Show" : "Hide"}</button>
                <button class="text-button" type="button" data-cal-edit="${escapeHtml(ev.id)}">Edit</button>
                <button class="text-button" type="button" data-cal-delete="${escapeHtml(ev.id)}">Delete</button>
              </div>
            </article>`;
          }).join("")
        : `<p class="jump-ops-hint">No campaign events match this filter.</p>`;

      bodyHtml = `<div class="calendar-workspace">
        <div class="jump-ops-fieldset">
          <div class="calendar-toolbar">
            <div>
              <p class="eyebrow">CURRENT CAMPAIGN DATE</p>
              <h3>${escapeHtml(Store.formatCampaignDate(curYear, curMonth, curDay))}</h3>
            </div>
            <div class="calendar-time-steppers">
              <button class="button button-quiet vital-btn" type="button" data-cal-advance="-1">-1 Day</button>
              <button class="button button-primary vital-btn" type="button" data-cal-advance="1">+1 Day</button>
              <button class="button button-quiet vital-btn" type="button" data-cal-advance="7">+7d Jump</button>
              <button class="button button-quiet vital-btn" type="button" data-cal-advance="30">+30d Month</button>
            </div>
          </div>

          <div class="calendar-month-nav">
            <button class="button button-quiet vital-btn" type="button" id="cal-prev-month">◀ Prev Month</button>
            <div class="calendar-month-title">
              <strong>Year ${viewYear} · Month ${viewMonth} of 12</strong>
              <small>Days ${String((viewMonth - 1) * 30 + 1).padStart(3, "0")}–${String(viewMonth * 30).padStart(3, "0")}</small>
            </div>
            <button class="button button-quiet vital-btn" type="button" id="cal-next-month">Next Month ▶</button>
          </div>

          <div class="calendar-grid">${dayCellsHtml}</div>
        </div>

        <div class="ops-split-grid">
          <form class="jump-ops-fieldset" id="calendar-event-form">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">${editingEv ? "EDIT EVENT" : "SCHEDULE EVENT"}</p><h2>${editingEv ? escapeHtml(editingEv.title) : `Year ${viewYear} · M${viewMonth} D${String(selectedDay).padStart(2, "0")}`}</h2></div>
              ${editingEv ? `<button class="text-button" type="button" id="cal-cancel-edit">Cancel</button>` : ""}
            </div>
            <div class="form-grid">
              <label class="field field-wide"><span>Event title <span class="required-mark">*</span></span><input id="cal-ev-title" required maxlength="100" value="${escapeHtml(editingEv?.title || "")}" placeholder="e.g. Imperial Patrol Sweep / Jump Arrival"></label>
              <label class="field"><span>Year</span><input id="cal-ev-year" type="number" min="1" max="9999" value="${editingEv ? editingEv.year : viewYear}"></label>
              <label class="field"><span>Month (1–12)</span><input id="cal-ev-month" type="number" min="1" max="12" value="${editingEv ? editingEv.month : viewMonth}"></label>
              <label class="field"><span>Day (1–30)</span><input id="cal-ev-day" type="number" min="1" max="30" value="${editingEv ? editingEv.day : selectedDay}"></label>
              <label class="field"><span>Category</span>
                <select id="cal-ev-category">
                  ${["Mission", "Upkeep / Jump", "Faction / Patron", "World / Hazard", "GM Secret"].map((cat) => (
                    `<option value="${cat}" ${(editingEv?.category || "Mission") === cat ? "selected" : ""}>${cat}</option>`
                  )).join("")}
                </select>
              </label>
              <label class="field field-wide"><span>Details / Triggers</span><textarea id="cal-ev-notes" rows="3" maxlength="800" placeholder="What happens on this date, consequences if ignored...">${escapeHtml(editingEv?.notes || "")}</textarea></label>
              <label class="custom-characteristics-toggle field-wide">
                <input id="cal-ev-hidden" type="checkbox" ${editingEv?.hiddenFromPlayers ? "checked" : ""}>
                <span><strong>Hide event from players (GM only)</strong><small>Hidden events only show in GM View and are stripped from player exports.</small></span>
              </label>
            </div>
            <div class="dialog-actions">
              <button class="button button-quiet" type="button" id="cal-quick-jump">Quick: +7d Jump</button>
              <button class="button button-quiet" type="button" id="cal-quick-upkeep">Quick: +30d Upkeep</button>
              <button class="button button-primary" type="submit">${editingEv ? "Update event" : "Save event"}</button>
            </div>
          </form>

          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">EVENT AGENDA</p><h2>Tracked dates (${allEvents.length})</h2></div>
              <select id="cal-agenda-filter" class="catalog-category-filter" aria-label="Filter calendar events">
                <option value="upcoming" ${calendarFilter === "upcoming" ? "selected" : ""}>Upcoming</option>
                <option value="today" ${calendarFilter === "today" ? "selected" : ""}>Today</option>
                <option value="all" ${calendarFilter === "all" ? "selected" : ""}>All events</option>
                <option value="hidden" ${calendarFilter === "hidden" ? "selected" : ""}>GM Hidden only</option>
                <option value="completed" ${calendarFilter === "completed" ? "selected" : ""}>Completed</option>
              </select>
            </div>
            <div class="beat-list">${agendaHtml}</div>
          </div>
        </div>
      </div>`;
    } else if (activeGmTab === "worlds") {
      bodyHtml = window.WayfarerWorldsUI
        ? window.WayfarerWorldsUI.renderWorldsWorkbench(campaign)
        : `<p class="jump-ops-hint">World rules module not loaded.</p>`;
    } else if (activeGmTab === "encounters") {
      bodyHtml = window.WayfarerPhaseCUI
        ? window.WayfarerPhaseCUI.renderEncountersTab(campaign)
        : `<p class="jump-ops-hint">Phase C encounters module not loaded.</p>`;
    } else if (activeGmTab === "prep") {
      bodyHtml = window.WayfarerPhaseCUI
        ? window.WayfarerPhaseCUI.renderPrepTab(campaign)
        : `<p class="jump-ops-hint">Phase C GM prep module not loaded.</p>`;
    } else {
      const combat = Store.getSpaceCombat(campaign.id);
      const ships = getCampaignShips();
      const commonShips = typeof COMMON_SHIP_DESIGNS !== "undefined" ? COMMON_SHIP_DESIGNS : [];
      const combatants = combat.combatants || [];
      const ladder = combatants.slice().sort((a, b) => (b.roundState.position - a.roundState.position) || a.name.localeCompare(b.name));
      const activeShip = combatants.find((c) => c.id === combat.activeShipId) || ladder[0] || null;
      if (activeShip && combat.activeShipId !== activeShip.id) {
        combat.activeShipId = activeShip.id;
      }
      const otherShips = combatants.filter((c) => c.id !== activeShip?.id && !c.damage?.destroyed && !c.roundState?.disengaged);
      if (!otherShips.some((c) => c.id === combatTargetShipId)) {
        combatTargetShipId = otherShips.find((c) => activeShip && c.side !== activeShip.side)?.id || otherShips[0]?.id || "";
      }
      const targetShip = combatants.find((c) => c.id === combatTargetShipId) || null;

      const formatDm = (val) => `${val >= 0 ? "+" : ""}${val}`;
      const armorLabels = { unarmored: "Unarmored", light: "Light", heavy: "Heavy", massive: "Massive" };
      const sideLabels = { ally: "ALLY", hostile: "HOSTILE", neutral: "NEUTRAL" };

      const summarizeShipConditions = (ship, stats) => {
        const notes = [];
        if (ship.damage.destroyed) notes.push("DESTROYED");
        if (ship.roundState.disengaged) notes.push("DISENGAGED");
        if (ship.roundState.evasivePenalty) notes.push(`Evasive ${ship.roundState.evasivePenalty}`);
        if (ship.roundState.sandPenalty) notes.push(`Sand ${ship.roundState.sandPenalty}`);
        if (ship.roundState.captainPool > 0) notes.push(`Cap Pool +${ship.roundState.captainPool}`);
        if (ship.roundState.attackVectorPool > 0) notes.push(`Vector +${ship.roundState.attackVectorPool}`);
        if (ship.roundState.sensorLocks?.length) {
          const lockNames = ship.roundState.sensorLocks
            .map((tid) => combatants.find((x) => x.id === tid)?.name)
            .filter(Boolean)
            .join(", ");
          if (lockNames) notes.push(`Locked: ${lockNames}`);
        }
        if (ship.shields.force > 0) notes.push(ship.forceFieldActive ? "Force Field UP" : "Force Field DOWN");
        if (ship.damage.powerPlant) notes.push(`PP ${ship.damage.powerPlant}/3`);
        if (ship.damage.maneuverDrive) notes.push(`MD ${ship.damage.maneuverDrive}/3`);
        if (ship.damage.jumpDrive) notes.push(`JD ${ship.damage.jumpDrive}/3`);
        if (ship.damage.sensors) notes.push(`Sens ${ship.damage.sensors}/3`);
        if (ship.damage.bridge) notes.push(`${ship.hullClass === "smallCraft" ? "Cockpit" : "Bridge"} ${ship.damage.bridge}/3`);
        if (ship.damage.electronics) notes.push("Elec -2");
        if (ship.damage.breaches) notes.push(`Breach ×${ship.damage.breaches}`);
        if (stats.graviticOutgoingPenalty) notes.push("Gravitic TL13 DM-1");
        return notes.join(" · ");
      };

      const ladderHtml = ladder.length
        ? ladder.map((c, idx) => {
            const st = Store.getSpaceCombatantStats(c);
            const isSelected = activeShip?.id === c.id;
            const condLine = summarizeShipConditions(c, st);
            const shieldParts = [];
            if (c.shields.meson > 0) shieldParts.push("Meson");
            if (c.shields.damper > 0) shieldParts.push("Damper");
            if (c.shields.gravitic > 0) shieldParts.push("Gravitic");
            if (c.shields.force > 0) shieldParts.push("Force");
            return `<div class="combat-ladder-row ${isSelected ? "is-active-combatant" : ""} ${c.damage.destroyed ? "is-destroyed-combatant" : ""}" data-combat-select="${escapeHtml(c.id)}">
              <span class="combat-rank-num">#${idx + 1}</span>
              <div>
                <div class="combat-row-title">
                  <strong>${escapeHtml(c.name)}</strong>
                  <span class="combat-side-tag side-${escapeHtml(c.side)}">${sideLabels[c.side] || "HOSTILE"}</span>
                </div>
                <small class="combat-mono-meta">${armorLabels[c.armor] || "Unarmored"} · ${c.hullClass === "smallCraft" ? "Small Craft" : `${c.tonnage}t Starship`} · Thrust ${st.effectiveThrust}/${c.baseThrust}G · Sens ${formatDm(st.effectiveSensorDm)}${shieldParts.length ? ` · ${shieldParts.join("/")}` : ""}</small>
                ${condLine ? `<small class="combat-condition-line">${escapeHtml(condLine)}</small>` : ""}
              </div>
              <strong class="combat-pos-value">Pos ${c.roundState.position}</strong>
              <button class="text-button" type="button" data-combat-remove="${escapeHtml(c.id)}">Remove</button>
            </div>`;
          }).join("")
        : `<p class="jump-ops-hint">Add a saved campaign ship, Cepheus template, or custom contact to begin Space Combat.</p>`;

      const inboundList = combat.inboundMissiles || [];
      const dueMissilesCount = inboundList.filter((m) => m.impactRound <= combat.round && m.count > 0).length;
      const inboundHtml = inboundList.length
        ? inboundList.map((m) => {
            const isDue = m.impactRound <= combat.round;
            return `<div class="combat-salvo-row ${isDue ? "is-due" : ""}">
              <div>
                <strong>${m.count}× ${escapeHtml(m.weaponLabel)}</strong>
                <small>${escapeHtml(m.attackerName)} → ${escapeHtml(m.targetName)} · ${isDue ? "DUE END OF THIS ROUND" : `Impacts end of Rd ${m.impactRound}`}${m.nuclear ? " · Nuclear" : ""}${m.smart ? (m.retried ? " · Smart (Retry)" : " · Smart") : ""}</small>
              </div>
              <div class="combat-salvo-actions">
                <button class="button button-quiet" type="button" data-resolve-salvo="${escapeHtml(m.id)}">Resolve 4+</button>
                <button class="text-button" type="button" data-delete-salvo="${escapeHtml(m.id)}">Clear</button>
              </div>
            </div>`;
          }).join("")
        : `<p class="jump-ops-hint">No missiles or torpedoes currently in flight.</p>`;

      let activeConsoleHtml = `<div class="jump-ops-fieldset">
        <div class="section-heading" style="margin-bottom:8px;">
          <div><p class="eyebrow">ACTIVE SHIP CONSOLE</p><h2>Select or add a vessel</h2></div>
        </div>
        <p class="jump-ops-hint">Select any vessel from the Position Ladder on the left to run Captain, Pilot, Sensor, Gunner, and Engineer station actions.</p>
      </div>`;

      if (activeShip) {
        const aStats = Store.getSpaceCombatantStats(activeShip);
        const capPool = activeShip.roundState.captainPool || 0;
        const vecPool = activeShip.roundState.attackVectorPool || 0;
        if (combatCapSpend > capPool) combatCapSpend = capPool;
        if (combatVecSpend > vecPool) combatVecSpend = vecPool;

        const targetOptionsHtml = otherShips.length
          ? otherShips.map((o) => `<option value="${escapeHtml(o.id)}" ${o.id === targetShip?.id ? "selected" : ""}>${escapeHtml(o.name)} (${sideLabels[o.side]} · Pos ${o.roundState.position} · ${armorLabels[o.armor]})</option>`).join("")
          : `<option value="">No opposing active contacts</option>`;

        const targetInboundToActive = inboundList.filter((m) => m.targetId === activeShip.id && m.count > 0);
        const activeWeapons = activeShip.weapons || [];
        const shipLockedTarget = targetShip && (activeShip.roundState.sensorLocks || []).includes(targetShip.id);
        const targetLockedActive = targetShip && (targetShip.roundState.sensorLocks || []).includes(activeShip.id);

        const weaponMountsHtml = activeWeapons.length
          ? activeWeapons.map((mount) => {
              const hasFired = (activeShip.roundState.actedWeaponIds || []).includes(mount.id);
              const isOvercharged = (activeShip.roundState.overchargedMountIds || []).includes(mount.id);
              const opEnergySlots = (mount.slots || []).filter((s) => s.status === "operational" && s.category === "energy");
              const opOrdnanceSlots = (mount.slots || []).filter((s) => s.status === "operational" && (s.category === "missile" || s.category === "torpedo") && (s.ammo === null || s.ammo > 0));
              const opSandSlots = (mount.slots || []).filter((s) => s.status === "operational" && s.category === "sandcaster" && (s.ammo === null || s.ammo > 0));
              const posCheck = targetShip
                ? Store.getPositionAttackMod(activeShip.roundState.position, targetShip.roundState.position, mount.fixed || mount.mountType === "main", activeShip.roundState.attackVectorFixedEnabled)
                : { allowed: false, dm: 0, label: "No target" };

              const targetJammedActive = Number(targetShip?.roundState?.jammedTargets?.[activeShip.id] || 0);
              const baseGunDm = activeShip.crewDms.gunner + aStats.electronicsPenalty + aStats.bridgeGunneryPenalty + aStats.graviticOutgoingPenalty;
              const targetDefDm = targetShip
                ? ((targetShip.roundState.evasivePenalty || 0) + (targetShip.roundState.sandPenalty || 0) - targetJammedActive + (shipLockedTarget ? 1 : 0))
                : 0;
              const energyAttackBlocked = !targetShip || aStats.energyWeaponsDisabled || !posCheck.allowed || !opEnergySlots.length;
              const ordLaunchBlocked = !targetShip || aStats.allActionsDisabled || !opOrdnanceSlots.length;

              const slotsSummaryHtml = (mount.slots || []).map((slot) => {
                const statusClass = slot.status === "destroyed" ? "slot-destroyed" : slot.status === "disabled" ? "slot-disabled" : "slot-ok";
                const ammoLabel = slot.ammo !== null ? ` · Ammo ${slot.ammo}/${slot.maxAmmo}` : "";
                const juryLabel = slot.juryRigged ? " (Jury-rigged)" : "";
                return `<div class="combat-weapon-slot ${statusClass}">
                  <span><strong>${escapeHtml(slot.label)}</strong> · ${escapeHtml(slot.weaponClass.toUpperCase())}${ammoLabel}${juryLabel}</span>
                  <button class="text-button" type="button" data-cycle-weapon="${escapeHtml(mount.id)}:${escapeHtml(slot.id)}">${slot.status}</button>
                </div>`;
              }).join("");

              return `<div class="combat-mount-card ${hasFired ? "has-acted" : ""}">
                <div class="combat-mount-top">
                  <div>
                    <strong>${escapeHtml(mount.name)}</strong>
                    <small>${mount.fixed || mount.mountType === "main" ? "Fixed/Main" : "Turret/Bay"}${mount.automated ? " · Automated" : ""}${isOvercharged ? " · Overcharged +1 Hits" : ""}${hasFired ? " · Acted" : ""}</small>
                  </div>
                  <span class="combat-mono-tag">${targetShip ? `${posCheck.label} · Target Def ${formatDm(targetDefDm)} · Crew ${formatDm(baseGunDm)}` : "Select target"}</span>
                </div>
                <div class="combat-weapon-slots">${slotsSummaryHtml}</div>
                <div class="combat-action-row">
                  ${opEnergySlots.length ? `<button class="button button-primary" type="button" data-fire-mount="${escapeHtml(mount.id)}" ${energyAttackBlocked ? "disabled" : ""}>Fire Energy (${opEnergySlots.length})</button>` : ""}
                  ${opOrdnanceSlots.length ? `<button class="button button-primary" type="button" data-launch-mount="${escapeHtml(mount.id)}" ${ordLaunchBlocked ? "disabled" : ""}>Launch Ordnance (${opOrdnanceSlots.length})</button>` : ""}
                  ${opEnergySlots.length && targetInboundToActive.length ? `<button class="button button-quiet" type="button" data-pd-mount="${escapeHtml(mount.id)}" ${aStats.energyWeaponsDisabled ? "disabled" : ""}>Point Defense (10+)</button>` : ""}
                  ${opSandSlots.length ? `<button class="button button-quiet" type="button" data-sand-mount="${escapeHtml(mount.id)}" ${aStats.allActionsDisabled ? "disabled" : ""}>Launch Sand (6+)</button>` : ""}
                </div>
              </div>`;
            }).join("")
          : `<p class="jump-ops-hint">This vessel has no weapons mounted. Add a custom contact with weapons or use the manual Penetration Matrix below.</p>`;

        const damagedSystemsForRepair = [];
        const sysNames = [
          ["powerPlant", "Power Plant", 3],
          ["maneuverDrive", "Maneuver Drive", 3],
          ["jumpDrive", "Jump Drive", 3],
          ["sensors", "Sensors", 3],
          ["bridge", activeShip.hullClass === "smallCraft" ? "Cockpit" : "Bridge", 3],
          ["electronics", "Electronics", 1]
        ];
        sysNames.forEach(([key, label, maxLvl]) => {
          const cur = Number(activeShip.damage[key] || 0);
          if (cur > 0 && cur < maxLvl) damagedSystemsForRepair.push({ key: `sys:${key}`, label: `${label} (${cur}/${maxLvl})` });
        });
        activeWeapons.forEach((m) => {
          (m.slots || []).forEach((s) => {
            if (s.status === "disabled") damagedSystemsForRepair.push({ key: `wpn:${m.id}:${s.id}`, label: `${m.name}: ${s.label} (Disabled)` });
          });
        });
        const energyTurretMounts = activeWeapons.filter((m) => m.mountType === "turret" && m.slots.some((s) => s.status === "operational" && s.category === "energy"));

        const dmgTrackRows = [
          ["powerPlant", "Power Plant", 3],
          ["maneuverDrive", "Maneuver Drive", 3],
          ["jumpDrive", "Jump Drive", 3],
          ["sensors", "Sensors", 3],
          ["bridge", activeShip.hullClass === "smallCraft" ? "Cockpit" : "Bridge", 3],
          ["electronics", "Electronics", 1],
          ["hold", "Hold", 3],
          ["fuel", "Fuel Tanks", 3],
          ["breaches", "Hull Breaches", 99],
          ["crewHits", "Crew Hits", 99]
        ];

        activeConsoleHtml = `<div class="jump-ops-fieldset combat-console-card">
          <div class="section-heading" style="margin-bottom:8px;">
            <div>
              <p class="eyebrow">ACTIVE SHIP · ${sideLabels[activeShip.side]} · ROUND ${combat.round}</p>
              <h2>${escapeHtml(activeShip.name)} <span class="combat-pos-inline">Pos ${activeShip.roundState.position}</span></h2>
            </div>
            <div class="combat-header-toggles">
              <label class="combat-inline-check"><input type="checkbox" id="combat-ace-pilot" ${activeShip.acePilot ? "checked" : ""}><span>Ace Pilot (Adv Pos)</span></label>
              <label class="combat-inline-check"><input type="checkbox" id="combat-is-station" ${activeShip.isStation ? "checked" : ""}><span>Station (Tactics Pos)</span></label>
              <button class="text-button" type="button" id="combat-toggle-destroyed">${activeShip.damage.destroyed ? "Restore Hull" : "Mark Destroyed"}</button>
            </div>
          </div>

          <div class="combat-target-bar">
            <label class="field"><span>Primary Target</span>
              <select id="combat-target-select">${targetOptionsHtml}</select>
            </label>
            <div class="combat-pool-spenders">
              <label class="field"><span>Spend Cap Pool (${capPool})</span>
                <input id="combat-spend-cap" type="number" min="0" max="${capPool}" value="${combatCapSpend}" ${capPool === 0 ? "disabled" : ""}>
              </label>
              <label class="field"><span>Spend Attack Vector (${vecPool})</span>
                <input id="combat-spend-vec" type="number" min="0" max="${vecPool}" value="${combatVecSpend}" ${vecPool === 0 ? "disabled" : ""}>
              </label>
            </div>
          </div>

          <div class="combat-crew-dms">
            <span>Crew DMs (Skill + Stat):</span>
            ${[["captain", "Cap"], ["tactics", "Tac"], ["pilot", "Pilot"], ["sensors", "Sens"], ["gunner", "Gun"], ["engineer", "Eng"]].map(([k, lbl]) => (
              `<label class="combat-dm-chip"><span>${lbl}</span><input type="number" min="-4" max="10" data-crew-dm="${k}" value="${activeShip.crewDms[k]}"></label>`
            )).join("")}
          </div>

          <div class="combat-stations-grid">
            <div class="combat-station-box ${activeShip.roundState.actedCaptain ? "has-acted" : ""}">
              <div class="combat-station-head"><strong>Captain</strong><small>${aStats.bridgeStationsDisabled ? "Disabled (Bridge hit)" : activeShip.roundState.actedCaptain ? "Acted" : `Cap ${formatDm(activeShip.crewDms.captain)} · Tac ${formatDm(activeShip.crewDms.tactics)}`}</small></div>
              <div class="combat-action-row">
                <button class="button button-quiet" type="button" data-station-action="lead-crew" ${aStats.bridgeStationsDisabled ? "disabled" : ""}>Lead Crew (8+)</button>
                <button class="button button-quiet" type="button" data-station-action="outmaneuver" ${aStats.bridgeStationsDisabled ? "disabled" : ""}>Outmaneuver (10+)</button>
              </div>
            </div>

            <div class="combat-station-box ${activeShip.roundState.actedPilot ? "has-acted" : ""}">
              <div class="combat-station-head"><strong>Pilot</strong><small>${aStats.bridgeStationsDisabled ? "Disabled (Bridge hit)" : activeShip.roundState.actedPilot ? "Acted" : `Pilot ${formatDm(activeShip.crewDms.pilot + aStats.electronicsPenalty)} · Thrust ${aStats.effectiveThrust}G`}</small></div>
              <div class="combat-action-row">
                <button class="button button-quiet" type="button" data-station-action="attack-vector" ${aStats.bridgeStationsDisabled ? "disabled" : ""}>Attack Vector (8+)</button>
                <button class="button button-quiet" type="button" data-station-action="evasive" ${aStats.bridgeStationsDisabled ? "disabled" : ""}>Evasive (12+ +G)</button>
                <button class="button button-quiet" type="button" data-station-action="disengage" ${aStats.bridgeStationsDisabled || !targetShip ? "disabled" : ""}>Disengage</button>
                <button class="button button-quiet" type="button" data-station-action="plot-jump" ${aStats.bridgeStationsDisabled || aStats.jumpDisabled ? "disabled" : ""}>Plot Jump (10+)</button>
                <button class="button button-quiet" type="button" data-station-action="emergency-jump" ${aStats.bridgeStationsDisabled || aStats.jumpDisabled ? "disabled" : ""}>Emergency Jump</button>
              </div>
            </div>

            <div class="combat-station-box ${activeShip.roundState.actedSensors ? "has-acted" : ""}">
              <div class="combat-station-head"><strong>Sensor Operator</strong><small>${aStats.bridgeStationsDisabled ? "Disabled (Bridge hit)" : activeShip.roundState.actedSensors ? "Acted" : `Comp ${formatDm(activeShip.crewDms.sensors + aStats.electronicsPenalty)} · Sens ${formatDm(aStats.effectiveSensorDm)}`}</small></div>
              <div class="combat-action-row">
                <button class="button button-quiet" type="button" data-station-action="sensor-lock" ${!aStats.canSensorLock || !targetShip ? "disabled" : ""}>Sensor Lock (8+)</button>
                <button class="button button-quiet" type="button" data-station-action="break-lock" ${!aStats.canBreakSensorLock || !targetLockedActive ? "disabled" : ""}>Break Lock (10+)</button>
                <button class="button button-quiet" type="button" data-station-action="jam-sensors" ${aStats.bridgeStationsDisabled || !targetShip ? "disabled" : ""}>Jam Sensors</button>
                <button class="button button-quiet" type="button" data-station-action="scan" ${aStats.bridgeStationsDisabled || !targetShip ? "disabled" : ""}>Scan (8+)</button>
                ${targetInboundToActive.length ? `<button class="button button-quiet" type="button" data-station-action="spoof-missiles" ${aStats.bridgeStationsDisabled ? "disabled" : ""}>Spoof Missiles (8+)</button>` : ""}
              </div>
              <div class="combat-inline-row">
                <select id="combat-target-sys-select" ${aStats.bridgeStationsDisabled || !targetShip ? "disabled" : ""}>
                  ${["Weapons", "Maneuver Drive", "Power Plant", "Jump Drive", "Sensors", "Bridge", "Electronics"].map((sys) => (
                    `<option value="${sys}" ${combatTargetSystemPick === sys ? "selected" : ""}>${sys}</option>`
                  )).join("")}
                </select>
                <button class="button button-quiet" type="button" data-station-action="target-systems" ${aStats.bridgeStationsDisabled || !targetShip ? "disabled" : ""}>Target Systems (10+)</button>
                ${activeShip.roundState.targetedSystem ? `<span class="combat-mono-tag">Designated: ${escapeHtml(activeShip.roundState.targetedSystem.system)}</span>` : ""}
              </div>
            </div>

            <div class="combat-station-box ${activeShip.roundState.actedEngineer ? "has-acted" : ""}">
              <div class="combat-station-head"><strong>Engineer</strong><small>${aStats.allActionsDisabled ? "Disabled" : activeShip.roundState.actedEngineer ? "Acted" : `Eng ${formatDm(activeShip.crewDms.engineer)}`}</small></div>
              <div class="combat-inline-row">
                <select id="combat-repair-target" ${aStats.allActionsDisabled || !damagedSystemsForRepair.length ? "disabled" : ""}>
                  ${damagedSystemsForRepair.length ? damagedSystemsForRepair.map((it) => `<option value="${escapeHtml(it.key)}">${escapeHtml(it.label)}</option>`).join("") : `<option value="">No repairable damage</option>`}
                </select>
                <button class="button button-quiet" type="button" data-station-action="damage-control" ${aStats.allActionsDisabled || !damagedSystemsForRepair.length ? "disabled" : ""}>Damage Control (8+)</button>
                ${activeShip.repairDrones ? `<button class="button button-quiet" type="button" data-station-action="drone-repair" ${aStats.allActionsDisabled || !damagedSystemsForRepair.length ? "disabled" : ""}>Repair Drones</button>` : ""}
              </div>
              <div class="combat-inline-row">
                <select id="combat-overcharge-mount" ${aStats.allActionsDisabled || !energyTurretMounts.length ? "disabled" : ""}>
                  ${energyTurretMounts.length ? energyTurretMounts.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`).join("") : `<option value="">No energy turrets</option>`}
                </select>
                <button class="button button-quiet" type="button" data-station-action="overcharge" ${aStats.allActionsDisabled || !energyTurretMounts.length ? "disabled" : ""}>Overcharge (8+)</button>
                <button class="button button-quiet" type="button" data-station-action="redline" ${aStats.allActionsDisabled ? "disabled" : ""}>Redline Engines (8+)</button>
              </div>
            </div>
          </div>

          <div class="combat-gunners-block">
            <div class="combat-station-head">
              <strong>Gunner Stations (${activeWeapons.length})</strong>
              <div class="combat-header-toggles">
                <label class="combat-inline-check"><input type="checkbox" id="combat-missile-nuke" ${combatMissileNuclear ? "checked" : ""}><span>Nuclear Warhead</span></label>
                <label class="combat-inline-check"><input type="checkbox" id="combat-missile-smart" ${combatMissileSmart ? "checked" : ""}><span>Smart Missile</span></label>
              </div>
            </div>
            <div class="combat-mounts-list">${weaponMountsHtml}</div>
          </div>

          <div class="combat-damage-board">
            <div class="combat-station-head">
              <strong>System &amp; Hull Damage Tracker</strong>
              <span class="combat-mono-tag">Armor: ${armorLabels[activeShip.armor] || "Unarmored"} (Base ${armorLabels[activeShip.baseArmor] || "Unarmored"})${activeShip.shields.force > 0 ? ` · <button class="text-button" type="button" id="combat-toggle-force-field">${activeShip.forceFieldActive ? "Force Field: UP" : "Force Field: DOWN"}</button>` : ""}</span>
            </div>
            <div class="combat-damage-grid">
              ${dmgTrackRows.map(([key, label, maxVal]) => {
                const cur = Number(activeShip.damage[key] || 0);
                return `<div class="combat-dmg-cell ${cur > 0 ? "is-damaged" : ""}">
                  <span>${label}</span>
                  <div class="combat-dmg-step">
                    <button class="text-button" type="button" data-dmg-step="${key}:-1" ${cur <= 0 ? "disabled" : ""}>−</button>
                    <strong>${cur}${maxVal < 99 ? `/${maxVal}` : ""}</strong>
                    <button class="text-button" type="button" data-dmg-step="${key}:1" ${cur >= maxVal ? "disabled" : ""}>+</button>
                  </div>
                </div>`;
              }).join("")}
            </div>
          </div>
        </div>`;
      }

      const combatLogHtml = (combat.combatLog || []).length
        ? (combat.combatLog || []).slice(0, 14).map((entry) => (
            `<div class="combat-log-entry tone-${escapeHtml(entry.tone || "info")}"><span>R${entry.round}</span><p>${escapeHtml(entry.text)}</p></div>`
          )).join("")
        : `<p class="jump-ops-hint">Action results, missile launches, hits, and damage table rolls appear here and sync to the global Roll Feed.</p>`;

      bodyHtml = `<div class="combat-runner-toolbar">
        <div>
          <p class="eyebrow">SPACE COMBAT ROUND ${combat.round} · 6 MIN/RD</p>
          <h2>Tactical Command Deck${dueMissilesCount ? ` · ${dueMissilesCount} Salvo${dueMissilesCount > 1 ? "s" : ""} Due` : ""}</h2>
        </div>
        <div class="combat-toolbar-actions">
          <button class="button button-primary" type="button" id="combat-roll-positions" ${!combatants.length ? "disabled" : ""}>Roll Round Positions</button>
          <button class="button button-quiet" type="button" id="combat-advance-round" ${!combatants.length ? "disabled" : ""}>${dueMissilesCount ? `Resolve ${dueMissilesCount} Due &amp; Next Round` : "Advance Round"}</button>
          <button class="button button-quiet" type="button" id="combat-reset-encounter" ${!combatants.length && !(combat.combatLog || []).length ? "disabled" : ""}>Reset Encounter</button>
        </div>
      </div>

      <div class="ops-split-grid">
        <div class="combat-left-col">
          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">INITIATIVE ORDER</p><h2>Position ladder (${ladder.length})</h2></div>
            </div>
            <div class="ops-roster-list">${ladderHtml}</div>
          </div>

          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">END-OF-NEXT-ROUND IMPACT</p><h2>Inbound salvos (${inboundList.length})</h2></div>
            </div>
            <div class="ops-roster-list">${inboundHtml}</div>
          </div>

          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">DEPLOY CONTACTS</p><h2>Add vessels to combat</h2></div>
            </div>
            ${ships.length ? `<div class="combat-add-row">
              <select id="combat-add-saved-ship">
                <option value="">Saved campaign ship...</option>
                ${ships.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${s.design.maneuver}G)</option>`).join("")}
              </select>
              <select id="combat-add-saved-side">
                <option value="ally">Ally</option>
                <option value="hostile">Hostile</option>
                <option value="neutral">Neutral</option>
              </select>
              <button class="button button-quiet" type="button" id="combat-btn-add-saved">Add ship</button>
            </div>` : ""}
            <div class="combat-add-row">
              <select id="combat-add-common-ship">
                <option value="">Cepheus Deluxe template...</option>
                ${commonShips.map((cs) => `<option value="${escapeHtml(cs.id)}">${escapeHtml(cs.name)} (${cs.maneuver}G · ${escapeHtml(cs.armor)})</option>`).join("")}
              </select>
              <select id="combat-add-common-side">
                <option value="hostile">Hostile</option>
                <option value="ally">Ally</option>
                <option value="neutral">Neutral</option>
              </select>
              <button class="button button-quiet" type="button" id="combat-btn-add-common">Add template</button>
            </div>
            <form class="combat-custom-form" id="combat-add-custom">
              <input id="combat-custom-name" maxlength="50" placeholder="Custom contact name" required>
              <select id="combat-custom-side">
                <option value="hostile">Hostile</option>
                <option value="ally">Ally</option>
                <option value="neutral">Neutral</option>
              </select>
              <input id="combat-custom-pilot" type="number" min="-3" max="8" value="1" title="Crew Skill DM">
              <input id="combat-custom-thrust" type="number" min="0" max="6" value="2" title="Thrust G">
              <select id="combat-custom-armor">
                <option value="unarmored">Unarmored</option>
                <option value="light">Light Armor</option>
                <option value="heavy">Heavy Armor</option>
                <option value="massive">Massive Armor</option>
              </select>
              <select id="combat-custom-weapon">
                <option value="pulse_laser">2× Pulse Laser</option>
                <option value="particle">Particle / Laser / Sand</option>
                <option value="missile">3× Missile Rack</option>
                <option value="unarmed">Unarmed</option>
              </select>
              <button class="button button-quiet" type="submit">Add contact</button>
            </form>
          </div>
        </div>

        <div class="combat-right-col">
          ${activeConsoleHtml}

          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">MANUAL OVERRIDE &amp; REFERENCE</p><h2>Penetration matrix &amp; damage roller</h2></div>
            </div>
            <div class="form-grid">
              <label class="field"><span>Attacker Weapon Class</span>
                <select id="combat-weapon-class">
                  <option value="light">Light (Lasers/Missiles/Torpedoes)</option>
                  <option value="intermediate">Intermediate (Meson/Plasma/Fusion)</option>
                  <option value="heavy">Heavy (50+ ton Spinal)</option>
                  <option value="main">Main (5,000+ ton Capital Spinal)</option>
                </select>
              </label>
              <label class="field"><span>Defender Armor</span>
                <select id="combat-target-armor">
                  <option value="unarmored" ${targetShip?.armor === "unarmored" ? "selected" : ""}>Unarmored</option>
                  <option value="light" ${targetShip?.armor === "light" ? "selected" : ""}>Light Armor</option>
                  <option value="heavy" ${targetShip?.armor === "heavy" ? "selected" : ""}>Heavy Armor</option>
                  <option value="massive" ${targetShip?.armor === "massive" ? "selected" : ""}>Massive Armor</option>
                </select>
              </label>
              <label class="field"><span>Hull Class</span>
                <select id="combat-hull-class">
                  <option value="starship" ${targetShip?.hullClass === "starship" ? "selected" : ""}>Starship (100+ tons)</option>
                  <option value="smallCraft" ${targetShip?.hullClass === "smallCraft" ? "selected" : ""}>Small Craft (&lt;100 tons)</option>
                </select>
              </label>
              <div class="combat-manual-checks">
                <label class="field-check"><input type="checkbox" id="combat-is-radiation"><span>Radiation hit</span></label>
                <label class="field-check"><input type="checkbox" id="combat-is-stunning"><span>Effect 6+ (Shift left)</span></label>
                ${targetShip ? `<label class="field-check"><input type="checkbox" id="combat-apply-to-target" checked><span>Apply to ${escapeHtml(targetShip.name)}</span></label>` : ""}
              </div>
            </div>
            <div class="dialog-actions">
              <button class="button button-primary" type="button" id="combat-resolve-hit">Roll Penetration &amp; Damage</button>
            </div>
            <p class="skill-check-result">${escapeHtml(combatLastDamageLog || "Select weapon class and armor to roll Penetration, Surface, Internal, Radiation, or Critical damage.")}</p>
          </div>

          <div class="jump-ops-fieldset">
            <div class="section-heading" style="margin-bottom:8px;">
              <div><p class="eyebrow">ENGAGEMENT TELEMETRY</p><h2>Combat log</h2></div>
            </div>
            <div class="combat-log-list">${combatLogHtml}</div>
          </div>
        </div>
      </div>`;
    }

    gmViewEl.innerHTML = `
      <section class="page-heading" aria-labelledby="gm-title">
        <div>
          <p class="eyebrow">REFEREE WORKBENCH</p>
          <h1 id="gm-title">GM tools<span class="heading-period">.</span></h1>
          <p class="page-description">Track campaign dates and secret events on the calendar, construct Cepheus Deluxe robots, or run space combat rounds.</p>
        </div>
        <div class="theme-filter-tabs" role="group" aria-label="GM tool sections">
          <button class="theme-filter-tab ${activeGmTab === "calendar" ? "active" : ""}" type="button" data-gm-tab="calendar">Campaign Calendar</button>
          <button class="theme-filter-tab ${activeGmTab === "worlds" ? "active" : ""}" type="button" data-gm-tab="worlds">Worlds &amp; Subsector</button>
          <button class="theme-filter-tab ${activeGmTab === "encounters" ? "active" : ""}" type="button" data-gm-tab="encounters">Encounters &amp; Bestiary</button>
          <button class="theme-filter-tab ${activeGmTab === "prep" ? "active" : ""}" type="button" data-gm-tab="prep">GM Prep &amp; Seeds</button>
          <button class="theme-filter-tab ${activeGmTab === "robots" ? "active" : ""}" type="button" data-gm-tab="robots">Robot &amp; Drone Builder</button>
          <button class="theme-filter-tab ${activeGmTab === "combat" ? "active" : ""}" type="button" data-gm-tab="combat">Space Combat Runner</button>
        </div>
      </section>
      <section class="roster-section">${bodyHtml}</section>
    `;
  }

  gmViewEl?.addEventListener("change", (event) => {
    const campaign = Store.getActiveCampaign();
    if (window.WayfarerPhaseCUI?.handleChange(event, activeGmTab, campaign, renderAllCampaignViews)) return;
    if (event.target.id === "bot-chassis") { robotDraft.chassisId = event.target.value; renderGmView(); }
    else if (event.target.id === "bot-cpu") { robotDraft.cpuId = event.target.value; renderGmView(); }
    else if (event.target.id === "bot-type") { robotDraft.typeId = event.target.value; renderGmView(); }
    else if (event.target.id === "bot-hidden") { robotDraft.hiddenFromPlayers = event.target.checked; }
    else if (event.target.id === "bot-name") { robotDraft.name = event.target.value; }
    else if (event.target.id === "cal-agenda-filter") { calendarFilter = event.target.value; renderGmView(); }
    else if (event.target.id === "combat-target-select") { combatTargetShipId = event.target.value; renderGmView(); }
    else if (event.target.id === "combat-target-sys-select") { combatTargetSystemPick = event.target.value; }
    else if (event.target.id === "combat-spend-cap") { combatCapSpend = Math.max(0, Number(event.target.value || 0)); }
    else if (event.target.id === "combat-spend-vec") { combatVecSpend = Math.max(0, Number(event.target.value || 0)); }
    else if (event.target.id === "combat-missile-nuke") { combatMissileNuclear = event.target.checked; }
    else if (event.target.id === "combat-missile-smart") { combatMissileSmart = event.target.checked; }
    else if (event.target.id === "combat-ace-pilot" || event.target.id === "combat-is-station") {
      const camp = Store.getActiveCampaign();
      const combat = Store.getSpaceCombat(camp.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (ship) {
        if (event.target.id === "combat-ace-pilot") ship.acePilot = event.target.checked;
        else ship.isStation = event.target.checked;
        Store.saveSpaceCombat(camp.id, combat);
      }
    } else if (event.target.dataset.crewDm) {
      const camp = Store.getActiveCampaign();
      const combat = Store.getSpaceCombat(camp.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (ship) {
        ship.crewDms[event.target.dataset.crewDm] = Number(event.target.value || 0);
        Store.saveSpaceCombat(camp.id, combat);
      }
    }
  });

  gmViewEl?.addEventListener("input", (event) => {
    if (window.WayfarerPhaseCUI?.handleInput(event, activeGmTab, renderAllCampaignViews)) return;
    if (event.target.id === "bot-name") robotDraft.name = event.target.value;
    else if (event.target.id === "combat-spend-cap") combatCapSpend = Math.max(0, Number(event.target.value || 0));
    else if (event.target.id === "combat-spend-vec") combatVecSpend = Math.max(0, Number(event.target.value || 0));
  });

  function pushCombatLog(combat, text, tone = "info") {
    combat.combatLog = [{ id: crypto.randomUUID(), round: combat.round, text, tone }, ...(combat.combatLog || [])].slice(0, 120);
  }

  function consumeActivePoolSpend(ship, includeVector = false) {
    const capUse = Math.min(ship.roundState.captainPool || 0, Math.max(0, Number(combatCapSpend || 0)));
    ship.roundState.captainPool = Math.max(0, (ship.roundState.captainPool || 0) - capUse);
    combatCapSpend = 0;

    let vecUse = 0;
    if (includeVector) {
      vecUse = Math.min(ship.roundState.attackVectorPool || 0, Math.max(0, Number(combatVecSpend || 0)));
      ship.roundState.attackVectorPool = Math.max(0, (ship.roundState.attackVectorPool || 0) - vecUse);
      combatVecSpend = 0;
    }
    return { capUse, vecUse };
  }

  function resolveInboundSalvoImpact(combat, salvoId) {
    const salvo = (combat.inboundMissiles || []).find((m) => m.id === salvoId);
    if (!salvo) return;
    const target = (combat.combatants || []).find((c) => c.id === salvo.targetId);
    if (!target || target.damage.destroyed || target.roundState.disengaged || salvo.count <= 0) {
      combat.inboundMissiles = (combat.inboundMissiles || []).filter((m) => m.id !== salvoId);
      return;
    }

    const evasive = target.roundState.evasivePenalty || 0;
    const sand = target.roundState.sandPenalty || 0;
    const mod = evasive + sand;
    let hits = 0;
    let misses = 0;
    const detailRolls = [];

    for (let i = 0; i < salvo.count; i++) {
      const { total } = rollD6(2);
      const finalRoll = total + mod;
      const ok = finalRoll >= 4;
      detailRolls.push(`${total}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}=${finalRoll}${ok ? "✓" : "✗"}`);
      if (ok) {
        hits += 1;
        const dmgRes = Store.applyDamageToCombatant(target, {
          weaponClass: salvo.nuclear ? "intermediate" : (salvo.weaponClass || "light"),
          hitsDice: salvo.nuclear ? 2 : (salvo.weaponKey === "missile_rack" ? 1 : 3),
          hitsFlat: 0,
          radHits: salvo.nuclear ? 1 : 0,
          isNuclearOrFusion: Boolean(salvo.nuclear)
        });
        pushCombatLog(combat, `${salvo.weaponLabel} hits ${target.name} (${dmgRes.penetration}): ${dmgRes.events.join("; ")}`, dmgRes.penetration === "Critical" || dmgRes.penetration === "Destroyed" ? "crit" : "hit");
      } else {
        misses += 1;
      }
    }

    Store.publishRoll({
      actorName: salvo.attackerName,
      source: "combat",
      formula: `${salvo.count}× ${salvo.weaponLabel} Impact (4+ ${mod ? `DM${mod}` : "Flat"})`,
      dice: [],
      modifier: mod,
      total: hits,
      outcome: `${hits} Hit${hits === 1 ? "" : "s"}`,
      summary: `Salvo vs ${target.name}: ${detailRolls.join(", ")}`
    });

    if (salvo.smart && !salvo.retried && misses > 0 && !target.damage.destroyed) {
      salvo.count = misses;
      salvo.retried = true;
      salvo.impactRound = combat.round + 1;
      pushCombatLog(combat, `${misses} Smart ${salvo.weaponLabel}(s) missed ${target.name} and loop around for retry at end of Round ${salvo.impactRound}.`, "info");
    } else {
      combat.inboundMissiles = (combat.inboundMissiles || []).filter((m) => m.id !== salvoId);
    }
  }

  gmViewEl?.addEventListener("click", (event) => {
    const tabBtn = event.target.closest("[data-gm-tab]");
    if (tabBtn) { activeGmTab = tabBtn.dataset.gmTab; renderGmView(); return; }

    const campaign = Store.getActiveCampaign();
    if (activeGmTab === "worlds" && window.WayfarerWorldsUI?.handleWorldsClick(event, campaign, renderAllCampaignViews)) {
      return;
    }
    if (window.WayfarerPhaseCUI?.handleClick(event, activeGmTab, campaign, renderAllCampaignViews)) {
      return;
    }
    const advanceBtn = event.target.closest("[data-cal-advance]");
    if (advanceBtn) {
      Store.advanceCampaignCalendar(campaign.id, Number(advanceBtn.dataset.calAdvance || 1));
      const updated = Store.getActiveCampaign();
      calendarViewYear = updated.calendarYear;
      calendarViewMonth = updated.calendarMonth;
      calendarSelectedDay = updated.calendarDay;
      renderAllCampaignViews();
      return;
    }

    if (event.target.id === "cal-prev-month") {
      const y = calendarViewYear ?? Number(campaign.calendarYear || 1105);
      const m = calendarViewMonth ?? Number(campaign.calendarMonth || 1);
      if (m <= 1) { calendarViewYear = Math.max(1, y - 1); calendarViewMonth = 12; }
      else { calendarViewYear = y; calendarViewMonth = m - 1; }
      renderGmView();
      return;
    }

    if (event.target.id === "cal-next-month") {
      const y = calendarViewYear ?? Number(campaign.calendarYear || 1105);
      const m = calendarViewMonth ?? Number(campaign.calendarMonth || 1);
      if (m >= 12) { calendarViewYear = y + 1; calendarViewMonth = 1; }
      else { calendarViewYear = y; calendarViewMonth = m + 1; }
      renderGmView();
      return;
    }

    const dayBtn = event.target.closest("[data-cal-select-day]");
    if (dayBtn) {
      calendarSelectedDay = Number(dayBtn.dataset.calSelectDay);
      renderGmView();
      return;
    }

    if (event.target.id === "cal-cancel-edit") {
      editingEventId = "";
      renderGmView();
      return;
    }

    if (event.target.id === "cal-quick-jump" || event.target.id === "cal-quick-upkeep") {
      const offset = event.target.id === "cal-quick-jump" ? 7 : 30;
      const curY = Number(campaign.calendarYear || 1105);
      const curM = Number(campaign.calendarMonth || 1);
      const curD = Number(campaign.calendarDay || 1);
      const total = curY * 360 + (curM - 1) * 30 + (curD - 1) + offset;
      const y = Math.floor(total / 360);
      const rem = total % 360;
      const m = Math.floor(rem / 30) + 1;
      const d = (rem % 30) + 1;
      Store.saveCalendarEvent({
        campaignId: campaign.id,
        year: y,
        month: m,
        day: d,
        title: offset === 7 ? "Jump Exit / Arrival" : "Ship Mortgage & Life Support Due",
        category: "Upkeep / Jump",
        hiddenFromPlayers: false,
        notes: offset === 7 ? "1-week hyperspace jump completion." : "Monthly crew salaries, mortgage, and life support."
      });
      renderAllCampaignViews();
      return;
    }

    const calDone = event.target.closest("[data-cal-done]");
    if (calDone) {
      const ev = Store.getCalendarEvents(campaign.id, true).find((e) => e.id === calDone.dataset.calDone);
      if (ev) Store.saveCalendarEvent({ ...ev, completed: !ev.completed });
      renderAllCampaignViews();
      return;
    }

    const calHide = event.target.closest("[data-cal-toggle-hidden]");
    if (calHide) {
      const ev = Store.getCalendarEvents(campaign.id, true).find((e) => e.id === calHide.dataset.calToggleHidden);
      if (ev) Store.saveCalendarEvent({ ...ev, hiddenFromPlayers: !ev.hiddenFromPlayers });
      renderAllCampaignViews();
      return;
    }

    const calEdit = event.target.closest("[data-cal-edit]");
    if (calEdit) {
      const ev = Store.getCalendarEvents(campaign.id, true).find((e) => e.id === calEdit.dataset.calEdit);
      if (ev) {
        editingEventId = ev.id;
        calendarViewYear = ev.year;
        calendarViewMonth = ev.month;
        calendarSelectedDay = ev.day;
        renderGmView();
      }
      return;
    }

    const calDel = event.target.closest("[data-cal-delete]");
    if (calDel) {
      Store.deleteCalendarEvent(calDel.dataset.calDelete);
      if (editingEventId === calDel.dataset.calDelete) editingEventId = "";
      renderAllCampaignViews();
      return;
    }

    const presetBtn = event.target.closest("[data-sample-bot]");
    if (presetBtn) {
      const sample = Store.SAMPLE_BOTS[Number(presetBtn.dataset.sampleBot)];
      if (sample) {
        editingRobotId = "";
        robotDraft = { ...structuredClone(sample), hiddenFromPlayers: false };
        renderGmView();
      }
      return;
    }

    const modBtn = event.target.closest("[data-bot-mod]");
    if (modBtn) {
      const id = modBtn.dataset.botMod;
      const cur = Number(robotDraft.mods?.[id] || 0);
      robotDraft.mods = { ...(robotDraft.mods || {}), [id]: Math.max(0, cur + Number(modBtn.dataset.delta)) };
      renderGmView();
      return;
    }

    if (event.target.id === "save-bot-button") {
      Store.saveRobot({ ...robotDraft, id: editingRobotId || undefined });
      editingRobotId = "";
      window.WayfarerApp?.showNotice(`Saved robot "${robotDraft.name}" to campaign.`);
      renderGmView();
      renderCampaignSwitcher();
      return;
    }

    const toggleBotHidden = event.target.closest("[data-toggle-bot-hidden]");
    if (toggleBotHidden) {
      const bot = Store.getRobots(campaign.id, true).find((r) => r.id === toggleBotHidden.dataset.toggleBotHidden);
      if (bot) Store.saveRobot({ ...bot, hiddenFromPlayers: !bot.hiddenFromPlayers });
      renderGmView();
      return;
    }

    const loadBot = event.target.closest("[data-load-bot]");
    if (loadBot) {
      const bot = Store.getRobots(campaign.id, true).find((r) => r.id === loadBot.dataset.loadBot);
      if (bot) {
        editingRobotId = bot.id;
        robotDraft = { name: bot.name, chassisId: bot.chassisId, cpuId: bot.cpuId, typeId: bot.typeId, mods: { ...(bot.mods || {}) }, hiddenFromPlayers: Boolean(bot.hiddenFromPlayers), notes: bot.notes || "" };
        renderGmView();
      }
      return;
    }

    const delBot = event.target.closest("[data-delete-bot]");
    if (delBot) {
      Store.deleteRobot(delBot.dataset.deleteBot);
      renderGmView();
      renderCampaignSwitcher();
      return;
    }

    const deployBot = event.target.closest("[data-deploy-bot]");
    if (deployBot) {
      const bot = Store.getRobots(campaign.id, true).find((r) => r.id === deployBot.dataset.deployBot);
      if (bot) {
        const loadout = Store.getRobotCombatLoadout(bot);
        const enc = Store.getEncounter(campaign.id);
        enc.combatants.push({
          id: crypto.randomUUID(),
          sourceType: "robot",
          sourceId: bot.id,
          name: bot.name,
          kind: loadout.calc.type.label,
          stamina: loadout.stamina,
          maxStamina: loadout.staminaMax,
          hp: loadout.lifeblood,
          maxHp: loadout.lifebloodMax,
          armor: loadout.armor,
          hasHoloCamo: loadout.hasHoloCamo,
          hitModAgainst: loadout.hitModAgainst,
          selectedWeaponId: loadout.weapons[0]?.id || "",
          acted: false,
          hiddenFromPlayers: Boolean(bot.hiddenFromPlayers)
        });
        pushEncounterLog(enc, `Deployed ${bot.name} (AR ${loadout.armor}, STA ${loadout.stamina}/${loadout.staminaMax}, LB ${loadout.lifeblood}/${loadout.lifebloodMax}).`);
        Store.saveEncounter(campaign.id, enc);
        window.WayfarerApp?.showNotice(`Deployed ${bot.name} to Active Desk encounter.`);
      }
      return;
    }

    const combatSelect = event.target.closest("[data-combat-select]");
    if (combatSelect && !event.target.closest("button")) {
      const combat = Store.getSpaceCombat(campaign.id);
      combat.activeShipId = combatSelect.dataset.combatSelect;
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-btn-add-saved") {
      const id = document.querySelector("#combat-add-saved-ship")?.value;
      const side = document.querySelector("#combat-add-saved-side")?.value || "ally";
      const ship = getCampaignShips().find((s) => s.id === id);
      if (!ship) return;
      const combat = Store.getSpaceCombat(campaign.id);
      const entry = Store.createCombatantFromShip(ship, getCampaignCrew(), side);
      combat.combatants.push(entry);
      combat.activeShipId = entry.id;
      pushCombatLog(combat, `Added ${entry.name} (${side.toUpperCase()}) from saved ships.`, "info");
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-btn-add-common") {
      const id = document.querySelector("#combat-add-common-ship")?.value;
      const side = document.querySelector("#combat-add-common-side")?.value || "hostile";
      const commonShip = (typeof COMMON_SHIP_DESIGNS !== "undefined" ? COMMON_SHIP_DESIGNS : []).find((cs) => cs.id === id);
      if (!commonShip) return;
      const combat = Store.getSpaceCombat(campaign.id);
      const entry = Store.createCombatantFromCommon(commonShip, side);
      if (entry) {
        combat.combatants.push(entry);
        combat.activeShipId = entry.id;
        pushCombatLog(combat, `Deployed ${entry.name} (${side.toUpperCase()}) template.`, "info");
        Store.saveSpaceCombat(campaign.id, combat);
        renderGmView();
      }
      return;
    }

    const combatRem = event.target.closest("[data-combat-remove]");
    if (combatRem) {
      const combat = Store.getSpaceCombat(campaign.id);
      const remId = combatRem.dataset.combatRemove;
      combat.combatants = combat.combatants.filter((c) => c.id !== remId);
      combat.inboundMissiles = (combat.inboundMissiles || []).filter((m) => m.targetId !== remId);
      if (combat.activeShipId === remId) combat.activeShipId = combat.combatants[0]?.id || "";
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-roll-positions") {
      const combat = Store.getSpaceCombat(campaign.id);
      combat.combatants.forEach((c) => {
        if (c.damage.destroyed || c.roundState.disengaged) return;
        const stats = Store.getSpaceCombatantStats(c);
        if (stats.forcePositionZero) {
          c.roundState.position = 0;
          c.roundState.outmaneuverNextBonus = 0;
          pushCombatLog(combat, `${c.name} Position forced to 0 (M-Drive / Power Plant disabled).`, "info");
          return;
        }
        const rawDice = c.acePilot ? rollD6(2).dice : rollD6(1).dice;
        const dieVal = c.acePilot ? Math.max(...rawDice) : rawDice[0];
        const skillDm = c.isStation ? c.crewDms.tactics : c.crewDms.pilot;
        const thrustBonus = c.isStation ? 0 : stats.effectiveThrust;
        const outBonus = c.roundState.outmaneuverNextBonus || 0;
        const mod = skillDm + thrustBonus + outBonus + stats.positionPenalty + stats.electronicsPenalty;
        const pos = Math.max(0, dieVal + mod);
        c.roundState.position = pos;
        c.roundState.outmaneuverNextBonus = 0;
        Store.publishRoll({
          actorName: c.name,
          source: "combat",
          formula: `${c.acePilot ? "2Dkh1" : "1D"} + ${c.isStation ? "Tac" : "Pilot"} ${skillDm} + ${thrustBonus}G${outBonus ? ` + Outmaneuver ${outBonus}` : ""}${stats.positionPenalty ? ` ${stats.positionPenalty}` : ""}`,
          dice: rawDice,
          modifier: mod,
          total: pos,
          outcome: `Position ${pos}`,
          summary: `Position Roll: ${dieVal} + ${mod} = ${pos}`
        });
      });
      const sorted = combat.combatants.filter((c) => !c.damage.destroyed && !c.roundState.disengaged).sort((a, b) => b.roundState.position - a.roundState.position);
      if (sorted[0]) combat.activeShipId = sorted[0].id;
      pushCombatLog(combat, `Round ${combat.round} Positions rolled: ${sorted.map((s) => `${s.name} (${s.roundState.position})`).join(" · ")}`, "ok");
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-advance-round") {
      const combat = Store.getSpaceCombat(campaign.id);
      const due = (combat.inboundMissiles || []).filter((m) => m.impactRound <= combat.round).map((m) => m.id);
      due.forEach((id) => resolveInboundSalvoImpact(combat, id));

      combat.round += 1;
      combat.combatants.forEach((c) => {
        c.roundState.actedCaptain = false;
        c.roundState.actedPilot = false;
        c.roundState.actedSensors = false;
        c.roundState.actedEngineer = false;
        c.roundState.actedWeaponIds = [];
        c.roundState.attackVectorPool = 0;
        c.roundState.attackVectorFixedEnabled = false;
        c.roundState.overchargedMountIds = [];
        c.roundState.targetedSystem = null;
        c.roundState.radHitsThisRound = 0;
        c.roundState.evasivePenalty = 0;
        c.roundState.sandPenalty = 0;
        c.roundState.jammedTargets = {};
        c.roundState.redlineActiveThisRound = c.roundState.redlineNextBonus || 0;
        c.roundState.redlineNextBonus = 0;
        if (c.shields.force > 0 && !c.forceFieldActive && !c.damage.destroyed) {
          const { dice } = rollD6(1);
          if (dice[0] >= 4) {
            c.forceFieldActive = true;
            pushCombatLog(combat, `${c.name} Force Field regenerated [${dice[0]}].`, "ok");
          }
        }
      });
      pushCombatLog(combat, `Advanced to Round ${combat.round}. Roll Round Positions to determine turn order.`, "info");
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-reset-encounter") {
      Store.resetSpaceCombat(campaign.id);
      combatCapSpend = 0;
      combatVecSpend = 0;
      combatLastDamageLog = "";
      renderGmView();
      return;
    }

    const resolveSalvoBtn = event.target.closest("[data-resolve-salvo]");
    if (resolveSalvoBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      resolveInboundSalvoImpact(combat, resolveSalvoBtn.dataset.resolveSalvo);
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    const delSalvoBtn = event.target.closest("[data-delete-salvo]");
    if (delSalvoBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      combat.inboundMissiles = (combat.inboundMissiles || []).filter((m) => m.id !== delSalvoBtn.dataset.deleteSalvo);
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-toggle-destroyed") {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (ship) {
        ship.damage.destroyed = !ship.damage.destroyed;
        Store.saveSpaceCombat(campaign.id, combat);
        renderGmView();
      }
      return;
    }

    if (event.target.id === "combat-toggle-force-field") {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (ship && ship.shields.force > 0) {
        ship.forceFieldActive = !ship.forceFieldActive;
        Store.saveSpaceCombat(campaign.id, combat);
        renderGmView();
      }
      return;
    }

    const dmgStepBtn = event.target.closest("[data-dmg-step]");
    if (dmgStepBtn) {
      const [key, deltaStr] = dmgStepBtn.dataset.dmgStep.split(":");
      const delta = Number(deltaStr);
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (ship && Object.hasOwn(ship.damage, key)) {
        const maxCap = key === "electronics" ? 1 : (key === "breaches" || key === "crewHits") ? 99 : 3;
        ship.damage[key] = Math.min(maxCap, Math.max(0, Number(ship.damage[key] || 0) + delta));
        if (delta < 0 && ship.juryRigged[key]) ship.juryRigged[key] = false;
        Store.saveSpaceCombat(campaign.id, combat);
        renderGmView();
      }
      return;
    }

    const cycleWpnBtn = event.target.closest("[data-cycle-weapon]");
    if (cycleWpnBtn) {
      const [mountId, slotId] = cycleWpnBtn.dataset.cycleWeapon.split(":");
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      const mount = ship?.weapons.find((m) => m.id === mountId);
      const slot = mount?.slots.find((s) => s.id === slotId);
      if (slot) {
        const order = ["operational", "disabled", "destroyed"];
        slot.status = order[(order.indexOf(slot.status) + 1) % order.length];
        slot.juryRigged = false;
        Store.saveSpaceCombat(campaign.id, combat);
        renderGmView();
      }
      return;
    }

    const stationBtn = event.target.closest("[data-station-action]");
    if (stationBtn) {
      const action = stationBtn.dataset.stationAction;
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      if (!ship) return;
      const stats = Store.getSpaceCombatantStats(ship);
      const target = combat.combatants.find((c) => c.id === combatTargetShipId) || null;
      const { capUse } = consumeActivePoolSpend(ship, false);

      if (action === "lead-crew") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.captain + capUse;
        const score = total + mod;
        const ok = score >= 8;
        const gained = ok ? Math.max(1, score - 8) : 0;
        ship.roundState.captainPool = (ship.roundState.captainPool || 0) + gained;
        ship.roundState.actedCaptain = true;
        pushCombatLog(combat, `${ship.name} Captain Lead Crew [${score} vs 8+]: ${ok ? `Success (+${gained} DM pool)` : "Failed"}.`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Lead Crew 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? `+${gained} Pool` : "Fail", summary: `Captain Lead Crew: ${score}` });
      } else if (action === "outmaneuver") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.tactics + capUse;
        const score = total + mod;
        const ok = score >= 10;
        if (ok) ship.roundState.outmaneuverNextBonus = 2;
        ship.roundState.actedCaptain = true;
        pushCombatLog(combat, `${ship.name} Captain Outmaneuver [${score} vs 10+]: ${ok ? "Success (+2 to next Position roll)" : "Failed"}.`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Outmaneuver 10+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "+2 Next Pos" : "Fail", summary: `Captain Outmaneuver: ${score}` });
      } else if (action === "attack-vector") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.pilot + stats.electronicsPenalty + capUse;
        const score = total + mod;
        const ok = score >= 8;
        if (ok) {
          const eff = Math.max(0, score - 8);
          ship.roundState.attackVectorPool += eff;
          ship.roundState.attackVectorFixedEnabled = true;
        }
        ship.roundState.actedPilot = true;
        pushCombatLog(combat, `${ship.name} Pilot Attack Vector [${score} vs 8+]: ${ok ? `Success (+${Math.max(0, score - 8)} weapon DM pool & fixed mounts unlocked at DM-3)` : "Failed"}.`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Attack Vector 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? `Success` : "Fail", summary: `Attack Vector: ${score}` });
      } else if (action === "evasive") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.pilot + stats.effectiveThrust + stats.electronicsPenalty + capUse;
        const score = total + mod;
        const ok = score >= 12;
        const pen = ok ? -Math.min(3, Math.max(1, ship.crewDms.pilot)) : 0;
        if (ok) ship.roundState.evasivePenalty = pen;
        ship.roundState.actedPilot = true;
        pushCombatLog(combat, `${ship.name} Evasive Maneuvers [${score} vs 12+]: ${ok ? `Success (Incoming attacks ${pen} DM)` : "Failed"}.`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Evasive 12+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? `${pen} Incoming` : "Fail", summary: `Evasive Maneuvers: ${score}` });
      } else if (action === "disengage" && target) {
        const tStats = Store.getSpaceCombatantStats(target);
        const hasPos = ship.roundState.position > target.roundState.position;
        const tHasPos = target.roundState.position > ship.roundState.position;
        const aRoll = hasPos ? (() => { const d = rollD6(3).dice.sort((x, y) => y - x); return { dice: d, total: d[0] + d[1] }; })() : rollD6(2);
        const dRoll = tHasPos ? (() => { const d = rollD6(3).dice.sort((x, y) => y - x); return { dice: d, total: d[0] + d[1] }; })() : rollD6(2);
        const aMod = ship.crewDms.pilot + stats.effectiveThrust + stats.electronicsPenalty + capUse;
        const dMod = target.crewDms.pilot + tStats.effectiveThrust + tStats.electronicsPenalty;
        const aScore = aRoll.total + aMod;
        const dScore = dRoll.total + dMod;
        const escaped = aScore > dScore;
        if (escaped) ship.roundState.disengaged = true;
        ship.roundState.actedPilot = true;
        pushCombatLog(combat, `${ship.name} Disengage vs ${target.name} [${aScore} vs ${dScore}]: ${escaped ? "Escaped combat!" : "Blocked by pursuer!"}`, escaped ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Disengage Opposed (${aScore} vs ${dScore})`, dice: aRoll.dice, modifier: aMod, total: aScore, outcome: escaped ? "Escaped" : "Blocked", summary: `Disengage vs ${target.name}: ${aScore} vs ${dScore}` });
      } else if (action === "plot-jump") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.pilot + stats.jumpPenalty + stats.electronicsPenalty + capUse;
        const score = total + mod;
        const ok = score >= 10;
        ship.roundState.actedPilot = true;
        pushCombatLog(combat, `${ship.name} 1-Round Jump Plot [${score} vs 10+]: ${ok ? "Jump course plotted!" : "Plot failed (requires retry)."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Plot Jump 10+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "Plotted" : "Fail", summary: `Plot Jump: ${score}` });
      } else if (action === "emergency-jump") {
        const pRoll = rollD6(2);
        const pMod = ship.crewDms.pilot + stats.electronicsPenalty + capUse;
        const pScore = pRoll.total + pMod;
        const eRoll = rollD6(2);
        const eMod = ship.crewDms.engineer + stats.jumpPenalty;
        const eScore = eRoll.total + eMod;
        const ok = pScore >= 6 && eScore >= 8;
        if (ok) ship.roundState.disengaged = true;
        ship.roundState.actedPilot = true;
        pushCombatLog(combat, `${ship.name} Emergency Jump [Pilot ${pScore}/6+ · Eng ${eScore}/8+]: ${ok ? "Jumped clear of combat (DM-2 final Jump check)!" : "Emergency jump aborted."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Emergency Jump (${pScore}/6+, ${eScore}/8+)`, dice: pRoll.dice, modifier: pMod, total: pScore, outcome: ok ? "Jumped" : "Aborted", summary: `Emergency Jump: Pilot ${pScore}, Eng ${eScore}` });
      } else if (action === "sensor-lock" && target) {
        const tStats = Store.getSpaceCombatantStats(target);
        const targetElecPenalty = -Math.max(0, tStats.effectiveSensorDm);
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + targetElecPenalty + capUse;
        const score = total + mod;
        const ok = score >= 8;
        if (ok) {
          ship.roundState.sensorLocks = [target.id];
        }
        ship.roundState.actedSensors = true;
        pushCombatLog(combat, `${ship.name} Sensor Lock on ${target.name} [${score} vs 8+]: ${ok ? "Lock established (+1 attacks & skips missile lock)." : "Failed."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Sensor Lock 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "Locked" : "Fail", summary: `Sensor Lock vs ${target.name}: ${score}` });
      } else if (action === "break-lock" && target) {
        const tStats = Store.getSpaceCombatantStats(target);
        const attElecPenalty = -Math.max(0, tStats.effectiveSensorDm);
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + attElecPenalty + capUse;
        const score = total + mod;
        const ok = score >= 10;
        if (ok) {
          target.roundState.sensorLocks = (target.roundState.sensorLocks || []).filter((id) => id !== ship.id);
        }
        ship.roundState.actedSensors = true;
        pushCombatLog(combat, `${ship.name} Break Lock vs ${target.name} [${score} vs 10+]: ${ok ? "Sensor lock severed!" : "Failed."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Break Lock 10+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "Broken" : "Fail", summary: `Break Lock vs ${target.name}: ${score}` });
      } else if (action === "jam-sensors" && target) {
        const tStats = Store.getSpaceCombatantStats(target);
        const aRoll = rollD6(2);
        const dRoll = rollD6(2);
        const aMod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + capUse;
        const dMod = target.crewDms.sensors + tStats.effectiveSensorDm + tStats.electronicsPenalty;
        const aScore = aRoll.total + aMod;
        const dScore = dRoll.total + dMod;
        const ok = aScore > dScore;
        const jamPen = Math.max(1, ship.crewDms.sensors);
        if (ok) {
          ship.roundState.jammedTargets[target.id] = jamPen;
        }
        ship.roundState.actedSensors = true;
        pushCombatLog(combat, `${ship.name} Jam Sensors vs ${target.name} [${aScore} vs ${dScore}]: ${ok ? `Success (-${jamPen} DM to ${target.name} attacks vs ${ship.name})` : "Failed."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Jam Sensors (${aScore} vs ${dScore})`, dice: aRoll.dice, modifier: aMod, total: aScore, outcome: ok ? `-${jamPen} Jam` : "Fail", summary: `Jam Sensors vs ${target.name}: ${aScore} vs ${dScore}` });
      } else if (action === "scan" && target) {
        const stealthPen = target.stealth ? -2 : 0;
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + stealthPen + capUse;
        const score = total + mod;
        const ok = score >= 8;
        ship.roundState.actedSensors = true;
        pushCombatLog(combat, `${ship.name} Scan ${target.name} [${score} vs 8+]: ${ok ? `Success (${target.tonnage}t, Thrust ${target.baseThrust}G, ${target.armor} armor)` : "Failed"}.`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Scan 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "Scanned" : "Fail", summary: `Scan ${target.name}: ${score}` });
      } else if (action === "spoof-missiles") {
        const targetInbound = (combat.inboundMissiles || []).filter((m) => m.targetId === ship.id && m.count > 0);
        if (targetInbound.length) {
          const attempts = Math.max(1, ship.crewDms.sensors);
          const mod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + capUse;
          let spoofed = 0;
          const logs = [];
          for (let i = 0; i < attempts; i++) {
            const activeSalvo = targetInbound.find((m) => m.count > 0);
            if (!activeSalvo) break;
            const { total } = rollD6(2);
            const score = total + mod;
            if (score >= 8) {
              activeSalvo.count -= 1;
              spoofed += 1;
              logs.push(`${score}✓`);
            } else {
              logs.push(`${score}✗`);
            }
          }
          combat.inboundMissiles = combat.inboundMissiles.filter((m) => m.count > 0);
          ship.roundState.actedSensors = true;
          pushCombatLog(combat, `${ship.name} Spoof Missiles (${attempts} attempts @ 8+): ${logs.join(", ")} -> ${spoofed} spoofed.`, spoofed ? "ok" : "info");
          Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Spoof Missiles 8+ (${attempts}×)`, dice: [], modifier: mod, total: spoofed, outcome: `${spoofed} Spoofed`, summary: `Spoof Missiles: ${logs.join(", ")}` });
        }
      } else if (action === "target-systems" && target) {
        const pickedSys = document.querySelector("#combat-target-sys-select")?.value || "Weapons";
        combatTargetSystemPick = pickedSys;
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.sensors + stats.effectiveSensorDm + stats.electronicsPenalty + capUse;
        const score = total + mod;
        const ok = score >= 10;
        if (ok) {
          ship.roundState.targetedSystem = { targetId: target.id, system: pickedSys };
        }
        ship.roundState.actedSensors = true;
        pushCombatLog(combat, `${ship.name} Target Systems (${pickedSys} on ${target.name}) [${score} vs 10+]: ${ok ? "Designated for next damaging hit!" : "Failed."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Target Systems 10+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? pickedSys : "Fail", summary: `Target Systems (${pickedSys}): ${score}` });
      } else if (action === "damage-control" || action === "drone-repair") {
        const repairVal = document.querySelector("#combat-repair-target")?.value || "";
        if (repairVal) {
          const { dice, total } = rollD6(2);
          const mod = (action === "drone-repair" ? 1 : ship.crewDms.engineer) + capUse;
          const score = total + mod;
          const ok = score >= 8;
          if (ok) {
            if (repairVal.startsWith("sys:")) {
              const sysKey = repairVal.slice(4);
              ship.damage[sysKey] = Math.max(0, Number(ship.damage[sysKey] || 0) - 1);
              ship.juryRigged[sysKey] = true;
            } else if (repairVal.startsWith("wpn:")) {
              const [, mId, sId] = repairVal.split(":");
              const slot = ship.weapons.find((m) => m.id === mId)?.slots.find((s) => s.id === sId);
              if (slot && slot.status === "disabled") {
                slot.status = "operational";
                slot.juryRigged = true;
              }
            }
          }
          if (action === "damage-control") ship.roundState.actedEngineer = true;
          pushCombatLog(combat, `${ship.name} ${action === "drone-repair" ? "Repair Drones" : "Damage Control"} [${score} vs 8+]: ${ok ? `Jury-rigged ${repairVal.split(":").pop()} for 1D hours!` : "Repair failed."}`, ok ? "ok" : "info");
          Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Damage Control 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "Jury-rigged" : "Fail", summary: `Damage Control: ${score}` });
        }
      } else if (action === "overcharge") {
        const mId = document.querySelector("#combat-overcharge-mount")?.value || "";
        const mount = ship.weapons.find((m) => m.id === mId);
        if (mount) {
          const { dice, total } = rollD6(2);
          const mod = ship.crewDms.engineer + capUse;
          const score = total + mod;
          const ok = score >= 8;
          if (ok && !ship.roundState.overchargedMountIds.includes(mId)) {
            ship.roundState.overchargedMountIds.push(mId);
          }
          ship.roundState.actedEngineer = true;
          pushCombatLog(combat, `${ship.name} Overcharge ${mount.name} [${score} vs 8+]: ${ok ? "+1 Hits on energy weapons in turret this round!" : "Failed."}`, ok ? "ok" : "info");
          Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Overcharge 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "+1 Hits" : "Fail", summary: `Overcharge ${mount.name}: ${score}` });
        }
      } else if (action === "redline") {
        const { dice, total } = rollD6(2);
        const mod = ship.crewDms.engineer + capUse;
        const score = total + mod;
        const ok = score >= 8;
        if (ok) ship.roundState.redlineNextBonus = 1;
        ship.roundState.actedEngineer = true;
        pushCombatLog(combat, `${ship.name} Redline Engines [${score} vs 8+]: ${ok ? "+1G Thrust for next round!" : "Failed."}`, ok ? "ok" : "info");
        Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Redline Engines 8+ (${mod >= 0 ? `+${mod}` : mod})`, dice, modifier: mod, total: score, outcome: ok ? "+1G Next Rd" : "Fail", summary: `Redline Engines: ${score}` });
      }

      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    const fireMountBtn = event.target.closest("[data-fire-mount]");
    if (fireMountBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      const target = combat.combatants.find((c) => c.id === combatTargetShipId);
      const mount = ship?.weapons.find((m) => m.id === fireMountBtn.dataset.fireMount);
      if (!ship || !target || !mount) return;

      const stats = Store.getSpaceCombatantStats(ship);
      const posCheck = Store.getPositionAttackMod(ship.roundState.position, target.roundState.position, mount.fixed || mount.mountType === "main", ship.roundState.attackVectorFixedEnabled);
      if (!posCheck.allowed) return;

      const { capUse, vecUse } = consumeActivePoolSpend(ship, true);
      const isOvercharged = (ship.roundState.overchargedMountIds || []).includes(mount.id);
      const hasLock = (ship.roundState.sensorLocks || []).includes(target.id);
      const jamPen = Number(target.roundState.jammedTargets?.[ship.id] || 0);
      const targetDefDm = (target.roundState.evasivePenalty || 0) + (target.roundState.sandPenalty || 0) - jamPen + (hasLock ? 1 : 0);
      const opSlots = mount.slots.filter((s) => s.status === "operational" && s.category === "energy");

      let poolApplied = false;
      opSlots.forEach((slot) => {
        const spendBonus = !poolApplied ? (capUse + vecUse) : 0;
        poolApplied = true;
        const hullDm = slot.isGraviticLance
          ? (target.hullConfig === "streamlined" ? -2 : target.hullConfig === "distributed" ? 2 : 0)
          : 0;
        const totalMod = ship.crewDms.gunner + stats.electronicsPenalty + stats.bridgeGunneryPenalty + stats.graviticOutgoingPenalty + posCheck.dm + (slot.hitDm || 0) + hullDm + targetDefDm + spendBonus;
        const { dice, total } = rollD6(2);
        const score = total + totalMod;
        const effect = score - 8;
        const hit = effect >= 0;
        const stunningHit = effect >= 6;

        if (hit) {
          let targetedSys = null;
          if (ship.roundState.targetedSystem && ship.roundState.targetedSystem.targetId === target.id) {
            targetedSys = ship.roundState.targetedSystem.system;
            ship.roundState.targetedSystem = null;
          }
          const dmgRes = Store.applyDamageToCombatant(target, {
            weaponClass: slot.weaponClass,
            hitsDice: slot.hitsDice,
            hitsFlat: slot.hitsFlat,
            radHits: slot.radHits,
            overcharged: isOvercharged,
            stunningHit,
            ignoresArmor: slot.ignoresArmor,
            armorStepsIgnore: slot.armorStepsIgnore,
            isMeson: slot.isMeson,
            isNuclearOrFusion: slot.isNuclearOrFusion,
            targetedSystem: targetedSys
          });
          pushCombatLog(combat, `${ship.name} ${slot.label} vs ${target.name} [${score} vs 8+${stunningHit ? " · STUNNING Effect 6+" : ""}] -> ${dmgRes.penetration}: ${dmgRes.events.join("; ")}`, dmgRes.penetration === "Critical" || dmgRes.penetration === "Destroyed" ? "crit" : "hit");
        } else {
          pushCombatLog(combat, `${ship.name} ${slot.label} vs ${target.name} [${score} vs 8+]: Miss.`, "info");
        }
        Store.publishRoll({
          actorName: ship.name,
          source: "combat",
          formula: `${slot.label} (${totalMod >= 0 ? `+${totalMod}` : totalMod})`,
          dice,
          modifier: totalMod,
          total: score,
          outcome: hit ? (stunningHit ? "Stunning Hit!" : "Hit") : "Miss",
          summary: `${slot.label} vs ${target.name}: ${score} (${hit ? `Effect ${effect}` : "Miss"})`
        });
      });

      if (!ship.roundState.actedWeaponIds.includes(mount.id)) ship.roundState.actedWeaponIds.push(mount.id);
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    const launchMountBtn = event.target.closest("[data-launch-mount]");
    if (launchMountBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      const target = combat.combatants.find((c) => c.id === combatTargetShipId);
      const mount = ship?.weapons.find((m) => m.id === launchMountBtn.dataset.launchMount);
      if (!ship || !target || !mount) return;

      const stats = Store.getSpaceCombatantStats(ship);
      const { capUse } = consumeActivePoolSpend(ship, false);
      const hasLock = (ship.roundState.sensorLocks || []).includes(target.id);
      const opOrdnance = mount.slots.filter((s) => s.status === "operational" && (s.category === "missile" || s.category === "torpedo") && (s.ammo === null || s.ammo > 0));
      if (!opOrdnance.length) return;

      let lockOk = hasLock;
      if (!hasLock) {
        const mod = ship.crewDms.gunner + stats.electronicsPenalty + stats.bridgeGunneryPenalty + stats.missileLockPenalty + capUse;
        const { dice, total } = rollD6(2);
        const score = total + mod;
        lockOk = score >= 8;
        Store.publishRoll({
          actorName: ship.name,
          source: "combat",
          formula: `Missile Lock 8+ (${mod >= 0 ? `+${mod}` : mod})`,
          dice,
          modifier: mod,
          total: score,
          outcome: lockOk ? "Locked" : "No Lock",
          summary: `Ordnance Lock vs ${target.name}: ${score}`
        });
      }

      if (!lockOk) {
        pushCombatLog(combat, `${ship.name} ${mount.name} failed missile lock vs ${target.name} (ordnance retained).`, "info");
      } else {
        let totalLaunched = 0;
        const sampleSlot = opOrdnance[0];
        opOrdnance.forEach((slot) => {
          const count = Math.min(slot.ammo ?? slot.salvoSize, slot.salvoSize);
          if (slot.ammo !== null) slot.ammo = Math.max(0, slot.ammo - 1);
          totalLaunched += count;
        });
        combat.inboundMissiles.push({
          id: crypto.randomUUID(),
          attackerId: ship.id,
          attackerName: ship.name,
          targetId: target.id,
          targetName: target.name,
          launchRound: combat.round,
          impactRound: combat.round + 1,
          count: totalLaunched,
          weaponKey: sampleSlot.weaponKey,
          weaponLabel: combatMissileNuclear && sampleSlot.category === "missile" ? "Nuclear Missile" : sampleSlot.label,
          weaponClass: sampleSlot.weaponClass,
          smart: combatMissileSmart,
          nuclear: combatMissileNuclear && sampleSlot.category === "missile"
        });
        pushCombatLog(combat, `${ship.name} launched ${totalLaunched}× ${combatMissileNuclear && sampleSlot.category === "missile" ? "Nuclear Missile" : sampleSlot.label} at ${target.name}${hasLock ? " (Sensor Lock)" : ""} — impacts end of Round ${combat.round + 1}.`, "hit");
      }

      if (!ship.roundState.actedWeaponIds.includes(mount.id)) ship.roundState.actedWeaponIds.push(mount.id);
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    const pdMountBtn = event.target.closest("[data-pd-mount]");
    if (pdMountBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      const mount = ship?.weapons.find((m) => m.id === pdMountBtn.dataset.pdMount);
      if (!ship || !mount) return;
      const stats = Store.getSpaceCombatantStats(ship);
      const { capUse } = consumeActivePoolSpend(ship, false);
      const opEnergy = mount.slots.filter((s) => s.status === "operational" && s.category === "energy");
      let kills = 0;
      const rolls = [];

      opEnergy.forEach((slot, idx) => {
        const targetSalvo = (combat.inboundMissiles || []).find((m) => m.targetId === ship.id && m.count > 0);
        if (!targetSalvo) return;
        const mod = ship.crewDms.gunner + stats.electronicsPenalty + stats.bridgeGunneryPenalty + (slot.pointDefenseDm || 0) - idx + (idx === 0 ? capUse : 0);
        const { total } = rollD6(2);
        const score = total + mod;
        if (score >= 10) {
          targetSalvo.count -= 1;
          kills += 1;
          rolls.push(`${score}✓`);
        } else {
          rolls.push(`${score}✗`);
        }
      });

      combat.inboundMissiles = (combat.inboundMissiles || []).filter((m) => m.count > 0);
      if (!ship.roundState.actedWeaponIds.includes(mount.id)) ship.roundState.actedWeaponIds.push(mount.id);
      pushCombatLog(combat, `${ship.name} Point Defense (${mount.name}) @ 10+: ${rolls.join(", ")} -> ${kills} missile${kills === 1 ? "" : "s"} destroyed.`, kills ? "ok" : "info");
      Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Point Defense 10+ (${mount.name})`, dice: [], modifier: 0, total: kills, outcome: `${kills} Intercepted`, summary: `Point Defense: ${rolls.join(", ")}` });
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    const sandMountBtn = event.target.closest("[data-sand-mount]");
    if (sandMountBtn) {
      const combat = Store.getSpaceCombat(campaign.id);
      const ship = combat.combatants.find((c) => c.id === combat.activeShipId);
      const mount = ship?.weapons.find((m) => m.id === sandMountBtn.dataset.sandMount);
      if (!ship || !mount) return;
      const stats = Store.getSpaceCombatantStats(ship);
      const { capUse } = consumeActivePoolSpend(ship, false);
      const opSand = mount.slots.filter((s) => s.status === "operational" && s.category === "sandcaster" && (s.ammo === null || s.ammo > 0));
      let added = 0;
      const rolls = [];
      opSand.forEach((slot, idx) => {
        if (slot.ammo !== null) slot.ammo = Math.max(0, slot.ammo - 1);
        const mod = ship.crewDms.gunner + stats.electronicsPenalty + stats.bridgeGunneryPenalty + (idx === 0 ? capUse : 0);
        const { total } = rollD6(2);
        const score = total + mod;
        if (score >= 6) {
          added += 1;
          rolls.push(`${score}✓`);
        } else {
          rolls.push(`${score}✗`);
        }
      });
      ship.roundState.sandPenalty = Math.max(-3, (ship.roundState.sandPenalty || 0) - added);
      if (!ship.roundState.actedWeaponIds.includes(mount.id)) ship.roundState.actedWeaponIds.push(mount.id);
      pushCombatLog(combat, `${ship.name} Sandcasters (${mount.name}) @ 6+: ${rolls.join(", ")} -> Screen now ${ship.roundState.sandPenalty} DM.`, added ? "ok" : "info");
      Store.publishRoll({ actorName: ship.name, source: "combat", formula: `Launch Sand 6+ (${mount.name})`, dice: [], modifier: 0, total: ship.roundState.sandPenalty, outcome: `Screen ${ship.roundState.sandPenalty}`, summary: `Sandcasters: ${rolls.join(", ")}` });
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
      return;
    }

    if (event.target.id === "combat-resolve-hit") {
      const wClass = document.querySelector("#combat-weapon-class")?.value || "light";
      const armor = document.querySelector("#combat-target-armor")?.value || "unarmored";
      const hull = document.querySelector("#combat-hull-class")?.value || "starship";
      const isRad = document.querySelector("#combat-is-radiation")?.checked || false;
      const isStunning = document.querySelector("#combat-is-stunning")?.checked || false;
      const applyTarget = document.querySelector("#combat-apply-to-target")?.checked || false;
      const combat = Store.getSpaceCombat(campaign.id);
      const target = applyTarget ? combat.combatants.find((c) => c.id === combatTargetShipId) : null;

      let detail = "";
      if (target) {
        const res = Store.applyDamageToCombatant(target, {
          weaponClass: wClass,
          hitsFlat: 1,
          radHits: isRad ? 1 : 0,
          stunningHit: isStunning
        });
        detail = `${target.name} (${res.penetration}): ${res.events.join("; ")}`;
        pushCombatLog(combat, `Manual Hit vs ${detail}`, res.penetration === "Critical" || res.penetration === "Destroyed" ? "crit" : "hit");
        Store.saveSpaceCombat(campaign.id, combat);
      } else {
        const pen = Store.resolveSpacePenetration(wClass, armor, { stunningHit: isStunning });
        detail = `Penetration: ${pen.result}`;
        if (isRad && pen.result !== "Undamaged" && pen.result !== "Destroyed") {
          const radDm = armor === "light" ? -1 : armor === "heavy" ? -2 : armor === "massive" ? -4 : 0;
          const { total } = rollD6(2);
          const modded = Math.min(12, Math.max(2, total + radDm));
          const radRow = Store.RADIATION_HITS_TABLE.find(([min, max]) => modded >= min && modded <= max);
          detail += ` · Radiation [${total}${radDm || ""}=${modded}]: ${radRow ? radRow[2] : "None"}`;
        } else if (pen.result === "Surface") {
          const { total } = rollD6(2);
          const row = Store.SURFACE_HITS_TABLE.find(([min, max]) => total >= min && total <= max);
          detail += ` · Surface Hit [${total}]: ${row ? row[2] : "Bounce"}`;
        } else if (pen.result === "Internal") {
          const { total } = rollD6(2);
          detail += ` · Internal Hit [${total}]: ${Store.INTERNAL_HITS_TABLE[hull]?.[total] || "Breach"}`;
        } else if (pen.result === "Critical") {
          const { total } = rollD6(1);
          detail += ` · Critical Hit [${total}]: ${Store.CRITICAL_HITS_TABLE[hull]?.[total] || "Critical"}`;
        }
      }

      combatLastDamageLog = detail;
      Store.publishRoll({ actorName: "Space Combat", source: "combat", formula: `${wClass.toUpperCase()} vs ${armor}`, dice: [], modifier: 0, total: 0, outcome: target ? "Applied" : "Rolled", summary: detail });
      renderGmView();
    }
  });

  gmViewEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    const campaign = Store.getActiveCampaign();
    if (activeGmTab === "worlds" && window.WayfarerWorldsUI?.handleWorldsSubmit(event, campaign, renderAllCampaignViews)) {
      return;
    }
    if (event.target.id === "calendar-event-form") {
      const title = document.querySelector("#cal-ev-title")?.value.trim();
      if (!title) return;
      Store.saveCalendarEvent({
        id: editingEventId || undefined,
        campaignId: campaign.id,
        year: Number(document.querySelector("#cal-ev-year")?.value || campaign.calendarYear || 1105),
        month: Math.min(12, Math.max(1, Number(document.querySelector("#cal-ev-month")?.value || 1))),
        day: Math.min(30, Math.max(1, Number(document.querySelector("#cal-ev-day")?.value || 1))),
        category: document.querySelector("#cal-ev-category")?.value || "Mission",
        notes: document.querySelector("#cal-ev-notes")?.value.trim() || "",
        hiddenFromPlayers: Boolean(document.querySelector("#cal-ev-hidden")?.checked),
        title
      });
      editingEventId = "";
      renderAllCampaignViews();
      window.WayfarerApp?.showNotice("Calendar event saved.");
      return;
    }
    if (event.target.id === "combat-add-custom") {
      const name = document.querySelector("#combat-custom-name")?.value.trim();
      if (!name) return;
      const side = document.querySelector("#combat-custom-side")?.value || "hostile";
      const pilot = Number(document.querySelector("#combat-custom-pilot")?.value || 1);
      const thrust = Number(document.querySelector("#combat-custom-thrust")?.value || 2);
      const armor = document.querySelector("#combat-custom-armor")?.value || "unarmored";
      const weaponPreset = document.querySelector("#combat-custom-weapon")?.value || "pulse_laser";
      const combat = Store.getSpaceCombat(campaign.id);
      const entry = Store.createCustomCombatant({ name, side, pilot, thrust, armor, weaponPreset });
      combat.combatants.push(entry);
      combat.activeShipId = entry.id;
      pushCombatLog(combat, `Added custom contact ${entry.name} (${side.toUpperCase()}).`, "info");
      Store.saveSpaceCombat(campaign.id, combat);
      renderGmView();
    }
  });

  // ---------------------------------------------------------------------------
  // SYNC EVENTS
  // ---------------------------------------------------------------------------
  function renderAllCampaignViews() {
    renderCampaignSwitcher();
    renderRollFeed();
    renderActiveView();
    renderCampaignView();
    renderShipOpsConsole();
    renderGmView();
  }

  window.addEventListener("wayfarer:campaigns-changed", renderAllCampaignViews);
  window.addEventListener("wayfarer:worlds-changed", renderAllCampaignViews);
  window.addEventListener("wayfarer:xenofauna-changed", renderAllCampaignViews);
  window.addEventListener("wayfarer:view-mode-changed", renderAllCampaignViews);
  window.addEventListener("wayfarer:characters-changed", renderAllCampaignViews);
  window.addEventListener("wayfarer:ships-changed", () => {
    renderShipOpsConsole();
    renderActiveView();
    renderGmView();
  });
  window.addEventListener("wayfarer:roll-published", renderRollFeed);
  window.addEventListener("wayfarer:open-ship-ops", (event) => {
    activeShipOpsId = event.detail?.shipId || "";
    activeShipOpsTab = "crew";
    renderShipOpsConsole();
    document.querySelector("#ship-ops-console")?.scrollIntoView({ behavior: "smooth" });
  });
  window.addEventListener("wayfarer:view-changed", renderAllCampaignViews);

  renderAllCampaignViews();
})();
