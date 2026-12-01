"use strict";

(() => {
  const PSIONIC_TALENTS = [
    { id: "Awareness", label: "Awareness", summary: "Control over the psion's own body (boosts, healing, senses)." },
    { id: "Clairvoyance", label: "Clairvoyance", summary: "Remote sensing, danger awareness, and distance perception." },
    { id: "Telekinesis", label: "Telekinesis", summary: "Moving matter, kinetic strikes, choking, and energy dissipation." },
    { id: "Telepathy", label: "Telepathy", summary: "Mind contact, mental shielding, suggestion, and psychic assault." },
    { id: "Teleportation", label: "Teleportation", summary: "Instant spatial displacement within a 1 km altitude limit." }
  ];

  const PSIONIC_POWERS = [
    // Awareness (8)
    { id: "psi-enhanced-char", talent: "Awareness", name: "Enhanced Characteristic", minPsi: 1, costMin: 1, variableCost: true, costText: "1+ (1/pt)", range: "Personal", duration: "10 min", isCombat: true, kind: "buff", description: "Transfer PSI points to STR, END, or DEX (1 PSI per point added) for 10 minutes. Updates characteristic DM and temporary Stamina/Lifeblood." },
    { id: "psi-suspended-animation", talent: "Awareness", name: "Suspended Animation", minPsi: 3, costMin: 3, variableCost: false, costText: "3", range: "Personal", duration: "7 days", isCombat: false, kind: "utility", description: "Meditate up to 7 days without food, water, or air; immune to vacuum for duration." },
    { id: "psi-magnify-senses", talent: "Awareness", name: "Magnify Senses", minPsi: 4, costMin: 4, variableCost: false, costText: "4", range: "Personal", duration: "10 min", isCombat: true, kind: "buff", description: "Sight: ignore range penalty past Effective; Hearing: DM+2 Surprise; Smell/Taste/Touch: superhuman detection." },
    { id: "psi-awakening", talent: "Awareness", name: "Awakening", minPsi: 5, costMin: 5, variableCost: false, costText: "5", range: "Personal", duration: "1 round", isCombat: true, kind: "heal", description: "Awaken an unconscious person or safely thaw someone cryogenically frozen without survival throws." },
    { id: "psi-alter-self", talent: "Awareness", name: "Alter Self", minPsi: 6, costMin: 6, variableCost: false, costText: "6", range: "Personal", duration: "8 hours", isCombat: false, kind: "utility", description: "Alter physical appearance and biometrics; studying a target 10 minutes mimics their biometrics." },
    { id: "psi-regeneration", talent: "Awareness", name: "Regeneration", minPsi: 9, costMin: 2, variableCost: true, costText: "Min 9; 2 PSI/LB", range: "Personal", duration: "1 round", isCombat: true, kind: "healSelf", description: "Heal own Lifeblood at 2 PSI points per Lifeblood restored (requires minimum PSI 9)." },
    { id: "psi-drain-health", talent: "Awareness", name: "Drain Health", minPsi: 10, costMin: 1, variableCost: true, costText: "Min 10; 1 PSI/LB", range: "Touch", duration: "Instant", isCombat: true, kind: "drain", description: "Drain 1 Lifeblood per PSI spent, healing self up to max Lifeblood. Unwilling targets require Melee Combat + PSI DM." },
    { id: "psi-empathic-healing", talent: "Awareness", name: "Empathic Healing", minPsi: 12, costMin: 2, variableCost: true, costText: "Min 12; 2 PSI/LB (+1D self dmg)", range: "Touch", duration: "Instant", isCombat: true, kind: "healOther", description: "Heal target 1 Lifeblood per 2 PSI spent; psion suffers 1D damage per use." },

    // Clairvoyance (4)
    { id: "psi-sense", talent: "Clairvoyance", name: "Sense", minPsi: 1, costMin: 1, variableCost: false, costText: "1", range: "50m", duration: "Instant", isCombat: false, kind: "utility", description: "Perceive basic goings-on, occupants, and general activity at a nearby location." },
    { id: "psi-clairvoyance", talent: "Clairvoyance", name: "Clairvoyance / Clairaudience", minPsi: 5, costMin: 5, variableCost: false, costText: "5", range: "500 km", duration: "Concentration", isCombat: false, kind: "utility", description: "See (Clairvoyance) or hear (Clairaudience) a specific location up to 500 km away." },
    { id: "psi-danger-sense", talent: "Clairvoyance", name: "Danger Sense", minPsi: 6, costMin: 6, variableCost: false, costText: "6", range: "30m radius", duration: "8 hours", isCombat: true, kind: "buff", description: "Warns of serious active threats to life within 30m for 8 hours; grants DM+2 to Surprise rolls." },
    { id: "psi-clairsentience", talent: "Clairvoyance", name: "Clairsentience", minPsi: 7, costMin: 7, variableCost: false, costText: "7", range: "500 km", duration: "Concentration", isCombat: false, kind: "utility", description: "Perceive a location up to 500 km away using all senses simultaneously." },

    // Telekinesis (7)
    { id: "psi-lift-1g", talent: "Telekinesis", name: "Lift 1 gram", minPsi: 1, costMin: 1, variableCost: false, costText: "1", range: "50m", duration: "1 min (10 rds)", isCombat: false, kind: "utility", description: "Move up to a 1g object subtly within 50m for 1 minute." },
    { id: "psi-lift-1kg", talent: "Telekinesis", name: "Lift 1 kg", minPsi: 2, costMin: 2, variableCost: false, costText: "2", range: "50m", duration: "1D rounds", isCombat: true, kind: "tkAttack", damage: "1D", description: "Lift up to 1 kg; hurling at a target inflicts 1D damage (throw PSI 8+ using full PSI characteristic)." },
    { id: "psi-lift-100kg", talent: "Telekinesis", name: "Lift 100 kg", minPsi: 5, costMin: 5, variableCost: false, costText: "5", range: "50m", duration: "1D rounds", isCombat: true, kind: "tkAttack", damage: "3D", description: "Lift up to 100 kg (or levitate a person 5m/rd for 1 min); hurling inflicts 3D damage on PSI 8+." },
    { id: "psi-choke", talent: "Telekinesis", name: "Choke", minPsi: 8, costMin: 8, variableCost: false, costText: "8", range: "10m", duration: "Up to PSI rds", isCombat: true, kind: "tkChoke", damage: "1D", description: "Suffocate humanoid at range for 1D damage/round up to PSI rounds (target resists with STR 10+)." },
    { id: "psi-dissipate-energy", talent: "Telekinesis", name: "Dissipate Energy", minPsi: 9, costMin: 9, variableCost: false, costText: "9", range: "Personal", duration: "Until spent", isCombat: true, kind: "shield", description: "Roll 5D; absorbs that many points of damage from any source until depleted." },
    { id: "psi-microkinesis", talent: "Telekinesis", name: "Microkinesis", minPsi: 10, costMin: 2, variableCost: true, costText: "Min 10; 2/1D dmg or 3/+1 DM", range: "Personal", duration: "Instant", isCombat: true, kind: "micro", description: "Inflict 1D organ damage per 2 PSI spent, or add DM+1 per 3 PSI to Medicine (not Diagnosis), Engineering, or Repair." },
    { id: "psi-zombie", talent: "Telekinesis", name: "Zombie", minPsi: 11, costMin: 11, variableCost: false, costText: "11", range: "500m", duration: "Concentration", isCombat: true, kind: "utility", description: "Puppet an intact corpse within 500m to perform melee attacks using the psion's action." },

    // Telepathy (11)
    { id: "psi-life-detection", talent: "Telepathy", name: "Life Detection", minPsi: 1, costMin: 1, variableCost: false, costText: "1", range: "20m", duration: "Instant", isCombat: false, isTelepathic: true, kind: "utility", description: "Detect nearby minds, general type (human, alien, animal), and general location." },
    { id: "psi-telempathy", talent: "Telepathy", name: "Telempathy", minPsi: 2, costMin: 2, variableCost: false, costText: "2", range: "20m", duration: "Scene", isCombat: false, isTelepathic: true, kind: "utility", description: "Sense/project basic emotions and subtly influence sentient creatures or animals." },
    { id: "psi-read-thoughts", talent: "Telepathy", name: "Read Surface Thoughts", minPsi: 3, costMin: 3, variableCost: false, costText: "3", range: "20m", duration: "Instant", isCombat: false, isTelepathic: true, kind: "utility", description: "Read active surface thoughts; blocked by Telepathic Shield." },
    { id: "psi-invisibility", talent: "Telepathy", name: "Invisibility", minPsi: 4, costMin: 4, variableCost: false, costText: "4", range: "10m", duration: "Concentration", isCombat: true, isTelepathic: true, kind: "buff", description: "Living creatures (not machines) within 10m ignore the telepath until the telepath attacks." },
    { id: "psi-communicate", talent: "Telepathy", name: "Communicate", minPsi: 5, costMin: 5, variableCost: false, costText: "5", range: "5 km", duration: "Conversation", isCombat: false, isTelepathic: true, kind: "utility", description: "Two-way telepathic dialogue with one person up to 5 km away, bypassing language barriers." },
    { id: "psi-emotion", talent: "Telepathy", name: "Emotion", minPsi: 6, costMin: 6, variableCost: false, costText: "6", range: "50m", duration: "1D rounds", isCombat: true, isTelepathic: true, kind: "attack", description: "Force one target to feel an intense emotion (such as fear) for 1D combat rounds." },
    { id: "psi-suggestion", talent: "Telepathy", name: "Suggestion", minPsi: 7, costMin: 7, variableCost: false, costText: "7", range: "5 km", duration: "Task", isCombat: false, isTelepathic: true, kind: "attack", description: "Implant a hypnotic suggestion (won't self-harm; INT 6+ resists harming friends)." },
    { id: "psi-memory-block", talent: "Telepathy", name: "Memory Block", minPsi: 8, costMin: 8, variableCost: false, costText: "8", range: "Personal", duration: "Up to 12h erased", isCombat: false, isTelepathic: true, kind: "utility", description: "Erase up to 12 hours of recent memory (circumvented by Probe)." },
    { id: "psi-probe", talent: "Telepathy", name: "Probe", minPsi: 9, costMin: 9, variableCost: false, costText: "9", range: "1m", duration: "Deep scan", isCombat: false, isTelepathic: true, kind: "utility", description: "Deep-read long-term memories on one specific topic." },
    { id: "psi-assault", talent: "Telepathy", name: "Assault", minPsi: 10, costMin: 10, variableCost: false, costText: "10", range: "250m", duration: "Instant", isCombat: true, isTelepathic: true, kind: "psiAssault", damage: "4D", description: "Telepathic assault causing 4D damage to PSI -> Stamina -> Lifeblood (zeroing all three kills target)." },
    { id: "psi-domination", talent: "Telepathy", name: "Domination", minPsi: 12, costMin: 12, variableCost: false, costText: "12", range: "5 km", duration: "2D rounds", isCombat: true, isTelepathic: true, kind: "attack", description: "Mind-control target for 2D rounds (INT 8+ to resist orders that harm themselves)." },

    // Teleportation (3)
    { id: "psi-blink", talent: "Teleportation", name: "Blink", minPsi: 1, costMin: 1, variableCost: false, costText: "1", range: "5m", duration: "Instant", isCombat: true, kind: "movement", description: "Instant 5m teleport carrying up to a Light encumbrance load (1 combat action)." },
    { id: "psi-teleport-self", talent: "Teleportation", name: "Teleport Self", minPsi: 7, costMin: 7, variableCost: false, costText: "7", range: "5000 km", duration: "Instant", isCombat: true, kind: "movement", description: "Teleport up to 5000 km with Light encumbrance (1 km vertical altitude limit)." },
    { id: "psi-heavy-teleport", talent: "Teleportation", name: "Heavy Teleport", minPsi: 11, costMin: 11, variableCost: false, costText: "11", range: "500 km", duration: "Instant", isCombat: true, kind: "movement", description: "Teleport up to 500 km carrying Heavy encumbrance or another living person." }
  ];

  // Vehicle Combat tables (Rules/Personal and Vehicle Combat.md & Rules/Vehicles.md)
  const VEHICLE_PENETRATION_MATRIX = {
    small: { Unarmored: "Surface", Light: "None", Heavy: "None" },
    heavy: { Unarmored: "Critical", Light: "Internal", Heavy: "Surface" },
    gunnery: { Unarmored: "Destroyed", Light: "Critical", Heavy: "Internal" }
  };

  const VEHICLE_ARMOR_LEVELS = ["Unarmored", "Light", "Heavy"];

  const VEHICLE_SURFACE_TABLE = [
    [2, 5, "Bounce Off", "The attack bounces off the vehicle's skin or armor. No damage."],
    [6, 7, "Device", "One secondary external device (external cargo, headlight, or antenna) is destroyed."],
    [8, 9, "Locomotion", "1st hit: halve vehicle speed. 2nd hit: disabled/immobile (Aircraft/Grav throw Skill/DEX 8+ or crash)."],
    [10, 10, "Breach", "Pressurized seal breached (1D patches or Repair/INT 6+ in 1D min). Watercraft leak (-1/4 speed, -1 Agi; 4 breaches sink small craft)."],
    [11, 11, "Weapon", "Random vehicle weapon disabled (Repair/INT 8+ or Gunnery/INT 10+). Subsequent hit damages beyond field repair."],
    [12, 12, "Internal Damage", "Penetrating strike! Roll on the Internal Damage Table."]
  ];

  const VEHICLE_INTERNAL_TABLE = [
    [2, 4, "Breach", "Same effects as a Surface Breach (seal breach or leaking watercraft)."],
    [5, 5, "Cargo", "1 ton of randomly determined cargo is destroyed (if no cargo remains, treat as Occupants)."],
    [6, 6, "Occupants", "1D hits injure random occupants for 3D damage each (personal armor subtracts). Pilot hit/KO risks crash."],
    [7, 7, "Weapon", "One vehicle weapon disabled (Repair/INT 8+ or Gunnery/INT 10+)."],
    [8, 9, "Locomotion", "1st hit: halve speed. 2nd hit: immobilized (Aircraft/Grav throw Skill/DEX 8+ or crash)."],
    [10, 10, "Electronics", "Electronic systems destroyed (Aircraft/Grav suffer DM-2 to all vehicle throws)."],
    [11, 11, "Power Plant", "1st hit: halve speed & cannot fire energy weapons while moving. 2nd hit: immobilized, no electronics/energy weapons; crash risk."],
    [12, 12, "Critical", "Massive internal damage! Roll on the Critical Damage Table."]
  ];

  const VEHICLE_CRITICAL_TABLE = [
    [2, 6, "Knocked Out", "Inoperable until workshop repair. Occupants END 6+ or 3D dmg; low aircraft crash 3D / high aircraft 6D; watercraft sink in 1D rds."],
    [7, 9, "Crew Hit", "All crew and passengers suffer 4D damage each (subtract personal armor)."],
    [10, 12, "Destroyed", "Vehicle destroyed with loss of all hands (ground vehicles: DEX 8+ bail out for 3D dmg instead of 5D)."]
  ];

  const VEHICLE_COLLISION_MATRIX = {
    Unarmored: { Unarmored: "Surface", Light: "None", Heavy: "None" },
    Light: { Unarmored: "Internal", Light: "Internal", Heavy: "Surface" },
    Heavy: { Unarmored: "Critical", Light: "Critical", Heavy: "Internal" },
    "Heavy+Ram": { Unarmored: "Destroyed", Light: "Destroyed", Heavy: "Critical" }
  };

  // Environmental Hazards tables (Rules/Environmental Hazards.md)
  const SAMPLE_PATHOGENS = [
    { id: "pneumonia", name: "Pneumonia", virulence: 6, damage: "2D", stunOnly: false, interval: "1D weeks", type: "Disease" },
    { id: "anthrax", name: "Anthrax", virulence: 9, damage: "2D", stunOnly: false, interval: "1D days", type: "Disease" },
    { id: "bioweapon", name: "Biological Weapon", virulence: 12, damage: "6D", stunOnly: false, interval: "1D hours", type: "Disease" },
    { id: "arsenic", name: "Arsenic", virulence: 8, damage: "4D", stunOnly: false, interval: "Instant (Once)", type: "Poison" },
    { id: "tranq-gas", name: "Tranq Gas", virulence: 10, damage: "3D", stunOnly: true, interval: "Instant (Stun)", type: "Poison" }
  ];

  const EXTREME_TEMP_LEVELS = [
    { id: "deep-space", label: "-100°C or less (Deep Space / Cryo)", damage: "1D", unit: "round", cold: true, heatC: -120 },
    { id: "mars", label: "-50°C (Mars / Extreme Cold)", damage: "2D", unit: "hour", cold: true, heatC: -50 },
    { id: "arctic", label: "-25°C (Arctic Cold)", damage: "1D", unit: "hour", cold: true, heatC: -25 },
    { id: "terra", label: "-10°C to 40°C (Temperate)", damage: "0", unit: "none", cold: false, heatC: 20 },
    { id: "desert", label: "50°C (Searing Desert)", damage: "1D", unit: "hour", cold: false, heatC: 50 },
    { id: "boiling", label: "100°C (Boiling Point)", damage: "2D", unit: "hour", cold: false, heatC: 100 },
    { id: "mercury", label: "200°C or more (Furnace / Mercury)", damage: "1D", unit: "round", cold: false, heatC: 220 }
  ];

  const RADIATION_SOURCES = [
    { id: "const-low", label: "Constant Low — Cosmic radiation (1D/hour)", dice: "1D", mult: 1, mode: "Extended" },
    { id: "const-mod", label: "Constant Moderate — Nuclear fallout (1D×10/hour)", dice: "1D", mult: 10, mode: "Extended" },
    { id: "const-sev", label: "Constant Severe — Solar flare (1D×100/hour)", dice: "1D", mult: 100, mode: "Extended" },
    { id: "acute-low", label: "Acute Low — Far nuclear blast (3D rads)", dice: "3D", mult: 1, mode: "Instant" },
    { id: "acute-mod", label: "Acute Moderate — Particle Weapon (1D×10 rads)", dice: "1D", mult: 10, mode: "Instant" },
    { id: "acute-sev", label: "Acute Severe — Near nuclear blast (1D×100 rads)", dice: "1D", mult: 100, mode: "Instant" },
    { id: "vacuum-rd", label: "Unprotected Vacuum — Space exposure (3D×10 rads/round)", dice: "3D", mult: 10, mode: "Instant" }
  ];

  const RADIATION_SICKNESS_TABLE = [
    { id: "mild", label: "Mild", min: 0, max: 99, target: null, damage: "0", interval: "None" },
    { id: "low", label: "Low", min: 100, max: 199, target: 5, damage: "1D", interval: "1D weeks" },
    { id: "moderate", label: "Moderate", min: 200, max: 599, target: 6, damage: "1D", interval: "2D days" },
    { id: "high", label: "High", min: 600, max: 999, target: 7, damage: "2D", interval: "1D days" },
    { id: "severe", label: "Severe", min: 1000, max: 9999, target: 8, damage: "3D", interval: "1D hours" },
    { id: "extreme", label: "Extreme", min: 10000, max: Infinity, target: 12, damage: "6D", interval: "1 hour" }
  ];

  // Cheating Death! Tables (Rules/Appendices.md Appendix C)
  const CHEATING_DEATH_SIDE_EFFECTS = {
    cybernetic_mismatch: {
      id: "cybernetic_mismatch",
      label: "Cybernetic Mismatch",
      summary: "DM-2 to all throws, half movement rate (5m/action); monthly END 8+ or die from rejection.",
      traitName: "Cybernetic Mismatch (DM-2, Half Move)"
    },
    memory_loss_full: {
      id: "memory_loss_full",
      label: "Full Memory Loss",
      summary: "Complete amnesia: halve EDU (min 1); for each skill throw INT 6+ or lose 1 level.",
      traitName: "Full Amnesia (Post-Revival)"
    },
    memory_loss_partial: {
      id: "memory_loss_partial",
      label: "Partial Memory Loss",
      summary: "Lose 1D3 EDU (min 1) and randomly reduce one level-1+ skill to level-0.",
      traitName: "Partial Amnesia (Post-Revival)"
    },
    personality_change: {
      id: "personality_change",
      label: "Personality Change",
      summary: "Memories remain, but personality changes profoundly.",
      traitName: "Altered Personality (Post-Revival)"
    },
    physical_char_loss: {
      id: "physical_char_loss",
      label: "Physical Characteristic Loss",
      summary: "Roll 1D (1-2 STR, 3-4 DEX, 5-6 END) and permanently lose 1D3 points (min 1).",
      traitName: null
    },
    physical_char_change: {
      id: "physical_char_change",
      label: "Physical Characteristic Change",
      summary: "Re-roll 2D three times and assign new physical STR, DEX, and END.",
      traitName: null
    },
    recurring_nightmares: {
      id: "recurring_nightmares",
      label: "Recurring Nightmares",
      summary: "Severe nightmares prevent healthy sleep, causing constant Fatigue (DM-2).",
      traitName: "Recurring Nightmares (Insomnia)"
    },
    sickly: {
      id: "sickly",
      label: "Sickly",
      summary: "Halve Stamina (min 1) and suffer DM-2 to resist disease, poison, or radiation.",
      traitName: "Sickly (Half Stamina, DM-2 vs Bio Hazards)"
    },
    shaking: {
      id: "shaking",
      label: "Shaking",
      summary: "Neural/servo tremors inflict DM-1 to all skill & characteristic throws requiring steady hands.",
      traitName: "Shaking (DM-1 Steady Hands)"
    },
    appearance_radical: {
      id: "appearance_radical",
      label: "Appearance Change, Radical",
      summary: "Completely new appearance & biometrics; unrecognizable without genetic testing.",
      traitName: "New Biometric Identity"
    },
    appearance_partial: {
      id: "appearance_partial",
      label: "Appearance Change, Partial",
      summary: "Altered features; acquaintances recognize on INT 6+.",
      traitName: "Altered Appearance"
    },
    disfigurement: {
      id: "disfigurement",
      label: "Disfigurement",
      summary: "DM-2 diplomacy/persuasion, DM+2 intimidation; repairable at TL13+ hospital for Cr10,000.",
      traitName: "Disfigurement (DM-2 Diplomacy, DM+2 Intimidate)"
    },
    malignant_illness: {
      id: "malignant_illness",
      label: "Malignant Illness",
      summary: "Halve all physical Characteristics; monthly END 8+ or permanent death.",
      traitName: "Malignant Illness (Terminal Monthly END 8+)"
    },
    progressive_dementia: {
      id: "progressive_dementia",
      label: "Progressive Dementia",
      summary: "Monthly lose 1D3 INT and 1D3 EDU; death when either drops to 0 or below.",
      traitName: "Progressive Dementia"
    },
    murderous_rage: {
      id: "murderous_rage",
      label: "Violent / Murderous Rage",
      summary: "Arises violently & irreparably insane from faulty neural wiring (or periodic INT/END 8+ check).",
      traitName: "Cybernetic Rage"
    }
  };

  function rollD6(count = 1) {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function rollD3() {
    return Math.ceil((Math.floor(Math.random() * 6) + 1) / 2);
  }

  function getCharacteristicDm(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return 0;
    if (n <= 2) return -2;
    if (n <= 5) return -1;
    return Math.floor((n - 6) / 3);
  }

  function parseDiceExpr(expr) {
    const m = String(expr || "").trim().match(/^(\d+)D([+-]\d+)?$/i);
    if (!m) return { count: 1, mod: 0 };
    return { count: Math.max(1, Math.min(24, Number(m[1]))), mod: m[2] ? Number(m[2]) : 0 };
  }

  function rollDiceExpr(expr) {
    const spec = parseDiceExpr(expr);
    const r = rollD6(spec.count);
    return { ...r, mod: spec.mod, total: Math.max(0, r.total + spec.mod) };
  }

  // ---------------------------------------------------------------------------
  // PSIONICS HELPERS
  // ---------------------------------------------------------------------------
  function normalizeCharacterPsionics(character) {
    const raw = character?.psionics || {};
    const hasLatent = (character?.traits || []).includes("Latent Psion");
    const maxPsi = Math.max(0, Number(raw.psi ?? (hasLatent ? 1 : 0)));
    const currPsi = Math.min(maxPsi + 4, Math.max(0, Number(raw.psiCurrent ?? maxPsi)));
    const talents = Array.isArray(raw.talents) && raw.talents.length
      ? [...new Set(raw.talents.filter((t) => PSIONIC_TALENTS.some((pt) => pt.id === t)))]
      : PSIONIC_TALENTS.map((pt) => pt.id).filter((id) => new RegExp(`\\b${id}\\b`, "i").test(String(raw.talent || "")));
    return {
      trained: Boolean(raw.trained || maxPsi > 0 || talents.length > 0),
      psi: maxPsi,
      psiCurrent: currPsi,
      talents,
      talent: String(raw.talent || (talents.join(", ") || "")),
      notes: String(raw.notes || ""),
      dissipateShield: Math.max(0, Number(raw.dissipateShield || 0)),
      inhibitedUntil: raw.inhibitedUntil || false
    };
  }

  function getPsionicEquipState(character, resolveItemFn) {
    const inv = Array.isArray(character?.inventory) ? character.inventory : [];
    let wearingShieldHelmet = false;
    let hasCyberShield = false;
    let hasInhibitorItem = false;
    let hasBoosterItem = false;

    inv.forEach((entry) => {
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      const nm = String(item?.name || entry.name || "").toLocaleLowerCase();
      const cat = String(item?.category || entry.category || "");
      if (nm.includes("psionic shield helmet") && entry.worn) wearingShieldHelmet = true;
      if (cat === "Cybernetics" && nm.includes("psionic shield") && !nm.includes("helmet")) hasCyberShield = true;
      if (nm.includes("psionic inhibitor")) hasInhibitorItem = true;
      if (nm.includes("psionic booster")) hasBoosterItem = true;
    });

    const inhibited = Boolean(character?.playState?.psionicInhibited);
    return {
      wearingShieldHelmet,
      hasCyberShield,
      telepathyBlocked: wearingShieldHelmet || hasCyberShield,
      psionicsBlockedByShield: wearingShieldHelmet || hasCyberShield,
      hasInhibitorItem,
      hasBoosterItem,
      inhibited
    };
  }

  function rollAdditionalTalentCheck(psiMax, existingTalentsCount) {
    const dm = -Math.max(0, Number(existingTalentsCount || 0));
    const psiDm = getCharacteristicDm(psiMax);
    const { dice, total: raw } = rollD6(2);
    const mod = psiDm + dm;
    const total = raw + mod;
    const success = raw === 12 || (raw !== 2 && total >= 8);
    return { dice, raw, psiDm, talentPenalty: dm, mod, total, target: 8, success };
  }

  function activatePsionicPower(character, powerId, options = {}) {
    const power = PSIONIC_POWERS.find((p) => p.id === powerId);
    if (!power) throw new Error("Unknown psionic power.");
    const psiState = normalizeCharacterPsionics(character);
    const equip = getPsionicEquipState(character, options.resolveItemFn);
    const Store = window.CampaignStore;
    const d = Store ? Store.getCharacterDerivedHealth(character, options.resolveItemFn) : {
      stamina: Number(character?.playState?.staminaCurrent ?? 7),
      maxStamina: 7,
      lifeblood: Number(character?.playState?.lifebloodCurrent ?? 14),
      maxLifeblood: 14,
      effective: character?.attributes || {}
    };

    if (equip.psionicsBlockedByShield) {
      return {
        ok: false,
        blocked: true,
        reason: `${character.name} cannot use psionics while protected by a Psionic Shield.`,
        psiSpent: 0
      };
    }
    if (psiState.psiCurrent <= 0) {
      return {
        ok: false,
        blocked: true,
        reason: `${character.name} has 0 PSI remaining (8h rest required).`,
        psiSpent: 0
      };
    }
    if (psiState.psi < power.minPsi) {
      return {
        ok: false,
        blocked: true,
        reason: `${power.name} requires minimum PSI ${power.minPsi} (${character.name} has max PSI ${psiState.psi}).`,
        psiSpent: 0
      };
    }

    // Psionic Inhibitor check (PSI 9+)
    let inhibitorCheck = null;
    if (equip.inhibited) {
      const psiDm = getCharacteristicDm(psiState.psiCurrent);
      const { dice, total: raw } = rollD6(2);
      const total = raw + psiDm;
      const success = raw === 12 || (raw !== 2 && total >= 9);
      inhibitorCheck = { dice, raw, mod: psiDm, total, target: 9, success };
      if (!success) {
        return {
          ok: false,
          blocked: true,
          inhibitorCheck,
          reason: `Psionic Inhibitor blocked ${power.name} (rolled ${total} vs PSI 9+).`,
          psiSpent: 0
        };
      }
    }

    const variablePoints = Math.max(1, Number(options.pointsSpent || power.costMin || power.minPsi || 1));
    let baseCost = power.variableCost ? variablePoints : (power.costMin || power.minPsi);
    if (power.isTelepathic && options.alienTarget) {
      baseCost *= 2;
    }

    // Opposed Telepathic Shield check (Rules/Psionics.md)
    let shieldCheck = null;
    if (power.isTelepathic && options.shieldedTarget) {
      const targetEquip = options.targetCharacter ? getPsionicEquipState(options.targetCharacter, options.resolveItemFn) : null;
      if (targetEquip?.telepathyBlocked) {
        return {
          ok: false,
          blocked: true,
          reason: `Target is wearing/implanted with a Psionic Shield — telepathic intrusion completely blocked.`,
          psiSpent: 0
        };
      }
      const defPsi = Number(options.defenderPsiCurrent ?? 0);
      const atkDm = getCharacteristicDm(psiState.psiCurrent);
      const defDm = getCharacteristicDm(defPsi);
      const atkRoll = rollD6(2);
      const defRoll = rollD6(2);
      const atkTotal = atkRoll.total + atkDm;
      const defTotal = defRoll.total + defDm;
      const attackerWins = atkTotal > defTotal; // Defender wins on tie
      shieldCheck = { atkRoll, atkDm, atkTotal, defRoll, defDm, defTotal, attackerWins };
      if (!attackerWins) {
        const nextPsi = Math.max(0, psiState.psiCurrent - 1);
        return {
          ok: false,
          blocked: true,
          inhibitorCheck,
          shieldCheck,
          psiSpent: 1,
          nextPsi,
          nextStamina: d.stamina,
          nextLifeblood: d.lifeblood,
          overdraft: 0,
          reason: `Failed to pierce Telepathic Shield (${atkTotal} vs ${defTotal}; spent 1 PSI).`
        };
      }
    }

    // Overdraft / Burn calculation
    const rawRemaining = psiState.psiCurrent - baseCost;
    const overdraft = rawRemaining < 0 ? Math.abs(rawRemaining) : 0;
    const nextPsi = Math.max(0, rawRemaining);
    const staLoss = Math.min(d.stamina, overdraft);
    const lbLoss = Math.max(0, overdraft - staLoss);
    const nextStamina = Math.max(0, d.stamina - staLoss);
    const nextLifeblood = Math.max(0, d.lifeblood - lbLoss);

    let extraNotes = [];
    if (overdraft > 0) {
      extraNotes.push(`Burn/Overdraft ${overdraft} -> -${staLoss} STA${lbLoss ? `, -${lbLoss} LB` : ""}`);
    }
    if (shieldCheck?.attackerWins) {
      extraNotes.push(`Pierced Telepathic Shield (${shieldCheck.atkTotal} vs ${shieldCheck.defTotal}; defender loses 1 PSI)`);
    }

    let finalNextLifeblood = nextLifeblood;
    let finalNextStamina = nextStamina;
    let healGain = 0;
    let attackRoll = null;
    let damageRoll = null;
    let dissipatePoints = 0;

    if (power.id === "psi-regeneration") {
      healGain = Math.floor(baseCost / 2);
      finalNextLifeblood = Math.min(d.maxLifeblood, finalNextLifeblood + healGain);
      extraNotes.push(`Regenerated +${healGain} Lifeblood (active start of next round)`);
    } else if (power.id === "psi-empathic-healing") {
      healGain = Math.floor(baseCost / 2);
      const selfDmg = rollD6(1);
      const sSta = Math.min(finalNextStamina, selfDmg.total);
      const sLb = Math.max(0, selfDmg.total - sSta);
      finalNextStamina = Math.max(0, finalNextStamina - sSta);
      finalNextLifeblood = Math.max(0, finalNextLifeblood - sLb);
      extraNotes.push(`Healed target +${healGain} LB · Empathic recoil ${selfDmg.total} dmg (${selfDmg.dice[0]}) to self`);
    } else if (power.id === "psi-drain-health") {
      healGain = baseCost;
      finalNextLifeblood = Math.min(d.maxLifeblood, finalNextLifeblood + healGain);
      extraNotes.push(`Drained ${baseCost} LB from target (+${healGain} LB to self)`);
    } else if (power.id === "psi-dissipate-energy") {
      const r = rollD6(5);
      dissipatePoints = r.total;
      extraNotes.push(`Dissipate Energy barrier absorbs ${dissipatePoints} damage [${r.dice.join("+")}]`);
    } else if (power.id === "psi-lift-1kg" || power.id === "psi-lift-100kg") {
      const r = rollD6(2);
      const fullDm = getCharacteristicDm(psiState.psi);
      const total = r.total + fullDm;
      const hit = r.raw === 12 || (r.total !== 2 && total >= 8);
      const dmg = power.id === "psi-lift-1kg" ? rollD6(1) : rollD6(3);
      attackRoll = { dice: r.dice, mod: fullDm, total, target: 8, hit };
      damageRoll = hit ? { ...dmg, total: dmg.total + Math.max(0, total - 8) } : null;
      extraNotes.push(hit
        ? `TK Hurl HIT (${total} vs 8+) for ${damageRoll.total} dmg`
        : `TK Hurl missed (${total} vs 8+)`);
    } else if (power.id === "psi-choke") {
      const dmg = rollD6(1);
      damageRoll = dmg;
      extraNotes.push(`Choke deals ${dmg.total} dmg (1D/rd up to ${psiState.psi} rds; target resists STR 10+)`);
    } else if (power.id === "psi-assault") {
      const dmg = rollD6(4);
      damageRoll = dmg;
      extraNotes.push(`Telepathic Assault deals ${dmg.total} dmg [${dmg.dice.join("+")}] (PSI -> STA -> LB)`);
    }

    return {
      ok: true,
      power,
      psiSpent: baseCost,
      overdraft,
      nextPsi,
      nextStamina: finalNextStamina,
      nextLifeblood: finalNextLifeblood,
      defenderLostPsi: shieldCheck?.attackerWins ? 1 : 0,
      healGain,
      dissipatePoints,
      attackRoll,
      damageRoll,
      inhibitorCheck,
      shieldCheck,
      notes: extraNotes
    };
  }

  // ---------------------------------------------------------------------------
  // VEHICLE COMBAT HELPERS
  // ---------------------------------------------------------------------------
  function convertCeArmorRating(avgRating, hullOrStructMax = 0) {
    const rating = Number(avgRating || 0);
    const hull = Number(hullOrStructMax || 0);
    if (rating >= 25 || hull >= 40) return "Heavy";
    if (rating >= 7) return "Light";
    return "Unarmored";
  }

  function lookupRangeTable(table, rollTotal) {
    const row = table.find((r) => rollTotal >= r[0] && rollTotal <= r[1]) || table[table.length - 1];
    return { roll: rollTotal, result: row[2], description: row[3] };
  }

  function rollVehiclePosition(skillLevel, attrDm, vehicleAgility, extraDm = 0) {
    const { dice, total: die } = rollD6(1);
    const total = die + Number(skillLevel || 0) + Number(attrDm || 0) + Number(vehicleAgility || 0) + Number(extraDm || 0);
    return { die: dice[0], total, skillLevel: Number(skillLevel || 0), attrDm: Number(attrDm || 0), vehicleAgility: Number(vehicleAgility || 0), extraDm: Number(extraDm || 0) };
  }

  function getChasePositionDm(positionDiff, fromInferiorTurret = false) {
    if (positionDiff < 0) {
      return fromInferiorTurret ? { allowed: true, dm: -3, note: "Inferior Position turret (DM-3)" } : { allowed: false, dm: -99, note: "Inferior Position (non-turret cannot fire)" };
    }
    if (positionDiff === 0) return { allowed: true, dm: -2, note: "Same Position (DM-2)" };
    if (positionDiff <= 2) return { allowed: true, dm: -1, note: "1–2 Positions higher (DM-1)" };
    if (positionDiff <= 4) return { allowed: true, dm: 0, note: "3–4 Positions higher (DM 0)" };
    return { allowed: true, dm: 1, note: "5+ Positions higher (DM+1)" };
  }

  function rollActiveCountermeasures() {
    const { dice, total } = rollD6(2);
    return { dice, total, intercepted: total >= 7 };
  }

  function shiftArmorLeft(armorClass) {
    if (armorClass === "Heavy") return "Light";
    if (armorClass === "Light") return "Unarmored";
    return "Unarmored";
  }

  function resolveVehicleHit(weaponScale, targetArmor, effect = 0, avHits = 1) {
    const scaleKey = weaponScale === "gunnery" ? "gunnery" : weaponScale === "heavy" ? "heavy" : "small";
    const normArmor = VEHICLE_ARMOR_LEVELS.includes(targetArmor) ? targetArmor : "Unarmored";
    const effectiveArmor = Number(effect) >= 6 ? shiftArmorLeft(normArmor) : normArmor;
    const penetration = VEHICLE_PENETRATION_MATRIX[scaleKey][effectiveArmor];
    const hitsToRoll = penetration === "Critical" || penetration === "Destroyed" || penetration === "None"
      ? 1
      : Math.max(1, Number(avHits || 1));

    const results = [];
    if (penetration === "None") {
      results.push({ stage: "None", roll: null, result: "No Penetration", description: "Attack fails to penetrate armor." });
    } else if (penetration === "Destroyed") {
      results.push({ stage: "Destroyed", roll: null, result: "Destroyed", description: "Automatic catastrophic destruction!" });
    } else if (penetration === "Critical") {
      const r = rollD6(2);
      results.push({ stage: "Critical", dice: r.dice, ...lookupRangeTable(VEHICLE_CRITICAL_TABLE, r.total) });
    } else {
      for (let i = 0; i < hitsToRoll; i += 1) {
        if (penetration === "Surface") {
          const r = rollD6(2);
          const surf = lookupRangeTable(VEHICLE_SURFACE_TABLE, r.total);
          if (surf.result === "Internal Damage") {
            const ir = rollD6(2);
            const intern = lookupRangeTable(VEHICLE_INTERNAL_TABLE, ir.total);
            if (intern.result === "Critical") {
              const cr = rollD6(2);
              results.push({ stage: "Surface -> Internal -> Critical", dice: cr.dice, ...lookupRangeTable(VEHICLE_CRITICAL_TABLE, cr.total) });
            } else {
              results.push({ stage: "Surface -> Internal", dice: ir.dice, ...intern });
            }
          } else {
            results.push({ stage: "Surface", dice: r.dice, ...surf });
          }
        } else if (penetration === "Internal") {
          const ir = rollD6(2);
          const intern = lookupRangeTable(VEHICLE_INTERNAL_TABLE, ir.total);
          if (intern.result === "Critical") {
            const cr = rollD6(2);
            results.push({ stage: "Internal -> Critical", dice: cr.dice, ...lookupRangeTable(VEHICLE_CRITICAL_TABLE, cr.total) });
          } else {
            results.push({ stage: "Internal", dice: ir.dice, ...intern });
          }
        }
      }
    }

    return {
      weaponScale: scaleKey,
      targetArmor: normArmor,
      effectiveArmor,
      shiftedByEffect: Number(effect) >= 6 && effectiveArmor !== normArmor,
      penetration,
      results
    };
  }

  // ---------------------------------------------------------------------------
  // ENVIRONMENTAL HAZARDS HELPERS
  // ---------------------------------------------------------------------------
  function lookupRadiationSickness(totalRads) {
    const r = Math.max(0, Number(totalRads || 0));
    return RADIATION_SICKNESS_TABLE.find((row) => r >= row.min && r <= row.max) || RADIATION_SICKNESS_TABLE[0];
  }

  function getCharacterHazardProtections(character, resolveItemFn) {
    const inv = Array.isArray(character?.inventory) ? character.inventory : [];
    let coldGear = false;
    let enviroSuit = false;
    let spaceSuit = false;
    let hostileEnvSuit = false;
    let fireImmune = false;
    let radMitigation = 0;

    inv.forEach((entry) => {
      if (!entry.worn && !/cold weather|anti-radiation/i.test(entry.name || "")) return;
      const item = typeof resolveItemFn === "function" ? resolveItemFn(entry.itemId) : null;
      const nm = String(item?.name || entry.name || "").toLocaleLowerCase();
      if (nm.includes("cold weather")) coldGear = true;
      if (nm.includes("envirosuit") && entry.worn) { enviroSuit = true; coldGear = true; }
      if (nm.includes("hostile environment") && entry.worn) { hostileEnvSuit = true; spaceSuit = true; fireImmune = true; coldGear = true; }
      else if (nm.includes("space suit") && entry.worn) { spaceSuit = true; fireImmune = true; coldGear = true; }
      if (nm.includes("encased armor") || nm.includes("powered armor")) {
        if (entry.worn) { fireImmune = true; }
      }
      if (item?.category === "Cybernetics" && nm.includes("vacuum adaptation")) {
        radMitigation = Math.max(radMitigation, 10);
      }
    });

    const species = String(character?.species || "").toLocaleLowerCase();
    const traits = new Set((character?.traits || []).map((t) => String(t).trim().toLocaleLowerCase()));
    const isReptiloid = species.includes("reptiloid");
    const isInsectoid = species.includes("insectoid");
    const isGray = species.includes("gray");
    const sickly = traits.has("sickly (half stamina, dm-2 vs bio hazards)");

    return {
      coldGear,
      enviroSuit,
      spaceSuit,
      hostileEnvSuit,
      fireImmune,
      radMitigation,
      isReptiloid,
      isInsectoid,
      isGray,
      lowGImmune: isGray || isInsectoid,
      bioSaveDm: (isInsectoid ? 2 : 0) + (traits.has("immunity") ? 2 : 0) + (sickly ? -2 : 0),
      radSaveDm: (traits.has("radiation resistant") ? 2 : 0) + (sickly ? -2 : 0),
      hasCyberlegs: inv.some((e) => (e.name || "").toLocaleLowerCase().includes("advanced cyberlegs"))
    };
  }

  function applyDirectCharacterHazardDamage(character, amount, options = {}) {
    const Store = window.CampaignStore;
    const d = Store ? Store.getCharacterDerivedHealth(character, options.resolveItemFn) : {
      stamina: Number(character?.playState?.staminaCurrent ?? 7),
      maxStamina: 7,
      lifeblood: Number(character?.playState?.lifebloodCurrent ?? 14),
      maxLifeblood: 14
    };
    const dmg = Math.max(0, Math.round(Number(amount || 0)));
    if (options.stunOnly) {
      const nextSta = Math.max(0, d.stamina - dmg);
      return {
        staminaLoss: Math.min(d.stamina, dmg),
        lifebloodLoss: 0,
        nextStamina: nextSta,
        nextLifeblood: d.lifeblood,
        stunExcess: Math.max(0, dmg - d.stamina)
      };
    }
    const staLoss = Math.min(d.stamina, dmg);
    const lbLoss = Math.max(0, dmg - staLoss);
    return {
      staminaLoss: staLoss,
      lifebloodLoss: lbLoss,
      nextStamina: Math.max(0, d.stamina - staLoss),
      nextLifeblood: Math.max(0, d.lifeblood - lbLoss),
      stunExcess: 0
    };
  }

  function resolveFallingDamage(meters, gravityG, hasCyberlegs = false) {
    const rawDice = Math.min(6, Math.max(1, Math.floor(Number(meters || 2) / 2)));
    const scaledDice = Math.max(0, Math.ceil(rawDice * Number(gravityG ?? 1)) - (hasCyberlegs ? 1 : 0));
    if (scaledDice <= 0) {
      return { rawDice, scaledDice: 0, dice: [], total: 0 };
    }
    const r = rollD6(scaledDice);
    return { rawDice, scaledDice, dice: r.dice, total: r.total };
  }

  function rollSuitBreachDuration(atmosphereCode, hasHostileEnvSuit = false) {
    const code = Number(atmosphereCode);
    if (code === 12) {
      const r = rollD6(1);
      const mins = r.total * 10;
      return hasHostileEnvSuit
        ? { ...rollD6(2), unit: "hours", label: `${rollD6(2).total} hours (Hostile Environment Suit vs Insidious)` }
        : { dice: r.dice, total: mins, unit: "minutes", label: `${mins} minutes (Insidious 1D×10 min breach)` };
    }
    if (code === 11) {
      const r = rollD6(2);
      return { dice: r.dice, total: r.total, unit: "hours", label: `${r.total} hours (Corrosive 2D hours breach)` };
    }
    return { dice: [], total: 0, unit: "safe", label: "Atmosphere does not corrode standard sealed suits." };
  }

  // ---------------------------------------------------------------------------
  // CHEATING DEATH! HELPERS (Rules/Appendices.md C)
  // ---------------------------------------------------------------------------
  function computeCheatingDeathContext(character, procedure, options = {}) {
    const isBio = procedure === "bio";
    const baseCost = isBio ? 60000000 : 6000000;
    const prevAttempts = Math.max(0, Number(options.previousFailedAttempts ?? character?.playState?.cheatingDeathFailures ?? 0));
    const prevSuccessCybo = Math.max(0, Number(options.previousCyborgs ?? character?.playState?.cyborgConversions ?? 0));
    const prevSuccessBio = Math.max(0, Number(options.previousBios ?? character?.playState?.bioReconstructions ?? 0));
    const costMultiplier = Math.pow(2, prevAttempts);
    const totalProcedureCost = baseCost * costMultiplier;

    const hospitalTl = Math.max(0, Number(options.hospitalTl ?? (isBio ? 16 : 12)));
    const timeSinceDeath = options.timeSinceDeath || "under24h";
    const cryoPreserved = Boolean(options.cryoPreserved);
    const surgeonSkill = Math.max(0, Number(options.surgeonSkill ?? 2));
    const surgeonStatDm = Number(options.surgeonStatDm ?? 1);

    let dm = surgeonSkill + surgeonStatDm;
    const dmNotes = [`Surgeon ${isBio ? "Medicine/EDU" : "Medicine/INT"} +${surgeonSkill + surgeonStatDm}`];
    let autoFail = false;

    if (!isBio) {
      if (hospitalTl < 9) { autoFail = true; dmNotes.push("TL below 9 (impossible)"); }
      else if (hospitalTl <= 10) { dm -= 2; dmNotes.push("TL9–10 (DM-2)"); }
      else if (hospitalTl >= 14) { dm += 2; dmNotes.push("TL14+ (DM+2)"); }

      if (prevSuccessCybo > 0) { dm -= 2 * prevSuccessCybo; dmNotes.push(`Prev cyborg ×${prevSuccessCybo} (DM-${2 * prevSuccessCybo})`); }
      if (timeSinceDeath === "gt24h") { dm -= 1; dmNotes.push(">24h dead (DM-1)"); }
      else if (timeSinceDeath === "gt1w") { dm -= 3; dmNotes.push(">1 week dead (DM-3)"); }
      else if (timeSinceDeath === "gt1m" || timeSinceDeath === "gt1y") { autoFail = true; dmNotes.push(">1 month dead (Automatic failure)"); }
    } else {
      if (hospitalTl < 16) { autoFail = true; dmNotes.push("Requires TL16 facility"); }
      if (prevSuccessCybo > 0) { dm -= 2 * prevSuccessCybo; dmNotes.push(`Prev cyborg ×${prevSuccessCybo} (DM-${2 * prevSuccessCybo})`); }
      if (prevSuccessBio > 0) { dm -= prevSuccessBio; dmNotes.push(`Prev bio ×${prevSuccessBio} (DM-${prevSuccessBio})`); }
      if (timeSinceDeath === "gt1w") { dm -= 1; dmNotes.push(">1 week dead (DM-1)"); }
      else if (timeSinceDeath === "gt1m") { dm -= 3; dmNotes.push(">1 month dead (DM-3)"); }
      else if (timeSinceDeath === "gt1y") { autoFail = true; dmNotes.push(">1 year dead (Automatic failure)"); }
    }

    if (prevAttempts > 0) {
      dm -= 2 * prevAttempts;
      dmNotes.push(`Previous failed attempts ×${prevAttempts} (DM-${2 * prevAttempts}, Cost ×${costMultiplier})`);
    }
    if (cryoPreserved) {
      dm -= 2;
      dmNotes.push("Cryo-thawed (DM-2)");
    }

    return {
      procedure: isBio ? "bio" : "cyborg",
      label: isBio ? "Bio Reconstruction (TL16)" : "Cyborg Conversion (TL9+)",
      target: 10,
      baseCost,
      costMultiplier,
      totalProcedureCost,
      dm,
      dmNotes,
      autoFail
    };
  }

  function rollCheatingDeathAttempt(character, procedure, options = {}) {
    const ctx = computeCheatingDeathContext(character, procedure, options);
    if (ctx.autoFail) {
      return {
        ...ctx,
        dice: [],
        raw: 0,
        total: 0,
        effect: -99,
        outcome: "permanent_death",
        headline: "Automatic Failure — Cannot Be Restored",
        detail: ctx.dmNotes.join(" · "),
        sideEffects: []
      };
    }

    const { dice, total: raw } = rollD6(2);
    const total = raw + ctx.dm;
    const effect = total - 10;

    if (ctx.procedure === "cyborg") {
      if (effect <= -6) {
        return { ...ctx, dice, raw, total, effect, outcome: "permanent_death", headline: `Effect ${effect} (-6 or lower): Permanent Death`, detail: "Nothing further can bring this character back to life.", sideEffects: [] };
      }
      if (effect === -5) {
        return { ...ctx, dice, raw, total, effect, outcome: "insane_cyborg", headline: "Effect -5: Violent Insanity", detail: "Cyborg arises violently and irreparably insane, attacking everyone nearby; must be terminated.", sideEffects: [CHEATING_DEATH_SIDE_EFFECTS.murderous_rage] };
      }
      if (effect >= -4 && effect <= -2) {
        return { ...ctx, dice, raw, total, effect, outcome: "failed_retryable", headline: `Effect ${effect} (-2 to -4): Procedure Failed`, detail: "May retry at cumulative DM-2 and double cost.", sideEffects: [] };
      }
      if (effect === -1 || effect === 0) {
        const sub = rollD6(1).total;
        const fx = sub <= 2 ? CHEATING_DEATH_SIDE_EFFECTS.memory_loss_partial : sub <= 4 ? CHEATING_DEATH_SIDE_EFFECTS.recurring_nightmares : CHEATING_DEATH_SIDE_EFFECTS.personality_change;
        return { ...ctx, dice, raw, total, effect, subRoll: sub, outcome: "revived_1lb", headline: `Effect ${effect}: Revived at 1 Lifeblood`, detail: `1D=${sub} -> ${fx.label}. ${fx.summary}`, sideEffects: [fx] };
      }
      if (effect >= 1 && effect <= 5) {
        const sub = rollD6(1).total;
        const fx = sub <= 2 ? CHEATING_DEATH_SIDE_EFFECTS.sickly : sub <= 4 ? CHEATING_DEATH_SIDE_EFFECTS.physical_char_loss : CHEATING_DEATH_SIDE_EFFECTS.shaking;
        return { ...ctx, dice, raw, total, effect, subRoll: sub, outcome: "revived_1lb", headline: `Effect +${effect} (1–5): Revived at 1 Lifeblood`, detail: `1D=${sub} -> ${fx.label}. ${fx.summary}`, sideEffects: [fx] };
      }
      return { ...ctx, dice, raw, total, effect, outcome: "revived_full", headline: `Effect +${effect} (6+): Perfect Revival!`, detail: "Awakens with full Lifeblood and Stamina and zero side effects!", sideEffects: [] };
    }

    // Bio Reconstruction
    if (effect <= -6) {
      return { ...ctx, dice, raw, total, effect, outcome: "permanent_death", headline: `Effect ${effect} (-6 or lower): Revival Failed Permanently`, detail: "No further attempts will succeed. Character is dead.", sideEffects: [] };
    }
    if (effect === -5) {
      return { ...ctx, dice, raw, total, effect, outcome: "failed_retryable", headline: "Effect -5: Procedure Failed", detail: "May retry at cumulative DM-2 and double cost.", sideEffects: [] };
    }
    if (effect >= -4 && effect <= -1) {
      const sub = rollD6(1).total;
      const restWeeks = rollD6(1).total;
      const fx = sub <= 4 ? CHEATING_DEATH_SIDE_EFFECTS.memory_loss_full : sub === 5 ? CHEATING_DEATH_SIDE_EFFECTS.malignant_illness : CHEATING_DEATH_SIDE_EFFECTS.progressive_dementia;
      return { ...ctx, dice, raw, total, effect, subRoll: sub, restWeeks, outcome: "revived_1lb", headline: `Effect ${effect} (-4 to -1): Revived at 1 LB (${restWeeks}w rest)`, detail: `1D=${sub} -> ${fx.label}. ${fx.summary}`, sideEffects: [fx] };
    }
    if (effect === 0) {
      const sub = rollD6(1).total;
      const fx = sub <= 2 ? CHEATING_DEATH_SIDE_EFFECTS.memory_loss_partial : sub <= 4 ? CHEATING_DEATH_SIDE_EFFECTS.appearance_radical : CHEATING_DEATH_SIDE_EFFECTS.personality_change;
      return { ...ctx, dice, raw, total, effect, subRoll: sub, outcome: "revived_1lb", headline: "Effect 0: Revived at 1 Lifeblood", detail: `1D=${sub} -> ${fx.label}. ${fx.summary}`, sideEffects: [fx] };
    }
    if (effect >= 1 && effect <= 5) {
      const sub = rollD6(1).total;
      const fx = sub <= 2 ? CHEATING_DEATH_SIDE_EFFECTS.disfigurement : sub <= 4 ? CHEATING_DEATH_SIDE_EFFECTS.appearance_partial : CHEATING_DEATH_SIDE_EFFECTS.physical_char_change;
      return { ...ctx, dice, raw, total, effect, subRoll: sub, outcome: "revived_1lb", headline: `Effect +${effect} (1–5): Revived at 1 Lifeblood`, detail: `1D=${sub} -> ${fx.label}. ${fx.summary}`, sideEffects: [fx] };
    }
    return { ...ctx, dice, raw, total, effect, outcome: "revived_full", headline: `Effect +${effect} (6+): Perfect Revival!`, detail: "Awakens with full Lifeblood and Stamina and zero side effects!", sideEffects: [] };
  }

  function applyCheatingDeathSideEffects(character, sideEffectList = []) {
    const attrs = { ...character.attributes };
    let skills = [...(character.skills || [])];
    const traits = [...(character.traits || [])];
    const notesParts = [];

    sideEffectList.forEach((fx) => {
      if (fx.traitName && !traits.includes(fx.traitName)) {
        traits.push(fx.traitName);
      }
      if (fx.id === "memory_loss_full") {
        attrs.edu = String(Math.max(1, Math.floor(Number(attrs.edu || 6) / 2)));
        const intScore = Number(attrs.int || 6);
        const intDm = getCharacteristicDm(intScore);
        const kept = [];
        skills.forEach((entry) => {
          const m = String(entry).match(/^(.+?)\s+(\d+)$/);
          if (!m) { kept.push(entry); return; }
          const r = rollD6(2);
          const pass = r.total === 12 || (r.total !== 2 && r.total + intDm >= 6);
          if (pass) kept.push(entry);
          else if (Number(m[2]) > 1) kept.push(`${m[1]} ${Number(m[2]) - 1}`);
        });
        skills = kept;
        notesParts.push(`Full Memory Loss: EDU halved to ${attrs.edu}; INT 6+ skill retention checked.`);
      } else if (fx.id === "memory_loss_partial") {
        const loss = rollD3();
        attrs.edu = String(Math.max(1, Number(attrs.edu || 6) - loss));
        const lvl1PlusIdx = skills.findIndex((s) => /\s+[1-9]\d*$/.test(s));
        if (lvl1PlusIdx >= 0) {
          const m = skills[lvl1PlusIdx].match(/^(.+?)\s+(\d+)$/);
          if (m) {
            skills[lvl1PlusIdx] = `${m[1]} 0`;
            notesParts.push(`Partial Memory Loss: -${loss} EDU, ${m[1]} reduced to 0.`);
          }
        } else {
          notesParts.push(`Partial Memory Loss: -${loss} EDU.`);
        }
      } else if (fx.id === "physical_char_loss") {
        const whichRoll = rollD6(1).total;
        const key = whichRoll <= 2 ? "str" : whichRoll <= 4 ? "dex" : "end";
        const loss = rollD3();
        attrs[key] = String(Math.max(1, Number(attrs[key] || 6) - loss));
        notesParts.push(`Physical Characteristic Loss: ${key.toUpperCase()} -${loss} (now ${attrs[key]}).`);
      } else if (fx.id === "physical_char_change") {
        const rolls = [rollD6(2).total, rollD6(2).total, rollD6(2).total].sort((a, b) => b - a);
        attrs.str = String(rolls[0]);
        attrs.dex = String(rolls[1]);
        attrs.end = String(rolls[2]);
        notesParts.push(`Physical Characteristic Change: Re-rolled physical stats assigned STR ${attrs.str}, DEX ${attrs.dex}, END ${attrs.end}.`);
      } else if (fx.id === "malignant_illness") {
        attrs.str = String(Math.max(1, Math.floor(Number(attrs.str || 6) / 2)));
        attrs.dex = String(Math.max(1, Math.floor(Number(attrs.dex || 6) / 2)));
        attrs.end = String(Math.max(1, Math.floor(Number(attrs.end || 6) / 2)));
        notesParts.push(`Malignant Illness: STR/DEX/END halved (${attrs.str}/${attrs.dex}/${attrs.end}); monthly END 8+ required.`);
      } else {
        notesParts.push(`${fx.label}: ${fx.summary}`);
      }
    });

    return { attrs, skills, traits, notesParts };
  }

  window.PhaseBRules = {
    PSIONIC_TALENTS,
    PSIONIC_POWERS,
    VEHICLE_ARMOR_LEVELS,
    VEHICLE_PENETRATION_MATRIX,
    VEHICLE_SURFACE_TABLE,
    VEHICLE_INTERNAL_TABLE,
    VEHICLE_CRITICAL_TABLE,
    VEHICLE_COLLISION_MATRIX,
    SAMPLE_PATHOGENS,
    EXTREME_TEMP_LEVELS,
    RADIATION_SOURCES,
    RADIATION_SICKNESS_TABLE,
    CHEATING_DEATH_SIDE_EFFECTS,

    rollD6,
    rollDiceExpr,
    getCharacteristicDm,
    normalizeCharacterPsionics,
    getPsionicEquipState,
    rollAdditionalTalentCheck,
    activatePsionicPower,

    convertCeArmorRating,
    rollVehiclePosition,
    getChasePositionDm,
    rollActiveCountermeasures,
    resolveVehicleHit,

    lookupRadiationSickness,
    getCharacterHazardProtections,
    applyDirectCharacterHazardDamage,
    resolveFallingDamage,
    rollSuitBreachDuration,

    computeCheatingDeathContext,
    rollCheatingDeathAttempt,
    applyCheatingDeathSideEffects
  };
})();
