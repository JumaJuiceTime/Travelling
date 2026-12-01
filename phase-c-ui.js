"use strict";

(() => {
  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rollD6(count = 1) {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function formatDm(dm) {
    const num = Number(dm || 0);
    return num >= 0 ? `+${num}` : String(num);
  }

  // Local UI state for Phase C GM workbench
  let activeSubLane = "starship"; // "starship" | "social" | "npcs" | "xenofauna"
  let starshipDraft = {
    systemId: "",
    sensorDm: 0,
    hiddenFromPlayers: true,
    lastResult: null
  };
  let socialDraft = {
    tableId: "starport",
    lawLevel: "",
    hiddenFromPlayers: true,
    lastCheck: null,
    lastNpc: null,
    lastPatron: null,
    lastBusiness: null
  };
  let npcDraft = {
    query: "",
    hiddenFromPlayers: true,
    sideLabel: "Threat"
  };
  let xenoDraft = {
    terrainId: "clear",
    nicheOverride: "",
    name: "",
    worldId: "",
    notes: "",
    hiddenFromPlayers: true,
    lastGenerated: null,
    editingId: "",
    reactionResult: ""
  };
  let prepDraft = {
    selectedSeedId: "special-cargo",
    complicationRoll: null,
    factionFilter: ""
  };

  function getActiveWorldSafe(Store, campaign) {
    if (!campaign?.activeWorldId) return null;
    return Store.getWorldById?.(campaign.id, campaign.activeWorldId) || null;
  }

  function inferSystemTypeFromWorld(world) {
    if (!world) return "going_concern";
    const codes = Array.isArray(world.tradeCodes) ? world.tradeCodes : [];
    const law = Number(world.lawLevel || 0);
    const pop = Number(world.population || 0);
    const gov = Number(world.government || 0);
    const starport = String(world.starport || "C").toUpperCase();
    if (pop <= 2) return "middle_nowhere";
    if (law === 0 && (codes.includes("Na") || gov === 0)) return "hive_scum";
    if (starport === "A" && law >= 5) return "capital";
    if (codes.includes("Ri") || codes.includes("In")) return "bazaar";
    if (law <= 2 && pop >= 4) return "wild_west";
    if (starport === "D" || starport === "E") return "bandit_territory";
    if (codes.includes("Ni") || pop >= 6) return "railhead";
    return "going_concern";
  }

  function buildEncounterLogEntry(enc, text) {
    if (!enc) return;
    const round = Math.max(1, Number(enc.round || 1));
    enc.combatLog = [`R${round}: ${text}`, ...(enc.combatLog || [])].slice(0, 40);
  }

  function convertXenofaunaWeaponDamage(weapons) {
    const first = Array.isArray(weapons) && weapons[0] ? weapons[0] : { name: "Claws", damage: "2D", dm: 0 };
    return {
      weaponName: first.name || "Claws",
      weaponDamage: first.damage || "2D",
      weaponAttackDm: Number(first.dm || 0),
      weapons: (Array.isArray(weapons) ? weapons : [first]).map((w) => ({
        name: w.name || "Natural Weapon",
        damage: w.damage || "2D",
        category: "Melee Combat",
        dm: Number(w.dm || 0),
        range: "Melee"
      }))
    };
  }

  // ---------------------------------------------------------------------------
  // RENDER: ENCOUNTERS & BESTIARY TAB
  // ---------------------------------------------------------------------------
  function renderEncountersTab(campaign) {
    const Store = window.CampaignStore;
    const Rules = window.PhaseCRules;
    if (!Store || !Rules) return `<p class="section-helper">Phase C rules module not loaded.</p>`;

    const isPlayer = Store.isPlayerView();
    const activeWorld = getActiveWorldSafe(Store, campaign);
    const sysId = starshipDraft.systemId || inferSystemTypeFromWorld(activeWorld);
    const worldLaw = activeWorld ? Number(activeWorld.lawLevel || 0) : 5;
    const lawVal = socialDraft.lawLevel !== "" ? Number(socialDraft.lawLevel) : worldLaw;

    let laneHtml = "";

    if (activeSubLane === "starship") {
      const res = starshipDraft.lastResult;
      const sysMeta = Rules.STARSHIP_SYSTEM_TYPES.find((s) => s.id === sysId) || Rules.STARSHIP_SYSTEM_TYPES[2];
      const ships = typeof COMMON_SHIP_DESIGNS !== "undefined" ? COMMON_SHIP_DESIGNS : [];
      const matchedDesigns = res?.hasEncounter
        ? ships.filter((s) => res.commonShipIds.includes(s.id))
        : [];
      const row2to12 = Object.entries(Rules.SHIP_ENCOUNTER_TABLE).map(([rollKey, cols]) => (
        `<tr class="${res && Number(res.roll) === Number(rollKey) ? "is-highlight" : ""}">
          <td><strong>${rollKey}</strong></td>
          <td>${escapeHtml(cols[sysId] || "-")}</td>
        </tr>`
      )).join("");

      laneHtml = `
        <div class="ops-split-grid">
          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">STARSHIP ENCOUNTERS</p>
                <h2>System traffic &amp; sensor intercept</h2>
              </div>
              ${activeWorld ? `<span class="meta-chip">${escapeHtml(activeWorld.name)} (${escapeHtml(activeWorld.uwp)})</span>` : ""}
            </div>
            <p class="section-helper">${escapeHtml(sysMeta.description)}</p>
            <div class="form-grid">
              <label class="field">
                <span>System traffic profile</span>
                <select id="pc-star-system">
                  ${Rules.STARSHIP_SYSTEM_TYPES.map((s) => `<option value="${s.id}" ${s.id === sysId ? "selected" : ""}>${escapeHtml(s.label)}</option>`).join("")}
                </select>
              </label>
              <label class="field">
                <span>Sensor operator DM (Computer/EDU)</span>
                <input id="pc-star-sensor-dm" type="number" min="-6" max="12" value="${escapeHtml(starshipDraft.sensorDm)}">
              </label>
            </div>
            <div class="character-card-actions" style="margin-top:12px;">
              <button class="button button-primary" type="button" id="pc-star-roll">Roll Starship Encounter (2D)</button>
              <button class="button button-quiet" type="button" id="pc-star-reroll-react" ${res?.hasEncounter ? "" : "disabled"}>Reroll Reaction</button>
              ${!isPlayer ? `<label class="inline-check"><input type="checkbox" id="pc-star-hidden" ${starshipDraft.hiddenFromPlayers ? "checked" : ""}><span>Hide deployed contact from Players</span></label>` : ""}
            </div>
            ${res ? `
              <div class="phaseb-result-box" style="margin-top:14px;">
                <p><strong>2D Roll [${res.roll}] on ${escapeHtml(res.system.label)}:</strong> ${res.hasEncounter
                  ? `<span class="meta-chip">${escapeHtml(res.rawCell)}</span>${res.opportunisticPirate ? " <span class=\"meta-chip\" style=\"color:var(--danger);\">Opportunistic Pirate (P)</span>" : ""}`
                  : "No ship encounter (clear space lane)."}</p>
                ${res.hasEncounter ? `
                  <p class="section-helper" style="margin-top:6px;">${escapeHtml(res.description)}</p>
                  <p style="margin-top:8px;"><strong>Encounter Range:</strong> Computer/EDU 8+ rolled <strong>${res.sensorCheck.total}</strong> (Effect ${formatDm(res.sensorCheck.effect)}) + 1D[${res.rangeD6}] &rarr; <strong>${escapeHtml(res.distanceLabel)}</strong></p>
                  <p style="margin-top:6px;"><strong>Reaction [2D=${res.reactionRoll}]: ${escapeHtml(res.reaction.result)}</strong> &mdash; ${escapeHtml(res.reaction.attitude)}</p>
                  <div class="character-card-actions" style="margin-top:12px;">
                    ${matchedDesigns.length
                      ? matchedDesigns.map((d) => `<button class="button button-primary" type="button" data-pc-deploy-ship="${escapeHtml(d.id)}">Deploy ${escapeHtml(d.name)} to Space Combat</button>`).join("")
                      : `<button class="button button-primary" type="button" data-pc-deploy-ship="__custom__">Deploy ${escapeHtml(res.shipClass)} to Space Combat</button>`}
                    <button class="button button-quiet" type="button" id="pc-star-log-journal">Log to Journal</button>
                  </div>
                ` : ""}
              </div>
            ` : `<p class="section-helper" style="margin-top:12px;">Roll when jumping into a new system or transiting to a gas giant, station, or asteroid belt.</p>`}
          </div>

          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">2D ENCOUNTER MATRIX</p>
                <h2>${escapeHtml(sysMeta.label)}</h2>
              </div>
            </div>
            <table class="cargo-table">
              <thead><tr><th>2D</th><th>Encounter</th></tr></thead>
              <tbody>${row2to12}</tbody>
            </table>
          </div>
        </div>
      `;
    } else if (activeSubLane === "social") {
      const lc = socialDraft.lastCheck;
      const npc = socialDraft.lastNpc;
      const pat = socialDraft.lastPatron;
      const biz = socialDraft.lastBusiness;
      laneHtml = `
        <div class="ops-split-grid">
          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">DAILY / WEEKLY TRIGGERS &amp; D66</p>
                <h2>Social &amp; legal checks</h2>
              </div>
              ${activeWorld ? `<span class="meta-chip">${escapeHtml(activeWorld.name)} · Law ${worldLaw}</span>` : ""}
            </div>
            <div class="form-grid">
              <label class="field">
                <span>Local Law Level (2D &ge; Law avoids police)</span>
                <input id="pc-soc-law" type="number" min="0" max="15" value="${escapeHtml(lawVal)}">
              </label>
              <label class="field">
                <span>D66 Encounter Table</span>
                <select id="pc-soc-table">
                  ${Object.entries(Rules.SOCIAL_D66_TABLES).map(([k, t]) => `<option value="${k}" ${k === socialDraft.tableId ? "selected" : ""}>${escapeHtml(t.label)}</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="character-card-actions" style="margin-top:12px;">
              <button class="button button-quiet" type="button" id="pc-soc-legal">Daily Legal Check (2D vs ${lawVal})</button>
              <button class="button button-quiet" type="button" id="pc-soc-random">Daily Random Check (1D 5+)</button>
              <button class="button button-quiet" type="button" id="pc-soc-patron-check">Weekly Patron Check (1D 5+)</button>
            </div>
            <div class="character-card-actions" style="margin-top:8px;">
              <button class="button button-primary" type="button" id="pc-soc-roll-npc">Generate Detailed NPC (D66)</button>
              <button class="button button-quiet" type="button" id="pc-soc-roll-patron">Generate Patron Job</button>
              <button class="button button-quiet" type="button" id="pc-soc-roll-business">Generate Business Contact</button>
            </div>
            ${!isPlayer ? `<label class="inline-check" style="margin-top:10px;"><input type="checkbox" id="pc-soc-hidden" ${socialDraft.hiddenFromPlayers ? "checked" : ""}><span>Mark logged Beats/Journal secrets as hidden from Players</span></label>` : ""}
            ${lc ? `<div class="phaseb-result-box" style="margin-top:12px;"><strong>${escapeHtml(lc.label)}:</strong> ${escapeHtml(lc.detail)}</div>` : ""}
          </div>

          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">GENERATED RESULT</p>
                <h2>NPC / Patron / Broker brief</h2>
              </div>
            </div>
            ${npc ? `
              <div class="phaseb-result-box" style="margin-bottom:10px;">
                <p><strong>${escapeHtml(npc.tableLabel)} [D66=${escapeHtml(npc.d66)}]:</strong> ${escapeHtml(npc.encounter)}</p>
                <p style="margin-top:4px;"><strong>Reaction [2D=${npc.reactionRoll}]: ${escapeHtml(npc.reaction.result)}</strong> &mdash; ${escapeHtml(npc.reaction.actions)}</p>
                <p class="section-helper" style="margin-top:6px;"><strong>Problem:</strong> ${escapeHtml(npc.problem)}</p>
                <p class="section-helper"><strong>Motivation:</strong> ${escapeHtml(npc.motivation)}</p>
                <p class="section-helper"><strong>Build:</strong> ${escapeHtml(npc.build)} &middot; <strong>Quirk:</strong> ${escapeHtml(npc.characteristic)}</p>
                <div class="character-card-actions" style="margin-top:8px;">
                  <button class="button button-quiet" type="button" data-pc-soc-log="npc">Log to Journal</button>
                  <button class="button button-quiet" type="button" data-pc-soc-beat="npc">Save to Mission Beats</button>
                </div>
              </div>
            ` : ""}
            ${pat ? `
              <div class="phaseb-result-box" style="margin-bottom:10px;">
                <p><strong>Patron [${escapeHtml(pat.patronType)}]</strong> &middot; Reaction [2D=${pat.reactionRoll}]: <strong>${escapeHtml(pat.reaction.result)}</strong></p>
                <p class="section-helper" style="margin-top:4px;"><strong>Goal:</strong> ${escapeHtml(pat.goal)}</p>
                <p class="section-helper"><strong>Opposition:</strong> ${escapeHtml(pat.antagonist)}</p>
                <p class="section-helper"><strong>Asset:</strong> ${escapeHtml(pat.asset)}</p>
                <p class="section-helper"><strong>Why Hired:</strong> ${escapeHtml(pat.whyHired)}</p>
                <p class="section-helper"><strong>Trust:</strong> ${escapeHtml(pat.trustworthiness)}</p>
                <div class="character-card-actions" style="margin-top:8px;">
                  <button class="button button-quiet" type="button" data-pc-soc-log="patron">Log to Journal</button>
                  <button class="button button-quiet" type="button" data-pc-soc-beat="patron">Save to Mission Beats</button>
                </div>
              </div>
            ` : ""}
            ${biz ? `
              <div class="phaseb-result-box">
                <p><strong>Business Contact / Broker</strong> &middot; Reaction [2D=${biz.reactionRoll}]: <strong>${escapeHtml(biz.reaction.result)}</strong></p>
                <p class="section-helper" style="margin-top:4px;"><strong>Why Deal:</strong> ${escapeHtml(biz.whyDeal)}</p>
                <p class="section-helper"><strong>Trust:</strong> ${escapeHtml(biz.trustworthiness)}</p>
                <p class="section-helper"><strong>Ally:</strong> ${escapeHtml(biz.ally)}</p>
                <p class="section-helper"><strong>Enemy:</strong> ${escapeHtml(biz.enemy)}</p>
                <p class="section-helper"><strong>Rumor:</strong> ${escapeHtml(biz.rumor)}</p>
                <div class="character-card-actions" style="margin-top:8px;">
                  <button class="button button-quiet" type="button" data-pc-soc-log="business">Log to Journal</button>
                </div>
              </div>
            ` : ""}
            ${!npc && !pat && !biz ? `<p class="section-helper">Use the controls on the left to generate a random NPC, Patron contract, or Business Contact.</p>` : ""}
          </div>
        </div>
      `;
    } else if (activeSubLane === "npcs") {
      const q = npcDraft.query.trim().toLowerCase();
      const filtered = Rules.SAMPLE_NPCS.filter((n) => (
        !q
        || n.name.toLowerCase().includes(q)
        || n.role.toLowerCase().includes(q)
        || n.skills.join(" ").toLowerCase().includes(q)
        || n.equipment.join(" ").toLowerCase().includes(q)
      ));
      laneHtml = `
        <div class="panel-card ops-card">
          <div class="ops-card-head">
            <div>
              <p class="eyebrow">SOCIAL ENCOUNTERS · 20 READY-TO-RUN TEMPLATES</p>
              <h2>Sample NPCs</h2>
            </div>
            <div class="character-card-actions">
              <input id="pc-npc-search" type="search" placeholder="Search NPCs, skills, gear..." value="${escapeHtml(npcDraft.query)}" style="max-width:240px;">
              ${!isPlayer ? `<label class="inline-check"><input type="checkbox" id="pc-npc-hidden" ${npcDraft.hiddenFromPlayers ? "checked" : ""}><span>Hide deployed NPCs from Players</span></label>` : ""}
            </div>
          </div>
          <div class="phaseb-grid-cards">
            ${filtered.map((n) => `
              <article class="panel-card ops-card" style="padding:14px;">
                <div class="ops-card-head" style="margin-bottom:6px;">
                  <div>
                    <strong>${escapeHtml(n.name)}</strong>
                    <small class="field-helper" style="display:block;">${escapeHtml(n.role)}</small>
                  </div>
                  <span class="meta-chip">LB ${n.lifeblood} · STA ${n.stamina} · AR ${n.armor}</span>
                </div>
                <p class="section-helper" style="margin-bottom:6px;">STR ${n.attributes.str} · DEX ${n.attributes.dex} · END ${n.attributes.end} · INT ${n.attributes.int} · EDU ${n.attributes.edu} · SOC ${n.attributes.soc}</p>
                <p class="section-helper" style="margin-bottom:4px;"><strong>Skills:</strong> ${escapeHtml(n.skills.join(", "))}</p>
                <p class="section-helper" style="margin-bottom:10px;"><strong>Gear:</strong> ${escapeHtml(n.equipment.join(", "))}</p>
                <button class="button button-primary" type="button" data-pc-deploy-npc="${escapeHtml(n.id)}">Deploy to Personal Combat</button>
              </article>
            `).join("")}
          </div>
        </div>
      `;
    } else if (activeSubLane === "xenofauna") {
      const worlds = Store.getWorlds(campaign.id);
      const savedBeasts = Store.getXenofauna(campaign.id);
      const gen = xenoDraft.lastGenerated;
      laneHtml = `
        <div class="ops-split-grid">
          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">4-STEP PROCEDURAL GENERATOR</p>
                <h2>Xenofauna creator</h2>
              </div>
              ${activeWorld ? `<span class="meta-chip">${escapeHtml(activeWorld.name)}</span>` : ""}
            </div>
            <div class="form-grid">
              <label class="field">
                <span>1. Terrain &amp; Ecosystem</span>
                <select id="pc-xeno-terrain">
                  ${Rules.XENOFAUNA_TERRAINS.map((t) => `<option value="${t.id}" ${t.id === xenoDraft.terrainId ? "selected" : ""}>${escapeHtml(t.label)} (Subtype ${formatDm(t.subtypeDm)}, Size ${formatDm(t.sizeDm)})</option>`).join("")}
                </select>
              </label>
              <label class="field">
                <span>2. Ecological Niche</span>
                <select id="pc-xeno-niche">
                  <option value="" ${xenoDraft.nicheOverride === "" ? "selected" : ""}>Roll 2D randomly</option>
                  <option value="Herbivore" ${xenoDraft.nicheOverride === "Herbivore" ? "selected" : ""}>Herbivore</option>
                  <option value="Omnivore" ${xenoDraft.nicheOverride === "Omnivore" ? "selected" : ""}>Omnivore</option>
                  <option value="Carnivore" ${xenoDraft.nicheOverride === "Carnivore" ? "selected" : ""}>Carnivore</option>
                  <option value="Scavenger" ${xenoDraft.nicheOverride === "Scavenger" ? "selected" : ""}>Scavenger</option>
                </select>
              </label>
              <label class="field">
                <span>Creature Name</span>
                <input id="pc-xeno-name" maxlength="80" value="${escapeHtml(xenoDraft.name)}" placeholder="e.g. Emerald Razorwing">
              </label>
              <label class="field">
                <span>Habitat World</span>
                <select id="pc-xeno-world">
                  <option value="">Any / Uncharted</option>
                  ${worlds.map((w) => `<option value="${escapeHtml(w.id)}" ${(xenoDraft.worldId || activeWorld?.id || "") === w.id ? "selected" : ""}>${escapeHtml(w.name)} (${escapeHtml(w.uwp)})</option>`).join("")}
                </select>
              </label>
              <label class="field field-wide">
                <span>Biology &amp; Referee Notes (venom, spores, psionic traits...)</span>
                <input id="pc-xeno-notes" maxlength="240" value="${escapeHtml(xenoDraft.notes)}" placeholder="e.g. Spits paralyzing venom (END 8+) or hunts in darkness">
              </label>
            </div>
            <div class="character-card-actions" style="margin-top:12px;">
              <button class="button button-primary" type="button" id="pc-xeno-generate">Generate Creature</button>
              <button class="button button-quiet" type="button" id="pc-xeno-save" ${gen ? "" : "disabled"}>${xenoDraft.editingId ? "Update Bestiary Entry" : "Save to Subsector Bestiary"}</button>
              ${!isPlayer ? `<label class="inline-check"><input type="checkbox" id="pc-xeno-hidden" ${xenoDraft.hiddenFromPlayers ? "checked" : ""}><span>Hide from Players</span></label>` : ""}
            </div>
            ${gen ? `
              <div class="phaseb-result-box" style="margin-top:12px;">
                <p><strong>${escapeHtml(xenoDraft.name || `${gen.terrainLabel} ${gen.subtype}`)}</strong> &middot; ${escapeHtml(gen.movementType)} (${escapeHtml(gen.movementCode)}) ${escapeHtml(gen.niche)} &mdash; <strong>${escapeHtml(gen.subtypeRaw)}</strong></p>
                <p class="section-helper" style="margin-top:4px;">${escapeHtml(gen.subtypeDescription)}</p>
                <p style="margin-top:8px;"><strong>Size ${escapeHtml(gen.sizeLabel)}:</strong> ${gen.weightKg.toLocaleString()} kg &middot; <strong>Stamina ${gen.staminaMax}</strong> (${escapeHtml(gen.staminaFormula)}) &middot; <strong>Lifeblood ${gen.lifebloodMax}</strong> (${escapeHtml(gen.lifebloodFormula)}) &middot; DmgMod ${escapeHtml(gen.damageModifier)}</p>
                <p style="margin-top:6px;"><strong>Weapons:</strong> ${escapeHtml(gen.weaponLabel)} (${escapeHtml(gen.weaponDamageEffective)}, ${gen.attacksPerRound} atk/rd) &middot; <strong>Armor:</strong> ${gen.armor} &middot; <strong>Speed:</strong> ${gen.speedMeters}m</p>
                <p class="section-helper" style="margin-top:6px;"><strong>Reactions:</strong> Attack ${escapeHtml(gen.reactions.attack)} &middot; Flee ${escapeHtml(gen.reactions.flee)}</p>
              </div>
            ` : `<p class="section-helper" style="margin-top:12px;">Generates complete Cepheus Deluxe Xenofauna stats across all 4 steps and saves directly into your campaign bestiary.</p>`}
          </div>

          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">SUBSECTOR BESTIARY (${savedBeasts.length})</p>
                <h2>Cataloged xenoforms</h2>
              </div>
            </div>
            ${xenoDraft.reactionResult ? `<div class="phaseb-result-box" style="margin-bottom:10px;">${escapeHtml(xenoDraft.reactionResult)}</div>` : ""}
            ${savedBeasts.length ? savedBeasts.map((b) => `
              <article class="panel-card ops-card" style="padding:12px;margin-bottom:10px;">
                <div class="ops-card-head" style="margin-bottom:4px;">
                  <div>
                    <strong>${escapeHtml(b.name)}</strong>
                    <small class="field-helper" style="display:block;">${escapeHtml(b.worldName ? `${b.worldName} · ` : "")}${escapeHtml(b.terrainLabel)} · ${escapeHtml(b.movementType)} ${escapeHtml(b.niche)} (${escapeHtml(b.subtypeRaw)})</small>
                  </div>
                  <span class="meta-chip">LB ${b.lifebloodMax} · STA ${b.staminaMax} · AR ${b.armor} · ${b.speedMeters}m</span>
                </div>
                <p class="section-helper" style="margin-bottom:4px;"><strong>Attacks:</strong> ${escapeHtml(b.weaponLabel)} (${escapeHtml(b.weaponDamageEffective)}) &middot; <strong>Size:</strong> ${escapeHtml(b.sizeLabel)} (${b.weightKg.toLocaleString()} kg)</p>
                <p class="section-helper" style="margin-bottom:8px;"><strong>Reactions:</strong> Attack ${escapeHtml(b.reactions?.attack || "8+")} / Flee ${escapeHtml(b.reactions?.flee || "6-")}${b.notes ? ` &middot; <em>${escapeHtml(b.notes)}</em>` : ""}${b.hiddenFromPlayers ? " &middot; <strong>Hidden from Players</strong>" : ""}</p>
                <div class="character-card-actions">
                  <button class="button button-primary" type="button" data-pc-deploy-beast="${escapeHtml(b.id)}">Deploy 1</button>
                  ${b.packDice ? `<button class="button button-quiet" type="button" data-pc-deploy-pack="${escapeHtml(b.id)}">Deploy Pack (${escapeHtml(b.packDice)})</button>` : ""}
                  <button class="button button-quiet" type="button" data-pc-react-beast="${escapeHtml(b.id)}">Roll Reaction</button>
                  ${!isPlayer ? `<button class="button button-quiet" type="button" data-pc-toggle-beast-vis="${escapeHtml(b.id)}">${b.hiddenFromPlayers ? "Reveal" : "Hide"}</button>` : ""}
                  <button class="text-button" type="button" data-pc-delete-beast="${escapeHtml(b.id)}">Delete</button>
                </div>
              </article>
            `).join("") : `<p class="section-helper">No xenofauna saved for this campaign yet. Generate a creature on the left and save it.</p>`}
          </div>
        </div>
      `;
    }

    return `
      <div class="ops-stack">
        <div class="theme-filter-tabs" role="group" aria-label="Encounter tools">
          <button class="theme-filter-tab ${activeSubLane === "starship" ? "active" : ""}" type="button" data-pc-lane="starship">Starship Encounters</button>
          <button class="theme-filter-tab ${activeSubLane === "social" ? "active" : ""}" type="button" data-pc-lane="social">Social / Patron / Business</button>
          <button class="theme-filter-tab ${activeSubLane === "npcs" ? "active" : ""}" type="button" data-pc-lane="npcs">Sample NPCs (20)</button>
          <button class="theme-filter-tab ${activeSubLane === "xenofauna" ? "active" : ""}" type="button" data-pc-lane="xenofauna">Xenofauna &amp; Bestiary</button>
        </div>
        ${laneHtml}
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // RENDER: GM PREP TAB (Adventure Seeds + Referee Advice)
  // ---------------------------------------------------------------------------
  function renderPrepTab(campaign) {
    const Store = window.CampaignStore;
    const Rules = window.PhaseCRules;
    if (!Store || !Rules) return `<p class="section-helper">Phase C rules module not loaded.</p>`;
    const isPlayer = Store.isPlayerView();
    if (isPlayer) {
      return `<div class="panel-card ops-card"><p class="section-helper">GM Prep &amp; Adventure Seeds are hidden while Player View is active. Switch to GM View to access Referee tools.</p></div>`;
    }

    const seed = Rules.ADVENTURE_SEEDS.find((s) => s.id === prepDraft.selectedSeedId) || Rules.ADVENTURE_SEEDS[0];
    const pickedCompIdx = prepDraft.complicationRoll ? Math.min(5, Math.max(0, Number(prepDraft.complicationRoll) - 1)) : -1;
    const pickedComp = pickedCompIdx >= 0 ? seed.complications[pickedCompIdx] : "";

    const factions = Rules.SAMPLE_FACTIONS.filter((f) => !prepDraft.factionFilter || f.category === prepDraft.factionFilter);

    return `
      <div class="ops-stack">
        <div class="ops-split-grid">
          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">ADVENTURE SEEDS (1–6)</p>
                <h2>${seed.number}. ${escapeHtml(seed.title)}</h2>
              </div>
              <div class="character-card-actions">
                <select id="pc-prep-seed-select" aria-label="Select adventure seed">
                  ${Rules.ADVENTURE_SEEDS.map((s) => `<option value="${s.id}" ${s.id === seed.id ? "selected" : ""}>${s.number}. ${escapeHtml(s.title)}</option>`).join("")}
                </select>
                <button class="button button-quiet" type="button" id="pc-prep-random-seed">Random (1D)</button>
              </div>
            </div>
            <p><strong>Premise:</strong> ${escapeHtml(seed.hook)}</p>
            <p class="section-helper" style="margin-top:4px;"><strong>Characters:</strong> ${escapeHtml(seed.characterType)} &middot; <strong>Required Gear:</strong> ${escapeHtml(seed.requiredEquipment)}</p>
            <div class="phaseb-result-box" style="margin-top:10px;">
              <p><strong>Player Briefing:</strong> ${escapeHtml(seed.playerInfo)}</p>
              <p style="margin-top:8px;"><strong>Referee Secrets:</strong> ${escapeHtml(seed.refereeInfo)}</p>
            </div>
            <div class="character-card-actions" style="margin-top:12px;">
              <button class="button button-primary" type="button" id="pc-prep-roll-comp">Roll 1D Complication</button>
              <button class="button button-quiet" type="button" id="pc-prep-push-beat">Push Seed to Mission Beats (Secret)</button>
              <button class="button button-quiet" type="button" id="pc-prep-log-journal">Log Seed to Session Journal</button>
            </div>
            <ul style="margin-top:12px;padding-left:18px;">
              ${seed.complications.map((c, idx) => `
                <li style="margin-bottom:4px;${idx === pickedCompIdx ? "font-weight:700;color:var(--accent);" : ""}">${escapeHtml(c)}</li>
              `).join("")}
            </ul>
            ${pickedComp ? `<div class="phaseb-result-box" style="margin-top:8px;"><strong>Active Complication [1D=${prepDraft.complicationRoll}]:</strong> ${escapeHtml(pickedComp)}</div>` : ""}
          </div>

          <div class="panel-card ops-card">
            <div class="ops-card-head">
              <div>
                <p class="eyebrow">REFEREE ADVICE · SETTING TOOLKIT</p>
                <h2>Sample factions (${factions.length})</h2>
              </div>
              <select id="pc-prep-faction-filter" aria-label="Filter faction category">
                <option value="" ${prepDraft.factionFilter === "" ? "selected" : ""}>All Factions (14)</option>
                <option value="Religious" ${prepDraft.factionFilter === "Religious" ? "selected" : ""}>Religious (4)</option>
                <option value="Armed" ${prepDraft.factionFilter === "Armed" ? "selected" : ""}>Armed (5)</option>
                <option value="Advocacy" ${prepDraft.factionFilter === "Advocacy" ? "selected" : ""}>Advocacy (5)</option>
              </select>
            </div>
            <div style="max-height:420px;overflow-y:auto;display:grid;gap:8px;">
              ${factions.map((f) => `
                <div class="phaseb-result-box" style="padding:10px;">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                    <strong>${escapeHtml(f.name)}</strong>
                    <span class="meta-chip">${escapeHtml(f.category)}</span>
                  </div>
                  <p class="section-helper" style="margin-top:4px;">${escapeHtml(f.summary)}</p>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="panel-card ops-card">
          <div class="ops-card-head">
            <div>
              <p class="eyebrow">SETTING HOOKS &amp; CAMPAIGN GUIDES</p>
              <h2>Careers, High-Level Play, Super-Science &amp; Contacts</h2>
            </div>
          </div>
          <div class="phaseb-grid-cards">
            <details class="panel-card ops-card" style="padding:14px;" open>
              <summary style="cursor:pointer;font-weight:700;">Careers in the Setting (12 Hooks)</summary>
              <div style="margin-top:10px;display:grid;gap:6px;">
                ${Rules.CAREERS_SETTING_GUIDE.map((c) => `<p class="section-helper"><strong>${escapeHtml(c.career)}:</strong> ${escapeHtml(c.themes)}</p>`).join("")}
              </div>
            </details>
            <details class="panel-card ops-card" style="padding:14px;" open>
              <summary style="cursor:pointer;font-weight:700;">High-Level Play &amp; Contacts</summary>
              <div style="margin-top:10px;display:grid;gap:6px;">
                <p class="eyebrow">HIGH LEVEL PLAY</p>
                ${Rules.REFEREE_GUIDES.highLevelPlay.map((p) => `<p class="section-helper">&bull; ${escapeHtml(p)}</p>`).join("")}
                <p class="eyebrow" style="margin-top:8px;">HOW TO USE CONTACTS</p>
                ${Rules.REFEREE_GUIDES.contactsGuide.map((p) => `<p class="section-helper">&bull; ${escapeHtml(p)}</p>`).join("")}
              </div>
            </details>
            <details class="panel-card ops-card" style="padding:14px;" open>
              <summary style="cursor:pointer;font-weight:700;">Super-Science Referee Checklist</summary>
              <div style="margin-top:10px;display:grid;gap:6px;">
                ${Rules.REFEREE_GUIDES.superScienceChecklist.map((p) => `<p class="section-helper">&bull; ${escapeHtml(p)}</p>`).join("")}
              </div>
            </details>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // EVENT DELEGATION FOR GM WORKBENCH
  // ---------------------------------------------------------------------------
  function handleClick(event, activeGmTab, campaign, refreshCb) {
    const Store = window.CampaignStore;
    const Rules = window.PhaseCRules;
    if (!Store || !Rules) return false;

    if (activeGmTab !== "encounters" && activeGmTab !== "prep") return false;

    // Sub-lane switches
    const laneBtn = event.target.closest("[data-pc-lane]");
    if (laneBtn) {
      activeSubLane = laneBtn.dataset.pcLane;
      refreshCb();
      return true;
    }

    // --- Starship Encounters ---
    if (event.target.id === "pc-star-roll") {
      const activeWorld = getActiveWorldSafe(Store, campaign);
      const sysId = document.querySelector("#pc-star-system")?.value || inferSystemTypeFromWorld(activeWorld);
      const sensorDm = Number(document.querySelector("#pc-star-sensor-dm")?.value || 0);
      starshipDraft.systemId = sysId;
      starshipDraft.sensorDm = sensorDm;
      starshipDraft.lastResult = Rules.rollStarshipEncounter({ systemId: sysId, sensorDm });
      const res = starshipDraft.lastResult;
      Store.publishRoll({
        actorName: "Starship Encounter",
        source: "space-encounter",
        formula: `2D (${res.system.label})`,
        dice: [],
        modifier: 0,
        total: res.roll,
        outcome: res.hasEncounter ? res.rawCell : "None",
        summary: res.hasEncounter ? `${res.rawCell} · ${res.distanceLabel} · Reaction: ${res.reaction.result}` : "Clear space lane"
      });
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-star-reroll-react" && starshipDraft.lastResult?.hasEncounter) {
      const { total } = rollD6(2);
      starshipDraft.lastResult.reactionRoll = total;
      starshipDraft.lastResult.reaction = Rules.getNpcReaction(total);
      refreshCb();
      return true;
    }

    const deployShipBtn = event.target.closest("[data-pc-deploy-ship]");
    if (deployShipBtn && starshipDraft.lastResult?.hasEncounter) {
      const shipId = deployShipBtn.dataset.pcDeployShip;
      const res = starshipDraft.lastResult;
      const combat = Store.getSpaceCombat(campaign.id);
      const hidden = Boolean(starshipDraft.hiddenFromPlayers);
      let combatant = null;
      const side = (res.opportunisticPirate || res.reaction.result === "Hostile" || res.defaultSide === "hostile")
        ? "hostile"
        : (res.reaction.result === "Helpful" || res.reaction.result === "Friendly")
          ? "ally"
          : "neutral";

      if (shipId !== "__custom__" && typeof COMMON_SHIP_DESIGNS !== "undefined") {
        const design = COMMON_SHIP_DESIGNS.find((d) => d.id === shipId);
        if (design) {
          combatant = Store.createCombatantFromCommon(design, side);
          if (combatant) {
            combatant.name = `${design.name}${res.opportunisticPirate ? " (P)" : ""}`;
            combatant.hiddenFromPlayers = hidden;
          }
        }
      }
      if (!combatant) {
        combatant = Store.createCustomCombatant({
          name: res.rawCell || "Contact",
          side,
          pilot: 1,
          thrust: res.fallbackSpec?.thrust ?? 2,
          armor: res.fallbackSpec?.armor || "unarmored",
          hullClass: res.fallbackSpec?.hullClass || "starship",
          weaponPreset: res.fallbackSpec?.weaponPreset || "pulse_laser"
        });
        combatant.hiddenFromPlayers = hidden;
      }
      combat.combatants.push(combatant);
      combat.activeShipId = combatant.id;
      combat.combatLog = [
        { id: crypto.randomUUID(), round: combat.round, text: `Deployed Encounter: ${combatant.name} (${side}, ${res.distanceLabel}, ${res.reaction.result}).`, tone: "info" },
        ...(combat.combatLog || [])
      ].slice(0, 120);
      Store.saveSpaceCombat(campaign.id, combat);
      window.WayfarerApp?.showNotice(`Deployed ${combatant.name} to Space Combat Runner.`);
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-star-log-journal" && starshipDraft.lastResult?.hasEncounter) {
      const res = starshipDraft.lastResult;
      const hidden = Boolean(starshipDraft.hiddenFromPlayers);
      Store.saveSessionEntry({
        campaignId: campaign.id,
        title: `Starship Encounter: ${res.rawCell}`,
        date: campaign.inGameDate || "1105-001",
        summary: `System: ${res.system.label}. Range: ${res.distanceLabel}. Initial Reaction [${res.reactionRoll}]: ${res.reaction.result} (${res.reaction.attitude}).`,
        gmNotes: hidden ? `Secret encounter note: ${res.description}` : ""
      });
      window.WayfarerApp?.showNotice("Logged starship encounter to Session Journal.");
      refreshCb();
      return true;
    }

    // --- Social Encounters ---
    if (event.target.id === "pc-soc-legal") {
      const activeWorld = getActiveWorldSafe(Store, campaign);
      const law = Number(document.querySelector("#pc-soc-law")?.value ?? (activeWorld ? activeWorld.lawLevel : 5));
      const r = rollD6(2);
      const ok = r.total >= law;
      socialDraft.lastCheck = {
        label: `Daily Legal Encounter Check (Law ${law})`,
        detail: `Rolled 2D [${r.dice.join("+")}=${r.total}] vs ${law}+ -> ${ok ? "No law enforcement trouble." : "Law Enforcement Encounter triggered!"}`
      };
      Store.publishRoll({ actorName: "Social Check", source: "encounter", formula: `2D vs Law ${law}`, dice: r.dice, modifier: 0, total: r.total, outcome: ok ? "Avoided" : "Police Encounter", summary: socialDraft.lastCheck.detail });
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-soc-random") {
      const r = rollD6(1);
      const hit = r.total >= 5;
      socialDraft.lastCheck = {
        label: "Daily Random Encounter Check (1D 5+)",
        detail: `Rolled 1D [${r.total}] -> ${hit ? "Random Encounter occurs! Roll D66 below." : "Uneventful day."}`
      };
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-soc-patron-check") {
      const r = rollD6(1);
      const hit = r.total >= 5;
      socialDraft.lastCheck = {
        label: "Weekly Patron Encounter Check (1D 5+)",
        detail: `Rolled 1D [${r.total}] -> ${hit ? "Patron appears! Generate Patron Job below." : "No random patron this week."}`
      };
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-soc-roll-npc") {
      const tableId = document.querySelector("#pc-soc-table")?.value || "starport";
      socialDraft.tableId = tableId;
      socialDraft.lastNpc = Rules.rollSocialDetailBundle(tableId);
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-soc-roll-patron") {
      socialDraft.lastPatron = Rules.rollPatronJobBundle();
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-soc-roll-business") {
      socialDraft.lastBusiness = Rules.rollBusinessContactBundle();
      refreshCb();
      return true;
    }

    const logSocBtn = event.target.closest("[data-pc-soc-log]");
    if (logSocBtn) {
      const kind = logSocBtn.dataset.pcSocLog;
      const hidden = Boolean(socialDraft.hiddenFromPlayers);
      let title = "Social Encounter";
      let body = "";
      if (kind === "npc" && socialDraft.lastNpc) {
        const n = socialDraft.lastNpc;
        title = `NPC: ${n.encounter}`;
        body = `${n.tableLabel} [${n.d66}] · Reaction: ${n.reaction.result} · Problem: ${n.problem} · Motivation: ${n.motivation} · Build: ${n.build} · Quirk: ${n.characteristic}`;
      } else if (kind === "patron" && socialDraft.lastPatron) {
        const p = socialDraft.lastPatron;
        title = `Patron Job: ${p.patronType}`;
        body = `Goal: ${p.goal} · Opposition: ${p.antagonist} · Asset: ${p.asset} · Why Hired: ${p.whyHired} · Trust: ${p.trustworthiness}`;
      } else if (kind === "business" && socialDraft.lastBusiness) {
        const b = socialDraft.lastBusiness;
        title = `Business Contact (${b.reaction.result})`;
        body = `Reason: ${b.whyDeal} · Trust: ${b.trustworthiness} · Ally: ${b.ally} · Enemy: ${b.enemy} · Rumor: ${b.rumor}`;
      }
      if (body) {
        Store.saveSessionEntry({
          campaignId: campaign.id,
          title,
          date: campaign.inGameDate || "1105-001",
          summary: hidden ? "GM recorded a new contact / social lead." : body,
          gmNotes: hidden ? body : ""
        });
        window.WayfarerApp?.showNotice("Saved encounter note to Session Journal.");
        refreshCb();
      }
      return true;
    }

    const beatSocBtn = event.target.closest("[data-pc-soc-beat]");
    if (beatSocBtn) {
      const kind = beatSocBtn.dataset.pcSocBeat;
      const hidden = Boolean(socialDraft.hiddenFromPlayers);
      if (kind === "npc" && socialDraft.lastNpc) {
        const n = socialDraft.lastNpc;
        Store.saveBeat({
          campaignId: campaign.id,
          title: `Lead: ${n.encounter}`,
          notes: `${n.problem} / Motivation: ${n.motivation} / Quirk: ${n.characteristic}`,
          hiddenFromPlayers: hidden
        });
      } else if (kind === "patron" && socialDraft.lastPatron) {
        const p = socialDraft.lastPatron;
        Store.saveBeat({
          campaignId: campaign.id,
          title: `Patron Contract: ${p.goal}`,
          notes: `Patron: ${p.patronType} · Antagonist: ${p.antagonist} · Trust: ${p.trustworthiness}`,
          hiddenFromPlayers: hidden
        });
      }
      window.WayfarerApp?.showNotice("Saved to Mission Beats.");
      refreshCb();
      return true;
    }

    // --- Sample NPCs Deploy ---
    const deployNpcBtn = event.target.closest("[data-pc-deploy-npc]");
    if (deployNpcBtn) {
      const npc = Rules.SAMPLE_NPCS.find((n) => n.id === deployNpcBtn.dataset.pcDeployNpc);
      if (!npc) return true;
      const enc = Store.getEncounter(campaign.id);
      const firstWeapon = npc.weapons?.[0] || { name: "Unarmed", damage: "1D", dm: 0 };
      enc.combatants.push({
        id: crypto.randomUUID(),
        sourceType: "custom",
        name: npc.name,
        kind: `NPC (${npc.role})`,
        stamina: npc.stamina,
        maxStamina: npc.stamina,
        hp: npc.lifeblood,
        maxHp: npc.lifeblood,
        armor: npc.armor,
        weaponName: firstWeapon.name,
        weaponDamage: firstWeapon.damage,
        weaponAttackDm: Number(firstWeapon.dm || 0),
        weapons: (npc.weapons || []).map((w) => ({
          name: w.name,
          damage: w.damage,
          category: w.category || "Gun Combat",
          dm: Number(w.dm || 0),
          range: w.category === "Melee Combat" ? "Melee" : "Medium"
        })),
        acted: false,
        hiddenFromPlayers: Boolean(npcDraft.hiddenFromPlayers)
      });
      buildEncounterLogEntry(enc, `Deployed Sample NPC ${npc.name} (AR ${npc.armor}, STA ${npc.stamina}, LB ${npc.lifeblood}).`);
      Store.saveEncounter(campaign.id, enc);
      window.WayfarerApp?.showNotice(`Deployed ${npc.name} to Active Desk Personal Combat.`);
      refreshCb();
      return true;
    }

    // --- Xenofauna Generator & Bestiary ---
    if (event.target.id === "pc-xeno-generate") {
      const terrainId = document.querySelector("#pc-xeno-terrain")?.value || "clear";
      const nicheOverride = document.querySelector("#pc-xeno-niche")?.value || "";
      xenoDraft.terrainId = terrainId;
      xenoDraft.nicheOverride = nicheOverride;
      xenoDraft.lastGenerated = Rules.generateXenofauna({ terrainId, niche: nicheOverride || undefined });
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-xeno-save" && xenoDraft.lastGenerated) {
      const worlds = Store.getWorlds(campaign.id);
      const selectedWorldId = document.querySelector("#pc-xeno-world")?.value || "";
      const worldObj = worlds.find((w) => w.id === selectedWorldId);
      const gen = xenoDraft.lastGenerated;
      const customName = document.querySelector("#pc-xeno-name")?.value.trim();
      const notes = document.querySelector("#pc-xeno-notes")?.value.trim() || "";
      const hidden = Boolean(document.querySelector("#pc-xeno-hidden")?.checked);
      const saved = Store.saveXenofauna({
        ...gen,
        id: xenoDraft.editingId || undefined,
        campaignId: campaign.id,
        worldId: worldObj?.id || "",
        worldName: worldObj?.name || "",
        name: customName || `${gen.terrainLabel} ${gen.subtype}`,
        notes,
        hiddenFromPlayers: hidden
      });
      xenoDraft.editingId = "";
      xenoDraft.name = "";
      xenoDraft.notes = "";
      window.WayfarerApp?.showNotice(`Saved ${saved.name} to Subsector Bestiary.`);
      refreshCb();
      return true;
    }

    const reactBeastBtn = event.target.closest("[data-pc-react-beast]");
    if (reactBeastBtn) {
      const beast = Store.getXenofauna(campaign.id, true).find((b) => b.id === reactBeastBtn.dataset.pcReactBeast);
      if (beast) {
        const res = Rules.rollReactionOutcome(beast);
        xenoDraft.reactionResult = `${beast.name}: ${res.summary}`;
        refreshCb();
      }
      return true;
    }

    const deployBeastBtn = event.target.closest("[data-pc-deploy-beast]");
    if (deployBeastBtn) {
      const beast = Store.getXenofauna(campaign.id, true).find((b) => b.id === deployBeastBtn.dataset.pcDeployBeast);
      if (!beast) return true;
      const enc = Store.getEncounter(campaign.id);
      const wSpec = convertXenofaunaWeaponDamage(beast.weapons);
      enc.combatants.push({
        id: crypto.randomUUID(),
        sourceType: "custom",
        name: beast.name,
        kind: `Xenofauna (${beast.subtype})`,
        stamina: beast.staminaMax,
        maxStamina: beast.staminaMax,
        hp: beast.lifebloodMax,
        maxHp: beast.lifebloodMax,
        armor: beast.armor,
        ...wSpec,
        acted: false,
        hiddenFromPlayers: Boolean(beast.hiddenFromPlayers)
      });
      buildEncounterLogEntry(enc, `Deployed ${beast.name} (AR ${beast.armor}, STA ${beast.staminaMax}, LB ${beast.lifebloodMax}, ${beast.weaponLabel} ${beast.weaponDamageEffective}).`);
      Store.saveEncounter(campaign.id, enc);
      window.WayfarerApp?.showNotice(`Deployed ${beast.name} to Active Desk Personal Combat.`);
      refreshCb();
      return true;
    }

    const deployPackBtn = event.target.closest("[data-pc-deploy-pack]");
    if (deployPackBtn) {
      const beast = Store.getXenofauna(campaign.id, true).find((b) => b.id === deployPackBtn.dataset.pcDeployPack);
      if (!beast) return true;
      const diceCount = Math.max(1, Number((beast.packDice || "1D").replace(/\D/g, "")) || 1);
      const packCount = Math.min(18, rollD6(diceCount).total);
      const enc = Store.getEncounter(campaign.id);
      const wSpec = convertXenofaunaWeaponDamage(beast.weapons);
      for (let i = 1; i <= packCount; i++) {
        enc.combatants.push({
          id: crypto.randomUUID(),
          sourceType: "custom",
          name: `${beast.name} #${i}`,
          kind: `Xenofauna (${beast.subtype})`,
          stamina: beast.staminaMax,
          maxStamina: beast.staminaMax,
          hp: beast.lifebloodMax,
          maxHp: beast.lifebloodMax,
          armor: beast.armor,
          ...wSpec,
          acted: false,
          hiddenFromPlayers: Boolean(beast.hiddenFromPlayers)
        });
      }
      buildEncounterLogEntry(enc, `Deployed ${packCount}× ${beast.name} pack (${beast.packDice}) to Personal Combat.`);
      Store.saveEncounter(campaign.id, enc);
      window.WayfarerApp?.showNotice(`Deployed ${packCount}× ${beast.name} pack to Personal Combat.`);
      refreshCb();
      return true;
    }

    const visBeastBtn = event.target.closest("[data-pc-toggle-beast-vis]");
    if (visBeastBtn) {
      const beast = Store.getXenofauna(campaign.id, true).find((b) => b.id === visBeastBtn.dataset.pcToggleBeastVis);
      if (beast) {
        Store.saveXenofauna({ ...beast, hiddenFromPlayers: !beast.hiddenFromPlayers });
        refreshCb();
      }
      return true;
    }

    const delBeastBtn = event.target.closest("[data-pc-delete-beast]");
    if (delBeastBtn) {
      Store.deleteXenofauna(delBeastBtn.dataset.pcDeleteBeast);
      refreshCb();
      return true;
    }

    // --- GM Prep: Adventure Seeds ---
    if (event.target.id === "pc-prep-random-seed") {
      const { total } = rollD6(1);
      const picked = Rules.ADVENTURE_SEEDS[total - 1] || Rules.ADVENTURE_SEEDS[0];
      prepDraft.selectedSeedId = picked.id;
      prepDraft.complicationRoll = null;
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-prep-roll-comp") {
      prepDraft.complicationRoll = rollD6(1).total;
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-prep-push-beat") {
      const seed = Rules.ADVENTURE_SEEDS.find((s) => s.id === prepDraft.selectedSeedId) || Rules.ADVENTURE_SEEDS[0];
      const compIdx = prepDraft.complicationRoll ? prepDraft.complicationRoll - 1 : -1;
      const comp = compIdx >= 0 ? ` | Complication: ${seed.complications[compIdx]}` : "";
      Store.saveBeat({
        campaignId: campaign.id,
        title: `Adventure Seed: ${seed.title}`,
        notes: `${seed.refereeInfo}${comp}`,
        hiddenFromPlayers: true
      });
      window.WayfarerApp?.showNotice("Pushed secret adventure seed to Mission Beats.");
      refreshCb();
      return true;
    }

    if (event.target.id === "pc-prep-log-journal") {
      const seed = Rules.ADVENTURE_SEEDS.find((s) => s.id === prepDraft.selectedSeedId) || Rules.ADVENTURE_SEEDS[0];
      const compIdx = prepDraft.complicationRoll ? prepDraft.complicationRoll - 1 : -1;
      const comp = compIdx >= 0 ? `\nComplication: ${seed.complications[compIdx]}` : "";
      Store.saveSessionEntry({
        campaignId: campaign.id,
        title: `Hook: ${seed.title}`,
        date: campaign.inGameDate || "1105-001",
        summary: seed.playerInfo,
        gmNotes: `${seed.refereeInfo}${comp}`
      });
      window.WayfarerApp?.showNotice("Logged Adventure Seed to Session Journal.");
      refreshCb();
      return true;
    }

    return false;
  }

  function handleChange(event, activeGmTab, campaign, refreshCb) {
    if (activeGmTab !== "encounters" && activeGmTab !== "prep") return false;
    if (event.target.id === "pc-star-system") {
      starshipDraft.systemId = event.target.value;
      refreshCb();
      return true;
    }
    if (event.target.id === "pc-star-hidden") {
      starshipDraft.hiddenFromPlayers = event.target.checked;
      return true;
    }
    if (event.target.id === "pc-soc-law") {
      socialDraft.lawLevel = event.target.value;
      return true;
    }
    if (event.target.id === "pc-soc-table") {
      socialDraft.tableId = event.target.value;
      return true;
    }
    if (event.target.id === "pc-soc-hidden") {
      socialDraft.hiddenFromPlayers = event.target.checked;
      return true;
    }
    if (event.target.id === "pc-npc-hidden") {
      npcDraft.hiddenFromPlayers = event.target.checked;
      return true;
    }
    if (event.target.id === "pc-xeno-terrain") {
      xenoDraft.terrainId = event.target.value;
      return true;
    }
    if (event.target.id === "pc-xeno-niche") {
      xenoDraft.nicheOverride = event.target.value;
      return true;
    }
    if (event.target.id === "pc-xeno-world") {
      xenoDraft.worldId = event.target.value;
      return true;
    }
    if (event.target.id === "pc-xeno-hidden") {
      xenoDraft.hiddenFromPlayers = event.target.checked;
      return true;
    }
    if (event.target.id === "pc-prep-seed-select") {
      prepDraft.selectedSeedId = event.target.value;
      prepDraft.complicationRoll = null;
      refreshCb();
      return true;
    }
    if (event.target.id === "pc-prep-faction-filter") {
      prepDraft.factionFilter = event.target.value;
      refreshCb();
      return true;
    }
    return false;
  }

  function handleInput(event, activeGmTab, refreshCb) {
    if (activeGmTab !== "encounters" && activeGmTab !== "prep") return false;
    if (event.target.id === "pc-star-sensor-dm") {
      starshipDraft.sensorDm = Number(event.target.value || 0);
      return true;
    }
    if (event.target.id === "pc-npc-search") {
      const pos = event.target.selectionStart ?? event.target.value.length;
      npcDraft.query = event.target.value;
      refreshCb();
      const restored = document.querySelector("#pc-npc-search");
      if (restored) {
        restored.focus();
        try { restored.setSelectionRange(pos, pos); } catch {}
      }
      return true;
    }
    if (event.target.id === "pc-xeno-name") {
      xenoDraft.name = event.target.value;
      return true;
    }
    if (event.target.id === "pc-xeno-notes") {
      xenoDraft.notes = event.target.value;
      return true;
    }
    return false;
  }

  window.WayfarerPhaseCUI = {
    renderEncountersTab,
    renderPrepTab,
    handleClick,
    handleChange,
    handleInput
  };
})();
