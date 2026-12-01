"use strict";

(() => {
  const CAMPAIGNS_STORAGE_KEY = "wayfarer.campaigns.v1";
  const ACTIVE_CAMPAIGN_KEY = "wayfarer.activeCampaignId.v1";
  const VIEW_MODE_STORAGE_KEY = "wayfarer.viewMode.v1";
  const JOURNAL_STORAGE_KEY = "wayfarer.journal.v1";
  const ROLL_FEED_STORAGE_KEY = "wayfarer.rollFeed.v1";
  const ROBOTS_STORAGE_KEY = "wayfarer.robots.v1";
  const WORLDS_STORAGE_KEY = "wayfarer.worlds.v1";
  const XENOFAUNA_STORAGE_KEY = "wayfarer.xenofauna.v1";

  const DEFAULT_CAMPAIGN_ID = "campaign-starter";

  const CAMPAIGN_SKILL_PACKAGES = {
    "": { label: "No preset package", skills: [] },
    Exploration: { label: "Exploration (Piloting 1, Engineering 1, Survival 1, Science 1, Repair 1)", skills: ["Piloting", "Engineering", "Survival", "Science", "Repair"] },
    Military: { label: "Military (Leadership 1, Gunnery 1, Melee Combat 1, Heavy Weapons 1, Tactics 1)", skills: ["Leadership", "Gunnery", "Melee Combat", "Heavy Weapons", "Tactics"] },
    Naval: { label: "Naval (Piloting 1, Computer 1, Repair 1, Gunnery 1, Engineering 1)", skills: ["Piloting", "Computer", "Repair", "Gunnery", "Engineering"] },
    Trading: { label: "Trading (Piloting 1, Engineering 1, Liaison 1, Medicine 1, Steward 1)", skills: ["Piloting", "Engineering", "Liaison", "Medicine", "Steward"] },
    Criminal: { label: "Criminal (Streetwise 1, Stealth 1, Admin 1, Recon 1, Deception 1)", skills: ["Streetwise", "Stealth", "Admin", "Recon", "Deception"] }
  };

  const LIVING_EXPENSE_TIERS = {
    shipboard: { id: "shipboard", label: "Shipboard (Included in ship life support)", monthlyCr: 0, dailyCr: 0, minSoc: 0 },
    starvation: { id: "starvation", label: "Starvation (SOC 0–2 · Always Fatigued)", monthlyCr: 200, dailyCr: 8, minSoc: 0 },
    subsistence: { id: "subsistence", label: "Subsistence (SOC 3–5)", monthlyCr: 500, dailyCr: 25, minSoc: 3 },
    ordinary: { id: "ordinary", label: "Ordinary (SOC 6–8)", monthlyCr: 1000, dailyCr: 50, minSoc: 6 },
    high: { id: "high", label: "High (SOC 9–11)", monthlyCr: 5000, dailyCr: 300, minSoc: 9 },
    elite: { id: "elite", label: "Elite (SOC 12–15)", monthlyCr: 15000, dailyCr: 1000, minSoc: 12 }
  };

  const XP_SKILL_COSTS = { 0: 2, 1: 10, 2: 20, 3: 20, 4: 30, 5: 40 };
  const XP_LANGUAGE_COST = 8;
  const XP_TRAIT_COST = 30;

  const SHIP_ROLES = [
    { id: "captain", label: "Captain", salaryMonthly: 6000, requiredSkill: "Leadership", note: "Owner/operator pays no salary; Leadership 1+ enables captain combat actions." },
    { id: "pilot", label: "Pilot", salaryMonthly: 6000, requiredSkill: "Piloting", note: "Required on every vessel; plots jumps and maneuvers." },
    { id: "sensors", label: "Sensor Operator", salaryMonthly: 3000, requiredSkill: "Computer", note: "Dedicated sensor/EW specialist." },
    { id: "engineer", label: "Engineer", salaryMonthly: 4000, requiredSkill: "Engineering", note: "Required: 1 Engineering level per 35 tons of drives and power plant." },
    { id: "medic", label: "Medic", salaryMonthly: 3000, requiredSkill: "Medicine", note: "1 Medic level cares for 50 crew/passengers and revives Low Berths." },
    { id: "purser", label: "Purser", salaryMonthly: 3000, requiredSkill: "Admin", note: "Manages ship accounts, manifest, and supplies." },
    { id: "gunner", label: "Gunner", salaryMonthly: 1000, requiredSkill: "Gunnery", note: "1 Gunner per non-automated turret." },
    { id: "marine", label: "Security / Marine", salaryMonthly: 1000, requiredSkill: "Gun Combat", note: "Ship security and boarding detachment." },
    { id: "steward", label: "Steward", salaryMonthly: 1000, requiredSkill: "Steward", note: "Serves passengers (3 High or 6 Middle per rank + 12/level Steerage)." }
  ];

  // Robots.md tables
  const ROBOT_CHASSIS = [
    { id: "5kg", massKg: 5, label: "5 kg (Micro)", stamina: 1, lifeblood: 2, buildPoints: 1, unarmed: "1D-2", armor: 2, cost: 750, hitMod: 0 },
    { id: "10kg", massKg: 10, label: "10 kg (Compact, -1 to hit)", stamina: 3, lifeblood: 6, buildPoints: 3, unarmed: "1D-1", armor: 3, cost: 900, hitMod: -1 },
    { id: "25kg", massKg: 25, label: "25 kg (Light)", stamina: 5, lifeblood: 10, buildPoints: 4, unarmed: "1D", armor: 3, cost: 1200, hitMod: 0 },
    { id: "50kg", massKg: 50, label: "50 kg (Medium-Light)", stamina: 7, lifeblood: 14, buildPoints: 6, unarmed: "1D", armor: 4, cost: 2000, hitMod: 0 },
    { id: "100kg", massKg: 100, label: "100 kg (Human-scale)", stamina: 9, lifeblood: 18, buildPoints: 6, unarmed: "1D+1", armor: 4, cost: 4500, hitMod: 0 },
    { id: "200kg", massKg: 200, label: "200 kg (Heavy)", stamina: 12, lifeblood: 24, buildPoints: 8, unarmed: "1D+2", armor: 5, cost: 5000, hitMod: 0 },
    { id: "400kg", massKg: 400, label: "400 kg (Assault)", stamina: 15, lifeblood: 30, buildPoints: 9, unarmed: "2D", armor: 5, cost: 6000, hitMod: 0 },
    { id: "600kg", massKg: 600, label: "600 kg (Industrial)", stamina: 20, lifeblood: 40, buildPoints: 9, unarmed: "2D", armor: 8, cost: 7000, hitMod: 0 },
    { id: "1000kg", massKg: 1000, label: "1000+ kg (Walker/Heavy)", stamina: 25, lifeblood: 50, buildPoints: 10, unarmed: "3D", armor: 12, cost: 10000, hitMod: 0 }
  ];

  const ROBOT_CPUS = [
    { id: "drone", label: "Drone (Operator-controlled)", tl: 6, int: null, intDm: null, bonusSkills: 0, maxSkill: 0, cost: 50, autonomous: false, noBaseSkills: true },
    { id: "smart-drone", label: "Smart Drone", tl: 8, int: 2, intDm: -2, bonusSkills: 1, maxSkill: 1, cost: 1000, autonomous: true, noBaseSkills: true },
    { id: "basic", label: "Basic Autonomous", tl: 9, int: 4, intDm: -1, bonusSkills: 0, maxSkill: 1, cost: 5000, autonomous: true, noBaseSkills: false },
    { id: "advanced", label: "Advanced Autonomous", tl: 10, int: 5, intDm: -1, bonusSkills: 1, maxSkill: 1, cost: 10000, autonomous: true, noBaseSkills: false },
    { id: "si1", label: "Simulated Intelligence I", tl: 11, int: 6, intDm: 0, bonusSkills: 2, maxSkill: 2, cost: 100000, autonomous: true, noBaseSkills: false },
    { id: "si2", label: "Simulated Intelligence II", tl: 13, int: 8, intDm: 0, bonusSkills: 4, maxSkill: 3, cost: 1000000, autonomous: true, noBaseSkills: false },
    { id: "true-ai", label: "True AI", tl: 16, int: 12, intDm: 2, bonusSkills: 10, maxSkill: 5, cost: 0, priceless: true, autonomous: true, noBaseSkills: false }
  ];

  const ROBOT_TYPES = [
    { id: "combat", label: "Combat", tl: 10, multiplier: 3, baseSkills: ["Gun Combat", "Tactics"], sensorBonus: 0, speedMult: 1, armorMult: 2, note: "Heavy combat chassis, Protection ×2." },
    { id: "humanoid", label: "Humanoid", tl: 13, multiplier: 10, baseSkills: ["Carousing", "Liaison"], sensorBonus: 0, speedMult: 1, armorMult: 1, note: "Passes as human on casual inspection; sensors mimic human senses." },
    { id: "labor", label: "Janitor / Labor", tl: 8, multiplier: 0.5, baseSkills: [], sensorBonus: -1, speedMult: 1, armorMult: 1, note: "-1 Sensors; economical cargo/maintenance chassis." },
    { id: "medical", label: "Medical", tl: 13, multiplier: 4, baseSkills: ["Medicine", "Science"], sensorBonus: 0, speedMult: 1, armorMult: 1, note: "Medical instruments cost 1 BP; DEX 8." },
    { id: "protocol", label: "Protocol", tl: 12, multiplier: 0.75, baseSkills: ["Liaison", "Admin"], sensorBonus: 0, speedMult: 1, armorMult: 1, note: "Diplomacy, stewardship, and bureaucracy." },
    { id: "pursuit", label: "Pursuit", tl: 9, multiplier: 1, baseSkills: ["Athletics", "Tactics"], sensorBonus: 0, speedMult: 2, armorMult: 1, note: "Move ×2 base speed." },
    { id: "repair", label: "Repair", tl: 10, multiplier: 1.5, baseSkills: ["Repair", "Computer"], sensorBonus: 0, speedMult: 1, armorMult: 1, note: "Tools cost 0.5 BP." },
    { id: "scout", label: "Scout", tl: 9, multiplier: 1, baseSkills: ["Stealth", "Recon"], sensorBonus: 2, speedMult: 1, armorMult: 1, note: "Sensors +2." },
    { id: "security", label: "Security", tl: 9, multiplier: 1, baseSkills: ["Gun Combat", "Recon"], sensorBonus: 1, speedMult: 1, armorMult: 1, note: "Sensors +1." },
    { id: "drone", label: "Drone Frame", tl: 7, multiplier: 0.5, baseSkills: [], sensorBonus: 0, speedMult: 1, armorMult: 1, droneOnly: true, note: "Mounts operator-controlled Drone CPUs only." }
  ];

  const ROBOT_MODIFICATIONS = [
    { id: "extra-limb", label: "Additional Limb", bp: 1, tl: 8, cost: 700, max: 4, note: "Additional arm." },
    { id: "aircraft", label: "Aircraft Flight (min 50 kg)", bp: 4, tl: 8, cost: 2500, max: 1, minMass: 50, note: "Flies up to 500 km/h." },
    { id: "armor", label: "Armor Upgrade (+1 Armor)", bp: 1, tl: 8, cost: 100, max: 10, note: "Increases armor by +1 (max total 15)." },
    { id: "surveillance", label: "Detachable Surveillance Module", bp: 2, tl: 9, cost: 1000, max: 1, note: "Remote aerial reconnaissance." },
    { id: "equipment", label: "Equipment / Tool Kit", bp: 1, tl: 8, cost: 250, max: 4, note: "Integrated tools or instruments (0.5 BP for Repair/Medical)." },
    { id: "grav", label: "Grav Module", bp: 1, tl: 10, cost: 10000, max: 1, note: "Capable of gravitic flight regardless of mass." },
    { id: "holo-camo", label: "Holographic Camouflage", bp: 2, tl: 12, cost: 2000, max: 1, note: "DM-2 to hit the robot." },
    { id: "laser-welder", label: "Laser Welder", bp: 1, tl: 8, cost: 8000, max: 1, note: "Integrated cutting and hull welding torch." },
    { id: "leaper", label: "Leaper Upgrade", bp: 1, tl: 9, cost: 2500, max: 1, note: "Jump up to double movement in one action." },
    { id: "long-comms", label: "Long Range Comms", bp: 1, tl: 8, cost: 5000, max: 1, note: "Communicates up to orbital receivers." },
    { id: "munitions", label: "Munitions Hold", bp: 1, tl: 8, cost: 100, max: 3, note: "Additional ammunition for mounted weapons." },
    { id: "quad-rotors", label: "Quad Rotors (max 25 kg)", bp: 1, tl: 8, cost: 100, max: 1, maxMass: 25, note: "Flies up to 50 km/h." },
    { id: "claws", label: "Retractable Claws (3D melee)", bp: 2, tl: 8, cost: 150, max: 1, note: "Hand-to-hand damage 3D." },
    { id: "self-repair", label: "Self-Repair (1D Lifeblood/rd)", bp: 4, tl: 13, cost: 50000, max: 1, note: "Repairs 1D Lifeblood per round." },
    { id: "sensors", label: "Sensor Upgrade (+1 Sensors)", bp: 1, tl: 8, cost: 500, max: 4, note: "DM+1 to sensors (max 4 times)." },
    { id: "speed", label: "Speed Upgrade (+5m/action)", bp: 1, tl: 8, cost: 100, max: 3, note: "Increases speed +5m/action up to 20m/action." },
    { id: "subdermal", label: "Subdermal Armor (AR 4, Humanoid)", bp: 2, tl: 13, cost: 1000, max: 1, humanoidOnly: true, note: "AR 4 for humanoid robots." },
    { id: "targeting", label: "Enhanced Targeting Matrix (+1 ranged)", bp: 1, tl: 9, cost: 5000, max: 1, note: "DM+1 to hit in ranged combat." },
    { id: "tentacle", label: "Tentacle (+2 Grapple)", bp: 2, tl: 9, cost: 1200, max: 2, note: "DM+2 to Grapple throws." },
    { id: "weapon-light", label: "Weapon Mount, Light", bp: 2, tl: 8, cost: 50, max: 2, note: "Light armament (small arm; +weapon cost)." },
    { id: "weapon-heavy", label: "Weapon Mount, Heavy", bp: 4, tl: 8, cost: 1000, max: 2, note: "Heavy armament (heavy weapon; +weapon cost)." }
  ];

  const SAMPLE_BOTS = [
    {
      name: "Cargo Bot",
      chassisId: "600kg",
      cpuId: "basic",
      typeId: "labor",
      mods: {},
      customSkills: [],
      notes: "TL9 industrial loader · Unarmed 2D · Speed 5m."
    },
    {
      name: "Android",
      chassisId: "100kg",
      cpuId: "si1",
      typeId: "humanoid",
      mods: { subdermal: 1, speed: 1 },
      customSkills: ["Carousing 2", "Gun Combat 1", "Liaison 2", "Melee Combat 1"],
      notes: "TL15 synthetic humanoid · Indistinguishable on casual inspection."
    },
    {
      name: "Autodoc",
      chassisId: "200kg",
      cpuId: "si1",
      typeId: "medical",
      mods: { equipment: 1, sensors: 4 },
      customSkills: ["Medicine 3", "Science 3"],
      notes: "TL13 autonomous surgical unit · Medical instruments, DEX 8."
    },
    {
      name: "Security Bot",
      chassisId: "100kg",
      cpuId: "basic",
      typeId: "security",
      mods: { "weapon-light": 1, munitions: 1, sensors: 1, speed: 1, armor: 6 },
      customSkills: ["Gun Combat 1", "Recon 1"],
      notes: "TL9 patrol sentry · Light Weapon Mount (SMG 2D) + Munitions."
    },
    {
      name: "Warbot",
      chassisId: "400kg",
      cpuId: "advanced",
      typeId: "combat",
      mods: { "weapon-heavy": 2, munitions: 1, sensors: 2, claws: 1, armor: 5 },
      customSkills: ["Gun Combat 1", "Melee Combat 1", "Tactics 1"],
      notes: "TL10 military assault chassis · Twin heavy weapon mounts + claws."
    },
    {
      name: "Recon Drone",
      chassisId: "10kg",
      cpuId: "smart-drone",
      typeId: "scout",
      mods: { sensors: 1, "quad-rotors": 1, speed: 1 },
      customSkills: ["Recon 1"],
      notes: "TL8 flying smart drone · Quad rotors (50 km/h) · Recon 1."
    }
  ];

  // Space Combat.md tables
  const SHIP_PENETRATION_MATRIX = {
    light: { unarmored: "Internal", light: "Surface", heavy: "Undamaged", massive: "Undamaged" },
    intermediate: { unarmored: "Critical", light: "Internal", heavy: "Surface", massive: "Undamaged" },
    heavy: { unarmored: "Destroyed", light: "Critical", heavy: "Internal", massive: "Surface" },
    main: { unarmored: "Destroyed", light: "Destroyed", heavy: "Critical", massive: "Internal" }
  };

  const SURFACE_HITS_TABLE = [
    [2, 6, "No damage — attack bounces off"],
    [7, 8, "Breach"],
    [9, 10, "Weapon"],
    [11, 11, "Electronics"],
    [12, 12, "Internal Hit"]
  ];

  const RADIATION_HITS_TABLE = [
    [2, 5, "No damage — radiation absorbed by hull"],
    [6, 7, "Sensors"],
    [8, 9, "Electronics"],
    [10, 11, "Crew"],
    [12, 12, "Critical"]
  ];

  const INTERNAL_HITS_TABLE = {
    starship: {
      2: "Breach", 3: "Power Plant", 4: "Jump Drive", 5: "Weapons", 6: "Maneuver Drive",
      7: "Breach", 8: "Hold", 9: "Crew", 10: "Sensors", 11: "Bridge", 12: "Critical"
    },
    smallCraft: {
      2: "Sensors", 3: "Power Plant", 4: "Hold", 5: "Maneuver Drive", 6: "Crew",
      7: "Maneuver Drive", 8: "Armor", 9: "Weapons", 10: "Breach", 11: "Cockpit", 12: "Critical"
    }
  };

  const CRITICAL_HITS_TABLE = {
    starship: {
      1: "Power Plant Destroyed",
      2: "Maneuver Drive Destroyed",
      3: "Jump Drive Destroyed",
      4: "Critical Crew Hit (4D damage to all crew/passengers)",
      5: "Electronics Destroyed",
      6: "Ship Destroyed"
    },
    smallCraft: {
      1: "Maneuver Drive Destroyed",
      2: "Maneuver Drive Destroyed",
      3: "Power Plant Destroyed",
      4: "Critical Crew Hit (4D damage to all crew/passengers)",
      5: "Electronics Destroyed",
      6: "Ship Destroyed"
    }
  };

  function safeParseJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function safeSaveJson(key, value) {
    window.localStorage.setItem(key, JSON.stringify(value));
  }

  function formatCampaignDate(year = 1105, month = 1, day = 1) {
    const y = Number(year) || 1105;
    const m = Math.min(12, Math.max(1, Number(month) || 1));
    const d = Math.min(30, Math.max(1, Number(day) || 1));
    const doy = String((m - 1) * 30 + d).padStart(3, "0");
    return `${y}-${doy} (M${m} D${String(d).padStart(2, "0")})`;
  }

  function createStarterCampaign() {
    return {
      id: DEFAULT_CAMPAIGN_ID,
      name: "Starter Campaign",
      currentSystem: "Frontier Subsector",
      calendarYear: 1105,
      calendarMonth: 1,
      calendarDay: 1,
      inGameDate: formatCampaignDate(1105, 1, 1),
      skillPackage: "",
      summary: "Crew log, ship manifest, and campaign operations.",
      activeShipId: "",
      activeWorldId: "",
      hiddenBuiltInItemIds: [],
      optionalRules: { powerfulPsions: false, classicCareerRolls: false },
      clocks: [
        { id: "clock-mortgage", label: "Next Ship Upkeep Due", segments: 4, filled: 0, hiddenFromPlayers: false },
        { id: "clock-contract", label: "Active Patron Contract", segments: 6, filled: 0, hiddenFromPlayers: false }
      ],
      updatedAt: new Date().toISOString()
    };
  }

  let viewMode = (() => {
    try {
      const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return saved === "player" ? "player" : "gm";
    } catch {
      return "gm";
    }
  })();

  let campaigns = (() => {
    const loaded = safeParseJson(CAMPAIGNS_STORAGE_KEY, null);
    if (Array.isArray(loaded) && loaded.length > 0 && loaded.every((c) => c && typeof c.id === "string" && typeof c.name === "string")) {
      return loaded.map((c) => ({
        calendarYear: 1105,
        calendarMonth: 1,
        calendarDay: 1,
        hiddenBuiltInItemIds: [],
        ...c
      }));
    }
    const starter = createStarterCampaign();
    try {
      safeSaveJson(CAMPAIGNS_STORAGE_KEY, [starter]);
    } catch {}
    return [starter];
  })();

  let activeCampaignId = (() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_CAMPAIGN_KEY);
      if (saved && campaigns.some((c) => c.id === saved)) return saved;
    } catch {}
    return campaigns[0].id;
  })();

  let journalState = (() => {
    const loaded = safeParseJson(JOURNAL_STORAGE_KEY, null);
    if (loaded && Array.isArray(loaded.sessions) && Array.isArray(loaded.beats)) {
      return {
        sessions: loaded.sessions,
        beats: loaded.beats,
        encounters: loaded.encounters && typeof loaded.encounters === "object" ? loaded.encounters : {},
        spaceCombats: loaded.spaceCombats && typeof loaded.spaceCombats === "object" ? loaded.spaceCombats : {},
        calendarEvents: Array.isArray(loaded.calendarEvents) ? loaded.calendarEvents : []
      };
    }
    return { sessions: [], beats: [], encounters: {}, spaceCombats: {}, calendarEvents: [] };
  })();

  let rollFeed = (() => {
    const loaded = safeParseJson(ROLL_FEED_STORAGE_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
  })();

  let robots = (() => {
    const loaded = safeParseJson(ROBOTS_STORAGE_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
  })();

  let worldsByCampaign = (() => {
    const loaded = safeParseJson(WORLDS_STORAGE_KEY, {});
    return loaded && typeof loaded === "object" && !Array.isArray(loaded) ? loaded : {};
  })();

  let xenofauna = (() => {
    const loaded = safeParseJson(XENOFAUNA_STORAGE_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
  })();

  function notifyChange(eventName = "wayfarer:campaigns-changed") {
    window.dispatchEvent(new Event(eventName));
  }

  function persistCampaigns() {
    safeSaveJson(CAMPAIGNS_STORAGE_KEY, campaigns);
    safeSaveJson(ACTIVE_CAMPAIGN_KEY, activeCampaignId);
  }

  function persistJournal() {
    safeSaveJson(JOURNAL_STORAGE_KEY, journalState);
  }

  function persistRolls() {
    safeSaveJson(ROLL_FEED_STORAGE_KEY, rollFeed);
  }

  function persistRobots() {
    safeSaveJson(ROBOTS_STORAGE_KEY, robots);
  }

  function persistWorlds() {
    safeSaveJson(WORLDS_STORAGE_KEY, worldsByCampaign);
  }

  function persistXenofauna() {
    safeSaveJson(XENOFAUNA_STORAGE_KEY, xenofauna);
  }

  function getViewMode() {
    return viewMode;
  }

  function isPlayerView() {
    return viewMode === "player";
  }

  function setViewMode(mode) {
    const next = mode === "player" ? "player" : "gm";
    if (viewMode === next) return;
    viewMode = next;
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
    } catch {}
    notifyChange("wayfarer:view-mode-changed");
    notifyChange("wayfarer:campaigns-changed");
  }

  function getActiveCampaign() {
    return campaigns.find((c) => c.id === activeCampaignId) || campaigns[0];
  }

  function setActiveCampaign(id) {
    if (!campaigns.some((c) => c.id === id)) return;
    activeCampaignId = id;
    try {
      window.localStorage.setItem(ACTIVE_CAMPAIGN_KEY, id);
    } catch {}
    notifyChange();
  }

  function addCampaign(data) {
    const year = Number(data.calendarYear) || 1105;
    const month = Math.min(12, Math.max(1, Number(data.calendarMonth) || 1));
    const day = Math.min(30, Math.max(1, Number(data.calendarDay) || 1));
    const campaign = {
      id: data.id || crypto.randomUUID(),
      name: String(data.name || "Untitled Campaign").trim() || "Untitled Campaign",
      currentSystem: String(data.currentSystem || "Uncharted").trim(),
      calendarYear: year,
      calendarMonth: month,
      calendarDay: day,
      inGameDate: String(data.inGameDate || formatCampaignDate(year, month, day)).trim(),
      skillPackage: String(data.skillPackage || ""),
      summary: String(data.summary || "").trim(),
      activeShipId: String(data.activeShipId || ""),
      activeWorldId: String(data.activeWorldId || ""),
      hiddenBuiltInItemIds: Array.isArray(data.hiddenBuiltInItemIds) ? data.hiddenBuiltInItemIds : [],
      optionalRules: data.optionalRules && typeof data.optionalRules === "object"
        ? {
            powerfulPsions: Boolean(data.optionalRules.powerfulPsions),
            classicCareerRolls: Boolean(data.optionalRules.classicCareerRolls)
          }
        : { powerfulPsions: false, classicCareerRolls: false },
      clocks: Array.isArray(data.clocks) ? data.clocks : [
        { id: crypto.randomUUID(), label: "Active Mission Clock", segments: 6, filled: 0, hiddenFromPlayers: false }
      ],
      updatedAt: new Date().toISOString()
    };
    campaigns = [campaign, ...campaigns];
    activeCampaignId = campaign.id;
    persistCampaigns();
    notifyChange();
    return campaign;
  }

  function updateCampaign(id, patch) {
    campaigns = campaigns.map((c) => c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c);
    persistCampaigns();
    notifyChange();
  }

  function advanceCampaignCalendar(id, deltaDays = 1) {
    const campaign = campaigns.find((c) => c.id === id) || getActiveCampaign();
    const year = Number(campaign.calendarYear) || 1105;
    const month = Math.min(12, Math.max(1, Number(campaign.calendarMonth) || 1));
    const day = Math.min(30, Math.max(1, Number(campaign.calendarDay) || 1));
    const totalDays = year * 360 + (month - 1) * 30 + (day - 1) + Number(deltaDays || 0);
    const clamped = Math.max(0, totalDays);
    const nextYear = Math.floor(clamped / 360);
    const rem = clamped % 360;
    const nextMonth = Math.floor(rem / 30) + 1;
    const nextDay = (rem % 30) + 1;
    updateCampaign(campaign.id, {
      calendarYear: nextYear,
      calendarMonth: nextMonth,
      calendarDay: nextDay,
      inGameDate: formatCampaignDate(nextYear, nextMonth, nextDay)
    });
    return campaigns.find((c) => c.id === campaign.id) || getActiveCampaign();
  }

  function isItemHiddenForPlayers(item, campaign = getActiveCampaign()) {
    if (!item) return false;
    if (item.hiddenFromPlayers) return true;
    const hiddenIds = Array.isArray(campaign?.hiddenBuiltInItemIds) ? campaign.hiddenBuiltInItemIds : [];
    return hiddenIds.includes(item.id);
  }

  function toggleHiddenBuiltInItem(itemId, campaignId = getActiveCampaign().id) {
    const campaign = campaigns.find((c) => c.id === campaignId) || getActiveCampaign();
    const list = new Set(Array.isArray(campaign.hiddenBuiltInItemIds) ? campaign.hiddenBuiltInItemIds : []);
    if (list.has(itemId)) list.delete(itemId);
    else list.add(itemId);
    updateCampaign(campaign.id, { hiddenBuiltInItemIds: [...list] });
  }

  function deleteCampaign(id) {
    if (campaigns.length <= 1) return false;
    campaigns = campaigns.filter((c) => c.id !== id);
    if (activeCampaignId === id) activeCampaignId = campaigns[0].id;
    journalState.sessions = journalState.sessions.filter((s) => s.campaignId !== id);
    journalState.beats = journalState.beats.filter((b) => b.campaignId !== id);
    journalState.calendarEvents = (journalState.calendarEvents || []).filter((e) => e.campaignId !== id);
    delete journalState.encounters[id];
    if (journalState.spaceCombats) delete journalState.spaceCombats[id];
    delete worldsByCampaign[id];
    rollFeed = rollFeed.filter((r) => r.campaignId !== id);
    robots = robots.filter((r) => r.campaignId !== id);
    xenofauna = xenofauna.filter((x) => (x.campaignId || DEFAULT_CAMPAIGN_ID) !== id);
    persistCampaigns();
    persistJournal();
    persistRolls();
    persistRobots();
    persistWorlds();
    persistXenofauna();
    notifyChange();
    return true;
  }

  // Worlds & Subsector CRUD (wayfarer.worlds.v1)
  function normalizeWorldRecord(raw) {
    const WR = window.WorldRules;
    const population = Math.min(10, Math.max(0, Number(raw?.population ?? 0)));
    const size = Math.min(10, Math.max(0, Number(raw?.size ?? 5)));
    const atmosphere = size === 0 ? 0 : Math.min(15, Math.max(0, Number(raw?.atmosphere ?? 6)));
    const hydrographics = size <= 1 ? 0 : Math.min(10, Math.max(0, Number(raw?.hydrographics ?? 5)));
    const government = population === 0 ? 0 : Math.min(15, Math.max(0, Number(raw?.government ?? 0)));
    const lawLevel = (population === 0 || government === 0) ? 0 : Math.min(10, Math.max(0, Number(raw?.lawLevel ?? 0)));
    const rawSp = String(raw?.starport || "C").toUpperCase();
    const starport = ["A", "B", "C", "D", "E", "X"].includes(rawSp) ? rawSp : "C";
    const techLevel = population === 0 && (raw?.techLevel === null || raw?.techLevel === "" || raw?.techLevel === undefined)
      ? null
      : Math.min(16, Math.max(0, Number(raw?.techLevel ?? 7)));

    const world = {
      id: raw?.id || crypto.randomUUID(),
      hex: String(raw?.hex || "0101").padStart(4, "0"),
      name: String(raw?.name || "New World").trim() || "New World",
      starport,
      size,
      atmosphere,
      hydrographics,
      population,
      government,
      lawLevel,
      techLevel,
      gasGiant: Boolean(raw?.gasGiant),
      allegiance: String(raw?.allegiance || "Independent").trim(),
      travelZone: ["Normal", "Amber", "Red"].includes(raw?.travelZone) ? raw.travelZone : "Normal",
      bases: Array.isArray(raw?.bases) ? raw.bases.filter((b) => ["N", "S", "R", "P"].includes(b)) : [],
      tradeCodes: [],
      hiddenFromPlayers: Boolean(raw?.hiddenFromPlayers),
      notes: String(raw?.notes || ""),
      updatedAt: raw?.updatedAt || new Date().toISOString()
    };
    world.tradeCodes = WR ? WR.computeTradeCodes(world) : (Array.isArray(raw?.tradeCodes) ? raw.tradeCodes : []);
    return world;
  }

  function getSubsector(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    const camp = campaigns.find((c) => c.id === campaignId) || getActiveCampaign();
    const raw = worldsByCampaign[campaignId] || {
      subsectorName: camp?.currentSystem || "Frontier Subsector",
      worlds: [],
      routes: []
    };
    const allWorlds = Array.isArray(raw.worlds) ? raw.worlds.map(normalizeWorldRecord) : [];
    const visibleWorlds = includeHidden ? allWorlds : allWorlds.filter((w) => !w.hiddenFromPlayers);
    const visibleIds = new Set(visibleWorlds.map((w) => w.id));
    const allRoutes = Array.isArray(raw.routes) ? raw.routes : [];
    const visibleRoutes = includeHidden
      ? allRoutes
      : allRoutes.filter((r) => !r.hiddenFromPlayers && visibleIds.has(r.fromWorldId) && visibleIds.has(r.toWorldId));
    return {
      subsectorName: String(raw.subsectorName || "Frontier Subsector"),
      worlds: visibleWorlds,
      routes: visibleRoutes
    };
  }

  function saveSubsector(campaignId, data) {
    const current = getSubsector(campaignId, true);
    const nextWorlds = Array.isArray(data?.worlds) ? data.worlds.map(normalizeWorldRecord) : current.worlds;
    const nextRoutes = Array.isArray(data?.routes) ? data.routes : current.routes;
    worldsByCampaign[campaignId] = {
      subsectorName: String(data?.subsectorName ?? current.subsectorName).trim() || "Frontier Subsector",
      worlds: nextWorlds,
      routes: nextRoutes
    };
    persistWorlds();
    notifyChange("wayfarer:worlds-changed");
    notifyChange("wayfarer:campaigns-changed");
    return worldsByCampaign[campaignId];
  }

  function getWorlds(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    return getSubsector(campaignId, includeHidden).worlds;
  }

  function getWorldById(worldId, campaignId = getActiveCampaign().id) {
    if (!worldId) return null;
    return getWorlds(campaignId, true).find((w) => w.id === worldId) || null;
  }

  function getActiveWorld(campaignId = getActiveCampaign().id) {
    const campaign = campaigns.find((c) => c.id === campaignId) || getActiveCampaign();
    const includeHidden = !isPlayerView();
    const list = getWorlds(campaign.id, includeHidden);
    if (!list.length) return null;
    if (campaign.activeWorldId) {
      const found = list.find((w) => w.id === campaign.activeWorldId);
      if (found) return found;
    }
    return null;
  }

  function setActiveWorld(campaignId, worldId) {
    const world = worldId ? getWorldById(worldId, campaignId) : null;
    const WR = window.WorldRules;
    const uwp = world && WR ? WR.formatUwp(world) : "";
    const patch = {
      activeWorldId: world ? world.id : ""
    };
    if (world) {
      patch.currentSystem = `${world.name} (${world.hex} · ${uwp})`;
    }
    updateCampaign(campaignId, patch);
    notifyChange("wayfarer:worlds-changed");
  }

  function saveWorld(campaignId, worldData) {
    const sub = getSubsector(campaignId, true);
    const record = normalizeWorldRecord({ ...worldData, updatedAt: new Date().toISOString() });
    const exists = sub.worlds.some((w) => w.id === record.id);
    const nextWorlds = exists
      ? sub.worlds.map((w) => w.id === record.id ? record : w)
      : [...sub.worlds.filter((w) => w.hex !== record.hex), record];
    const nextRoutes = window.WorldRules
      ? window.WorldRules.computeSubsectorRoutes(nextWorlds)
      : sub.routes;
    saveSubsector(campaignId, { ...sub, worlds: nextWorlds, routes: nextRoutes });
    const camp = campaigns.find((c) => c.id === campaignId);
    if (camp && camp.activeWorldId === record.id && window.WorldRules) {
      updateCampaign(campaignId, { currentSystem: `${record.name} (${record.hex} · ${window.WorldRules.formatUwp(record)})` });
    }
    return record;
  }

  function deleteWorld(campaignId, worldId) {
    const sub = getSubsector(campaignId, true);
    const nextWorlds = sub.worlds.filter((w) => w.id !== worldId);
    const nextRoutes = window.WorldRules
      ? window.WorldRules.computeSubsectorRoutes(nextWorlds)
      : (sub.routes || []).filter((r) => r.fromWorldId !== worldId && r.toWorldId !== worldId);
    saveSubsector(campaignId, { ...sub, worlds: nextWorlds, routes: nextRoutes });
    const camp = campaigns.find((c) => c.id === campaignId);
    if (camp && camp.activeWorldId === worldId) {
      updateCampaign(campaignId, { activeWorldId: "" });
    }
  }

  function rebuildSubsectorRoutes(campaignId = getActiveCampaign().id) {
    const sub = getSubsector(campaignId, true);
    const nextRoutes = window.WorldRules ? window.WorldRules.computeSubsectorRoutes(sub.worlds) : sub.routes;
    saveSubsector(campaignId, { ...sub, routes: nextRoutes });
    return nextRoutes;
  }

  // Backward-compatible scoping helper for characters and ships
  function belongsToActiveCampaign(record) {
    const cid = record?.campaignId || DEFAULT_CAMPAIGN_ID;
    return cid === getActiveCampaign().id;
  }

  // Cybernetics & active play calculations
  function getCharacteristicDm(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return 0;
    if (n <= 2) return -2;
    if (n <= 5) return -1;
    return Math.floor((n - 6) / 3);
  }

  function parseSkillMap(character) {
    const map = new Map();
    if (!character) return map;
    if (Array.isArray(character.skills)) {
      character.skills.forEach((raw) => {
        const match = String(raw || "").trim().match(/^(.+?)\s+(\d+)$/);
        if (match) {
          map.set(match[1].toLocaleLowerCase(), { name: match[1].trim(), level: Number(match[2]) });
        }
      });
    }
    return map;
  }

  function getCharacterCyberEffects(character, resolveItemFn) {
    const inventory = character?.inventory || [];
    let cyberPoints = 0;
    let cyberArmor = 0;
    let hasBerserker = false;
    let hasHacking = false;
    let hasNeuralCyberspace = false;
    let hasAugmentedJoints = false;
    let hasCyberlegs = false;
    let hasVacuumAdaptation = false;
    let hasBastet = false;
    let hasHercules = false;
    let hasMinerva = false;
    let hasInternalBlade = false;
    let hasAdvancedCyberarms = false;
    let hasNeuralBooster = false;

    inventory.forEach((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      if ((item?.category || entry.category) !== "Cybernetics") return;
      const name = (item?.name || entry.name || "").toLocaleLowerCase();
      const cp = entry.cyberPoints ?? (item?.cyberGrade ? ({ A: 0, B: 1, C: 2, R: 3 }[item.cyberGrade] ?? 0) : 0);
      cyberPoints += cp * (entry.quantity || 1);

      if (name.includes("heavy") && name.includes("subdermal")) cyberArmor += 5;
      else if (name.includes("subdermal armor")) cyberArmor += 2;
      if (name.includes("vacuum adaptation")) {
        cyberArmor += 5;
        hasVacuumAdaptation = true;
      }
      if (name.includes("berserker")) hasBerserker = true;
      if (name.includes("hacking module")) hasHacking = true;
      if (name.includes("neural cyberspace")) hasNeuralCyberspace = true;
      if (name.includes("augmented joints")) hasAugmentedJoints = true;
      if (name.includes("advanced cyberlegs")) hasCyberlegs = true;
      if (name.includes("bastet")) hasBastet = true;
      if (name.includes("hercules")) hasHercules = true;
      if (name.includes("minerva")) hasMinerva = true;
      if (name.includes("internal blade")) hasInternalBlade = true;
      if (name.includes("advanced cyberarm")) hasAdvancedCyberarms = true;
      if (name.includes("neural booster")) hasNeuralBooster = true;
    });

    return {
      cyberPoints,
      cyberDissociation: cyberPoints > 6,
      cyberArmor,
      hasBerserker,
      hasHacking: hasHacking || hasNeuralCyberspace,
      hasNeuralCyberspace,
      hasAugmentedJoints,
      hasCyberlegs,
      hasVacuumAdaptation,
      hasBastet,
      hasHercules,
      hasMinerva,
      hasInternalBlade,
      hasAdvancedCyberarms,
      hasNeuralBooster
    };
  }

  function getEffectiveCharacteristics(character, resolveItemFn) {
    const attrs = character?.attributes || {};
    const effects = getCharacterCyberEffects(character, resolveItemFn);
    const base = {
      str: Number(attrs.str || 0),
      dex: Number(attrs.dex || 0),
      end: Number(attrs.end || 0),
      int: Number(attrs.int || 0),
      edu: Number(attrs.edu || 0),
      soc: Number(attrs.soc || 0)
    };
    const effective = { ...base };
    if (effects.hasHercules) {
      effective.str = Math.min(20, effective.str * 2);
      effective.end = Math.min(20, effective.end * 2);
    }
    if (effects.hasBastet) {
      effective.dex = Math.min(20, effective.dex * 2);
    }
    if (effects.hasMinerva) {
      effective.int = Math.min(20, effective.int * 2);
    }
    return { base, effective, effects };
  }

  function getCharacterDerivedHealth(character, resolveItemFn) {
    const { effective, effects } = getEffectiveCharacteristics(character, resolveItemFn);
    const skillMap = parseSkillMap(character);
    const athletics = skillMap.get("athletics")?.level || 0;
    const traitList = Array.isArray(character?.traits) ? character.traits : [];
    const hardyCount = traitList.filter((t) => /^hardy$/i.test(String(t).trim())).length;
    const hardToKillCount = traitList.filter((t) => /^hard to kill$/i.test(String(t).trim())).length;
    const baseStamina = Math.max(1, effective.end + athletics);
    const maxStamina = baseStamina + hardyCount * 5;
    const maxLifeblood = baseStamina * 2 + hardToKillCount * 5;
    const ps = character?.playState || {};
    const stamina = Number.isFinite(Number(ps.staminaCurrent))
      ? Math.min(maxStamina, Math.max(0, Number(ps.staminaCurrent)))
      : maxStamina;
    const lifeblood = Number.isFinite(Number(ps.lifebloodCurrent))
      ? Math.min(maxLifeblood, Math.max(0, Number(ps.lifebloodCurrent)))
      : maxLifeblood;
    const credits = Number.isFinite(Number(ps.credits)) ? Number(ps.credits) : 0;
    const medicalDebt = Number.isFinite(Number(ps.medicalDebt)) ? Math.max(0, Number(ps.medicalDebt)) : 0;
    const livingTier = ps.livingTier && LIVING_EXPENSE_TIERS[ps.livingTier] ? ps.livingTier : "shipboard";
    const fatigued = Boolean(ps.fatigued) || livingTier === "starvation";
    const socSqualorPenalty = effective.soc >= 10 && livingTier !== "shipboard" && livingTier !== "high" && livingTier !== "elite";

    let wornArmor = 0;
    let wornArmorName = "";
    let hasEnergyShield = false;
    let wearingPoweredArmor = false;
    let hasMeleeShield = false;
    const wornArmors = [];
    const inventory = character?.inventory || [];
    const anyWeaponEquipped = inventory.some((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      return entry.worn && (item?.category || entry.category) === "Weapons";
    });

    let psionicShieldActive = false;
    let psionicInhibited = Boolean(ps.psionicInhibited);
    inventory.forEach((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      const cat = item?.category || entry.category;
      const name = item?.name || entry.name || "";
      if (cat === "Weapons" && /^shield$/i.test(name.trim()) && (entry.worn || !anyWeaponEquipped)) {
        hasMeleeShield = true;
      }
      if (/psionic shield/i.test(name) && (cat === "Cybernetics" || entry.worn)) {
        psionicShieldActive = true;
      }
      if (!entry.worn || cat !== "Armor") return;
      if (/psionic shield helmet/i.test(name)) {
        psionicShieldActive = true;
        wornArmors.push({ itemId: entry.itemId, name, protection: "Blocks Telepathy", numericProtection: 0, isEnergyShield: false });
        return;
      }
      if (/energy shield/i.test(name)) {
        hasEnergyShield = true;
        wornArmors.push({ itemId: entry.itemId, name, protection: "Special", numericProtection: 0, isEnergyShield: true });
        return;
      }
      if (/powered armor/i.test(name)) wearingPoweredArmor = true;
      const protRaw = item?.protection ?? entry.protection;
      const match = String(protRaw || "").match(/\d+/);
      const numericProtection = match ? Number(match[0]) : 0;
      wornArmors.push({ itemId: entry.itemId, name, protection: protRaw || String(numericProtection), numericProtection, isEnergyShield: false });
      if (numericProtection >= wornArmor) {
        wornArmor = numericProtection;
        wornArmorName = name;
      }
    });

    const isInsectoid = /\binsectoid\b/i.test(String(character?.species || ""));
    const naturalArmor = isInsectoid && wornArmor <= 2 ? 2 : 0;
    const totalArmor = wornArmor + naturalArmor + effects.cyberArmor;
    const statusTags = [];
    if (lifeblood <= 0) statusTags.push("Incapacitated / Dying");
    else if (lifeblood < maxLifeblood) statusTags.push(effects.hasBerserker ? "Wounded (Berserker active)" : "Wounded");
    if (stamina <= 0 && lifeblood > 0) statusTags.push("Winded");
    if (fatigued) statusTags.push("Fatigued (DM-2)");
    if (wearingPoweredArmor) statusTags.push("Powered Armor (STR/DEX DM+2, Melee +4)");
    if (hasEnergyShield) statusTags.push("Energy Shield");
    if (hasMeleeShield) statusTags.push("Shield (DM-1 to hit)");
    if (isInsectoid) statusTags.push(naturalArmor ? "Insectoid Chitin (+2 AR)" : "Insectoid Chitin (covered by heavy armor)");
    if (psionicShieldActive) statusTags.push("Psionic Shield (Telepathy blocked, Psionics disabled)");
    if (psionicInhibited) statusTags.push("Psionic Inhibitor (PSI 9+ to activate, no regen)");
    if (effects.cyberDissociation) statusTags.push("Cyber-Dissociation (DM-2 social)");
    if (socSqualorPenalty) statusTags.push("SOC 10+ Squalor (DM-2 high society)");
    if (medicalDebt > 0) statusTags.push(`Medical Debt (Cr ${medicalDebt.toLocaleString()})`);
    const radsTotal = Math.max(0, Number(ps.rads || 0));
    if (radsTotal > 0) statusTags.push(`Rads ${radsTotal}`);

    return {
      maxStamina,
      maxLifeblood,
      stamina,
      lifeblood,
      credits,
      medicalDebt,
      livingTier,
      fatigued,
      socSqualorPenalty,
      totalArmor,
      naturalArmor,
      wornArmor,
      wornArmorName,
      wornArmors,
      hasEnergyShield,
      wearingPoweredArmor,
      hasMeleeShield,
      effects,
      effective,
      statusTags
    };
  }

  function parsePersonalDamageSpec(damageText) {
    const raw = String(damageText || "").trim();
    if (!raw || raw === "-" || /by grenade/i.test(raw)) {
      return { rollable: false, count: 0, mod: 0, flat: 0, formula: raw || "-" };
    }
    const diceMatch = raw.match(/(\d+)D([+-]\d+)?/i);
    if (diceMatch) {
      return {
        rollable: true,
        count: Math.min(24, Math.max(1, Number(diceMatch[1]))),
        mod: diceMatch[2] ? Number(diceMatch[2]) : 0,
        flat: 0,
        formula: `${diceMatch[1]}D${diceMatch[2] || ""}`
      };
    }
    const flatMatch = raw.match(/^-?\d+$/);
    if (flatMatch) {
      return { rollable: false, count: 0, mod: 0, flat: Number(raw), formula: raw };
    }
    return { rollable: false, count: 0, mod: 0, flat: 0, formula: raw };
  }

  function parseWeaponAspects(aspectsText) {
    const raw = String(aspectsText || "");
    const autoMatch = raw.match(/\bAuto\s*(\d+)/i);
    const avMatch = raw.match(/(\d+)\s*AV\s*hits?/i);
    const blastMatch = raw.match(/\bBlast\s*(\d+D?)/i);
    return {
      auto: autoMatch ? Number(autoMatch[1]) : 0,
      avHits: avMatch ? Number(avMatch[1]) : 0,
      blast: blastMatch ? blastMatch[1] : "",
      bulky: /\bBulky\b/i.test(raw),
      doubleTap: /\bDouble Tap\b/i.test(raw),
      fire: /\bFire\b/i.test(raw),
      laser: /\bLaser\b/i.test(raw),
      scattergun: /\bScattergun\b/i.test(raw),
      stun: /\bStun\b/i.test(raw),
      throwable: /\bThrowable\b/i.test(raw),
      twoHanded: /\bTwo-Handed\b/i.test(raw),
      zeroG: /\bZero-G\b/i.test(raw)
    };
  }

  function getCharacterCombatLoadout(character, resolveItemFn) {
    const derived = getCharacterDerivedHealth(character, resolveItemFn);
    const skillMap = parseSkillMap(character);
    const joat = skillMap.get("jack of all trades")?.level || 0;
    const traitSet = new Set((character?.traits || []).map((t) => String(t).trim().toLocaleLowerCase()));
    const hasWeaponHandling = traitSet.has("weapon handling");
    const hasSprayNPray = traitSet.has("spray n' pray");
    const hasExplosiveExpert = traitSet.has("explosive expert");
    const hasCombatReadiness = traitSet.has("combat readiness");
    const hasArmorBreaker = traitSet.has("armor breaker");
    const hasDefeatArmor = traitSet.has("defeat armor");
    const hasCqc = traitSet.has("close quarters combatant");

    const strDm = getCharacteristicDm(derived.effective.str) + (derived.wearingPoweredArmor ? 2 : 0);
    const dexDm = getCharacteristicDm(derived.effective.dex) + (derived.wearingPoweredArmor ? 2 : 0);
    const intDm = getCharacteristicDm(derived.effective.int);
    const eduDm = getCharacteristicDm(derived.effective.edu);
    const fatigueDm = derived.fatigued ? -2 : 0;

    const inventory = character?.inventory || [];
    const accessoryNames = [];
    let hasSmartWeapon = false;
    let hasLaserSight = false;
    let hasScope = false;
    let hasTripod = false;
    let hasSilencer = false;
    let hasBayonet = false;
    let hasRifleSized = false;

    inventory.forEach((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      const name = String(item?.name || entry.name || "");
      const group = String(item?.group || "");
      if (group === "Small Arm Accessories" || /laser sight|scope|silencer|smart weapon|tripod|bayonet/i.test(name)) {
        accessoryNames.push(name);
        if (/smart weapon/i.test(name)) hasSmartWeapon = true;
        if (/laser sight/i.test(name)) hasLaserSight = true;
        if (/scope/i.test(name)) hasScope = true;
        if (/tripod/i.test(name)) hasTripod = true;
        if (/silencer/i.test(name)) hasSilencer = true;
        if (/bayonet/i.test(name)) hasBayonet = true;
      }
      if (/rifle|carbine|shotgun|machinegun|launcher|laser rifle|plasma|fusion|crossbow|bow/i.test(name)) {
        hasRifleSized = true;
      }
    });

    const meleeBonus = (derived.wearingPoweredArmor ? 4 : 0);
    const rawWeapons = [];

    inventory.forEach((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      if (!item || item.category !== "Weapons") return;
      const passiveAcc = item.group === "Small Arm Accessories" && !item.damage;
      if (passiveAcc) return;

      const isBayonet = /bayonet/i.test(item.name);
      const isMelee = item.group === "Melee Weapons" || isBayonet;
      const isGrenade = item.group === "Grenades & Explosives";
      const isHeavy = item.group === "Heavy Weapons";
      const isGunnery = item.group === "Gunnery Weapons";
      const isPlastique = /plastique/i.test(item.name);

      let skillName = String(item.skill || "").split("/")[0].trim();
      if (!skillName) {
        if (isMelee) skillName = "Melee Combat";
        else if (isHeavy) skillName = "Heavy Weapons";
        else if (isGunnery) skillName = "Gunnery";
        else if (isGrenade) skillName = isPlastique ? "Demolitions" : "Athletics";
        else skillName = "Gun Combat";
      }
      const skillEntry = skillMap.get(skillName.toLocaleLowerCase());
      const skillDm = skillEntry ? skillEntry.level : Math.min(0, -3 + joat);
      const statDm = isMelee ? strDm : (isPlastique ? eduDm : (isGunnery ? intDm : dexDm));
      const aspects = parseWeaponAspects(item.aspects);
      const autoRating = aspects.auto > 0 && hasSprayNPray ? aspects.auto + 1 : aspects.auto;
      const bulkyPenalty = aspects.bulky && derived.effective.str <= 8 && !hasWeaponHandling && !(isHeavy && hasTripod) ? -2 : 0;
      const smartBonus = !isMelee && !isGrenade && hasSmartWeapon ? 1 : 0;

      let damageStr = item.damage || "-";
      if (isBayonet && hasRifleSized) damageStr = "3D";
      else if (isBayonet) damageStr = "1D";

      const dmgSpec = parsePersonalDamageSpec(damageStr);
      let effectiveDamage = damageStr;
      if (dmgSpec.rollable) {
        const extraMod = (isMelee ? meleeBonus : 0);
        const extraDice = isGrenade && hasExplosiveExpert ? 1 : 0;
        const totalDice = dmgSpec.count + extraDice;
        const totalMod = dmgSpec.mod + extraMod;
        effectiveDamage = `${totalDice}D${totalMod ? (totalMod > 0 ? `+${totalMod}` : totalMod) : ""}`;
      }

      const magMatch = String(item.magazine || "").match(/^(\d+)/);
      const maxAmmo = magMatch ? Number(magMatch[1]) : null;
      const emp = /emp/i.test(item.name);

      rawWeapons.push({
        id: item.id,
        name: item.name,
        group: item.group || "Weapons",
        equipped: Boolean(entry.worn),
        quantity: entry.quantity || 1,
        skill: skillName,
        skillLevel: skillEntry ? skillEntry.level : null,
        attackDm: skillDm + statDm + fatigueDm + bulkyPenalty + smartBonus,
        damage: effectiveDamage,
        baseDamage: damageStr,
        range: isGrenade && /STR×/i.test(item.range || "")
          ? `${derived.effective.str * (traitSet.has("throwing arm") ? 6 : 4)}/${derived.effective.str * (traitSet.has("throwing arm") ? 12 : 8)}`
          : (item.range || (isMelee ? "Melee" : "")),
        maxAmmo,
        aspectsText: item.aspects || "",
        aspects: { ...aspects, auto: autoRating, emp },
        isMelee,
        isGrenade,
        isHeavy,
        isGunnery
      });
    });

    const meleeSkill = skillMap.get("melee combat");
    const meleeSkillDm = meleeSkill ? meleeSkill.level : Math.min(0, -3 + joat);
    if (derived.effects.hasInternalBlade) {
      const bladeMod = meleeBonus + (derived.effects.hasAdvancedCyberarms ? 4 : 0);
      rawWeapons.push({
        id: "cyber-internal-blade",
        name: "Internal Blade (Cyber)",
        group: "Melee Weapons",
        equipped: true,
        quantity: 1,
        skill: "Melee Combat",
        skillLevel: meleeSkill ? meleeSkill.level : null,
        attackDm: meleeSkillDm + strDm + fatigueDm,
        damage: `2D${bladeMod ? `+${bladeMod}` : ""}`,
        baseDamage: "2D",
        range: "Melee",
        maxAmmo: null,
        aspectsText: "Concealed cyberblade",
        aspects: parseWeaponAspects(""),
        isMelee: true
      });
    }

    const unarmedFlat = Math.max(1, strDm) + meleeBonus + (derived.effects.hasAdvancedCyberarms ? 4 : 0);
    rawWeapons.push({
      id: "unarmed-strike",
      name: derived.effects.hasAdvancedCyberarms ? "Unarmed Strike (Cyberarms)" : "Unarmed Strike",
      group: "Melee Weapons",
      equipped: !rawWeapons.some((w) => w.equipped),
      quantity: 1,
      skill: "Melee Combat",
      skillLevel: meleeSkill ? meleeSkill.level : null,
      attackDm: meleeSkillDm + strDm + fatigueDm,
      damage: String(unarmedFlat),
      baseDamage: "STR DM",
      range: "Melee",
      maxAmmo: null,
      aspectsText: "Min 1 damage",
      aspects: parseWeaponAspects(""),
      isMelee: true
    });

    rawWeapons.sort((a, b) => Number(b.equipped) - Number(a.equipped));

    const tacticsLevel = skillMap.get("tactics")?.level;
    const initSkillDm = Number.isFinite(tacticsLevel) ? tacticsLevel : Math.min(0, -3 + joat);
    const initiativeBonus = initSkillDm + intDm + fatigueDm;

    return {
      derived,
      weapons: rawWeapons,
      accessories: accessoryNames,
      hasSmartWeapon,
      hasLaserSight,
      hasScope,
      hasSilencer,
      hasTripod,
      hasArmorBreaker,
      hasDefeatArmor,
      hasCqc,
      isCybered: derived.effects.cyberPoints > 0 || (character?.inventory || []).some((e) => ((typeof resolveItemFn === "function" ? resolveItemFn(e.itemId)?.category : null) || e.category) === "Cybernetics"),
      initiativeBonus,
      initiativeAdvantage: hasCombatReadiness || derived.effects.hasNeuralBooster
    };
  }

  function getRobotCombatLoadout(robot) {
    const calc = calculateRobotDesign(robot || {});
    const mods = robot?.mods || {};
    const skillMap = new Map();
    (robot?.skills || []).forEach((raw) => {
      const m = String(raw || "").trim().match(/^(.+?)\s+(\d+)$/);
      if (m) skillMap.set(m[1].toLocaleLowerCase(), Number(m[2]));
    });
    const cpuIntDm = Number.isFinite(calc.cpu.intDm) ? calc.cpu.intDm : 0;
    const targetingBonus = mods.targeting ? 1 : 0;
    const weapons = [];
    if (Number(mods["weapon-light"] || 0) > 0) {
      const gunLvl = skillMap.get("gun combat") ?? 0;
      weapons.push({
        id: "robot-weapon-light",
        name: "Light Weapon Mount (SMG)",
        group: "Projectile Weapons",
        equipped: true,
        skill: "Gun Combat",
        attackDm: gunLvl + targetingBonus,
        damage: "2D",
        range: "30/100",
        maxAmmo: mods.munitions ? 60 : 30,
        aspectsText: "Auto 3",
        aspects: parseWeaponAspects("Auto 3"),
        isMelee: false
      });
    }
    if (Number(mods["weapon-heavy"] || 0) > 0) {
      const heavyLvl = skillMap.get("heavy weapons") ?? skillMap.get("gun combat") ?? 0;
      weapons.push({
        id: "robot-weapon-heavy",
        name: "Heavy Weapon Mount (LMG)",
        group: "Heavy Weapons",
        equipped: true,
        skill: "Heavy Weapons",
        attackDm: heavyLvl + targetingBonus,
        damage: "3D",
        range: "200/400",
        maxAmmo: mods.munitions ? 200 : 100,
        aspectsText: "Auto 4",
        aspects: parseWeaponAspects("Auto 4"),
        isMelee: false
      });
    }
    const meleeLvl = skillMap.get("melee combat") ?? 0;
    if (Number(mods.claws || 0) > 0) {
      weapons.push({
        id: "robot-claws",
        name: "Retractable Claws",
        group: "Melee Weapons",
        equipped: true,
        skill: "Melee Combat",
        attackDm: meleeLvl,
        damage: "3D",
        range: "Melee",
        maxAmmo: null,
        aspectsText: "",
        aspects: parseWeaponAspects(""),
        isMelee: true
      });
    }
    weapons.push({
      id: "robot-unarmed",
      name: `Chassis Strike (${calc.chassis.unarmed})`,
      group: "Melee Weapons",
      equipped: weapons.length === 0,
      skill: "Melee Combat",
      attackDm: meleeLvl,
      damage: calc.chassis.unarmed,
      range: "Melee",
      maxAmmo: null,
      aspectsText: "",
      aspects: parseWeaponAspects(""),
      isMelee: true
    });

    const tacticsLvl = skillMap.get("tactics") ?? 0;
    return {
      calc,
      staminaMax: calc.chassis.stamina,
      lifebloodMax: calc.chassis.lifeblood,
      stamina: Math.min(calc.chassis.stamina, Math.max(0, Number(robot?.staminaCurrent ?? calc.chassis.stamina))),
      lifeblood: Math.min(calc.chassis.lifeblood, Math.max(0, Number(robot?.lifebloodCurrent ?? calc.chassis.lifeblood))),
      armor: calc.totalArmor,
      hasHoloCamo: Boolean(mods["holo-camo"]),
      hasSelfRepair: Boolean(mods["self-repair"]),
      hitModAgainst: (calc.chassis.hitMod || 0) + (mods["holo-camo"] ? -2 : 0),
      weapons,
      initiativeBonus: tacticsLvl + cpuIntDm
    };
  }

  function computeMonthlyShipEconomics(ship, calc, crew = [], options = {}) {
    const parsecs = Math.max(1, Number(options.parsecs ?? ship?.design?.jump ?? 1));
    const settleFreight = options.settleFreight !== false;
    const settlePassengers = options.settlePassengers !== false;
    const settleLiving = options.settleLiving !== false;
    const payPcSalaries = options.payPcSalaries !== false;

    const assignments = Array.isArray(ship?.crewAssignments) ? ship.crewAssignments : [];
    const pcSalaryMap = {};
    const roleCounts = {};
    let salaries = 0;

    assignments.forEach((a) => {
      if (a.owner || a.robotId) return;
      const roleSpec = SHIP_ROLES.find((r) => r.id === a.role);
      const pay = roleSpec ? roleSpec.salaryMonthly : 0;
      if (pay <= 0) return;
      roleCounts[a.role] = (roleCounts[a.role] || 0) + 1;
      salaries += pay;
      if (a.characterId) {
        pcSalaryMap[a.characterId] = (pcSalaryMap[a.characterId] || 0) + pay;
      }
    });

    const totalCostMCr = Number(calc?.totalCost || 0);
    const monthsPaidCurrent = Math.max(0, Number(ship?.monthsPaid || 0));
    const mortgageActive = Boolean(ship?.financed) && monthsPaidCurrent < 480;
    const mortgage = mortgageActive ? Math.round((totalCostMCr * 1000000) / 320) : 0;
    const nextMonthsPaid = mortgageActive ? monthsPaidCurrent + 1 : monthsPaidCurrent;

    const pax = ship?.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 };
    const paxHigh = Math.max(0, Number(pax.high || 0));
    const paxMiddle = Math.max(0, Number(pax.middle || 0));
    const paxSteerage = Math.max(0, Number(pax.steerage || 0));
    const paxLow = Math.max(0, Number(pax.low || 0));

    const uniqueLivingCrewIds = new Set(assignments.filter((a) => a.characterId).map((a) => a.characterId));
    const crewAndPax = uniqueLivingCrewIds.size + paxHigh + paxMiddle + paxSteerage;
    const luxury = Boolean(ship?.luxuryLifeSupport);
    const lifeSupport = crewAndPax * (luxury ? 4000 : 2000) + paxLow * 100;
    const totalUpkeep = salaries + mortgage + lifeSupport;

    const annualMaint = Math.round(totalCostMCr * 1000000 * 0.001);
    const monthsSinceMaintenance = Math.max(0, Number(ship?.monthsSinceMaintenance || 0));
    const nextMonthsSinceMaintenance = monthsSinceMaintenance + 1;
    const maintenanceOverdue = nextMonthsSinceMaintenance >= 12;
    const maintSkippedExtra = Math.max(0, nextMonthsSinceMaintenance - 12);

    const assignedEngineers = assignments
      .filter((a) => a.role === "engineer" && a.characterId)
      .map((a) => crew.find((c) => c.id === a.characterId))
      .filter(Boolean);
    let bestEngineerDm = -3;
    let engineerLabel = "No Engineer (untrained -3)";
    if (assignedEngineers.length > 0) {
      bestEngineerDm = -99;
      assignedEngineers.forEach((c) => {
        const sm = parseSkillMap(c);
        const eng = sm.get("engineering")?.level;
        const joat = sm.get("jack of all trades")?.level || 0;
        const skillDm = Number.isFinite(eng) ? eng : Math.min(0, -3 + joat);
        const intDm = getCharacteristicDm(c.attributes?.int);
        const dm = skillDm + intDm;
        if (dm > bestEngineerDm) {
          bestEngineerDm = dm;
          engineerLabel = `${c.name} (Eng ${Number.isFinite(eng) ? eng : "untr."} + INT ${intDm >= 0 ? "+" : ""}${intDm})`;
        }
      });
    }
    const engineerCheckDm = bestEngineerDm - maintSkippedExtra;

    const cargoList = Array.isArray(ship?.cargoManifest) ? ship.cargoManifest : [];
    const freightLots = cargoList.filter((l) => l.status !== "sold" && (l.kind === "freight" || l.kind === "mail"));
    const specLotsCount = cargoList.filter((l) => l.status !== "sold" && l.kind === "spec").length;
    const freightRevenue = settleFreight
      ? freightLots.reduce((sum, l) => sum + Math.max(0, Number(l.expectedRevenue || 0)), 0)
      : 0;
    const paxRevenue = settlePassengers
      ? (paxHigh * 10000 + paxMiddle * 8000 + paxSteerage * 3000 + paxLow * 1000) * parsecs
      : 0;
    const totalRevenue = freightRevenue + paxRevenue;
    const netShipChange = totalRevenue - totalUpkeep;
    const startingTreasury = Number(ship?.treasuryCredits || 0);
    const projectedTreasury = startingTreasury + netShipChange;

    const crewLivingRows = (Array.isArray(crew) ? crew : []).map((c) => {
      const d = getCharacterDerivedHealth(c);
      const tier = LIVING_EXPENSE_TIERS[d.livingTier] || LIVING_EXPENSE_TIERS.shipboard;
      const livingCost = settleLiving ? tier.monthlyCr : 0;
      const salaryIncome = payPcSalaries ? (pcSalaryMap[c.id] || 0) : 0;
      const availableAfterSalary = d.credits + salaryIncome;
      const shortfall = Math.max(0, livingCost - availableAfterSalary);
      const nextCredits = Math.max(0, availableAfterSalary - livingCost);
      return {
        characterId: c.id,
        name: c.name,
        tierId: tier.id,
        tierLabel: tier.id.charAt(0).toUpperCase() + tier.id.slice(1),
        tierMonthlyCr: tier.monthlyCr,
        livingCost,
        salaryIncome,
        startingCredits: d.credits,
        nextCredits,
        shortfall,
        socSqualorPenalty: d.socSqualorPenalty
      };
    });

    const totalLivingCost = crewLivingRows.reduce((s, r) => s + r.livingCost, 0);
    const totalPcSalariesCredited = crewLivingRows.reduce((s, r) => s + r.salaryIncome, 0);
    const totalShortfall = crewLivingRows.reduce((s, r) => s + r.shortfall, 0);

    return {
      parsecs,
      roleCounts,
      salaries,
      mortgage,
      mortgageActive,
      monthsPaidCurrent,
      nextMonthsPaid,
      crewAndPax,
      lowBerths: paxLow,
      luxury,
      lifeSupport,
      totalUpkeep,
      annualMaint,
      monthsSinceMaintenance,
      nextMonthsSinceMaintenance,
      maintenanceOverdue,
      maintSkippedExtra,
      engineerCheckDm,
      engineerLabel,
      freightLots,
      freightLotsCount: freightLots.length,
      specLotsCount,
      paxCount: paxHigh + paxMiddle + paxSteerage + paxLow,
      freightRevenue,
      paxRevenue,
      totalRevenue,
      netShipChange,
      startingTreasury,
      projectedTreasury,
      crewLivingRows,
      totalLivingCost,
      totalPcSalariesCredited,
      totalShortfall
    };
  }

  function getXpSkillUpgradeCost(currentLevel) {
    const next = (currentLevel < 0 ? 0 : currentLevel + 1);
    if (next > 5) return null;
    return { targetLevel: next, cost: XP_SKILL_COSTS[next] };
  }

  // Unified Roll Feed
  function publishRoll(entry) {
    const campaignId = entry.campaignId || getActiveCampaign().id;
    const record = {
      id: crypto.randomUUID(),
      campaignId,
      timestamp: new Date().toISOString(),
      actorName: String(entry.actorName || "Crew"),
      source: String(entry.source || "quick"),
      formula: String(entry.formula || "2D"),
      dice: Array.isArray(entry.dice) ? entry.dice : [],
      modifier: Number(entry.modifier || 0),
      total: Number(entry.total ?? 0),
      target: entry.target ?? null,
      outcome: entry.outcome ? String(entry.outcome) : "",
      effect: entry.effect ?? null,
      summary: String(entry.summary || "")
    };
    rollFeed = [record, ...rollFeed.filter((r) => r.campaignId !== campaignId || true)].slice(0, 400);
    try {
      persistRolls();
    } catch {}
    window.dispatchEvent(new CustomEvent("wayfarer:roll-published", { detail: record }));
    return record;
  }

  function getRollsForCampaign(campaignId = getActiveCampaign().id) {
    return rollFeed.filter((r) => r.campaignId === campaignId);
  }

  function clearRollsForCampaign(campaignId = getActiveCampaign().id) {
    rollFeed = rollFeed.filter((r) => r.campaignId !== campaignId);
    persistRolls();
    notifyChange("wayfarer:roll-published");
  }

  // Journal, Mission Beats & Calendar Events CRUD
  function getSessions(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    return journalState.sessions
      .filter((s) => s.campaignId === campaignId && (includeHidden || !s.hiddenFromPlayers))
      .sort((a, b) => (b.sessionNumber - a.sessionNumber) || b.updatedAt.localeCompare(a.updatedAt));
  }

  function saveSessionEntry(data) {
    const campaignId = data.campaignId || getActiveCampaign().id;
    const now = new Date().toISOString();
    if (data.id) {
      journalState.sessions = journalState.sessions.map((s) => s.id === data.id ? { ...s, ...data, updatedAt: now } : s);
    } else {
      const existing = getSessions(campaignId, true);
      const nextNum = existing.length ? Math.max(...existing.map((s) => Number(s.sessionNumber) || 0)) + 1 : 1;
      journalState.sessions = [{
        id: crypto.randomUUID(),
        campaignId,
        sessionNumber: Number(data.sessionNumber) || nextNum,
        inGameDate: String(data.inGameDate || getActiveCampaign().inGameDate || ""),
        location: String(data.location || getActiveCampaign().currentSystem || ""),
        title: String(data.title || `Session ${nextNum}`).trim(),
        body: String(data.body || ""),
        gmNotes: String(data.gmNotes || ""),
        hiddenFromPlayers: Boolean(data.hiddenFromPlayers),
        xpAwarded: Number(data.xpAwarded || 0),
        updatedAt: now
      }, ...journalState.sessions];
    }
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function deleteSessionEntry(id) {
    journalState.sessions = journalState.sessions.filter((s) => s.id !== id);
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function appendRollToLatestJournal(roll) {
    const campaign = getActiveCampaign();
    const sessions = getSessions(campaign.id, !isPlayerView());
    const line = `[Roll: ${roll.actorName} · ${roll.summary || `${roll.formula} = ${roll.total}`}]`;
    if (sessions.length === 0) {
      saveSessionEntry({
        campaignId: campaign.id,
        sessionNumber: 1,
        inGameDate: campaign.inGameDate,
        location: campaign.currentSystem,
        title: "Session 1 — Campaign Log",
        body: line
      });
    } else {
      const latest = sessions[0];
      const nextBody = latest.body ? `${latest.body.trimEnd()}\n${line}` : line;
      saveSessionEntry({ ...latest, body: nextBody });
    }
  }

  function appendMonthlySettlementToJournal(campaignId, report) {
    const campaign = campaigns.find((c) => c.id === campaignId) || getActiveCampaign();
    const sessions = getSessions(campaign.id, !isPlayerView());
    const netSign = report.netShipChange >= 0 ? "+" : "-";
    const livingSummary = report.crewLivingRows?.length
      ? report.crewLivingRows.map((r) => {
          const parts = [];
          if (r.salaryIncome > 0) parts.push(`+Cr ${r.salaryIncome.toLocaleString()} salary`);
          if (r.livingCost > 0) parts.push(`-Cr ${r.livingCost.toLocaleString()} ${r.tierLabel}`);
          else parts.push(`${r.tierLabel} Cr 0`);
          if (r.shortfall > 0) parts.push(`SHORTFALL Cr ${r.shortfall.toLocaleString()}`);
          return `${r.name} (${parts.join(", ")})`;
        }).join("; ")
      : "No campaign crew";

    const lines = [
      `[Monthly Settlement — ${report.shipName} · ${report.beforeDate} -> ${report.afterDate}]`,
      `- Location: ${campaign.currentSystem || "Frontier"} · Parsecs: ${report.parsecs} psc · Treasury: Cr ${report.startingTreasury.toLocaleString()} -> Cr ${report.projectedTreasury.toLocaleString()} (Net ${netSign}Cr ${Math.abs(report.netShipChange).toLocaleString()})`,
      `- Revenue: +Cr ${report.totalRevenue.toLocaleString()} (Freight/Mail +Cr ${report.freightRevenue.toLocaleString()} [${report.freightLotsCount} lot(s)], Passage +Cr ${report.paxRevenue.toLocaleString()})`,
      `- Upkeep: -Cr ${report.totalUpkeep.toLocaleString()} (Salaries -Cr ${report.salaries.toLocaleString()}, Mortgage -Cr ${report.mortgage.toLocaleString()}${report.financed ? ` [${report.nextMonthsPaid}/480 mo]` : ""}, Life Support -Cr ${report.lifeSupport.toLocaleString()}${report.luxury ? " Luxury" : ""})`,
      `- Crew Cost of Living: ${livingSummary}`,
      `- Maintenance: ${report.nextMonthsSinceMaintenance}/12 mo since service${report.maintenanceNote ? ` · ${report.maintenanceNote}` : ""}`
    ];
    const block = lines.join("\n");

    if (sessions.length === 0) {
      saveSessionEntry({
        campaignId: campaign.id,
        sessionNumber: 1,
        inGameDate: report.afterDate || campaign.inGameDate,
        location: campaign.currentSystem,
        title: `Session 1 — ${report.shipName} Operations`,
        body: block
      });
    } else {
      const latest = sessions[0];
      const nextBody = latest.body ? `${latest.body.trimEnd()}\n\n${block}` : block;
      saveSessionEntry({ ...latest, body: nextBody });
    }
  }

  function getBeats(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    return journalState.beats.filter((b) => b.campaignId === campaignId && (includeHidden || !b.hiddenFromPlayers));
  }

  function saveBeat(data) {
    const campaignId = data.campaignId || getActiveCampaign().id;
    if (data.id) {
      journalState.beats = journalState.beats.map((b) => b.id === data.id ? { ...b, ...data } : b);
    } else {
      journalState.beats = [...journalState.beats, {
        id: crypto.randomUUID(),
        campaignId,
        title: String(data.title || "New Beat").trim(),
        kind: data.kind || "narrative",
        status: data.status || "planned",
        hiddenFromPlayers: Boolean(data.hiddenFromPlayers),
        notes: String(data.notes || "")
      }];
    }
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function deleteBeat(id) {
    journalState.beats = journalState.beats.filter((b) => b.id !== id);
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function getCalendarEvents(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    const list = Array.isArray(journalState.calendarEvents) ? journalState.calendarEvents : [];
    return list
      .filter((e) => e.campaignId === campaignId && (includeHidden || !e.hiddenFromPlayers))
      .sort((a, b) => {
        const scoreA = (Number(a.year) || 0) * 360 + ((Number(a.month) || 1) - 1) * 30 + (Number(a.day) || 1);
        const scoreB = (Number(b.year) || 0) * 360 + ((Number(b.month) || 1) - 1) * 30 + (Number(b.day) || 1);
        return scoreA - scoreB;
      });
  }

  function saveCalendarEvent(data) {
    const campaign = getActiveCampaign();
    const campaignId = data.campaignId || campaign.id;
    const now = new Date().toISOString();
    if (!Array.isArray(journalState.calendarEvents)) journalState.calendarEvents = [];
    if (data.id) {
      journalState.calendarEvents = journalState.calendarEvents.map((e) => e.id === data.id ? { ...e, ...data, updatedAt: now } : e);
    } else {
      const year = Number(data.year ?? campaign.calendarYear ?? 1105);
      const month = Math.min(12, Math.max(1, Number(data.month ?? campaign.calendarMonth ?? 1)));
      const day = Math.min(30, Math.max(1, Number(data.day ?? campaign.calendarDay ?? 1)));
      journalState.calendarEvents = [...journalState.calendarEvents, {
        id: crypto.randomUUID(),
        campaignId,
        year,
        month,
        day,
        title: String(data.title || "Campaign Event").trim(),
        category: String(data.category || "Mission"),
        notes: String(data.notes || ""),
        hiddenFromPlayers: Boolean(data.hiddenFromPlayers),
        completed: Boolean(data.completed),
        updatedAt: now
      }];
    }
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function deleteCalendarEvent(id) {
    journalState.calendarEvents = (journalState.calendarEvents || []).filter((e) => e.id !== id);
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  function normalizeEncounterState(raw) {
    const combatants = Array.isArray(raw?.combatants)
      ? raw.combatants.map((u) => {
          const maxHp = Math.max(1, Number(u?.maxHp ?? u?.hp ?? 14));
          const hp = Math.min(maxHp, Math.max(0, Number(u?.hp ?? maxHp)));
          const maxStamina = Math.max(0, Number(u?.maxStamina ?? Math.ceil(maxHp / 2)));
          const stamina = Math.min(maxStamina, Math.max(0, Number(u?.stamina ?? maxStamina)));
          return {
            ...u,
            id: u?.id || crypto.randomUUID(),
            sourceType: u?.sourceType || (u?.sourceId ? "linked" : "custom"),
            hp,
            maxHp,
            stamina,
            maxStamina,
            armor: Math.max(0, Number(u?.armor || 0)),
            initiative: Number.isFinite(Number(u?.initiative)) ? Number(u.initiative) : null,
            acted: Boolean(u?.acted),
            hasEnergyShield: Boolean(u?.hasEnergyShield),
            energyShieldReady: u?.hasEnergyShield ? (u?.energyShieldReady !== false) : false,
            hasMeleeShield: Boolean(u?.hasMeleeShield),
            wearingPoweredArmor: Boolean(u?.wearingPoweredArmor),
            hasHoloCamo: Boolean(u?.hasHoloCamo),
            hitModAgainst: Number(u?.hitModAgainst || 0),
            weaponName: u?.weaponName || "Autopistol",
            weaponDamage: u?.weaponDamage || "2D",
            weaponAttackDm: Number(u?.weaponAttackDm || 0),
            ammoByWeapon: u?.ammoByWeapon && typeof u.ammoByWeapon === "object" ? u.ammoByWeapon : {},
            conditions: u?.conditions && typeof u.conditions === "object" ? u.conditions : {},
            hiddenFromPlayers: Boolean(u?.hiddenFromPlayers)
          };
        })
      : [];
    return {
      round: Math.max(1, Number(raw?.round || 1)),
      combatants,
      combatLog: Array.isArray(raw?.combatLog) ? raw.combatLog.slice(0, 40) : [],
      vehicleMode: ["tactical", "chase", "dogfight"].includes(raw?.vehicleMode) ? raw.vehicleMode : "tactical",
      vehicleChaseTurn: Math.min(5, Math.max(1, Number(raw?.vehicleChaseTurn || 1))),
      vehicles: Array.isArray(raw?.vehicles) ? raw.vehicles : [],
      vehicleLog: Array.isArray(raw?.vehicleLog) ? raw.vehicleLog.slice(0, 40) : [],
      suitBreachTimers: Array.isArray(raw?.suitBreachTimers) ? raw.suitBreachTimers : []
    };
  }

  function getEncounter(campaignId = getActiveCampaign().id) {
    if (!journalState.encounters[campaignId]) {
      journalState.encounters[campaignId] = normalizeEncounterState({});
    } else {
      journalState.encounters[campaignId] = normalizeEncounterState(journalState.encounters[campaignId]);
    }
    return journalState.encounters[campaignId];
  }

  function saveEncounter(campaignId, encounter) {
    journalState.encounters[campaignId] = normalizeEncounterState(encounter);
    persistJournal();
    notifyChange("wayfarer:journal-changed");
  }

  // Space Combat Runner state & rules engine (Rules/Ships/Space Combat.md)
  const SPACE_ARMOR_ORDER = ["unarmored", "light", "heavy", "massive"];

  function normalizeSpaceArmorKey(raw) {
    const low = String(raw || "").trim().toLowerCase();
    if (low === "none" || !low) return "unarmored";
    if (SPACE_ARMOR_ORDER.includes(low)) return low;
    return "unarmored";
  }

  function parseWeaponHitsSpec(hitsStr) {
    const text = String(hitsStr || "1");
    const radMatch = text.match(/(\d+)\s*Rad/i);
    const radHits = radMatch ? Number(radMatch[1]) : 0;
    const diceMatch = text.match(/(\d+)D/i);
    const hitsDice = diceMatch ? Number(diceMatch[1]) : 0;
    const flatMatch = !diceMatch ? text.match(/(\d+)/) : null;
    const hitsFlat = flatMatch ? Number(flatMatch[1]) : 0;
    return { hitsDice, hitsFlat, radHits };
  }

  function normalizeWeaponClass(raw) {
    const low = String(raw || "light").toLowerCase();
    if (low.includes("main")) return "main";
    if (low.includes("heavy")) return "heavy";
    if (low.includes("inter")) return "intermediate";
    return "light";
  }

  function buildWeaponSlotSpec(weaponKey, sourceTable, isBayOrMain = false) {
    const spec = sourceTable?.[weaponKey];
    if (!spec || weaponKey === "none") return null;
    const { hitsDice, hitsFlat, radHits } = parseWeaponHitsSpec(spec.hits);
    let category = "energy";
    if (weaponKey === "sandcaster") category = "sandcaster";
    else if (weaponKey === "missile_rack") category = "missile";
    else if (weaponKey === "torpedo_launcher" || weaponKey === "torpedo_bay") category = "torpedo";

    let hitDm = 0;
    if (weaponKey === "pulse_laser") hitDm = -2;
    else if (weaponKey === "mining_laser") hitDm = -3;
    else if (weaponKey === "main_meson") hitDm = -2;

    const ammoMax = weaponKey === "missile_rack" ? 3
      : weaponKey === "sandcaster" ? 6
        : weaponKey === "torpedo_launcher" ? 1
          : weaponKey === "torpedo_bay" ? 5
            : null;

    return {
      id: crypto.randomUUID(),
      weaponKey,
      label: spec.label,
      category,
      weaponClass: normalizeWeaponClass(spec.type),
      hitsDice,
      hitsFlat,
      radHits,
      hitDm,
      pointDefenseDm: weaponKey === "pulse_laser" ? 2 : 0,
      ignoresArmor: weaponKey === "main_meson" || weaponKey === "main_adv_meson" || weaponKey === "main_gravitic",
      armorStepsIgnore: (weaponKey === "meson_gun" || weaponKey === "cherenkov_cannon") ? 1 : 0,
      isMeson: /meson/i.test(weaponKey),
      isNuclearOrFusion: /fusion/i.test(weaponKey),
      isGraviticLance: weaponKey === "gravitic_lance",
      isBayOrMain,
      salvoSize: weaponKey === "torpedo_bay" ? 5 : 1,
      ammo: ammoMax,
      maxAmmo: ammoMax,
      status: "operational",
      juryRigged: false
    };
  }

  function extractWeaponsFromDesign(design) {
    const mounts = [];
    const turrets = Array.isArray(design?.turrets) ? design.turrets : [];
    const bays = Array.isArray(design?.bays) ? design.bays : [];
    const mainGuns = Array.isArray(design?.mainGuns) ? design.mainGuns : [];

    turrets.forEach((turret, idx) => {
      const slots = [];
      if (turret.largeWeapon && typeof SHIP_LARGE_WEAPONS !== "undefined") {
        const slot = buildWeaponSlotSpec(turret.largeWeapon, SHIP_LARGE_WEAPONS, false);
        if (slot) slots.push(slot);
      } else if (Array.isArray(turret.weapons) && typeof SHIP_TURRET_WEAPONS !== "undefined") {
        turret.weapons.forEach((wk) => {
          const slot = buildWeaponSlotSpec(wk, SHIP_TURRET_WEAPONS, false);
          if (slot) slots.push(slot);
        });
      }
      if (!slots.length) return;
      const mountLabel = `${turret.mount ? turret.mount[0].toUpperCase() + turret.mount.slice(1) : "Turret"} #${idx + 1}`;
      mounts.push({
        id: crypto.randomUUID(),
        name: mountLabel,
        mountType: "turret",
        fixed: Boolean(turret.fixed),
        automated: Boolean(turret.automated),
        slots
      });
    });

    bays.forEach((bay) => {
      const count = Math.max(1, Number(bay.count) || 1);
      for (let i = 0; i < count; i++) {
        const slot = typeof SHIP_BAY_WEAPONS !== "undefined" ? buildWeaponSlotSpec(bay.weapon, SHIP_BAY_WEAPONS, true) : null;
        if (!slot) continue;
        mounts.push({
          id: crypto.randomUUID(),
          name: `${slot.label}${count > 1 ? ` #${i + 1}` : ""}`,
          mountType: "bay",
          fixed: false,
          automated: false,
          slots: [slot]
        });
      }
    });

    mainGuns.forEach((mg) => {
      const count = Math.max(1, Number(mg.count) || 1);
      for (let i = 0; i < count; i++) {
        const slot = typeof SHIP_MAIN_GUNS !== "undefined" ? buildWeaponSlotSpec(mg.weapon, SHIP_MAIN_GUNS, true) : null;
        if (!slot) continue;
        mounts.push({
          id: crypto.randomUUID(),
          name: `${slot.label}${count > 1 ? ` #${i + 1}` : ""}`,
          mountType: "main",
          fixed: true,
          automated: false,
          slots: [slot]
        });
      }
    });

    return mounts;
  }

  function extractCrewDmsFromShip(ship, characters = []) {
    const defaults = { captain: 1, tactics: 1, pilot: 1, sensors: 1, gunner: 1, engineer: 1 };
    const assignments = Array.isArray(ship?.crewAssignments) ? ship.crewAssignments : [];
    if (!assignments.length || !characters.length) return defaults;

    const getSkillTotal = (roleName, skillName, statKey) => {
      const match = assignments.find((a) => a.role === roleName && a.characterId);
      if (!match) return null;
      const char = characters.find((c) => c.id === match.characterId);
      if (!char) return null;
      const { effective: effStats } = getEffectiveCharacteristics(char);
      const skillLvl = parseSkillMap(char).get(skillName.toLowerCase())?.level ?? 0;
      const statDm = getCharacteristicDm(Number(effStats[statKey] || 7));
      return skillLvl + statDm;
    };

    return {
      captain: getSkillTotal("captain", "leadership", "int") ?? defaults.captain,
      tactics: getSkillTotal("captain", "tactics", "int") ?? defaults.tactics,
      pilot: getSkillTotal("pilot", "piloting", "dex") ?? defaults.pilot,
      sensors: getSkillTotal("sensors", "computer", "int") ?? defaults.sensors,
      gunner: getSkillTotal("gunner", "gunnery", "dex") ?? defaults.gunner,
      engineer: getSkillTotal("engineer", "engineering", "int") ?? defaults.engineer
    };
  }

  function normalizeSpaceCombatant(raw) {
    const shields = {
      meson: Number(raw?.shields?.meson || 0),
      damper: Number(raw?.shields?.damper || 0),
      gravitic: Number(raw?.shields?.gravitic || 0),
      force: Number(raw?.shields?.force || 0)
    };
    const baseArmor = normalizeSpaceArmorKey(raw?.baseArmor ?? raw?.armor);
    return {
      id: raw?.id || crypto.randomUUID(),
      sourceShipId: String(raw?.sourceShipId || ""),
      sourceCommonId: String(raw?.sourceCommonId || ""),
      name: String(raw?.name || "Contact").trim(),
      side: ["ally", "hostile", "neutral"].includes(raw?.side) ? raw.side : "hostile",
      hiddenFromPlayers: Boolean(raw?.hiddenFromPlayers),
      hullClass: raw?.hullClass === "smallCraft" ? "smallCraft" : "starship",
      hullConfig: ["standard", "streamlined", "distributed"].includes(raw?.hullConfig) ? raw.hullConfig : "standard",
      techLevel: Number(raw?.techLevel || 12),
      tonnage: Number(raw?.tonnage || 200),
      baseArmor,
      armor: normalizeSpaceArmorKey(raw?.armor ?? baseArmor),
      baseThrust: Math.max(0, Number(raw?.baseThrust ?? raw?.thrust ?? 2)),
      baseSensorDm: Number(raw?.baseSensorDm ?? 0),
      stealth: Boolean(raw?.stealth),
      acePilot: Boolean(raw?.acePilot),
      isStation: Boolean(raw?.isStation),
      repairDrones: Boolean(raw?.repairDrones),
      crewDms: {
        captain: Number(raw?.crewDms?.captain ?? 1),
        tactics: Number(raw?.crewDms?.tactics ?? 1),
        pilot: Number(raw?.crewDms?.pilot ?? 1),
        sensors: Number(raw?.crewDms?.sensors ?? 1),
        gunner: Number(raw?.crewDms?.gunner ?? 1),
        engineer: Number(raw?.crewDms?.engineer ?? 1)
      },
      shields,
      forceFieldActive: raw?.forceFieldActive !== undefined ? Boolean(raw.forceFieldActive) : shields.force > 0,
      weapons: Array.isArray(raw?.weapons) ? raw.weapons : [],
      damage: {
        powerPlant: Math.min(3, Math.max(0, Number(raw?.damage?.powerPlant || 0))),
        maneuverDrive: Math.min(3, Math.max(0, Number(raw?.damage?.maneuverDrive || 0))),
        jumpDrive: Math.min(3, Math.max(0, Number(raw?.damage?.jumpDrive || 0))),
        sensors: Math.min(3, Math.max(0, Number(raw?.damage?.sensors || 0))),
        bridge: Math.min(3, Math.max(0, Number(raw?.damage?.bridge || 0))),
        electronics: Math.min(1, Math.max(0, Number(raw?.damage?.electronics || 0))),
        hold: Math.min(3, Math.max(0, Number(raw?.damage?.hold || 0))),
        fuel: Math.min(3, Math.max(0, Number(raw?.damage?.fuel || 0))),
        breaches: Math.max(0, Number(raw?.damage?.breaches || 0)),
        crewHits: Math.max(0, Number(raw?.damage?.crewHits || 0)),
        destroyed: Boolean(raw?.damage?.destroyed)
      },
      juryRigged: { ...(raw?.juryRigged || {}) },
      roundState: {
        position: Number(raw?.roundState?.position || 0),
        actedCaptain: Boolean(raw?.roundState?.actedCaptain),
        actedPilot: Boolean(raw?.roundState?.actedPilot),
        actedSensors: Boolean(raw?.roundState?.actedSensors),
        actedEngineer: Boolean(raw?.roundState?.actedEngineer),
        actedWeaponIds: Array.isArray(raw?.roundState?.actedWeaponIds) ? raw.roundState.actedWeaponIds : [],
        captainPool: Math.max(0, Number(raw?.roundState?.captainPool || 0)),
        attackVectorPool: Math.max(0, Number(raw?.roundState?.attackVectorPool || 0)),
        attackVectorFixedEnabled: Boolean(raw?.roundState?.attackVectorFixedEnabled),
        outmaneuverNextBonus: Number(raw?.roundState?.outmaneuverNextBonus || 0),
        redlineNextBonus: Number(raw?.roundState?.redlineNextBonus || 0),
        redlineActiveThisRound: Number(raw?.roundState?.redlineActiveThisRound || 0),
        evasivePenalty: Number(raw?.roundState?.evasivePenalty || 0),
        sandPenalty: Number(raw?.roundState?.sandPenalty || 0),
        jammedTargets: raw?.roundState?.jammedTargets && typeof raw.roundState.jammedTargets === "object"
          ? { ...raw.roundState.jammedTargets }
          : {},
        sensorLocks: Array.isArray(raw?.roundState?.sensorLocks) ? raw.roundState.sensorLocks : [],
        overchargedMountIds: Array.isArray(raw?.roundState?.overchargedMountIds) ? raw.roundState.overchargedMountIds : [],
        targetedSystem: raw?.roundState?.targetedSystem || null,
        radHitsThisRound: Math.max(0, Number(raw?.roundState?.radHitsThisRound || 0)),
        disengaged: Boolean(raw?.roundState?.disengaged)
      }
    };
  }

  function createCombatantFromShip(ship, characters = [], side = "ally") {
    const design = ship.design || {};
    const calc = window.ShipManager ? window.ShipManager.calculateDesign(design) : null;
    const crewDms = extractCrewDmsFromShip(ship, characters);
    const armorKey = normalizeSpaceArmorKey(calc?.effectiveArmor || design.armor);
    return normalizeSpaceCombatant({
      sourceShipId: ship.id,
      name: ship.name,
      side,
      hiddenFromPlayers: Boolean(ship.hiddenFromPlayers),
      hullClass: (calc?.isSmallCraft ?? (Number(design.tonnage || 200) < 100)) ? "smallCraft" : "starship",
      hullConfig: design.configuration || "standard",
      techLevel: Number(design.techLevel || 12),
      tonnage: Number(design.tonnage || 200),
      baseArmor: armorKey,
      armor: armorKey,
      baseThrust: Number(design.maneuver ?? 2),
      baseSensorDm: Number(calc?.sensorDm ?? 0),
      stealth: Boolean(design.stealth),
      repairDrones: Boolean(design.components?.repairDrones),
      crewDms,
      shields: design.shields || {},
      weapons: extractWeaponsFromDesign(design)
    });
  }

  function createCombatantFromCommon(commonShip, side = "hostile") {
    if (!commonShip) return null;
    const design = window.ShipManager?.designFromCommon
      ? window.ShipManager.designFromCommon(commonShip)
      : {
          tonnage: commonShip.tonnage,
          techLevel: commonShip.techLevel,
          configuration: commonShip.hull,
          armor: /heavy/i.test(commonShip.armor) ? "heavy" : /light/i.test(commonShip.armor) ? "light" : "none",
          maneuver: commonShip.maneuver,
          stealth: /stealth/i.test(commonShip.fittings),
          shields: {},
          turrets: [],
          bays: [],
          mainGuns: []
        };
    const calc = window.ShipManager ? window.ShipManager.calculateDesign(design) : null;
    const armorKey = normalizeSpaceArmorKey(calc?.effectiveArmor || (/massive/i.test(commonShip.armor) ? "massive" : /heavy/i.test(commonShip.armor) ? "heavy" : /light/i.test(commonShip.armor) ? "light" : "unarmored"));
    return normalizeSpaceCombatant({
      sourceCommonId: commonShip.id,
      name: commonShip.name,
      side,
      hullClass: commonShip.tonnage < 100 ? "smallCraft" : "starship",
      hullConfig: commonShip.hull || "standard",
      techLevel: Number(commonShip.techLevel || 12),
      tonnage: Number(commonShip.tonnage || 200),
      baseArmor: armorKey,
      armor: armorKey,
      baseThrust: Number(commonShip.maneuver ?? 2),
      baseSensorDm: Number(calc?.sensorDm ?? 0),
      stealth: Boolean(design.stealth),
      repairDrones: Boolean(design.components?.repairDrones),
      crewDms: { captain: 1, tactics: 1, pilot: 1, sensors: 1, gunner: 1, engineer: 1 },
      shields: design.shields || {},
      weapons: extractWeaponsFromDesign(design)
    });
  }

  function createCustomCombatant({ name, side = "hostile", pilot = 1, thrust = 2, armor = "unarmored", hullClass = "starship", sensorDm = 0, weaponPreset = "pulse_laser" }) {
    const presetMap = {
      pulse_laser: [{ name: "Double Turret #1", mountType: "turret", fixed: false, slots: ["pulse_laser", "pulse_laser"] }],
      missile: [{ name: "Triple Turret #1", mountType: "turret", fixed: false, slots: ["missile_rack", "missile_rack", "missile_rack"] }],
      particle: [{ name: "Triple Turret #1", mountType: "turret", fixed: false, slots: ["particle_beam", "pulse_laser", "sandcaster"] }],
      unarmed: []
    };
    const rawMounts = presetMap[weaponPreset] || presetMap.pulse_laser;
    const weapons = rawMounts.map((m) => ({
      id: crypto.randomUUID(),
      name: m.name,
      mountType: m.mountType,
      fixed: m.fixed,
      automated: false,
      slots: m.slots.map((wk) => typeof SHIP_TURRET_WEAPONS !== "undefined" ? buildWeaponSlotSpec(wk, SHIP_TURRET_WEAPONS, false) : null).filter(Boolean)
    }));
    const armorKey = normalizeSpaceArmorKey(armor);
    return normalizeSpaceCombatant({
      name: name || "Contact",
      side,
      hullClass,
      techLevel: 12,
      tonnage: hullClass === "smallCraft" ? 50 : 200,
      baseArmor: armorKey,
      armor: armorKey,
      baseThrust: Number(thrust || 0),
      baseSensorDm: Number(sensorDm || 0),
      crewDms: {
        captain: Number(pilot || 1),
        tactics: Number(pilot || 1),
        pilot: Number(pilot || 1),
        sensors: Number(pilot || 1),
        gunner: Number(pilot || 1),
        engineer: Number(pilot || 1)
      },
      weapons
    });
  }

  function getSpaceCombatantStats(ship) {
    const d = ship?.damage || {};
    const rs = ship?.roundState || {};
    const ppHits = Number(d.powerPlant || 0);
    const mdHits = Number(d.maneuverDrive || 0);
    const jdHits = Number(d.jumpDrive || 0);
    const sensorHits = Number(d.sensors || 0);
    const bridgeHits = Number(d.bridge || 0);
    const elecHits = Number(d.electronics || 0);

    let thrust = Number(ship?.baseThrust || 0) + Number(rs.redlineActiveThisRound || 0);
    if (ppHits >= 1) thrust = Math.floor(thrust / 2);
    if (mdHits >= 1) thrust = Math.floor(thrust / 2);
    if (mdHits >= 2 || ppHits >= 3) thrust = 0;

    const forcePositionZero = mdHits >= 2 || ppHits >= 2;
    const bridgeDisabled = bridgeHits >= 2;
    const allActionsDisabled = Boolean(d.destroyed) || (ship?.hullClass === "smallCraft" && bridgeDisabled);
    const bridgeStationsDisabled = allActionsDisabled || bridgeDisabled;
    const energyWeaponsDisabled = Boolean(d.destroyed) || ppHits >= 2 || allActionsDisabled;

    const electronicsPenalty = elecHits >= 1 ? -2 : 0;
    const positionPenalty = bridgeHits >= 1 ? -2 : 0;
    const bridgeGunneryPenalty = (ship?.hullClass === "starship" && bridgeDisabled) ? -2 : 0;
    const sensorPenalty = sensorHits === 1 ? -1 : sensorHits >= 2 ? -2 : 0;
    const effectiveSensorDm = Number(ship?.baseSensorDm || 0) + sensorPenalty;
    const missileLockPenalty = sensorHits === 2 ? -2 : sensorHits >= 3 ? -6 : 0;
    const graviticOutgoingPenalty = (Number(ship?.shields?.gravitic || 0) > 0 && Number(ship?.techLevel || 12) === 13) ? -1 : 0;

    return {
      effectiveThrust: thrust,
      forcePositionZero,
      bridgeDisabled,
      allActionsDisabled,
      bridgeStationsDisabled,
      energyWeaponsDisabled,
      electronicsPenalty,
      positionPenalty,
      bridgeGunneryPenalty,
      effectiveSensorDm,
      canSensorLock: sensorHits === 0 && !bridgeStationsDisabled,
      canBreakSensorLock: sensorHits <= 1 && !bridgeStationsDisabled,
      missileLockPenalty,
      graviticOutgoingPenalty,
      jumpPenalty: jdHits === 1 ? -2 : 0,
      jumpDisabled: jdHits >= 2
    };
  }

  function getPositionAttackMod(attackerPos, targetPos, isFixedOrMain, attackVectorFixedEnabled = false) {
    const diff = Number(attackerPos || 0) - Number(targetPos || 0);
    if (diff < 0) {
      if (isFixedOrMain && !attackVectorFixedEnabled) {
        return { allowed: false, dm: -3, label: "Inferior Pos (Blocked)" };
      }
      return { allowed: true, dm: -3, label: "Inferior Pos (DM-3)" };
    }
    if (diff === 0) return { allowed: true, dm: -2, label: "Same Pos (DM-2)" };
    if (diff <= 2) return { allowed: true, dm: -1, label: `+${diff} Pos (DM-1)` };
    if (diff <= 4) return { allowed: true, dm: 0, label: `+${diff} Pos (DM+0)` };
    return { allowed: true, dm: 1, label: `+${diff} Pos (DM+1)` };
  }

  function resolveSpacePenetration(weaponClass, targetArmor, options = {}) {
    let idx = SPACE_ARMOR_ORDER.indexOf(normalizeSpaceArmorKey(targetArmor));
    if (idx < 0) idx = 0;

    const mesonCanceled = Boolean(options.isMeson && options.mesonShieldActive);
    if (!mesonCanceled) {
      if (options.ignoresArmor) idx = 0;
      else if (options.armorStepsIgnore) idx = Math.max(0, idx - Number(options.armorStepsIgnore));
    }
    if (options.stunningHit) {
      idx = Math.max(0, idx - 1);
    }
    const effectiveArmor = SPACE_ARMOR_ORDER[idx];
    const wKey = normalizeWeaponClass(weaponClass);
    const result = SHIP_PENETRATION_MATRIX[wKey]?.[effectiveArmor] || "Undamaged";
    return { result, effectiveArmor, stunningApplied: Boolean(options.stunningHit), mesonCanceled };
  }

  function rollDiceArr(count = 1) {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function downgradeSmallCraftArmor(armorKey) {
    const idx = SPACE_ARMOR_ORDER.indexOf(normalizeSpaceArmorKey(armorKey));
    return idx > 0 ? SPACE_ARMOR_ORDER[idx - 1] : "unarmored";
  }

  function applySingleWeaponHitToCombatant(ship) {
    const allSlots = [];
    (ship.weapons || []).forEach((mount) => {
      (mount.slots || []).forEach((slot) => {
        allSlots.push({ mount, slot });
      });
    });
    if (!allSlots.length) return "Weapons hit (no weapons mounted)";

    const { total: roll2d } = rollDiceArr(2);
    const desiredType = roll2d <= 9 ? "turret" : roll2d <= 11 ? "bay" : "main";
    let pool = allSlots.filter((item) => item.mount.mountType === desiredType && item.slot.status !== "destroyed");
    if (!pool.length) {
      pool = allSlots.filter((item) => item.mount.mountType === "turret" && item.slot.status !== "destroyed");
    }
    if (!pool.length) {
      pool = allSlots.filter((item) => item.slot.status !== "destroyed");
    }
    if (!pool.length) return "Weapons hit (all weapons already destroyed)";

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen.slot.status === "operational") {
      chosen.slot.status = "disabled";
      chosen.slot.juryRigged = false;
      return `${chosen.mount.name} · ${chosen.slot.label} disabled`;
    }
    chosen.slot.status = "destroyed";
    chosen.slot.juryRigged = false;
    return `${chosen.mount.name} · ${chosen.slot.label} destroyed`;
  }

  function applySystemDamageByName(ship, rawName) {
    const name = String(rawName || "");
    const d = ship.damage;
    if (/no damage/i.test(name)) return name;
    if (/ship destroyed/i.test(name)) {
      d.destroyed = true;
      return "Ship Destroyed!";
    }
    if (/critical crew hit/i.test(name)) {
      d.crewHits += 1;
      return "Critical Crew Hit (4D damage to all crew/passengers)";
    }
    if (/power plant destroyed/i.test(name)) {
      d.powerPlant = 3;
      return "Power Plant Destroyed (1D hrs emergency power)";
    }
    if (/maneuver drive destroyed/i.test(name)) {
      d.maneuverDrive = 3;
      ship.roundState.position = 0;
      return "Maneuver Drive Destroyed (adrift, Pos 0)";
    }
    if (/jump drive destroyed/i.test(name)) {
      d.jumpDrive = 3;
      return "Jump Drive Destroyed";
    }
    if (/electronics destroyed/i.test(name)) {
      d.electronics = 1;
      return "Electronics Destroyed (DM-2 Computer/Piloting/Gunnery)";
    }
    if (/^critical$/i.test(name)) {
      const { total: critRoll } = rollDiceArr(1);
      const critText = CRITICAL_HITS_TABLE[ship.hullClass]?.[critRoll] || "Ship Destroyed";
      return `Critical [${critRoll}] -> ${applySystemDamageByName(ship, critText)}`;
    }
    if (/^internal hit$/i.test(name)) {
      const { total: intRoll } = rollDiceArr(2);
      const intText = INTERNAL_HITS_TABLE[ship.hullClass]?.[intRoll] || "Breach";
      return `Internal [${intRoll}] -> ${applySystemDamageByName(ship, intText)}`;
    }
    if (/breach/i.test(name)) {
      d.breaches += 1;
      return `Hull Breach (#${d.breaches})`;
    }
    if (/crew/i.test(name)) {
      d.crewHits += 1;
      return "Crew Hit (1D crew suffer 2D damage)";
    }
    if (/armor/i.test(name)) {
      const nextArmor = downgradeSmallCraftArmor(ship.armor);
      const note = nextArmor === ship.armor ? "Armor already Unarmored" : `Armor reduced to ${nextArmor}`;
      ship.armor = nextArmor;
      return note;
    }
    if (/weapon/i.test(name)) {
      return applySingleWeaponHitToCombatant(ship);
    }
    if (/power plant/i.test(name)) {
      if (d.powerPlant >= 3) return "Power Plant already destroyed (no effect)";
      d.powerPlant += 1;
      ship.juryRigged.powerPlant = false;
      if (d.powerPlant >= 2) ship.roundState.position = 0;
      return `Power Plant hit (${d.powerPlant}/3${d.powerPlant === 1 ? ": Thrust & Jump halved" : d.powerPlant === 2 ? ": Disabled, no energy weapons" : ": Destroyed"})`;
    }
    if (/maneuver drive/i.test(name)) {
      if (d.maneuverDrive >= 3) return "Maneuver Drive already destroyed (no effect)";
      d.maneuverDrive += 1;
      ship.juryRigged.maneuverDrive = false;
      if (d.maneuverDrive >= 2) ship.roundState.position = 0;
      return `Maneuver Drive hit (${d.maneuverDrive}/3${d.maneuverDrive === 1 ? ": Thrust halved" : d.maneuverDrive === 2 ? ": Disabled, Pos 0" : ": Destroyed"})`;
    }
    if (/jump drive/i.test(name)) {
      if (d.jumpDrive >= 3) return "Jump Drive already destroyed (no effect)";
      d.jumpDrive += 1;
      ship.juryRigged.jumpDrive = false;
      return `Jump Drive hit (${d.jumpDrive}/3${d.jumpDrive === 1 ? ": DM-2 Jump" : d.jumpDrive === 2 ? ": Disabled" : ": Destroyed"})`;
    }
    if (/sensors/i.test(name)) {
      if (d.sensors >= 3) return "Sensors already disabled (no effect)";
      d.sensors += 1;
      ship.juryRigged.sensors = false;
      if (d.sensors >= 1) ship.roundState.sensorLocks = [];
      return `Sensors hit (${d.sensors}/3${d.sensors === 1 ? ": -1 DM, no Locks" : d.sensors === 2 ? ": -2 DM, -2 missile lock" : ": Disabled, -6 missile lock"})`;
    }
    if (/bridge|cockpit/i.test(name)) {
      if (d.bridge >= 3) return `${ship.hullClass === "smallCraft" ? "Cockpit" : "Bridge"} already destroyed`;
      d.bridge += 1;
      ship.juryRigged.bridge = false;
      if (d.bridge <= 2) d.crewHits += 1;
      return `${ship.hullClass === "smallCraft" ? "Cockpit" : "Bridge"} hit (${d.bridge}/3${d.bridge === 1 ? ": -2 Pos & Crew Hit" : d.bridge === 2 ? ": Disabled & Crew Hit" : ": Destroyed, 4D to bridge crew"})`;
    }
    if (/electronics/i.test(name)) {
      if (d.electronics >= 1) return "Electronics already scrambled (no further effect)";
      d.electronics = 1;
      ship.juryRigged.electronics = false;
      return "Electronics scrambled (DM-2 Computer/Piloting/Gunnery)";
    }
    if (/hold/i.test(name)) {
      if (d.hold >= 3) return "Hold already destroyed (no effect)";
      d.hold += 1;
      return `Hold hit (${d.hold}/3${d.hold === 1 ? ": 1D×5% cargo lost" : d.hold === 2 ? ": +1D×10% cargo lost" : ": Hold destroyed"})`;
    }
    if (/fuel/i.test(name)) {
      if (d.fuel >= 3) return "Fuel tanks already destroyed (no effect)";
      d.fuel += 1;
      return `Fuel hit (${d.fuel}/3${d.fuel === 1 ? ": 1D×5% fuel lost" : d.fuel === 2 ? ": +1D×10% fuel lost" : ": All jump fuel lost"})`;
    }
    return name;
  }

  function applyDamageToCombatant(target, opts = {}) {
    const events = [];
    const shields = target.shields || {};
    if (shields.force > 0 && target.forceFieldActive && !opts.bypassForceField) {
      target.forceFieldActive = false;
      return {
        penetration: "Negated (Force Field)",
        hitsApplied: 0,
        events: ["Force Field absorbed the attack and collapsed (regenerates on 4–6 at start of round)."]
      };
    }

    const pen = resolveSpacePenetration(opts.weaponClass || "light", target.armor, {
      stunningHit: Boolean(opts.stunningHit),
      ignoresArmor: Boolean(opts.ignoresArmor),
      armorStepsIgnore: Number(opts.armorStepsIgnore || 0),
      isMeson: Boolean(opts.isMeson),
      mesonShieldActive: Number(shields.meson || 0) > 0
    });

    if (pen.result === "Undamaged") {
      return {
        penetration: "Undamaged",
        hitsApplied: 0,
        events: [`Attack deflected by ${target.armor} armor (${pen.stunningApplied ? "even after Effect 6+ shift" : "no penetration"}).`]
      };
    }

    if (pen.result === "Destroyed") {
      target.damage.destroyed = true;
      return {
        penetration: "Destroyed",
        hitsApplied: 1,
        events: ["Hull catastrophically destroyed!"]
      };
    }

    let totalHits = Number(opts.hitsCount || 0);
    if (!totalHits) {
      const diceHits = Number(opts.hitsDice || 0) > 0 ? rollDiceArr(Number(opts.hitsDice)).total : 0;
      totalHits = Math.max(1, diceHits + Number(opts.hitsFlat || 0));
    }
    if (opts.overcharged) totalHits += 1;

    if (Number(shields.gravitic || 0) > 0) {
      const reduced = Math.max(1, Math.floor(totalHits / 2));
      events.push(`Gravitic Field halved hits (${totalHits} -> ${reduced}).`);
      totalHits = reduced;
    } else if (pen.mesonCanceled && Number(shields.meson || 0) > 0) {
      const reduced = Math.max(1, Math.floor(totalHits / 2));
      events.push(`Meson Shield canceled armor-piercing/rad and halved hits (${totalHits} -> ${reduced}).`);
      totalHits = reduced;
    } else if (opts.isNuclearOrFusion && Number(shields.damper || 0) > 0) {
      const reduced = Math.max(1, Math.floor(totalHits / 2));
      events.push(`Nuclear Damper halved hits (${totalHits} -> ${reduced}) and blocked radiation.`);
      totalHits = reduced;
    }

    for (let i = 0; i < totalHits; i++) {
      if (opts.targetedSystem && i === 0) {
        events.push(`Targeted System -> ${applySystemDamageByName(target, opts.targetedSystem)}`);
        continue;
      }
      if (pen.result === "Surface") {
        const { total } = rollDiceArr(2);
        const row = SURFACE_HITS_TABLE.find(([min, max]) => total >= min && total <= max);
        const resName = row ? row[2] : "No damage — attack bounces off";
        events.push(`Surface [${total}]: ${applySystemDamageByName(target, resName)}`);
      } else if (pen.result === "Internal") {
        const { total } = rollDiceArr(2);
        const resName = INTERNAL_HITS_TABLE[target.hullClass]?.[total] || "Breach";
        events.push(`Internal [${total}]: ${applySystemDamageByName(target, resName)}`);
      } else if (pen.result === "Critical") {
        const { total } = rollDiceArr(1);
        const resName = CRITICAL_HITS_TABLE[target.hullClass]?.[total] || "Ship Destroyed";
        events.push(`Critical [${total}]: ${applySystemDamageByName(target, resName)}`);
      }
    }

    let radCount = Number(opts.radHits || 0);
    if (pen.mesonCanceled) radCount = 0;
    if (opts.isNuclearOrFusion && Number(shields.damper || 0) > 0) radCount = 0;
    const radArmorDm = target.armor === "light" ? -1 : target.armor === "heavy" ? -2 : target.armor === "massive" ? -4 : 0;

    for (let r = 0; r < radCount; r++) {
      const extraPenalty = target.roundState.radHitsThisRound;
      target.roundState.radHitsThisRound += 1;
      const { total } = rollDiceArr(2);
      const modded = Math.min(12, Math.max(2, total + radArmorDm + extraPenalty));
      const row = RADIATION_HITS_TABLE.find(([min, max]) => modded >= min && modded <= max);
      const radName = row ? row[2] : "No damage — radiation absorbed by hull";
      events.push(`Radiation [${total}${radArmorDm ? radArmorDm : ""}${extraPenalty ? `+${extraPenalty}` : ""}=${modded}]: ${applySystemDamageByName(target, radName)}`);
    }

    return {
      penetration: pen.result,
      hitsApplied: totalHits,
      events
    };
  }

  function normalizeSpaceCombatState(raw) {
    const combatants = Array.isArray(raw?.combatants) ? raw.combatants.map(normalizeSpaceCombatant) : [];
    const activeShipId = combatants.some((c) => c.id === raw?.activeShipId)
      ? raw.activeShipId
      : (combatants[0]?.id || "");
    return {
      round: Math.max(1, Number(raw?.round || 1)),
      activeShipId,
      combatants,
      inboundMissiles: Array.isArray(raw?.inboundMissiles) ? raw.inboundMissiles : [],
      combatLog: Array.isArray(raw?.combatLog) ? raw.combatLog.slice(0, 120) : []
    };
  }

  function getSpaceCombat(campaignId = getActiveCampaign().id) {
    if (!journalState.spaceCombats || typeof journalState.spaceCombats !== "object") {
      journalState.spaceCombats = {};
    }
    if (!journalState.spaceCombats[campaignId]) {
      journalState.spaceCombats[campaignId] = normalizeSpaceCombatState({});
    } else {
      journalState.spaceCombats[campaignId] = normalizeSpaceCombatState(journalState.spaceCombats[campaignId]);
    }
    return journalState.spaceCombats[campaignId];
  }

  function saveSpaceCombat(campaignId, state) {
    if (!journalState.spaceCombats || typeof journalState.spaceCombats !== "object") {
      journalState.spaceCombats = {};
    }
    journalState.spaceCombats[campaignId] = normalizeSpaceCombatState(state);
    persistJournal();
    notifyChange("wayfarer:journal-changed");
    return journalState.spaceCombats[campaignId];
  }

  function resetSpaceCombat(campaignId = getActiveCampaign().id) {
    const fresh = normalizeSpaceCombatState({});
    saveSpaceCombat(campaignId, fresh);
    return fresh;
  }

  // Robot builder & storage
  function calculateRobotDesign(spec) {
    const chassis = ROBOT_CHASSIS.find((c) => c.id === spec.chassisId) || ROBOT_CHASSIS[4];
    const cpu = ROBOT_CPUS.find((c) => c.id === spec.cpuId) || ROBOT_CPUS[2];
    const type = ROBOT_TYPES.find((t) => t.id === spec.typeId) || ROBOT_TYPES[0];
    const errors = [];

    if (type.droneOnly && cpu.id !== "drone") {
      errors.push("Drone chassis frames may only mount operator-controlled Drone CPUs.");
    }
    if (!type.droneOnly && cpu.id === "drone") {
      errors.push("Select the Drone Frame type for an operator-controlled Drone CPU.");
    }

    const modsMap = spec.mods || {};
    let usedBp = 0;
    let modsCost = 0;
    let bonusArmor = 0;
    let bonusSensors = type.sensorBonus || 0;
    let speed = 5 * (type.speedMult || 1);
    let maxTl = Math.max(cpu.tl, type.tl);
    const activeModLabels = [];

    for (const mod of ROBOT_MODIFICATIONS) {
      const count = Math.max(0, Math.floor(Number(modsMap[mod.id] || 0)));
      if (!count) continue;
      if (count > mod.max) errors.push(`${mod.label} allows a maximum of ${mod.max}.`);
      if (mod.minMass && chassis.massKg < mod.minMass) errors.push(`${mod.label} requires at least ${mod.minMass} kg chassis.`);
      if (mod.maxMass && chassis.massKg > mod.maxMass) errors.push(`${mod.label} is limited to ${mod.maxMass} kg or less.`);
      if (mod.humanoidOnly && type.id !== "humanoid") errors.push(`${mod.label} is for Humanoid robots only.`);
      let unitBp = mod.bp;
      if (mod.id === "equipment" && type.id === "repair") unitBp = 0.5;
      usedBp += unitBp * count;
      modsCost += mod.cost * count;
      maxTl = Math.max(maxTl, mod.tl);
      if (mod.id === "armor") bonusArmor += count;
      if (mod.id === "subdermal") bonusArmor += 4 * count;
      if (mod.id === "sensors") bonusSensors += count;
      if (mod.id === "speed") speed = Math.min(20, speed + 5 * count);
      activeModLabels.push(count > 1 ? `${mod.label} ×${count}` : mod.label);
    }

    if (usedBp > chassis.buildPoints + 0.0001) {
      errors.push(`Modifications use ${usedBp} BP, exceeding chassis limit (${chassis.buildPoints} BP).`);
    }

    const totalArmor = Math.min(15, chassis.armor * (type.armorMult || 1) + bonusArmor);
    const baseAndCpuCost = (chassis.cost + cpu.cost) * (type.multiplier || 1);
    const totalCost = cpu.priceless ? null : Math.round(baseAndCpuCost + modsCost);

    return {
      chassis,
      cpu,
      type,
      errors,
      usedBp,
      maxBp: chassis.buildPoints,
      totalArmor,
      sensors: bonusSensors,
      speed,
      tl: maxTl,
      totalCost,
      activeModLabels
    };
  }

  function getRobots(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    return robots.filter((r) => (r.campaignId || DEFAULT_CAMPAIGN_ID) === campaignId && (includeHidden || !r.hiddenFromPlayers));
  }

  function saveRobot(robotData) {
    const campaignId = robotData.campaignId || getActiveCampaign().id;
    const calc = calculateRobotDesign(robotData);
    const record = {
      id: robotData.id || crypto.randomUUID(),
      campaignId,
      name: String(robotData.name || calc.type.label).trim(),
      chassisId: calc.chassis.id,
      cpuId: calc.cpu.id,
      typeId: calc.type.id,
      mods: robotData.mods || {},
      skills: Array.isArray(robotData.skills) ? robotData.skills : calc.cpu.noBaseSkills ? [] : calc.type.baseSkills.map((s) => `${s} 1`),
      staminaCurrent: Number.isFinite(Number(robotData.staminaCurrent)) ? Number(robotData.staminaCurrent) : calc.chassis.stamina,
      lifebloodCurrent: Number.isFinite(Number(robotData.lifebloodCurrent)) ? Number(robotData.lifebloodCurrent) : calc.chassis.lifeblood,
      hiddenFromPlayers: Boolean(robotData.hiddenFromPlayers),
      notes: String(robotData.notes || ""),
      updatedAt: new Date().toISOString()
    };
    const idx = robots.findIndex((r) => r.id === record.id);
    robots = idx < 0 ? [record, ...robots] : robots.map((r) => r.id === record.id ? record : r);
    persistRobots();
    notifyChange("wayfarer:robots-changed");
    return record;
  }

  function deleteRobot(id) {
    robots = robots.filter((r) => r.id !== id);
    persistRobots();
    notifyChange("wayfarer:robots-changed");
  }

  // Xenofauna Bestiary CRUD (wayfarer.xenofauna.v1)
  function normalizeXenofaunaRecord(raw) {
    return {
      id: raw?.id || crypto.randomUUID(),
      campaignId: raw?.campaignId || DEFAULT_CAMPAIGN_ID,
      worldId: String(raw?.worldId || ""),
      worldName: String(raw?.worldName || ""),
      name: String(raw?.name || "Unnamed Xenoform").trim() || "Unnamed Xenoform",
      terrainId: String(raw?.terrainId || "clear"),
      terrainLabel: String(raw?.terrainLabel || "Clear"),
      movementCode: String(raw?.movementCode || "W"),
      movementType: String(raw?.movementType || "Walking"),
      movementLetter: String(raw?.movementLetter || "W"),
      niche: String(raw?.niche || "Herbivore"),
      subtype: String(raw?.subtype || "Grazer"),
      subtypeRaw: String(raw?.subtypeRaw || raw?.subtype || "Grazer"),
      packDice: String(raw?.packDice || ""),
      surpriseDm: Number(raw?.surpriseDm || 0),
      sizeLabel: String(raw?.sizeLabel || "7"),
      weightKg: Math.max(1, Number(raw?.weightKg || 100)),
      staminaFormula: String(raw?.staminaFormula || "2D"),
      lifebloodFormula: String(raw?.lifebloodFormula || "5D"),
      staminaMax: Math.max(1, Number(raw?.staminaMax || 7)),
      lifebloodMax: Math.max(1, Number(raw?.lifebloodMax || 16)),
      damageModifier: String(raw?.damageModifier || "—"),
      weaponLabel: String(raw?.weaponLabel || "Claws"),
      weaponDamageBase: String(raw?.weaponDamageBase || "2D"),
      weaponDamageEffective: String(raw?.weaponDamageEffective || "2D"),
      attacksPerRound: Math.max(1, Number(raw?.attacksPerRound || 1)),
      weapons: Array.isArray(raw?.weapons) ? raw.weapons : [{ name: "Claws", damage: "2D", dm: 0 }],
      armor: Math.max(0, Number(raw?.armor || 0)),
      speedMeters: Math.max(0, Number(raw?.speedMeters ?? 20)),
      reactions: raw?.reactions && typeof raw.reactions === "object"
        ? { attack: String(raw.reactions.attack || "8+"), flee: String(raw.reactions.flee || "6-") }
        : { attack: "8+", flee: "6-" },
      traits: String(raw?.traits || ""),
      notes: String(raw?.notes || ""),
      hiddenFromPlayers: Boolean(raw?.hiddenFromPlayers),
      updatedAt: raw?.updatedAt || new Date().toISOString()
    };
  }

  function getXenofauna(campaignId = getActiveCampaign().id, includeHidden = !isPlayerView()) {
    return xenofauna
      .filter((x) => (x.campaignId || DEFAULT_CAMPAIGN_ID) === campaignId && (includeHidden || !x.hiddenFromPlayers))
      .map(normalizeXenofaunaRecord);
  }

  function saveXenofauna(creatureData) {
    const campaignId = creatureData?.campaignId || getActiveCampaign().id;
    const record = normalizeXenofaunaRecord({
      ...creatureData,
      campaignId,
      updatedAt: new Date().toISOString()
    });
    const idx = xenofauna.findIndex((x) => x.id === record.id);
    xenofauna = idx < 0 ? [record, ...xenofauna] : xenofauna.map((x) => (x.id === record.id ? record : x));
    persistXenofauna();
    notifyChange("wayfarer:xenofauna-changed");
    return record;
  }

  function deleteXenofauna(id) {
    xenofauna = xenofauna.filter((x) => x.id !== id);
    persistXenofauna();
    notifyChange("wayfarer:xenofauna-changed");
  }

  // Export & Collision-safe Import
  function buildCampaignPack(campaignId, allCharacters, allItems, allShips, options = {}) {
    const playerSafe = options.playerSafe ?? isPlayerView();
    const rawCampaign = campaigns.find((c) => c.id === campaignId) || getActiveCampaign();
    const campaign = playerSafe
      ? {
          ...rawCampaign,
          clocks: (rawCampaign.clocks || []).filter((cl) => !cl.hiddenFromPlayers)
        }
      : rawCampaign;

    const enc = getEncounter(campaign.id);
    const filteredEnc = playerSafe
      ? {
          ...enc,
          combatants: (enc.combatants || []).filter((u) => !u.hiddenFromPlayers),
          vehicles: (enc.vehicles || []).filter((v) => !v.hiddenFromPlayers)
        }
      : enc;

    const spaceCombat = getSpaceCombat(campaign.id);
    const filteredSpaceCombat = playerSafe
      ? { ...spaceCombat, combatants: (spaceCombat.combatants || []).filter((u) => !u.hiddenFromPlayers) }
      : spaceCombat;

    const sessions = getSessions(campaign.id, !playerSafe).map((s) => (
      playerSafe ? { ...s, gmNotes: "" } : s
    ));

    const campaignCharacters = (allCharacters || [])
      .filter((c) => (c.campaignId || DEFAULT_CAMPAIGN_ID) === campaign.id)
      .filter((c) => !playerSafe || !c.hiddenFromPlayers);
    const campaignShips = (allShips || [])
      .filter((s) => (s.campaignId || DEFAULT_CAMPAIGN_ID) === campaign.id)
      .filter((s) => !playerSafe || !s.hiddenFromPlayers);
    const exportedItems = (allItems || []).filter((i) => !playerSafe || !i.hiddenFromPlayers);
    const subsector = getSubsector(campaign.id, !playerSafe);
    const safeCampaign = playerSafe && campaign.activeWorldId && !subsector.worlds.some((w) => w.id === campaign.activeWorldId)
      ? { ...campaign, activeWorldId: "" }
      : campaign;

    return {
      format: "wayfarer-campaign-pack",
      version: 2,
      playerSafeExport: playerSafe,
      exportedAt: new Date().toISOString(),
      campaign: safeCampaign,
      journal: {
        sessions,
        beats: getBeats(campaign.id, !playerSafe),
        calendarEvents: getCalendarEvents(campaign.id, !playerSafe),
        encounter: filteredEnc,
        spaceCombat: filteredSpaceCombat
      },
      worlds: subsector,
      xenofauna: getXenofauna(campaign.id, !playerSafe),
      characters: campaignCharacters,
      ships: campaignShips,
      robots: getRobots(campaign.id, !playerSafe),
      rollFeed: getRollsForCampaign(campaign.id).slice(0, 100),
      items: exportedItems
    };
  }

  function importCampaignPack(payload) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid JSON file.");
    }

    // Support both v2 Campaign Pack and legacy v1 full export
    const sourceCampaign = payload.campaign && typeof payload.campaign.name === "string"
      ? payload.campaign
      : {
          id: crypto.randomUUID(),
          name: `Imported Campaign (${new Date().toLocaleDateString()})`,
          currentSystem: "Frontier",
          calendarYear: 1105,
          calendarMonth: 1,
          calendarDay: 1,
          inGameDate: formatCampaignDate(1105, 1, 1),
          skillPackage: "",
          summary: "Imported Wayfarer backup."
        };

    let targetCampaignId = sourceCampaign.id || crypto.randomUUID();
    if (campaigns.some((c) => c.id === targetCampaignId)) {
      targetCampaignId = crypto.randomUUID();
    }

    const idMap = new Map();
    const remapId = (oldId) => {
      if (!oldId) return crypto.randomUUID();
      if (!idMap.has(oldId)) idMap.set(oldId, crypto.randomUUID());
      return idMap.get(oldId);
    };

    const incomingCharacters = Array.isArray(payload.characters) ? payload.characters : [];
    const incomingShips = Array.isArray(payload.ships) ? payload.ships : [];
    const incomingRobots = Array.isArray(payload.robots) ? payload.robots : [];

    const mappedCharacters = incomingCharacters.map((c) => ({
      ...c,
      id: remapId(c.id),
      campaignId: targetCampaignId
    }));
    const mappedRobots = incomingRobots.map((r) => ({
      ...r,
      id: remapId(r.id),
      campaignId: targetCampaignId
    }));
    const mappedShips = incomingShips.map((s) => ({
      ...s,
      id: remapId(s.id),
      campaignId: targetCampaignId,
      characterId: s.characterId ? (idMap.get(s.characterId) || null) : null,
      crewAssignments: Array.isArray(s.crewAssignments)
        ? s.crewAssignments.map((a) => ({
            ...a,
            characterId: a.characterId ? (idMap.get(a.characterId) || a.characterId) : "",
            robotId: a.robotId ? (idMap.get(a.robotId) || a.robotId) : ""
          }))
        : []
    }));

    const incomingWorlds = Array.isArray(payload.worlds?.worlds) ? payload.worlds.worlds : [];
    const mappedWorlds = incomingWorlds.map((w) => ({
      ...normalizeWorldRecord(w),
      id: remapId(w.id)
    }));
    const incomingRoutes = Array.isArray(payload.worlds?.routes) ? payload.worlds.routes : [];
    const mappedRoutes = incomingRoutes.map((r) => ({
      ...r,
      id: crypto.randomUUID(),
      fromWorldId: idMap.get(r.fromWorldId) || r.fromWorldId,
      toWorldId: idMap.get(r.toWorldId) || r.toWorldId
    }));

    const newCampaign = addCampaign({
      ...sourceCampaign,
      id: targetCampaignId,
      activeShipId: sourceCampaign.activeShipId ? (idMap.get(sourceCampaign.activeShipId) || "") : "",
      activeWorldId: sourceCampaign.activeWorldId ? (idMap.get(sourceCampaign.activeWorldId) || "") : ""
    });

    if (payload.worlds) {
      saveSubsector(newCampaign.id, {
        subsectorName: payload.worlds.subsectorName || newCampaign.currentSystem || "Frontier Subsector",
        worlds: mappedWorlds,
        routes: mappedRoutes
      });
    }

    const sessions = Array.isArray(payload.journal?.sessions) ? payload.journal.sessions : [];
    const beats = Array.isArray(payload.journal?.beats) ? payload.journal.beats : [];
    const calendarEvents = Array.isArray(payload.journal?.calendarEvents) ? payload.journal.calendarEvents : [];
    sessions.forEach((s) => saveSessionEntry({ ...s, id: undefined, campaignId: newCampaign.id }));
    beats.forEach((b) => saveBeat({ ...b, id: undefined, campaignId: newCampaign.id }));
    calendarEvents.forEach((e) => saveCalendarEvent({ ...e, id: undefined, campaignId: newCampaign.id }));
    if (payload.journal?.encounter) {
      saveEncounter(newCampaign.id, payload.journal.encounter);
    }
    if (payload.journal?.spaceCombat) {
      saveSpaceCombat(newCampaign.id, payload.journal.spaceCombat);
    }

    mappedRobots.forEach((r) => saveRobot(r));

    const incomingXenofauna = Array.isArray(payload.xenofauna) ? payload.xenofauna : [];
    const mappedXenofauna = incomingXenofauna.map((x) => ({
      ...normalizeXenofaunaRecord(x),
      id: remapId(x.id),
      campaignId: newCampaign.id,
      worldId: x.worldId ? (idMap.get(x.worldId) || x.worldId) : ""
    }));
    mappedXenofauna.forEach((x) => saveXenofauna(x));

    const incomingRolls = Array.isArray(payload.rollFeed) ? payload.rollFeed : [];
    if (incomingRolls.length) {
      rollFeed = [
        ...incomingRolls.map((r) => ({ ...r, id: crypto.randomUUID(), campaignId: newCampaign.id })),
        ...rollFeed
      ].slice(0, 400);
      persistRolls();
    }

    return {
      campaign: newCampaign,
      characters: mappedCharacters,
      ships: mappedShips,
      items: Array.isArray(payload.items) ? payload.items : [],
      counts: {
        characters: mappedCharacters.length,
        ships: mappedShips.length,
        sessions: sessions.length,
        robots: mappedRobots.length,
        xenofauna: mappedXenofauna.length,
        events: calendarEvents.length,
        worlds: mappedWorlds.length
      }
    };
  }

  window.CampaignStore = {
    DEFAULT_CAMPAIGN_ID,
    CAMPAIGN_SKILL_PACKAGES,
    LIVING_EXPENSE_TIERS,
    XP_SKILL_COSTS,
    XP_LANGUAGE_COST,
    XP_TRAIT_COST,
    SHIP_ROLES,
    ROBOT_CHASSIS,
    ROBOT_CPUS,
    ROBOT_TYPES,
    ROBOT_MODIFICATIONS,
    SAMPLE_BOTS,
    SHIP_PENETRATION_MATRIX,
    SURFACE_HITS_TABLE,
    RADIATION_HITS_TABLE,
    INTERNAL_HITS_TABLE,
    CRITICAL_HITS_TABLE,

    getViewMode,
    isPlayerView,
    setViewMode,
    formatCampaignDate,
    getCampaigns: () => campaigns,
    getActiveCampaign,
    setActiveCampaign,
    addCampaign,
    updateCampaign,
    advanceCampaignCalendar,
    isItemHiddenForPlayers,
    toggleHiddenBuiltInItem,
    deleteCampaign,
    belongsToActiveCampaign,

    getCharacteristicDm,
    parseSkillMap,
    getCharacterCyberEffects,
    getEffectiveCharacteristics,
    getCharacterDerivedHealth,
    parsePersonalDamageSpec,
    parseWeaponAspects,
    getCharacterCombatLoadout,
    getRobotCombatLoadout,
    computeMonthlyShipEconomics,
    getXpSkillUpgradeCost,

    publishRoll,
    getRollsForCampaign,
    clearRollsForCampaign,

    getSessions,
    saveSessionEntry,
    deleteSessionEntry,
    appendRollToLatestJournal,
    appendMonthlySettlementToJournal,
    getBeats,
    saveBeat,
    deleteBeat,
    getCalendarEvents,
    saveCalendarEvent,
    deleteCalendarEvent,
    getEncounter,
    saveEncounter,
    getSpaceCombat,
    saveSpaceCombat,
    resetSpaceCombat,
    createCombatantFromShip,
    createCombatantFromCommon,
    createCustomCombatant,
    getSpaceCombatantStats,
    getPositionAttackMod,
    resolveSpacePenetration,
    applySystemDamageByName,
    applyDamageToCombatant,

    calculateRobotDesign,
    getRobots,
    saveRobot,
    deleteRobot,

    getXenofauna,
    saveXenofauna,
    deleteXenofauna,
    normalizeXenofaunaRecord,

    getSubsector,
    saveSubsector,
    getWorlds,
    getWorldById,
    getActiveWorld,
    setActiveWorld,
    saveWorld,
    deleteWorld,
    rebuildSubsectorRoutes,

    buildCampaignPack,
    importCampaignPack
  };
})();
