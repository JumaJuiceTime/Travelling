"use strict";

const STORAGE_KEY = "wayfarer.characters.v1";
const ITEM_STORAGE_KEY = "wayfarer.items.v1";
const BUILT_IN_ITEM_IDS = new Set(BUILT_IN_ITEMS.map((item) => item.id));
const ATTRIBUTE_KEYS = ["str", "dex", "end", "int", "edu", "soc"];
const ATTRIBUTE_LABELS = ["STR", "DEX", "END", "INT", "EDU", "SOC"];
const MILITARY_CAREERS = new Set(["army", "marine", "navy"]);
const LIFE_EVENT_DETAILS = {
  2: "Sickness or Injury: roll on the Injury table.",
  3: "Birth or Death: someone close to the character dies or is born.",
  4: "Good Fortune: gain DM+1 on one Cash Benefit roll.",
  5: "Ending of Relationship: change a Contact into an Enemy; if you have no Contact, gain an Enemy.",
  6: "Improved Relationship: change an Enemy into a Contact; if you have no Enemy, gain a Contact.",
  7: "New Relationship: become involved in a romantic relationship.",
  8: "Travel: gain Steward 1 or Carousing 1.",
  9: "Study: gain +1 EDU.",
  10: "Crime: lose one Benefit roll and roll Admin 8+; failure means spending the next Term in Prison.",
  11: "Cybersurgery: gain commonplace cybernetics worth Cr 5,000.",
  12: "Unusual Event: roll 1D6 on the Unusual Event table."
};
const UNUSUAL_EVENT_DETAILS = {
  1: "Missing Time: lose 3D days that you cannot remember.",
  2: "Psionics: gain basic Psionic training.",
  3: "Trait: gain a free Trait.",
  4: "Underworld Contacts: gain a senior criminal Contact.",
  5: "Contact with Government or Corporations: gain a senior government or corporate VIP as a Contact.",
  6: "Alien Artifact: find an alien artifact; its nature is up to the Referee."
};
const PSIONIC_TALENTS = [
  "Telepathy",
  "Clairvoyance",
  "Telekinesis",
  "Teleportation",
  "Awareness",
  "Enhanced Characteristic",
  "Sense",
  "Lift 1 gram",
  "Life Detection",
  "Blink",
  "Other (see notes)"
];
const TRAIT_NAMES = [
  "Acrobat", "Animal Affinity", "Awareness", "Born Athlete", "Combat Medic", "Explosive Expert",
  "Ghost", "Hacker", "Hunter", "Juice", "Legal Eagle", "Machine Whisperer", "Master Tracker",
  "Merchant", "Palmgreaser", "Parkour", "Proper Etiquette", "Rescue Specialist", "Runner",
  "Scientist", "Sleight of Hand", "Smuggler", "Surgeon", "Thief", "Throwing Arm", "Tradecraft",
  "Crack Shot", "Defeat Armor", "Gunslinger", "Rapid Reaction", "Signature Weapon", "Sniper",
  "Spray N' Pray", "Armor Breaker", "Backstab", "Blind Fighting", "Grappler", "Legendary Charge",
  "High Energy Physics", "Weapon Handling", "Knows the Terrain", "Rally", "Inspirational",
  "Commander", "Berserker", "Shake It Off", "Close Quarters Combatant", "Combat Readiness",
  "Danger Sense", "Favored Enemy", "Hardy", "Hard to Kill", "Low Profile", "Vigilant", "Ace",
  "Easy Rider", "Jump Intuition", "Mr. Fix-It", "Mask Engine", "Miracle Worker", "Point Defender",
  "Sensor Ace", "Signature Vehicle", "Starship", "Stunt Driver", "Artistic", "Attractive",
  "Codebreaker", "Contacts", "Cyborg Compatibility", "Diplomat", "Eidetic Memory", "Empath",
  "Evasion", "Explorer's Society", "Fast Healing", "Immunity", "Intimidating", "Iron Liver",
  "Languages", "Latent Psion", "Packrat", "Radiation Resistant", "Scavenger King", "Strong-Willed",
  "Will to Live", "Lucky", "Navigator", "Protector", "Spot Weakness", "Trash Talk"
];
const EVENT_CHECK_SKILLS = [...new Set([
  ...Object.values(CAREER_DATA).flatMap((career) => [...career.service, ...career.specialist, ...career.advanced]),
  ...ATTRIBUTE_KEYS.map((key) => key.toUpperCase())
])].sort((a, b) => b.length - a.length);
const EVENT_CHECK_PATTERN = new RegExp(
  `\\b(${EVENT_CHECK_SKILLS.join("|")})\\s+(\\d+)\\+`,
  "gi"
);
const careerGenerationSection = document.querySelector("#career-generation-section");
const characterSheetRecord = document.querySelector("#character-sheet-record");
const characterSheetRecordContent = document.querySelector("#character-sheet-record-content");
const HOMEWORLD_SKILLS = {
  "High-tech core world": ["Computer", "Grav Vehicles", "Streetwise"],
  "Water world": ["Watercraft", "Repair", "Athletics"],
  "Capital world": ["Carousing", "Grav Vehicle", "Liaison"],
  "Frontier colony": ["Driving", "Watercraft", "Survival"],
  "Inhospitable outpost": ["Repair", "Science", "Zero-G"],
  "Primitive backwater": ["Animals", "Recon", "Survival"]
};

const grid = document.querySelector("#character-grid");
const emptyState = document.querySelector("#empty-state");
const noResults = document.querySelector("#no-results");
const dialog = document.querySelector("#character-dialog");
const form = document.querySelector("#character-form");
const notice = document.querySelector("#app-notice");
const searchInput = document.querySelector("#character-search");
const exportButton = document.querySelector("#export-button");
const homeworldTypeInput = document.querySelector("#homeworld-type");
const homeworldSkillInput = document.querySelector("#homeworld-skill");
const careerTermsInput = document.querySelector("#career-terms");
const bonusBenefitsInput = document.querySelector("#bonus-benefits");
const agingTechDmInput = document.querySelector("#aging-tech-dm");
const rollTermLengthInput = document.querySelector("#roll-term-length");
const termEventRows = document.querySelector("#term-event-rows");
const careerSkillRows = termEventRows;
const agingRows = document.querySelector("#aging-rows");
const benefitRows = document.querySelector("#benefit-rows");
const traitRows = document.querySelector("#trait-rows");
const generationConnectionsSummary = document.querySelector("#generation-connections-summary");
const characterPsionicsSection = document.querySelector("#character-psionics-section");
const characterFinancesSection = document.querySelector("#character-finances-section");
const characterConnectionsSection = document.querySelector("#character-connections-section");
const characterConnectionsList = document.querySelector("#character-connections-list");
const proficientSkillList = document.querySelector("#proficient-skill-list");
const remainingSkillList = document.querySelector("#remaining-skill-list");
const skillCheckPanel = document.querySelector("#skill-check-panel");
const activeView = document.querySelector("#active-view");
const campaignView = document.querySelector("#campaign-view");
const gmView = document.querySelector("#gm-view");
const itemsView = document.querySelector("#items-view");
const charactersView = document.querySelector("#characters-view");
const shipsView = document.querySelector("#ships-view");
const themesView = document.querySelector("#themes-view");
const itemGrid = document.querySelector("#item-grid");
const itemSearchInput = document.querySelector("#item-search");
const itemCategoryFilter = document.querySelector("#item-category-filter");
const itemSubgroupFilter = document.querySelector("#item-subgroup-filter");
const itemSourceFilter = document.querySelector("#item-source-filter");
const weaponAspectGrid = document.querySelector("#weapon-aspect-grid");
const itemDialog = document.querySelector("#item-dialog");
const itemForm = document.querySelector("#item-form");
const itemNotice = document.querySelector("#item-notice");
const customCharacteristicsInput = document.querySelector("#custom-characteristics");
const ironManRuleInput = document.querySelector("#iron-man-rule");
const inventoryItemSelect = document.querySelector("#inventory-item-select");
const inventoryItemQuantity = document.querySelector("#inventory-item-quantity");
const inventoryList = document.querySelector("#inventory-list");
const encumbranceSummary = document.querySelector("#encumbrance-summary");
let characters = [];
let items = [];
let currentInventory = [];
let currentSheetConnections = [];
let careerTrackingEnabled = true;
let trackedCareerName = "";
let careerMusteredOut = false;
let editingCharacterId = "";
let currentSkillLevels = new Map();
let generationSkillAdjustments = new Map();
let activeSkillCheck = null;
let storageError = null;
let itemStorageError = null;

try {
  characters = loadCharacters();
} catch (error) {
  storageError = error;
}

function getCyberneticPoints(inventory) {
  return inventory.reduce((total, entry) => {
    if (entry.category !== "Cybernetics") return total;
    const item = getInventoryItem(entry.itemId);
    return total + (entry.cyberPoints ?? (item ? getCyberPointCost(item) : 0)) * entry.quantity;
  }, 0);
}

try {
  items = loadItems();
} catch (error) {
  itemStorageError = error;
}

function loadCharacters() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === null) return [];

  const parsed = JSON.parse(saved);
  const isValidConnectionList = (list) => Array.isArray(list) && list.every((item) => item
    && typeof item === "object"
    && typeof item.name === "string"
    && (item.id === undefined || typeof item.id === "string")
    && (item.kind === undefined || ["contact", "enemy"].includes(item.kind))
    && (item.role === undefined || typeof item.role === "string")
    && (item.notes === undefined || typeof item.notes === "string")
    && (item.source === undefined || typeof item.source === "string")
    && (item.convertedFrom === undefined || typeof item.convertedFrom === "string"));
  const isValidPsionics = (psi) => psi && typeof psi === "object"
    && (psi.trained === undefined || typeof psi.trained === "boolean")
    && (psi.psi === undefined || Number.isFinite(Number(psi.psi)))
    && (psi.psiCurrent === undefined || Number.isFinite(Number(psi.psiCurrent)))
    && (psi.dissipateShield === undefined || Number.isFinite(Number(psi.dissipateShield)))
    && (psi.talent === undefined || typeof psi.talent === "string")
    && (psi.talents === undefined || (Array.isArray(psi.talents) && psi.talents.every((t) => typeof t === "string")))
    && (psi.notes === undefined || typeof psi.notes === "string");
  const isValidCharacter = (character) => character
    && typeof character.id === "string"
    && typeof character.name === "string"
    && typeof character.species === "string"
    && typeof character.age === "string"
    && typeof character.homeworld === "string"
    && typeof character.career === "string"
    && typeof character.history === "string"
    && typeof character.notes === "string"
    && Array.isArray(character.skills)
    && character.skills.every((skill) => typeof skill === "string")
    && (character.inventory === undefined || (Array.isArray(character.inventory) && character.inventory.every(isValidInventoryEntry)))
    && character.attributes
    && (character.generation === undefined || isValidGeneration(character.generation))
    && (character.campaignId === undefined || typeof character.campaignId === "string")
    && (character.playState === undefined || (character.playState && typeof character.playState === "object"))
    && (character.xp === undefined || (character.xp && typeof character.xp === "object"))
    && (character.languages === undefined || Array.isArray(character.languages))
    && (character.traits === undefined || Array.isArray(character.traits))
    && (character.contacts === undefined || isValidConnectionList(character.contacts))
    && (character.enemies === undefined || isValidConnectionList(character.enemies))
    && (character.psionics === undefined || isValidPsionics(character.psionics))
    && ATTRIBUTE_KEYS.every((key) => typeof character.attributes[key] === "string");

  if (!Array.isArray(parsed) || !parsed.every(isValidCharacter)) {
    throw new Error("Saved character data has an unexpected format. It was left unchanged.");
  }
  return parsed;
}

function loadItems() {
  const saved = window.localStorage.getItem(ITEM_STORAGE_KEY);
  if (saved === null) return [];

  const parsed = JSON.parse(saved);
  const isOptionalInteger = (value, minimum, maximum = Number.MAX_SAFE_INTEGER) => value === ""
    || (/^\d+$/.test(value) && Number(value) >= minimum && Number(value) <= maximum);
  const isValidItem = (item) => item
    && typeof item.id === "string"
    && typeof item.name === "string"
    && ["Equipment", "Armor", "Cybernetics", "Pharmaceuticals", "Robots", "Vehicles", "Weapons", "Other"].includes(item.category)
    && typeof item.techLevel === "string"
    && isOptionalInteger(item.techLevel, 0, 33)
    && typeof item.cost === "string"
    && isOptionalInteger(item.cost, 0)
    && typeof item.description === "string"
    && (item.reference === undefined || typeof item.reference === "string")
    && (item.encumbrance === undefined || (Number.isFinite(item.encumbrance) && item.encumbrance >= 0))
    && (item.wornEncumbrance === undefined || (Number.isFinite(item.wornEncumbrance) && item.wornEncumbrance >= 0))
    && (item.capacityMultiplier === undefined || (Number.isFinite(item.capacityMultiplier) && item.capacityMultiplier >= 1))
    && (item.cyberGrade === undefined || ["A", "B", "C", "R"].includes(item.cyberGrade))
    && (item.cyberPoints === undefined || (Number.isInteger(item.cyberPoints) && item.cyberPoints >= 0 && item.cyberPoints <= 12))
    && (item.protection === undefined || typeof item.protection === "string")
    && (item.skill === undefined || typeof item.skill === "string")
    && (item.group === undefined || typeof item.group === "string")
    && (item.damage === undefined || typeof item.damage === "string")
    && (item.range === undefined || typeof item.range === "string")
    && (item.magazine === undefined || typeof item.magazine === "string")
    && (item.ammoCost === undefined || typeof item.ammoCost === "string")
    && (item.avHits === undefined || typeof item.avHits === "string")
    && (item.aspects === undefined || typeof item.aspects === "string");

  if (!Array.isArray(parsed) || !parsed.every(isValidItem)) {
    throw new Error("Saved item data has an unexpected format. It was left unchanged.");
  }
  return parsed;
}

function isValidInventoryEntry(entry) {
  return entry
    && typeof entry.itemId === "string"
    && typeof entry.name === "string"
    && Number.isInteger(entry.quantity)
    && entry.quantity >= 1
    && Number.isFinite(entry.encumbrance)
    && entry.encumbrance >= 0
    && (entry.wornEncumbrance === null || Number.isFinite(entry.wornEncumbrance))
    && Number.isFinite(entry.capacityMultiplier)
    && entry.capacityMultiplier >= 1
    && typeof entry.worn === "boolean"
    && (entry.category === undefined || typeof entry.category === "string")
    && (entry.cyberPoints === undefined || (Number.isInteger(entry.cyberPoints) && entry.cyberPoints >= 0 && entry.cyberPoints <= 12))
    && (entry.protection === undefined || typeof entry.protection === "string")
    && (entry.skill === undefined || typeof entry.skill === "string");
}

function getCareerChangeCount(careerSkills = []) {
  let changes = 0;
  let previousCareer = "";
  careerSkills.forEach((entry) => {
    if (!entry || typeof entry !== "object") return;
    const career = entry.career || "";
    if (!career) return;
    if (previousCareer && career.toLocaleLowerCase() !== previousCareer.toLocaleLowerCase()) changes += 1;
    previousCareer = career;
  });
  return changes;
}

const STANDARD_ARRAY_SCORES = [5, 6, 7, 8, 9, 10];
const EVENT_CHOICE_DEFS = {
  "Agent:6": {
    label: "Labor Dispute decision",
    options: [
      { value: "avoid", label: "Avoid bloodshed (gain union leader Contact; lose bonus)", detailPrompt: "Union leader Contact" },
      { value: "suppress", label: "Suppress movement (+1 Benefit roll; gain union Enemy)", benefitDelta: 1, detailPrompt: "Union leader Enemy" }
    ]
  },
  "Army:8": {
    label: "Police Action",
    options: [
      { value: "roll", label: "Roll DEX 8+ or END 8+" }
    ]
  },
  "Belter:5": {
    label: "Protection Racket decision",
    options: [
      { value: "pay", label: "Pay racket (-1 Benefit roll, no check)", benefitDelta: -1, skipChecks: true },
      { value: "resist", label: "Resist (roll Gun Combat 8+ or Melee Combat 8+)", detailPrompt: "Pirate Enemy (if successful)" }
    ]
  },
  "Belter:9": {
    label: "Strike decision",
    options: [
      { value: "support", label: "Support strike (gain union Contact & management Enemy)", detailPrompt: "Union Contact & management Enemy" },
      { value: "scab", label: "Scab (+1 Benefit roll & union Enemy)", benefitDelta: 1, detailPrompt: "Union Enemy" }
    ]
  },
  "Colonist:5": {
    label: "Crime decision",
    options: [
      { value: "avoid", label: "Avoid gang (gain gang leader Enemy)", skipChecks: true, detailPrompt: "Gang leader Enemy" },
      { value: "join", label: "Join gang (roll Admin 8+, Stealth 8+, or Streetwise 8+)" }
    ]
  },
  "Colonist:9": {
    label: "Colonial Strife decision",
    options: [
      { value: "rebel", label: "Join rebels (gain Gun Combat or Demolitions; roll Gun Combat 8+ vs Injury)" },
      { value: "stay_out", label: "Stay out of the violence (no skill, no Injury roll)", skipChecks: true, skipSkillAward: true }
    ]
  },
  "Colonist:11": {
    label: "Underground Politics decision",
    options: [
      { value: "inform", label: "Turn in movement (+1 Benefit roll & leader Enemy)", benefitDelta: 1, skipChecks: true, detailPrompt: "Movement leader Enemy" },
      { value: "join", label: "Join movement (roll Demolitions 8+, Stealth 8+, or Streetwise 8+)", detailPrompt: "Movement Contact (on success)" }
    ]
  },
  "Elite:6": {
    label: "Conspiracy decision",
    options: [
      { value: "refuse", label: "Refuse (gain Enemy)", skipChecks: true, skipSkillAward: true, detailPrompt: "Conspiracy Enemy" },
      { value: "accept", label: "Accept (roll Deception 8+ or Liaison 8+)" }
    ]
  },
  "Elite:8": {
    label: "Corporate Infighting decision",
    options: [
      { value: "support", label: "Support executive (gain Contact & Enemy)", skipChecks: true, detailPrompt: "Executive Contact & rival Enemy" },
      { value: "discredit", label: "Discredit executive (roll Liaison 8+ or SOC 8+)", detailPrompt: "Rival Contact (on success)" }
    ]
  },
  "Elite:11": {
    label: "Alliance benefit choice",
    options: [
      { value: "skill", label: "Gain Contact & Leadership 1", detailPrompt: "Alliance Contact" },
      { value: "benefit_dm", label: "Gain Contact & DM+1 on next Benefit roll", skipSkillAward: true, benefitDm: 1, detailPrompt: "Alliance Contact" }
    ]
  },
  "Marine:9": {
    label: "Labor Dispute decision",
    options: [
      { value: "avoid", label: "Avoid bloodshed (gain union leader Contact; lose bonus)", detailPrompt: "Union leader Contact" },
      { value: "suppress", label: "Attack movement (+1 Benefit roll; gain Enemy)", benefitDelta: 1, detailPrompt: "Labor Enemy" }
    ]
  },
  "Merchant:4": {
    label: "Smuggler decision",
    options: [
      { value: "decline", label: "Decline offer (no roll)", skipChecks: true },
      { value: "accept", label: "Accept smuggling run (roll Admin 8+ or Streetwise 8+)", detailPrompt: "Enemy (if failed)" }
    ]
  },
  "Merchant:5": {
    label: "Risky Business decision",
    options: [
      { value: "skip", label: "Risk 0 benefits (skip check)", skipChecks: true },
      { value: "risk", label: "Risk benefit(s) & roll Admin 8+ or Streetwise 8+" }
    ]
  },
  "Navy:3": {
    label: "Gambling Ring decision",
    options: [
      { value: "skip", label: "Skip gambling ring (risk 0 benefits)", skipChecks: true },
      { value: "risk", label: "Risk 1 benefit & roll Carousing 8+ or Streetwise 8+" }
    ]
  },
  "Navy:5": {
    label: "Ship Destroyed decision",
    options: [
      { value: "self", label: "Save yourself (no Injury risk, no benefit)", skipChecks: true },
      { value: "crew", label: "Try to save crewmates (roll DEX 8+ or Repair 8+)", detailPrompt: "Crew Contact (on success)" }
    ]
  },
  "Pirate:3": {
    label: "Gambling Ring decision",
    options: [
      { value: "skip", label: "Skip gambling ring (risk 0 benefits)", skipChecks: true },
      { value: "risk", label: "Risk 1 benefit & roll Carousing 8+ or Streetwise 8+" }
    ]
  },
  "Rogue:3": {
    label: "Rat! decision",
    options: [
      { value: "inform", label: "Inform on rival (+1 Benefit roll & Enemy)", benefitDelta: 1, detailPrompt: "Rival Enemy" },
      { value: "quiet", label: "Keep quiet (gain rival as Contact)", detailPrompt: "Rival Contact" }
    ]
  },
  "Rogue:6": {
    label: "Caught decision",
    options: [
      { value: "bribe", label: "Lose 1 Benefit roll (gain lawyer Contact)", benefitDelta: -1, skipChecks: true, detailPrompt: "Lawyer Contact" },
      { value: "trial", label: "Fight charges (roll Admin 8+ to avoid Prison)" }
    ]
  },
  "Rogue:10": {
    label: "Gambling Ring decision",
    options: [
      { value: "skip", label: "Skip gambling ring (risk 0 benefits)", skipChecks: true },
      { value: "risk", label: "Risk 1 benefit & roll Carousing 8+ or Streetwise 8+" }
    ]
  },
  "Scholar:6": {
    label: "Immoral Research decision",
    options: [
      { value: "accept", label: "Accept (gain Science, Deception, or Medicine)" },
      { value: "refuse", label: "Refuse (no skill)", skipSkillAward: true },
      { value: "whistle", label: "Blow the whistle (gain project lead Enemy)", skipSkillAward: true, detailPrompt: "Project lead Enemy" }
    ]
  },
  "Scholar:8": {
    label: "Confidential Project decision",
    options: [
      { value: "secret", label: "Keep secret (gain Science, Liaison, or Medicine)" },
      { value: "sell", label: "Sell results (+1 Benefit roll & organization Enemy)", skipSkillAward: true, benefitDelta: 1, detailPrompt: "Organization Enemy" }
    ]
  },
  "Scholar:9": {
    label: "Plagiarism decision",
    options: [
      { value: "exploit", label: "Exploit (+1 Benefit roll & Enemy)", benefitDelta: 1, detailPrompt: "Academic Enemy" },
      { value: "refuse", label: "Refuse (gain nothing)" }
    ]
  },
  "Scholar:10": {
    label: "Talent Grab decision",
    options: [
      { value: "escape", label: "Escape (roll DEX 8+ to avoid Injury)" },
      { value: "switch", label: "Change employers (+1 Benefit roll & Enemy)", benefitDelta: 1, skipChecks: true, detailPrompt: "Former employer Enemy" }
    ]
  },
  "Scout:3": {
    label: "Ambushed decision",
    options: [
      { value: "run", label: "Run (roll Piloting 8+ to escape)", allowedSkills: ["Piloting"] },
      { value: "fight", label: "Fight (roll Gunnery 8+ for DM+1 Benefit)", allowedSkills: ["Gunnery"] }
    ]
  },
  "Scout:11": {
    label: "Courier Duty reward",
    options: [
      { value: "skill", label: "Gain Liaison 1 or Steward 1" },
      { value: "contact", label: "Gain megacorporation Contact", skipSkillAward: true, detailPrompt: "Megacorporation Contact" }
    ]
  },
  "Prison:4": {
    label: "Gang Recruitment decision",
    options: [
      { value: "agree", label: "Join gang (gain criminal Contact)", skipChecks: true, detailPrompt: "Criminal Contact" },
      { value: "refuse", label: "Refuse (roll Melee Combat 8+)", detailPrompt: "Law enforcement Contact" }
    ]
  }
};

function getPrisonDefinition() {
  return typeof PRISON_EVENTS !== "undefined" ? PRISON_EVENTS : null;
}

function getCareerRankAtTerm(careerSkills, index, fallbackCareer, events = []) {
  let careerName = "";
  let termsInCareer = 0;
  let rankBase = 0;
  let eventRankBonus = 0;
  let rank = 0;
  for (let termIndex = 0; termIndex <= index; termIndex += 1) {
    const termEntry = careerSkills[termIndex];
    const nextCareer = termEntry?.career || fallbackCareer;
    if (termEntry?.isPrison || nextCareer.toLocaleLowerCase() === "prison") continue;
    if (nextCareer.toLocaleLowerCase() !== careerName.toLocaleLowerCase()) {
      rankBase = MILITARY_CAREERS.has(careerName.toLocaleLowerCase())
        && MILITARY_CAREERS.has(nextCareer.toLocaleLowerCase())
        ? rank
        : 0;
      careerName = nextCareer;
      termsInCareer = 1;
      eventRankBonus = 0;
    } else {
      termsInCareer += 1;
    }
    const ev = events[termIndex];
    const evDetail = ev?.roll ? getCareerEventEffect(nextCareer, Number(ev.roll)) : "";
    if (/\bgain one rank\b/i.test(evDetail)) eventRankBonus += 1;
    rank = rankBase + Math.floor(termsInCareer / 2) + eventRankBonus;
  }
  return Math.min(6, rank);
}

function allItems() {
  return [...BUILT_IN_ITEMS, ...items];
}

function isValidGeneration(generation) {
  const isText = (value) => typeof value === "string";
  const isValidRoll = (value, minimum, maximum) => isText(value)
    && (value === "" || (/^\d+$/.test(value) && Number(value) >= minimum && Number(value) <= maximum));
  const isValidConnectionDetails = (map) => map && typeof map === "object" && !Array.isArray(map)
    && Object.values(map).every((item) => item && typeof item === "object"
      && (item.name === undefined || isText(item.name))
      && (item.role === undefined || isText(item.role))
      && (item.notes === undefined || isText(item.notes)));
  const isOptionalIntRange = (val, min, max) => val === undefined
    || (Number.isInteger(val) && val >= min && val <= max);
  const isValidAdjustments = (adj) => adj && typeof adj === "object" && !Array.isArray(adj)
    && Object.entries(adj).every(([k, v]) => ATTRIBUTE_KEYS.includes(k) && Number.isInteger(v) && v >= -6 && v <= 6);
  const isRollEntry = (entry) => entry
    && isValidRoll(entry.roll, 2, 12)
    && isText(entry.outcome)
    && (entry.effect === undefined || isText(entry.effect))
    && (entry.career === undefined || isText(entry.career))
    && (entry.injury === undefined || typeof entry.injury === "boolean")
    && (entry.injuryRoll === undefined || isValidRoll(entry.injuryRoll, 2, 12))
    && (entry.injuryDetailRoll === undefined || isValidRoll(entry.injuryDetailRoll, 1, 6))
    && (entry.lifeRoll === undefined || isValidRoll(entry.lifeRoll, 2, 12))
    && (entry.lifeDetailRoll === undefined || isValidRoll(entry.lifeDetailRoll, 1, 6))
    && (entry.lifeSkillAward === undefined || isText(entry.lifeSkillAward))
    && (entry.lifeTraitAward === undefined || isText(entry.lifeTraitAward))
    && (entry.eventChoice === undefined || isText(entry.eventChoice))
    && (entry.detailNote === undefined || isText(entry.detailNote))
    && (entry.lifeDetailNote === undefined || isText(entry.lifeDetailNote))
    && (entry.lifeOutcomeKind === undefined || ["", "birth", "death", "heirloom"].includes(entry.lifeOutcomeKind))
    && isOptionalIntRange(entry.lifeWindfallCredits, 0, 10000000)
    && (entry.artifactName === undefined || isText(entry.artifactName))
    && (entry.artifactTechLevel === undefined || isText(entry.artifactTechLevel))
    && (entry.artifactEncumbrance === undefined || (Number.isFinite(entry.artifactEncumbrance) && entry.artifactEncumbrance >= 0 && entry.artifactEncumbrance <= 100))
    && (entry.artifactValue === undefined || isText(entry.artifactValue))
    && (entry.artifactNotes === undefined || isText(entry.artifactNotes))
    && (entry.artifactHidden === undefined || typeof entry.artifactHidden === "boolean")
    && (entry.artifactItemId === undefined || isText(entry.artifactItemId))
    && (entry.qualRoll === undefined || isValidRoll(entry.qualRoll, 2, 12))
    && isOptionalIntRange(entry.qualDm, -20, 20)
    && (entry.survivalRoll === undefined || isValidRoll(entry.survivalRoll, 2, 12))
    && isOptionalIntRange(entry.survivalDm, -20, 20)
    && (entry.advancementRoll === undefined || isValidRoll(entry.advancementRoll, 2, 12))
    && isOptionalIntRange(entry.advancementDm, -20, 20)
    && (entry.advancementRankGranted === undefined || typeof entry.advancementRankGranted === "boolean")
    && (entry.crisisCare === undefined || typeof entry.crisisCare === "boolean")
    && (entry.crisisResolution === undefined || ["", "debt", "paid", "muster"].includes(entry.crisisResolution))
    && isOptionalIntRange(entry.medicalBill, 0, 10000000)
    && (entry.riskedBenefits === undefined || (Number.isInteger(entry.riskedBenefits) && entry.riskedBenefits >= 0 && entry.riskedBenefits <= 20))
    && (entry.connectionDetails === undefined || isValidConnectionDetails(entry.connectionDetails))
    && (entry.lifeConnectionTargetId === undefined || isText(entry.lifeConnectionTargetId))
    && (entry.unusualMissingDays === undefined || isValidRoll(entry.unusualMissingDays, 0, 99))
    && (entry.psiScore === undefined || isValidRoll(entry.psiScore, 1, 18))
    && (entry.psiTalent === undefined || isText(entry.psiTalent))
    && (entry.psiNotes === undefined || isText(entry.psiNotes))
    && (entry.cyberAwards === undefined || (Array.isArray(entry.cyberAwards) && entry.cyberAwards.every(isText)))
    && (entry.lifeCyberAwards === undefined || (Array.isArray(entry.lifeCyberAwards) && entry.lifeCyberAwards.every(isText)))
    && (entry.termYears === undefined || isValidRoll(entry.termYears, 1, 6))
    && (entry.lifeChecks === undefined || (Array.isArray(entry.lifeChecks) && entry.lifeChecks.every((check) => check
      && isText(check.skill)
      && isValidRoll(check.roll, 2, 12)
      && Number.isInteger(check.dm)
      && check.dm >= -20
      && check.dm <= 20)))
    && (entry.skillAwards === undefined || (Array.isArray(entry.skillAwards) && entry.skillAwards.every(isText)))
    && (entry.skillAwardCheckIndex === undefined || entry.skillAwardCheckIndex === null
      || (Number.isInteger(entry.skillAwardCheckIndex) && entry.skillAwardCheckIndex >= 0))
    && (entry.skillAwardRequiresSuccess === undefined || typeof entry.skillAwardRequiresSuccess === "boolean")
    && (!entry.skillAwardRequiresSuccess
      || (Number.isInteger(entry.skillAwardCheckIndex) && Array.isArray(entry.checks) && entry.checks[entry.skillAwardCheckIndex] !== undefined))
    && (entry.skillChoicesLocked === undefined || typeof entry.skillChoicesLocked === "boolean")
    && (entry.checks === undefined || (Array.isArray(entry.checks) && entry.checks.every((check) => check
      && isText(check.skill)
      && (check.kind === undefined || ["skill", "characteristic"].includes(check.kind))
      && (check.skillLevel === undefined || (Number.isInteger(check.skillLevel) && check.skillLevel >= 0 && check.skillLevel <= 5))
      && isValidRoll(check.roll, 2, 12)
      && Number.isInteger(check.dm)
      && check.dm >= -20
      && check.dm <= 20)));
  const agingCount = generation && Math.max(0, generation.terms - 3);
  return generation
    && Number.isInteger(generation.terms)
    && generation.terms >= 0
    && generation.terms <= 7
    && Number.isInteger(generation.bonusBenefits)
    && generation.bonusBenefits >= 0
    && generation.bonusBenefits <= 20
    && Number.isInteger(generation.agingTechDm)
    && generation.agingTechDm >= 0
    && generation.agingTechDm <= 3
    && (generation.rollTermLength === undefined || typeof generation.rollTermLength === "boolean")
    && isText(generation.homeworldType)
    && isText(generation.homeworldSkill)
    && (generation.homeworldType === ""
      ? generation.homeworldSkill === ""
      : Object.hasOwn(HOMEWORLD_SKILLS, generation.homeworldType)
        && (generation.homeworldSkill === "" || HOMEWORLD_SKILLS[generation.homeworldType].includes(generation.homeworldSkill)))
    && Array.isArray(generation.events)
    && generation.events.length === generation.terms
    && generation.events.every((entry) => isRollEntry(entry) && (entry.career === undefined || isText(entry.career)))
    && Array.isArray(generation.aging)
    && generation.aging.length === agingCount
    && generation.aging.every((entry) => entry
      && Number.isInteger(entry.term)
      && entry.term >= 4
      && entry.term <= 7
      && isValidRoll(entry.roll, 2, 12)
      && (entry.adjustments === undefined || isValidAdjustments(entry.adjustments))
      && (entry.physicalPicks === undefined || (Array.isArray(entry.physicalPicks) && entry.physicalPicks.every((p) => p === "" || ATTRIBUTE_KEYS.includes(p))))
      && (entry.mentalPick === undefined || entry.mentalPick === "" || ["int", "edu", "soc"].includes(entry.mentalPick))
      && (entry.crisisTriggered === undefined || typeof entry.crisisTriggered === "boolean")
      && (entry.crisisResolution === undefined || ["", "debt", "paid", "muster"].includes(entry.crisisResolution))
      && isOptionalIntRange(entry.medicalBill, 0, 10000000)
      && isRollEntry(entry))
    && Array.isArray(generation.benefits)
    && generation.benefits.length >= 1
    && generation.benefits.length <= 30
    && generation.benefits.every((entry) => entry
      && ["cash", "material", "rank"].includes(entry.table)
      && isValidRoll(entry.roll, 1, 6)
      && isText(entry.outcome)
      && (entry.dm === undefined || (Number.isInteger(entry.dm) && entry.dm >= -10 && entry.dm <= 15))
      && (entry.manualDm === undefined || (Number.isInteger(entry.manualDm) && entry.manualDm >= -5 && entry.manualDm <= 5))
      && (entry.appliedModifiers === undefined || (Array.isArray(entry.appliedModifiers) && entry.appliedModifiers.every(isText)))
      && (entry.connectionName === undefined || isText(entry.connectionName))
      && (entry.connectionNotes === undefined || isText(entry.connectionNotes)))
    && (generation.socContacts === undefined || (Array.isArray(generation.socContacts)
      && generation.socContacts.every((entry) => entry && typeof entry === "object"
        && (entry.name === undefined || isText(entry.name))
        && (entry.notes === undefined || isText(entry.notes)))))
    && Array.isArray(generation.traits)
    && generation.traits.length <= Math.ceil(generation.terms / 2) + 2
    && generation.traits.every(isText)
    && (generation.trackedCareer === undefined || isText(generation.trackedCareer))
    && (generation.musteredOut === undefined || typeof generation.musteredOut === "boolean")
    && (generation.ironMan === undefined || typeof generation.ironMan === "boolean")
    && (generation.skillAdjustments === undefined || (Array.isArray(generation.skillAdjustments)
      && generation.skillAdjustments.every((entry) => entry
        && isText(entry.skill)
        && Number.isInteger(entry.delta)
        && entry.delta >= -5
        && entry.delta <= 5)))
    && (generation.careerSkills === undefined
      || (Array.isArray(generation.careerSkills)
        && generation.careerSkills.length === generation.terms
        && generation.careerSkills.every((entry, index) => entry
          && entry.term === index + 1
          && (entry.career === undefined || isText(entry.career))
          && (entry.isPrison === undefined || typeof entry.isPrison === "boolean")
          && (entry.prisonReturnCareer === undefined || isText(entry.prisonReturnCareer))
          && (entry.advancementGranted === undefined || typeof entry.advancementGranted === "boolean")
          && isText(entry.service)
          && Array.isArray(entry.picks)
          && entry.picks.every(isText)
          && (entry.characteristicIncrease === undefined
            || entry.characteristicIncrease === ""
            || ATTRIBUTE_KEYS.includes(entry.characteristicIncrease)))));
}

function saveCharacters() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "?";
}

function showNotice(message, isError = false, persistent = false, target = notice) {
  target.textContent = message;
  target.classList.toggle("error", isError);
  target.hidden = false;
  window.clearTimeout(target.noticeTimeoutId);
  if (!persistent) {
    target.noticeTimeoutId = window.setTimeout(() => {
      target.hidden = true;
    }, 4500);
  }
}

function getCampaignCharacters() {
  if (!window.CampaignStore) return characters;
  const isPlayer = window.CampaignStore.isPlayerView();
  return characters.filter((character) => (
    window.CampaignStore.belongsToActiveCampaign(character) && (!isPlayer || !character.hiddenFromPlayers)
  ));
}

function getVisibleCatalogItems() {
  const catalog = allItems();
  if (!window.CampaignStore || !window.CampaignStore.isPlayerView()) return catalog;
  return catalog.filter((item) => !window.CampaignStore.isItemHiddenForPlayers(item));
}

function render() {
  const activeCharacters = getCampaignCharacters();
  const visibleItems = getVisibleCatalogItems();
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filtered = activeCharacters.filter((character) => {
    const searchable = [
      character.name,
      character.species,
      character.homeworld,
      character.career
    ].join(" ").toLocaleLowerCase();
    return searchable.includes(query);
  });

  document.querySelector("#crew-total").textContent = String(activeCharacters.length);
  document.querySelector("#nav-character-count").textContent = String(activeCharacters.length);
  document.querySelector("#career-total").textContent = String(
    activeCharacters.filter((character) => character.career.trim() || character.history.trim()).length
  );
  exportButton.disabled = characters.length === 0 && allItems().length === 0 && ShipManager.getAllSaved().length === 0;
  document.querySelector("#nav-item-count").textContent = String(visibleItems.length);
  document.querySelector("#catalog-count").textContent = String(visibleItems.length);
  emptyState.hidden = activeCharacters.length > 0 || query.length > 0;
  noResults.hidden = activeCharacters.length === 0 || filtered.length > 0;
  grid.hidden = filtered.length === 0;
  grid.innerHTML = filtered.map(renderCard).join("");
  renderItems();
  ShipManager.render();
  window.dispatchEvent(new Event("wayfarer:characters-changed"));
}

function setCharacterFormError(message = "") {
  const error = document.querySelector("#character-form-error");
  error.textContent = message;
  error.hidden = message === "";
  if (message) error.scrollIntoView({ block: "center", behavior: "smooth" });
}

function renderCard(character) {
  const derived = window.CampaignStore
    ? window.CampaignStore.getCharacterDerivedHealth(character, getInventoryItem)
    : null;
  const attributeHtml = ATTRIBUTE_KEYS.map((key, index) => {
    const raw = character.attributes[key];
    const eff = derived ? derived.effective[key] : Number(raw || 0);
    const boosted = derived && raw !== "" && eff !== Number(raw);
    const value = raw === "" ? "—" : boosted ? `${eff}*` : escapeHtml(raw);
    return `<div class="card-attribute" title="${boosted ? `Base ${escapeHtml(raw)}, augmented ${eff}` : ""}"><span>${ATTRIBUTE_LABELS[index]}</span><strong>${value}</strong></div>`;
  }).join("");
  const details = [
    character.species,
    character.age === "" ? "" : `Age ${escapeHtml(character.age)}`,
    character.homeworld
  ].filter(Boolean);
  const career = character.career || "Career not set";
  const skillCount = character.skills.filter(Boolean).length;
  const load = getEncumbrance(character);
  const armor = (character.inventory || []).filter((entry) => entry.worn && (getInventoryItem(entry.itemId)?.category || entry.category) === "Armor");
  const armorSummary = armor.map((entry) => {
    const item = getInventoryItem(entry.itemId);
    const label = item ? item.name : entry.name;
    const prot = item?.protection ?? entry.protection;
    if (/energy shield/i.test(label)) return `${label} (Negates 1 hit)`;
    return prot ? `${label} · AR ${prot}` : label;
  }).filter(Boolean);
  if (derived && derived.effects.cyberArmor > 0) {
    armorSummary.push(`Subdermal/Cyber +${derived.effects.cyberArmor}`);
  }
  const weaponEntries = (character.inventory || []).filter((entry) => (getInventoryItem(entry.itemId)?.category || entry.category) === "Weapons");
  const hasEquippedWeapon = weaponEntries.some((entry) => entry.worn);
  const weaponSummary = weaponEntries
    .map((entry) => {
      const item = getInventoryItem(entry.itemId);
      if (!item || item.category !== "Weapons") return "";
      const bits = [item.damage ? `${item.damage}` : "", item.range ? `${item.range}m` : ""].filter(Boolean);
      const eqTag = entry.worn ? " [Equipped]" : (hasEquippedWeapon ? " [Stowed]" : "");
      return `${entry.quantity > 1 ? `${entry.quantity}× ` : ""}${item.name}${bits.length ? ` (${bits.join(", ")})` : ""}${eqTag}`;
    })
    .filter(Boolean);
  const healthLine = derived
    ? `<div class="character-vitals-line">
        <span>STA <strong>${derived.stamina}/${derived.maxStamina}</strong></span>
        <span>LB <strong>${derived.lifeblood}/${derived.maxLifeblood}</strong></span>
        <span>CR <strong>${derived.credits.toLocaleString()}</strong></span>
        ${derived.medicalDebt > 0 ? `<span class="vitals-debt">DEBT <strong>Cr ${derived.medicalDebt.toLocaleString()}</strong></span>` : ""}
        ${derived.totalArmor ? `<span>AR <strong>${derived.totalArmor}</strong></span>` : ""}
      </div>
      ${derived.statusTags.length ? `<div class="character-load load-heavy">${derived.statusTags.map(escapeHtml).join(" · ")}</div>` : ""}`
    : "";

  const isPlayer = window.CampaignStore?.isPlayerView();
  const gmHiddenNote = !isPlayer && character.hiddenFromPlayers
    ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>`
    : "";
  const contactCount = (character.contacts || []).length;
  const enemyCount = (character.enemies || []).length;
  const hasPsi = Boolean(character.psionics?.trained || Number(character.psionics?.psi) > 0 || (character.traits || []).includes("Latent Psion"));
  const normPsi = window.PhaseBRules?.normalizeCharacterPsionics
    ? window.PhaseBRules.normalizeCharacterPsionics(character)
    : null;
  const talentLabel = normPsi?.talents?.length
    ? normPsi.talents.join(", ")
    : (character.psionics?.talent || "");
  const psiTag = hasPsi
    ? `PSI <strong>${Number(character.psionics?.psiCurrent ?? character.psionics?.psi ?? 1)}/${Number(character.psionics?.psi || 1)}</strong>${talentLabel ? ` (${escapeHtml(talentLabel)})` : ""}`
    : "";
  const networkTag = contactCount || enemyCount
    ? `${contactCount ? `${contactCount} contact${contactCount === 1 ? "" : "s"}` : ""}${contactCount && enemyCount ? " · " : ""}${enemyCount ? `${enemyCount} enem${enemyCount === 1 ? "y" : "ies"}` : ""}`
    : "";
  const extraCardLine = (psiTag || networkTag)
    ? `<div class="character-load">${[psiTag, networkTag ? escapeHtml(networkTag) : ""].filter(Boolean).join(" · ")}</div>`
    : "";

  return `<article class="character-card ${!isPlayer && character.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
    <button class="card-main" type="button" data-edit="${escapeHtml(character.id)}" aria-label="Open character sheet for ${escapeHtml(character.name)}">
      <div class="card-top">
        <span class="avatar" aria-hidden="true">${escapeHtml(getInitials(character.name))}</span>
        <span>
          <span class="card-label">CREW MEMBER${gmHiddenNote}</span>
          <span class="character-name">${escapeHtml(character.name)}</span>
        </span>
        <span class="card-edit-icon" aria-hidden="true">↗</span>
      </div>
      <span class="card-meta">${details.length
        ? details.map((detail) => `<span class="meta-item"><span class="meta-symbol" aria-hidden="true">·</span>${escapeHtml(detail)}</span>`).join("")
        : `<span class="meta-item">No profile details yet</span>`}</span>
    </button>
    <div class="card-attributes">${attributeHtml}</div>
    ${healthLine}
    <div class="card-bottom"><span class="career-pill">${escapeHtml(career)}</span><span class="skill-count">${skillCount} skill${skillCount === 1 ? "" : "s"}</span></div>
    ${armorSummary.length ? `<div class="character-load">Protection: ${armorSummary.map(escapeHtml).join(" · ")}</div>` : ""}
    ${weaponSummary.length ? `<div class="character-load">Weapons: ${weaponSummary.map(escapeHtml).join(" · ")}</div>` : ""}
    ${extraCardLine}
    <div class="character-load ${load.statusClass}">${load.used} / ${load.lightLimit} items · ${escapeHtml(load.label)}</div>
    <div class="card-actions">
      <button class="text-button ship-edit-button" type="button" data-open-active-char="${escapeHtml(character.id)}">Active desk</button>
      ${derived && derived.lifeblood <= 0 ? `<button class="text-button" type="button" data-open-cheating-death="${escapeHtml(character.id)}">Cheating Death!</button>` : ""}
      ${!isPlayer ? `<button class="text-button" type="button" data-toggle-char-hidden="${escapeHtml(character.id)}">${character.hiddenFromPlayers ? "Show to players" : "Hide from players"}</button>` : ""}
      <button class="text-button" type="button" data-delete="${escapeHtml(character.id)}" aria-label="Delete ${escapeHtml(character.name)}">Remove character</button>
    </div>
  </article>`;
}

function getCharacteristicDm(score) {
  if (!Number.isFinite(score)) return 0;
  if (score <= 2) return -2;
  if (score <= 5) return -1;
  return Math.floor((score - 6) / 3);
}

function effectiveItemEncumbrance(entry) {
  return entry.worn && entry.wornEncumbrance !== null
    ? entry.wornEncumbrance
    : entry.encumbrance;
}

function getEncumbrance(character) {
  const baseStrength = Number(character.attributes.str || 0);
  const cyberInfo = window.CampaignStore
    ? window.CampaignStore.getEffectiveCharacteristics(character, getInventoryItem)
    : null;
  const effectiveStrength = cyberInfo
    ? cyberInfo.effective.str + (cyberInfo.effects.hasCyberlegs ? 4 : 0)
    : baseStrength;
  const lightLimit = Math.max(1, 7 + getCharacteristicDm(effectiveStrength));
  const inventory = character.inventory || [];
  const used = inventory.reduce((total, entry) => total + effectiveItemEncumbrance(entry) * entry.quantity, 0);
  const capacityMultiplier = inventory.reduce((multiplier, entry) => (
    entry.worn ? Math.max(multiplier, entry.capacityMultiplier) : multiplier
  ), 1);
  const heavyLimit = lightLimit * 3 * capacityMultiplier;
  if (used <= lightLimit * capacityMultiplier) {
    return { used, lightLimit: lightLimit * capacityMultiplier, heavyLimit, label: "Light load", statusClass: "load-light" };
  }
  if (used <= heavyLimit) {
    return { used, lightLimit: lightLimit * capacityMultiplier, heavyLimit, label: "Heavy load · DM-2 physical tasks, one move action", statusClass: "load-heavy" };
  }
  return { used, lightLimit: lightLimit * capacityMultiplier, heavyLimit, label: "Over capacity", statusClass: "load-over" };
}

function getInventoryItem(itemId) {
  return allItems().find((item) => item.id === itemId);
}

function renderInventory() {
  const availableItems = getVisibleCatalogItems().slice().sort((left, right) => left.name.localeCompare(right.name));
  const previousSelection = inventoryItemSelect.value;
  inventoryItemSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = availableItems.length ? "Select an item" : "No catalog items";
  inventoryItemSelect.append(placeholder);
  availableItems.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    const optionSummary = item.category === "Armor" && item.protection
      ? ` · Protection ${item.protection}`
      : item.category === "Weapons"
        ? [item.damage ? `Dmg ${item.damage}` : "", item.range ? `${item.range}m` : "", item.aspects || ""].filter(Boolean).map((s) => ` · ${s}`).join("")
        : "";
    option.textContent = `${item.name}${optionSummary}`;
    inventoryItemSelect.append(option);
  });
  inventoryItemSelect.value = availableItems.some((item) => item.id === previousSelection) ? previousSelection : "";
  document.querySelector("#add-inventory-item-button").disabled = availableItems.length === 0;

  inventoryList.innerHTML = currentInventory.map((entry, index) => {
    const item = getInventoryItem(entry.itemId);
    const name = item ? item.name : entry.name;
    const unitLoad = effectiveItemEncumbrance(entry);
    const itemCategory = item ? item.category : entry.category;
    const isArmor = itemCategory === "Armor";
    const isWeapon = itemCategory === "Weapons";
    const canWear = entry.wornEncumbrance !== null || isArmor || isWeapon;
    const wearLabel = isWeapon ? "Equipped" : "Worn";
    const weaponMeta = item && item.category === "Weapons"
      ? [item.damage ? `Dmg ${item.damage}` : "", item.range ? `Range ${item.range}` : "", item.aspects || ""].filter(Boolean).join(" · ")
      : "";
    return `<article class="inventory-row">
      <div class="inventory-item-name">
        <strong>${escapeHtml(name)}</strong>
        <small>${entry.category === "Cybernetics" ? `${entry.cyberPoints || 0} Cybernetic Point${entry.cyberPoints === 1 ? "" : "s"}` : `${unitLoad} item${unitLoad === 1 ? "" : "s"} each`}${weaponMeta ? ` · ${escapeHtml(weaponMeta)}` : ""}${entry.skill ? ` · ${escapeHtml(entry.skill)}` : ""}${item && item.protection ? ` · Protection ${escapeHtml(String(item.protection))}` : ""}</small>
      </div>
      <label class="inventory-quantity-control">
        <span class="visually-hidden">Quantity of ${escapeHtml(name)}</span>
        <input type="number" min="1" max="999" value="${entry.quantity}" data-inventory-quantity="${index}">
      </label>
      ${canWear
        ? `<label class="inventory-worn-control"><input type="checkbox" data-inventory-worn="${index}" ${entry.worn ? "checked" : ""}><span>${wearLabel}</span></label>`
        : ""}
      <button class="text-button" type="button" data-remove-inventory="${index}" aria-label="Remove ${escapeHtml(name)}">Remove</button>
    </article>`;
  }).join("");

  const summary = getEncumbrance({
    attributes: Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, form.elements.namedItem(key).value])),
    inventory: currentInventory
  });
  const cyberneticPoints = getCyberneticPoints(currentInventory);
  encumbranceSummary.className = `encumbrance-summary ${summary.statusClass}`;
  encumbranceSummary.innerHTML = `<strong>${summary.used} / ${summary.lightLimit} major items · ${summary.label}</strong>
    <span>STR DM ${getCharacteristicDm(Number(form.elements.namedItem("str").value || 0)) >= 0 ? "+" : ""}${getCharacteristicDm(Number(form.elements.namedItem("str").value || 0))}. Light load: up to 7 + STR DM. Heavy load: above light load to three times that limit; apply DM-2 to physical task throws and allow at most one move action per combat round.</span>
    <strong class="${cyberneticPoints > 6 ? "cybernetic-over-limit" : ""}">Cybernetic implants: ${cyberneticPoints} / 6 CP${cyberneticPoints > 6 ? " · Cyber-dissociation: DM-2 to social skill throws (no penalty when intimidating)" : ""}</strong>`;
}

function addInventoryItem() {
  const item = getInventoryItem(inventoryItemSelect.value);
  const quantity = Number(inventoryItemQuantity.value);
  if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) return;

  const existing = currentInventory.find((entry) => entry.itemId === item.id && !entry.worn);
  if (existing) {
    existing.quantity = Math.min(999, existing.quantity + quantity);
  } else {
    currentInventory.push({
      itemId: item.id,
      name: item.name,
      quantity,
      encumbrance: item.encumbrance ?? 1,
      wornEncumbrance: item.wornEncumbrance ?? null,
      capacityMultiplier: item.capacityMultiplier ?? 1,
      category: item.category,
      cyberPoints: getCyberPointCost(item),
      protection: item.protection ? String(item.protection) : "",
      skill: item.skill || "",
      worn: false
    });
  }
  renderInventory();
}

function updateInventoryEntry(event) {
  const quantityInput = event.target.closest("[data-inventory-quantity]");
  const wornInput = event.target.closest("[data-inventory-worn]");
  if (quantityInput) {
    const entry = currentInventory[Number(quantityInput.dataset.inventoryQuantity)];
    const quantity = Number(quantityInput.value);
    if (entry && Number.isInteger(quantity) && quantity >= 1 && quantity <= 999) {
      entry.quantity = quantity;
    }
    renderInventory();
  } else if (wornInput) {
    const idx = Number(wornInput.dataset.inventoryWorn);
    const entry = currentInventory[idx];
    if (entry) {
      entry.worn = wornInput.checked;
      const item = getInventoryItem(entry.itemId);
      const entryCat = item ? item.category : entry.category;
      const entryName = item ? item.name : entry.name;
      if (entry.worn && entryCat === "Armor" && !/energy shield/i.test(entryName)) {
        currentInventory.forEach((other, otherIdx) => {
          if (otherIdx === idx || !other.worn) return;
          const otherItem = getInventoryItem(other.itemId);
          const otherCat = otherItem ? otherItem.category : other.category;
          const otherName = otherItem ? otherItem.name : other.name;
          if (otherCat === "Armor" && !/energy shield/i.test(otherName)) {
            other.worn = false;
          }
        });
      }
      renderInventory();
    }
  }
}

function removeInventoryItem(event) {
  const button = event.target.closest("[data-remove-inventory]");
  if (!button) return;
  currentInventory.splice(Number(button.dataset.removeInventory), 1);
  renderInventory();
}

function renderWeaponAspectReference() {
  if (!weaponAspectGrid || typeof WEAPON_ASPECT_DESCRIPTIONS === "undefined") return;
  weaponAspectGrid.innerHTML = Object.entries(WEAPON_ASPECT_DESCRIPTIONS)
    .map(([name, desc]) => `<div class="weapon-aspect-item"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(desc)}</span></div>`)
    .join("");
}

function renderTechLevelsReference() {
  const tlGrid = document.querySelector("#tech-levels-grid");
  if (!tlGrid || !window.WorldRules?.TECH_LEVELS) return;
  const activeWorld = window.CampaignStore?.getActiveWorld?.();
  const activeTl = activeWorld && activeWorld.techLevel !== null && activeWorld.techLevel !== undefined
    ? Number(activeWorld.techLevel)
    : null;
  const metaEl = document.querySelector("#tech-levels-drawer-meta");
  const summaryEl = document.querySelector("#items-world-tl-summary");
  if (metaEl) {
    metaEl.textContent = activeWorld
      ? `Active World: ${activeWorld.name} · TL ${activeTl !== null ? activeTl : "None"} (Starport ${activeWorld.starport})`
      : "Set an active world in GM Tools → Worlds to flag off-world 2× pricing";
  }
  if (summaryEl && activeWorld) {
    const isolated = activeWorld.starport === "E" || activeWorld.starport === "X";
    summaryEl.innerHTML = `<strong>${escapeHtml(activeWorld.name)} (${escapeHtml(window.WorldRules.formatUwp(activeWorld))})</strong> · Local Tech Level <strong>${activeTl !== null ? activeTl : "None"}</strong> (${isolated ? "Frontier/No Starport — off-world high-TL gear may be unavailable locally" : "Interstellar trade — items above local TL normally cost 2× Cr"}).`;
  }
  tlGrid.innerHTML = window.WorldRules.TECH_LEVELS
    .map((row) => `<div class="weapon-aspect-item ${activeTl === row.tl ? "is-active-tl-row" : ""}"><strong>TL ${row.tl}${activeTl === row.tl ? " · ACTIVE WORLD" : ""}</strong><span>${escapeHtml(row.characteristics)}${row.historical && row.historical !== "—" ? ` <em>(${escapeHtml(row.historical)})</em>` : ""}</span></div>`)
    .join("");
}

function renderItems() {
  renderTechLevelsReference();
  const query = itemSearchInput.value.trim().toLocaleLowerCase();
  const category = itemCategoryFilter.value;
  const sourceFilter = itemSourceFilter ? itemSourceFilter.value : "";
  const catalog = getVisibleCatalogItems();

  if (itemSubgroupFilter) {
    const previousSubgroup = itemSubgroupFilter.value;
    const subgroupCandidates = catalog
      .filter((item) => (!category || item.category === category) && item.group)
      .map((item) => item.group);
    const subgroups = [...new Set(subgroupCandidates)];
    itemSubgroupFilter.replaceChildren();
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = category === "Weapons" ? "All weapon types" : "All types";
    itemSubgroupFilter.append(allOpt);
    subgroups.forEach((groupName) => {
      const opt = document.createElement("option");
      opt.value = groupName;
      opt.textContent = groupName;
      itemSubgroupFilter.append(opt);
    });
    itemSubgroupFilter.hidden = !category || subgroups.length === 0;
    itemSubgroupFilter.value = !itemSubgroupFilter.hidden && subgroups.includes(previousSubgroup) ? previousSubgroup : "";
  }

  const subgroup = itemSubgroupFilter && !itemSubgroupFilter.hidden ? itemSubgroupFilter.value : "";
  const filtered = catalog.filter((item) => {
    const searchable = [
      item.name,
      item.category,
      item.group || "",
      item.damage || "",
      item.range || "",
      item.aspects || "",
      item.skill || "",
      item.description || "",
      item.reference || ""
    ].join(" ").toLocaleLowerCase();
    const matchesQuery = searchable.includes(query);
    const matchesCategory = !category || item.category === category;
    const matchesSubgroup = !subgroup || item.group === subgroup;
    const isBuiltIn = BUILT_IN_ITEM_IDS.has(item.id);
    const matchesSource = !sourceFilter
      || (sourceFilter === "builtin" && isBuiltIn)
      || (sourceFilter === "custom" && !isBuiltIn);
    return matchesQuery && matchesCategory && matchesSubgroup && matchesSource;
  });

  const itemEmptyState = document.querySelector("#item-empty-state");
  const itemNoResults = document.querySelector("#item-no-results");
  const countBadge = document.querySelector("#catalog-count");
  if (countBadge) {
    countBadge.textContent = filtered.length === catalog.length
      ? String(catalog.length)
      : `${filtered.length}/${catalog.length}`;
  }

  itemEmptyState.hidden = catalog.length > 0 || query.length > 0 || category !== "" || sourceFilter !== "";
  itemNoResults.hidden = catalog.length === 0 || filtered.length > 0;
  itemGrid.hidden = filtered.length === 0;
  itemGrid.innerHTML = filtered.map(renderItemCard).join("");
}

function syncCharacteristicControls() {
  const isSheet = Boolean(editingCharacterId);
  const isCustom = customCharacteristicsInput.checked;
  const useSelects = !isSheet && !isCustom;
  const currentValues = Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, form.elements.namedItem(key).value]));

  ATTRIBUTE_KEYS.forEach((key) => {
    const input = form.elements.namedItem(key);
    const select = form.querySelector(`[data-array-select="${key}"]`);
    if (!input || !select) return;
    if (useSelects) {
      const otherValues = new Set(
        ATTRIBUTE_KEYS.filter((otherKey) => otherKey !== key)
          .map((otherKey) => currentValues[otherKey])
          .filter(Boolean)
      );
      const ownVal = currentValues[key];
      const allowedOptions = STANDARD_ARRAY_SCORES.filter((score) => !otherValues.has(String(score)) || ownVal === String(score));
      select.replaceChildren();
      const blankOption = document.createElement("option");
      blankOption.value = "";
      blankOption.textContent = "Pick…";
      select.append(blankOption);
      allowedOptions.forEach((score) => {
        const option = document.createElement("option");
        option.value = String(score);
        option.textContent = String(score);
        select.append(option);
      });
      const validOwn = STANDARD_ARRAY_SCORES.includes(Number(ownVal)) && !otherValues.has(ownVal) ? ownVal : "";
      select.value = validOwn;
      if (input.value !== validOwn) input.value = validOwn;
      select.hidden = false;
      select.required = true;
      select.disabled = false;
      input.hidden = true;
      input.required = false;
      input.setCustomValidity("");
    } else {
      select.hidden = true;
      select.required = false;
      select.setCustomValidity("");
      input.hidden = false;
      input.required = !isSheet;
      input.readOnly = isSheet;
    }
  });

  const poolStatus = document.querySelector("#array-pool-status");
  if (poolStatus) {
    if (!useSelects) {
      poolStatus.hidden = true;
    } else {
      const assigned = new Set(ATTRIBUTE_KEYS.map((key) => form.elements.namedItem(key).value).filter(Boolean));
      const remaining = STANDARD_ARRAY_SCORES.filter((score) => !assigned.has(String(score)));
      poolStatus.hidden = false;
      poolStatus.textContent = remaining.length
        ? `Remaining standard scores: ${remaining.join(", ")}`
        : "All standard scores (5, 6, 7, 8, 9, and 10) assigned.";
    }
  }
}

function randomizeStandardArray() {
  const pool = STANDARD_ARRAY_SCORES.slice();
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  ATTRIBUTE_KEYS.forEach((key, index) => {
    form.elements.namedItem(key).value = String(pool[index]);
  });
  syncCharacteristicControls();
  validateCharacteristics(true);
  renderInventory();
  renderGenerationRows(readGeneration());
  updateSkillCheckModifiers();
}

function clearStandardArray() {
  ATTRIBUTE_KEYS.forEach((key) => {
    form.elements.namedItem(key).value = "";
  });
  syncCharacteristicControls();
  validateCharacteristics(false);
  renderInventory();
  renderGenerationRows(readGeneration());
  updateSkillCheckModifiers();
}

function validateCharacteristics(showError = true) {
  const isSheet = Boolean(editingCharacterId);
  const useSelects = !isSheet && !customCharacteristicsInput.checked;
  const inputs = ATTRIBUTE_KEYS.map((key) => form.elements.namedItem(key));
  const selects = ATTRIBUTE_KEYS.map((key) => form.querySelector(`[data-array-select="${key}"]`));
  const values = inputs.map((input) => input.value);
  const isStandardArray = values.every((value) => value !== "")
    && values.every((value) => Number.isInteger(Number(value)) && Number(value) >= 5 && Number(value) <= 10)
    && new Set(values).size === 6;
  const isCustomValid = values.every((value) => value !== "" && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 99);
  const isValid = isSheet || (customCharacteristicsInput.checked ? isCustomValid : isStandardArray);
  const message = isValid
    ? ""
    : customCharacteristicsInput.checked
      ? "Enter an integer score (1–99) for every characteristic."
      : "Assign each standard score (5, 6, 7, 8, 9, and 10) to a characteristic, or check Allow custom characteristics.";
  const error = document.querySelector("#characteristic-error");
  error.textContent = showError ? message : "";
  error.hidden = !showError || message === "";
  inputs.forEach((input) => input.setCustomValidity(useSelects ? "" : message));
  selects.forEach((select) => { if (select) select.setCustomValidity(useSelects ? message : ""); });
  return isValid;
}

function parseRollableDamage(damageText) {
  const match = String(damageText || "").trim().match(/^(\d+)D([+-]\d+)?$/i);
  if (!match) return null;
  const count = Number(match[1]);
  const mod = match[2] ? Number(match[2]) : 0;
  if (!Number.isInteger(count) || count < 1 || count > 24) return null;
  return { count, mod };
}

function getItemCategoryGlyph(category) {
  return ({
    Weapons: "⚔",
    Armor: "◈",
    Cybernetics: "✳",
    Pharmaceuticals: "✚",
    Robots: "⚙",
    Vehicles: "⌁"
  })[category] || "▤";
}

function renderItemCard(item) {
  const isBuiltIn = BUILT_IN_ITEM_IDS.has(item.id);
  const isPlayer = window.CampaignStore?.isPlayerView();
  const isHidden = window.CampaignStore?.isItemHiddenForPlayers(item);
  const cyberPoints = getCyberPointCost(item);
  const dmgSpec = parseRollableDamage(item.damage);
  const activeWorld = window.CampaignStore?.getActiveWorld?.();
  const worldTl = activeWorld && activeWorld.techLevel !== null && activeWorld.techLevel !== undefined
    ? Number(activeWorld.techLevel)
    : null;
  const itemTlNum = item.techLevel === "" || item.techLevel === null || item.techLevel === undefined ? null : Number(item.techLevel);
  const aboveWorldTl = worldTl !== null && itemTlNum !== null && Number.isFinite(itemTlNum) && itemTlNum > worldTl;
  const offWorldCostNote = aboveWorldTl
    ? `Off-world TL (${item.cost !== "" && Number.isFinite(Number(item.cost)) ? `2× = Cr ${(Number(item.cost) * 2).toLocaleString()}` : "2× cost"})`
    : "";

  const isVehicle = item.category === "Vehicles";
  const details = [
    item.techLevel === "" ? "" : `TL ${escapeHtml(item.techLevel)}`,
    item.cost === "" ? "" : `Cr ${Number(item.cost).toLocaleString()}`,
    offWorldCostNote,
    item.damage ? `Dmg ${escapeHtml(item.damage)}` : "",
    item.range ? `Range ${escapeHtml(item.range)}${isVehicle ? "" : "m"}` : "",
    item.magazine ? `Mag ${escapeHtml(item.magazine)}` : "",
    item.ammoCost ? `Ammo ${escapeHtml(item.ammoCost)}` : "",
    item.avHits ? `${escapeHtml(item.avHits)} AV hits` : "",
    isVehicle ? "" : `${item.encumbrance ?? 1} item${item.encumbrance === 1 ? "" : "s"}`,
    item.cyberGrade ? `Grade ${escapeHtml(item.cyberGrade)} · ${cyberPoints} CP` : "",
    item.protection ? `${isVehicle ? "Armor" : "Protection"} ${escapeHtml(String(item.protection))}` : "",
    item.skill ? escapeHtml(item.skill) : "",
    isVehicle && item.agility !== undefined ? `Agility ${item.agility >= 0 ? `+${item.agility}` : item.agility}` : "",
    isVehicle && item.speed ? `Speed ${escapeHtml(String(item.speed))}` : "",
    isVehicle && item.crew ? `Crew ${escapeHtml(String(item.crew))}` : "",
    isVehicle && item.passengers ? `Pax ${escapeHtml(String(item.passengers))}` : "",
    isVehicle && item.cargo ? `Cargo ${escapeHtml(String(item.cargo))}` : "",
    isVehicle && item.weapons ? `Weapons: ${escapeHtml(String(item.weapons))}` : "",
    isVehicle && item.features ? `Features: ${escapeHtml(String(item.features))}` : "",
    item.capacityMultiplier > 1 ? `Capacity ×${item.capacityMultiplier} when worn` : "",
    item.aspects ? `Aspects: ${escapeHtml(item.aspects)}` : ""
  ].filter(Boolean);
  const rollDmgBtn = dmgSpec
    ? `<button class="text-button" type="button" data-roll-item-damage="${escapeHtml(item.id)}">Roll ${escapeHtml(item.damage)}</button>`
    : "";
  return `<article class="character-card item-card ${!isPlayer && isHidden ? "is-gm-hidden-card" : ""}">
    <div class="item-card-content">
      <div class="card-top">
        <span class="avatar item-avatar" aria-hidden="true">${getItemCategoryGlyph(item.category)}</span>
        <span class="item-title-group">
          <span class="card-label">${escapeHtml(item.category.toLocaleUpperCase())}${item.group ? ` · ${escapeHtml(item.group.toLocaleUpperCase())}` : ""}${isBuiltIn ? " · BUILT-IN" : ""}${!isPlayer && isHidden ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>` : ""}</span>
          <strong class="character-name">${escapeHtml(item.name)}</strong>
        </span>
      </div>
      <div class="item-meta">${details.length
        ? details.map((detail) => `<span>${detail}</span>`).join("")
        : "<span>No tech level or cost recorded</span>"}</div>
      ${item.description ? `<p class="item-description">${escapeHtml(item.description)}</p>` : ""}
      ${item.reference ? `<p class="item-reference">${escapeHtml(item.reference)}</p>` : ""}
    </div>
    ${isBuiltIn
      ? `<div class="card-actions"><span class="item-built-in-note">Catalog entry</span>${rollDmgBtn}${!isPlayer ? `<button class="text-button" type="button" data-toggle-item-hidden="${escapeHtml(item.id)}">${isHidden ? "Show to players" : "Hide from players"}</button>` : ""}</div>`
      : `<div class="card-actions">
        ${rollDmgBtn}
        ${!isPlayer ? `<button class="text-button" type="button" data-toggle-item-hidden="${escapeHtml(item.id)}">${isHidden ? "Show to players" : "Hide from players"}</button>` : ""}
        <button class="text-button item-edit-button" type="button" data-edit-item="${escapeHtml(item.id)}">Edit</button>
        <button class="text-button" type="button" data-delete-item="${escapeHtml(item.id)}">Remove item</button>
      </div>`}
  </article>`;
}

function getCyberPointCost(item) {
  if (Number.isInteger(item.cyberPoints)) return item.cyberPoints;
  return ({ A: 0, B: 1, C: 2, R: 3 })[item.cyberGrade] || 0;
}

function openItemEditor(item = null) {
  itemForm.reset();
  document.querySelector("#item-id").value = "";
  document.querySelector("#item-dialog-title").textContent = "Add item";
  document.querySelector("#item-cyber-grade-field").hidden = true;
  document.querySelector("#item-cyber-points-field").hidden = true;
  document.querySelectorAll(".weapon-item-field").forEach((el) => { el.hidden = true; });
  const hiddenToggleRow = document.querySelector("#item-hidden-toggle-row");
  const hiddenInput = document.querySelector("#item-hidden-from-players");
  if (hiddenToggleRow) hiddenToggleRow.hidden = Boolean(window.CampaignStore?.isPlayerView());
  if (hiddenInput) hiddenInput.checked = false;
  if (item) {
    document.querySelector("#item-dialog-title").textContent = "Edit item";
    document.querySelector("#item-id").value = item.id;
    document.querySelector("#item-name").value = item.name;
    document.querySelector("#item-category").value = item.category;
    document.querySelector("#item-tech-level").value = item.techLevel;
    document.querySelector("#item-cost").value = item.cost;
    document.querySelector("#item-reference").value = item.reference || "";
    document.querySelector("#item-encumbrance").value = String(item.encumbrance ?? 1);
    document.querySelector("#item-protection").value = item.protection || "";
    document.querySelector("#item-skill").value = item.skill || "";
    document.querySelector("#item-cyber-grade").value = item.cyberGrade || "";
    document.querySelector("#item-cyber-points").value = item.cyberPoints ?? "";
    document.querySelector("#item-worn-encumbrance").value = item.wornEncumbrance === undefined ? "" : String(item.wornEncumbrance);
    document.querySelector("#item-group").value = item.group || "";
    document.querySelector("#item-damage").value = item.damage || "";
    document.querySelector("#item-range").value = item.range || "";
    document.querySelector("#item-magazine").value = item.magazine || "";
    document.querySelector("#item-ammo-cost").value = item.ammoCost || "";
    document.querySelector("#item-av-hits").value = item.avHits || "";
    document.querySelector("#item-aspects").value = item.aspects || "";
    document.querySelector("#item-description").value = item.description;
    if (hiddenInput) hiddenInput.checked = Boolean(item.hiddenFromPlayers);
  }
  updateCategoryItemFields();
  itemDialog.showModal();
  document.querySelector("#item-name").focus();
}

function readItemForm() {
  const formData = new FormData(itemForm);
  const cost = formData.get("cost");
  const techLevel = formData.get("techLevel");
  const wornEncumbrance = formData.get("wornEncumbrance");
  const category = String(formData.get("category"));
  const cyberGrade = String(formData.get("cyberGrade") || "");
  const cyberPoints = formData.get("cyberPoints");
  const isWeapon = category === "Weapons";
  const optText = (key) => {
    const val = String(formData.get(key) || "").trim();
    return isWeapon && val ? val : undefined;
  };
  const hiddenInput = document.querySelector("#item-hidden-from-players");
  return {
    id: String(formData.get("id") || crypto.randomUUID()),
    name: String(formData.get("name")).trim(),
    category,
    techLevel: techLevel === null ? "" : String(techLevel),
    cost: cost === null ? "" : String(cost),
    reference: String(formData.get("reference")).trim(),
    encumbrance: Number(formData.get("encumbrance") || 0),
    wornEncumbrance: wornEncumbrance === null || wornEncumbrance === "" ? undefined : Number(wornEncumbrance),
    protection: String(formData.get("protection")).trim(),
    skill: String(formData.get("skill")).trim(),
    cyberGrade: category === "Cybernetics" && cyberGrade ? cyberGrade : undefined,
    cyberPoints: category !== "Cybernetics" || cyberPoints === "" ? undefined : Number(cyberPoints),
    group: optText("group"),
    damage: optText("damage"),
    range: optText("range"),
    magazine: optText("magazine"),
    ammoCost: optText("ammoCost"),
    avHits: optText("avHits"),
    aspects: optText("aspects"),
    hiddenFromPlayers: Boolean(hiddenInput?.checked),
    description: String(formData.get("description")).trim(),
    updatedAt: new Date().toISOString()
  };
}

function updateCategoryItemFields() {
  const category = document.querySelector("#item-category").value;
  const isCybernetic = category === "Cybernetics";
  const isWeapon = category === "Weapons";
  document.querySelector("#item-cyber-grade-field").hidden = !isCybernetic;
  document.querySelector("#item-cyber-points-field").hidden = !isCybernetic;
  document.querySelectorAll(".weapon-item-field").forEach((el) => {
    el.hidden = !isWeapon;
  });
}

function saveItem(event) {
  event.preventDefault();
  if (!itemForm.reportValidity()) return;

  const item = readItemForm();
  const previous = items.slice();
  const existingIndex = items.findIndex((entry) => entry.id === item.id);
  if (existingIndex === -1) {
    items = [item, ...items];
  } else {
    items[existingIndex] = item;
  }

  try {
    window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    items = previous;
    showNotice(`Item could not be saved: ${error.message}`, true, false, itemNotice);
    return;
  }
  itemDialog.close();
  render();
  showNotice(existingIndex === -1 ? "Item added to your catalog." : "Item updated.", false, false, itemNotice);
}

function deleteItem(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item || !window.confirm(`Remove ${item.name} from this catalog?`)) return;

  const previous = items;
  items = items.filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    items = previous;
    showNotice(`Item could not be removed: ${error.message}`, true, false, itemNotice);
    return;
  }
  render();
  showNotice(`${item.name} was removed from your catalog.`, false, false, itemNotice);
}

function showView(view) {
  const isPlayer = window.CampaignStore?.isPlayerView();
  const safeView = isPlayer && view === "gm" ? "active" : view;
  const showingActive = safeView === "active";
  const showingCampaign = safeView === "campaign";
  const showingItems = safeView === "items";
  const showingShips = safeView === "ships";
  const showingGm = safeView === "gm" && !isPlayer;
  const showingThemes = safeView === "themes";
  const showingCharacters = !showingActive && !showingCampaign && !showingItems && !showingShips && !showingGm && !showingThemes;

  if (activeView) activeView.hidden = !showingActive;
  if (campaignView) campaignView.hidden = !showingCampaign;
  charactersView.hidden = !showingCharacters;
  itemsView.hidden = !showingItems;
  shipsView.hidden = !showingShips;
  if (gmView) gmView.hidden = !showingGm;
  if (themesView) themesView.hidden = !showingThemes;

  document.querySelector("#active-nav-button")?.classList.toggle("active", showingActive);
  document.querySelector("#campaign-nav-button")?.classList.toggle("active", showingCampaign);
  document.querySelector("#characters-nav-button").classList.toggle("active", showingCharacters);
  document.querySelector("#items-nav-button").classList.toggle("active", showingItems);
  document.querySelector("#ships-nav-button").classList.toggle("active", showingShips);
  document.querySelector("#gm-nav-button")?.classList.toggle("active", showingGm);
  document.querySelector("#themes-nav-button")?.classList.toggle("active", showingThemes);

  document.querySelector("#active-nav-button")?.toggleAttribute("aria-current", showingActive);
  document.querySelector("#campaign-nav-button")?.toggleAttribute("aria-current", showingCampaign);
  document.querySelector("#characters-nav-button").toggleAttribute("aria-current", showingCharacters);
  document.querySelector("#items-nav-button").toggleAttribute("aria-current", showingItems);
  document.querySelector("#ships-nav-button").toggleAttribute("aria-current", showingShips);
  document.querySelector("#gm-nav-button")?.toggleAttribute("aria-current", showingGm);
  document.querySelector("#themes-nav-button")?.toggleAttribute("aria-current", showingThemes);

  document.querySelector("#page-section-label").textContent = showingActive
    ? "ACTIVE DESK"
    : showingCampaign
      ? "CAMPAIGN & LOG"
      : showingItems
        ? "ITEMS"
        : showingShips
          ? "SHIPS"
          : showingGm
            ? "GM TOOLS"
            : showingThemes
              ? "THEMES"
              : "CHARACTERS";

  window.dispatchEvent(new CustomEvent("wayfarer:view-changed", { detail: { view } }));
}

function updateHomeworldSkillOptions(selectedSkill = "") {
  const skills = HOMEWORLD_SKILLS[homeworldTypeInput.value] || [];
  homeworldSkillInput.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = skills.length ? "Choose a skill" : "Choose a type first";
  homeworldSkillInput.append(placeholder);

  skills.forEach((skill) => {
    const option = document.createElement("option");
    option.value = skill;
    option.textContent = `${skill} 1`;
    homeworldSkillInput.append(option);
  });
  homeworldSkillInput.disabled = skills.length === 0;
  homeworldSkillInput.value = skills.includes(selectedSkill) ? selectedSkill : "";
}

function getCareerDefinition(careerName) {
  const careerKey = Object.keys(CAREER_DATA).find((name) => name.toLocaleLowerCase() === String(careerName || "").trim().toLocaleLowerCase());
  return careerKey ? CAREER_DATA[careerKey] : null;
}

function getEventTableDefinition(careerName, isPrison = false) {
  if (isPrison || String(careerName || "").trim().toLocaleLowerCase() === "prison") {
    return getPrisonDefinition();
  }
  return getCareerDefinition(careerName);
}

function updateCareerDescription() {
  const careerName = document.querySelector("#character-career").value.trim();
  const career = getCareerDefinition(careerName);
  const description = career?.description || (careerName
    ? "No description is available for this career."
    : "Choose a career to see what the role involves.");
  const descriptionElement = document.querySelector("#career-description");
  descriptionElement.textContent = description;
  document.querySelector("#character-career").title = career?.description || "";
}

function getEventChoiceDef(careerName, roll, isPrison = false) {
  if (!roll) return null;
  const key = `${isPrison ? "Prison" : careerName}:${Number(roll)}`;
  return EVENT_CHOICE_DEFS[key] || null;
}

function getSelectedEventChoiceOption(event, careerName, isPrison = false) {
  const def = getEventChoiceDef(careerName, event?.roll, isPrison);
  if (!def) return null;
  return def.options.find((opt) => opt.value === event?.eventChoice)
    || (def.options.length === 1 ? def.options[0] : null);
}

function getEventCyberGrant(eventEffect, isLife = false) {
  if (isLife) {
    return {
      budget: 5000,
      gradeMax: ["A", "B"],
      label: "Life Event · Cybersurgery (commonplace Grade A/B, up to Cr 5,000)"
    };
  }
  const match = String(eventEffect || "").match(/Cr\s*([\d,]+)\s+worth\s+of\s+(?:(commonplace|advanced)\s+)?cybernetic/i);
  if (!match) return null;
  const budget = Number(match[1].replace(/,/g, ""));
  const tier = (match[2] || "advanced").toLocaleLowerCase();
  const gradeMax = tier === "commonplace" ? ["A", "B"] : ["A", "B", "C"];
  return {
    budget,
    gradeMax,
    label: `Career Event · Cybernetics (${tier}, Grade ${gradeMax.join("/")}, up to Cr ${budget.toLocaleString()})`
  };
}

function getEligibleCybernetics(grant) {
  if (!grant) return [];
  return allItems()
    .filter((item) => item.category === "Cybernetics"
      && item.cost !== ""
      && Number(item.cost) > 0
      && Number(item.cost) <= grant.budget
      && (!item.cyberGrade || grant.gradeMax.includes(item.cyberGrade)))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function getCyberGrantSpent(itemIds = []) {
  return (itemIds || []).reduce((sum, id) => {
    const item = getInventoryItem(id);
    return sum + Number(item?.cost || 0);
  }, 0);
}

function syncInventoryGrantItem(itemId, delta) {
  const item = getInventoryItem(itemId);
  if (!item || !delta) return;
  if (delta > 0) {
    const existing = currentInventory.find((entry) => entry.itemId === item.id && !entry.worn);
    if (existing) {
      existing.quantity = Math.min(999, existing.quantity + delta);
    } else {
      currentInventory.push({
        itemId: item.id,
        name: item.name,
        quantity: delta,
        encumbrance: item.encumbrance ?? 1,
        wornEncumbrance: item.wornEncumbrance ?? null,
        capacityMultiplier: item.capacityMultiplier ?? 1,
        category: item.category,
        cyberPoints: getCyberPointCost(item),
        protection: item.protection ? String(item.protection) : "",
        skill: item.skill || "",
        worn: false
      });
    }
  } else {
    const idx = currentInventory.findIndex((entry) => entry.itemId === item.id);
    if (idx !== -1) {
      if (currentInventory[idx].quantity > 1) {
        currentInventory[idx].quantity -= 1;
      } else {
        currentInventory.splice(idx, 1);
      }
    }
  }
}

function parseRankAttributeBonus(attrText) {
  const match = String(attrText || "").trim().match(/^(STR|DEX|END|INT|EDU|SOC)\s*\+(\d+)$/i);
  return match ? { key: match[1].toLocaleLowerCase(), amount: Number(match[2]) } : null;
}

function getAgingPenaltySpec(total) {
  if (total <= -6) return { physicalMode: "all-2", physicalSlots: [-2, -2, -2], mentalCount: 1, summary: "three physical characteristics reduced by 2 and one mental characteristic by 1" };
  if (total === -5) return { physicalMode: "all-2", physicalSlots: [-2, -2, -2], mentalCount: 0, summary: "three physical characteristics reduced by 2" };
  if (total === -4) return { physicalMode: "pick-two-2", physicalSlots: [-2, -2, -1], mentalCount: 0, summary: "two physical characteristics reduced by 2, one by 1" };
  if (total === -3) return { physicalMode: "pick-one-2", physicalSlots: [-2, -1, -1], mentalCount: 0, summary: "one physical characteristic reduced by 2, two by 1" };
  if (total === -2) return { physicalMode: "all-1", physicalSlots: [-1, -1, -1], mentalCount: 0, summary: "three physical characteristics reduced by 1" };
  if (total === -1) return { physicalMode: "pick-two-1", physicalSlots: [-1, -1], mentalCount: 0, summary: "two physical characteristics reduced by 1" };
  if (total === 0) return { physicalMode: "pick-one-1", physicalSlots: [-1], mentalCount: 0, summary: "one physical characteristic reduced by 1" };
  return { physicalMode: "none", physicalSlots: [], mentalCount: 0, summary: "no aging reduction" };
}

function computeAgingAdjustments(agingEntry, agingTechDm = 0) {
  const adjustments = { str: 0, dex: 0, end: 0, int: 0, edu: 0, soc: 0 };
  if (!agingEntry || !isValidManualRoll(agingEntry.roll, 2, 12)) {
    return { adjustments, spec: null, total: null, autoOutcome: "" };
  }
  const term = Number(agingEntry.term);
  const total = Number(agingEntry.roll) - term + Number(agingTechDm || 0);
  const spec = getAgingPenaltySpec(total);
  const physKeys = ["str", "dex", "end"];
  const picks = Array.isArray(agingEntry.physicalPicks) ? agingEntry.physicalPicks.filter((k) => physKeys.includes(k)) : [];

  if (spec.physicalMode === "all-1") {
    physKeys.forEach((k) => { adjustments[k] = -1; });
  } else if (spec.physicalMode === "all-2") {
    physKeys.forEach((k) => { adjustments[k] = -2; });
  } else if (spec.physicalMode === "pick-one-1") {
    if (picks[0]) adjustments[picks[0]] = -1;
  } else if (spec.physicalMode === "pick-two-1") {
    const unique = [...new Set(picks)].slice(0, 2);
    unique.forEach((k) => { adjustments[k] = -1; });
  } else if (spec.physicalMode === "pick-one-2") {
    if (picks[0]) {
      physKeys.forEach((k) => { adjustments[k] = k === picks[0] ? -2 : -1; });
    }
  } else if (spec.physicalMode === "pick-two-2") {
    const unique = [...new Set(picks)].slice(0, 2);
    if (unique.length === 2) {
      physKeys.forEach((k) => { adjustments[k] = unique.includes(k) ? -2 : -1; });
    } else if (unique.length === 1) {
      adjustments[unique[0]] = -2;
    }
  }

  if (spec.mentalCount === 1 && ["int", "edu", "soc"].includes(agingEntry.mentalPick)) {
    adjustments[agingEntry.mentalPick] = -1;
  }

  const parts = ATTRIBUTE_KEYS
    .filter((k) => adjustments[k] !== 0)
    .map((k) => `${k.toUpperCase()} ${adjustments[k]}`);
  return { adjustments, spec, total, autoOutcome: parts.join(", ") };
}

function getActiveSpeciesProfile() {
  const raw = document.querySelector("#character-species")?.value?.trim() || "Human";
  if (window.PhaseCRules?.resolveAlienSpecies) {
    return window.PhaseCRules.resolveAlienSpecies(raw);
  }
  return { id: "Human", label: "Human (Standard)", attrMods: {}, startAge: 18, agingAfterTerm: 3, maxTerms: 7, naturalArmor: 0, rollFormula: null, traits: [] };
}

function syncSpeciesUiState({ autoApplyAgeAndCustom = false } = {}) {
  const profile = getActiveSpeciesProfile();
  const helper = document.querySelector("#species-traits-helper");
  if (helper) {
    helper.textContent = profile.traits.length ? profile.traits.join(" · ") : "Standard human rules.";
  }
  const grayBtn = document.querySelector("#roll-gray-stats-button");
  if (grayBtn) {
    grayBtn.hidden = Boolean(editingCharacterId) || profile.id !== "Gray";
  }
  const ageHelper = document.querySelector("#character-age-helper");
  if (ageHelper) {
    if (rollTermLengthInput.checked) {
      ageHelper.textContent = `Optional rule: roll 1D6 years for each term (starts at age ${profile.startAge}).`;
    } else if (profile.id === "Insectoid") {
      ageHelper.textContent = "Insectoid: starts at age 10 + 4 years/term (aging after Term 3 / age 22, max 5 terms).";
    } else {
      ageHelper.textContent = "Normally 18 + 4 years per career term.";
    }
  }
  if (autoApplyAgeAndCustom && !editingCharacterId) {
    const ageEl = document.querySelector("#character-age");
    if (ageEl && (!ageEl.value || Number(ageEl.value) === 18 || Number(ageEl.value) === 10)) {
      const terms = Math.max(1, Number(careerTermsInput.value || 1));
      ageEl.value = String(profile.startAge + Math.max(0, terms - 1) * 4);
    }
    if (profile.id === "Gray" && !customCharacteristicsInput.checked) {
      customCharacteristicsInput.checked = true;
      syncCharacteristicControls();
    }
  }
}

function getClassicCareerSpec(careerName) {
  return window.PhaseCRules?.CLASSIC_CAREER_ROLLS?.[careerName] || null;
}

let classicCareerResults = {};

function renderClassicCareerRollsBox(generation) {
  const toggle = document.querySelector("#classic-career-rolls-toggle");
  const box = document.querySelector("#classic-career-rolls-box");
  if (!box || !toggle) return;
  if (!toggle.checked || editingCharacterId) {
    box.hidden = true;
    return;
  }
  const careerName = document.querySelector("#character-career")?.value.trim() || "";
  const spec = getClassicCareerSpec(careerName);
  const terms = Math.max(1, Number(generation?.terms || 1));
  const activeIdx = terms - 1;
  const termCareer = generation?.careerSkills?.[activeIdx]?.career || careerName;
  const termSpec = getClassicCareerSpec(termCareer) || spec;
  if (!termSpec) {
    box.hidden = false;
    box.innerHTML = `<p class="section-helper"><strong>Classic Career Rolls Active:</strong> Choose a listed career above to roll Qualification, Survival, and Advancement.</p>`;
    return;
  }
  const priorCareers = new Set((generation?.careerSkills || []).slice(0, activeIdx).map((c) => c.career).filter((c) => c && c !== termCareer)).size;
  const getStatDm = (statKey) => {
    const val = getCharacteristicScore(statKey, terms, generation);
    return window.CampaignStore?.getCharacteristicDm ? window.CampaignStore.getCharacteristicDm(val) : Math.floor((val - 6) / 3);
  };
  const qDm = getStatDm(termSpec.qual.stat) - priorCareers;
  const sDm = getStatDm(termSpec.surv.stat);
  const aDm = getStatDm(termSpec.adv.stat);
  const res = classicCareerResults[activeIdx] || {};
  box.hidden = false;
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <strong>Term ${terms} (${escapeHtml(termCareer)}) · Classic Optional Career Throws</strong>
      <small class="field-helper">Non-canonical opt-in mode</small>
    </div>
    <div class="character-card-actions" style="margin-top:8px;">
      <button class="button button-quiet" type="button" data-classic-roll="qual" data-classic-term="${activeIdx}">Qualification (${termSpec.qual.stat.toUpperCase()} ${termSpec.qual.target}+ · DM${qDm >= 0 ? `+${qDm}` : qDm})</button>
      <button class="button button-quiet" type="button" data-classic-roll="surv" data-classic-term="${activeIdx}">Survival (${termSpec.surv.stat.toUpperCase()} ${termSpec.surv.target}+ · DM${sDm >= 0 ? `+${sDm}` : sDm})</button>
      <button class="button button-quiet" type="button" data-classic-roll="adv" data-classic-term="${activeIdx}">Advancement (${termSpec.adv.stat.toUpperCase()} ${termSpec.adv.target}+ · DM${aDm >= 0 ? `+${aDm}` : aDm})</button>
    </div>
    ${(res.qual || res.surv || res.adv) ? `<p class="section-helper" style="margin-top:8px;">${[res.qual, res.surv, res.adv].filter(Boolean).join(" · ")}</p>` : ""}
  `;
}

function getCharacteristicEvaluation(key, throughTerm = Number.POSITIVE_INFINITY, generation = null) {
  const baseScore = Number(form.elements.namedItem(key).value || 0);
  if (editingCharacterId) return { score: baseScore, unclampedScore: baseScore, hitCrisis: false, crisisTerms: [] };
  const gen = generation || readGenerationCore();
  const speciesProfile = getActiveSpeciesProfile();
  const speciesDelta = baseScore > 0 ? Number(speciesProfile.attrMods?.[key] || 0) : 0;
  const careerSkills = gen.careerSkills || [];
  const fallbackCareer = gen.trackedCareer || document.querySelector("#character-career").value.trim();
  const limit = Number.isFinite(throughTerm) ? Math.min(throughTerm, careerSkills.length) : careerSkills.length;
  const careerIncreases = careerSkills.slice(0, throughTerm)
    .filter((entry) => entry.characteristicIncrease === key).length || 0;
  let eventDelta = 0;

  for (let index = 0; index < limit; index += 1) {
    const entry = gen.events?.[index];
    const termSkill = careerSkills[index];
    const isPrison = Boolean(termSkill?.isPrison || String(entry?.career || "").toLocaleLowerCase() === "prison");
    const termCareer = isPrison ? "Prison" : (entry?.career || termSkill?.career || fallbackCareer);
    if (!isPrison) {
      const career = getCareerDefinition(termCareer);
      if (career?.rankAttributes) {
        const attainedRank = getCareerRankAtTerm(careerSkills, index, fallbackCareer, gen.events || []);
        const prevRank = index ? getCareerRankAtTerm(careerSkills, index - 1, fallbackCareer, gen.events || []) : 0;
        for (let r = prevRank + 1; r <= attainedRank; r += 1) {
          const parsedAttr = parseRankAttributeBonus(career.rankAttributes[r]);
          if (parsedAttr && parsedAttr.key === key) eventDelta += parsedAttr.amount;
        }
      }
    }
    if (!entry) continue;
    if (key === "edu" && Number(entry.lifeRoll) === 9) eventDelta += 1;
    if (key === "edu" && isPrison && Number(entry.roll) === 9) eventDelta += 1;
    if (key === "end" && isPrison && Number(entry.roll) === 11) {
      const check0 = entry.checks?.[0];
      const effect = getCareerEventEffect("Prison", 11, true);
      const parsed = getCareerEventChecks(effect)[0];
      if (check0?.roll && parsed) {
        const res = getEventCheckResult(parsed, check0.skill, check0.roll, check0.dm, {
          kind: "characteristic",
          throughTerm: index,
          generation: gen
        });
        if (res.startsWith("Failure")) eventDelta -= 1;
      }
    }
    if (key === "soc" && !isPrison && termCareer === "Elite" && Number(entry.roll) === 8 && entry.eventChoice === "discredit") {
      const check0 = entry.checks?.[0];
      const effect = getCareerEventEffect("Elite", 8, false);
      const parsed = getEffectiveCareerEventChecks(effect, entry, "Elite", false)[0];
      if (check0?.roll && parsed) {
        const option = parsed.options.find((c) => c.skill === check0.skill) || parsed.options[0];
        const kind = check0.kind || option.kind;
        const skillLevel = kind === "skill"
          ? getSkillRankBeforeEventCheck(gen, index, 0, check0.skill)
          : 0;
        const res = getEventCheckResult(parsed, check0.skill, check0.roll, check0.dm, {
          kind,
          skillLevel,
          throughTerm: index,
          generation: gen
        });
        if (res.startsWith("Failure")) eventDelta -= 1;
      }
    }
  }

  if (!Number.isFinite(throughTerm) && (gen.musteredOut ?? gen.terms > 0)) {
    if (careerSkills.length) {
      const lastNonPrison = [...careerSkills].reverse().find((item) => !item.isPrison && String(item.career || "").toLocaleLowerCase() !== "prison");
      const finalCareerName = lastNonPrison?.career || fallbackCareer;
      const finalCareer = getCareerDefinition(finalCareerName);
      if (finalCareer?.rankAttributes) {
        const finalRank = getCareerRankAtTerm(careerSkills, careerSkills.length - 1, fallbackCareer, gen.events || []);
        const rankPurchases = (gen.benefits || []).filter((item) => item.table === "rank").length;
        for (let r = finalRank + 1; r <= Math.min(6, finalRank + rankPurchases); r += 1) {
          const parsedAttr = parseRankAttributeBonus(finalCareer.rankAttributes[r]);
          if (parsedAttr && parsedAttr.key === key) eventDelta += parsedAttr.amount;
        }
      }
    }
    (gen.benefits || []).forEach((benefit) => {
      if (benefit.table !== "material" || !benefit.outcome) return;
      const match = benefit.outcome.match(/^\+1\s+(STR|DEX|END|INT|EDU|SOC)\b/i);
      if (match && match[1].toLocaleLowerCase() === key) eventDelta += 1;
    });
  }

  const postSpeciesBase = baseScore > 0 ? Math.max(1, baseScore + speciesDelta) : 0;
  let running = postSpeciesBase + careerIncreases + eventDelta;
  let unclampedScore = running;
  let hitCrisis = false;
  const crisisTerms = [];
  const maxCareerTerms = getActiveSpeciesProfile().maxTerms || 7;
  const agingLimit = Number.isFinite(throughTerm) ? Math.min(maxCareerTerms, throughTerm) : maxCareerTerms;
  (gen.aging || []).forEach((agingEntry) => {
    if (!agingEntry || Number(agingEntry.term) > agingLimit) return;
    const adjDelta = Number(agingEntry.adjustments?.[key] || 0);
    if (!adjDelta) return;
    running += adjDelta;
    unclampedScore += adjDelta;
    if (running <= 0 && baseScore > 0) {
      hitCrisis = true;
      crisisTerms.push(Number(agingEntry.term));
      running = 1;
    }
  });

  return {
    score: Math.max(0, running),
    unclampedScore,
    hitCrisis,
    crisisTerms
  };
}

function getCharacteristicScore(key, throughTerm = Number.POSITIVE_INFINITY, generation = null) {
  return getCharacteristicEvaluation(key, throughTerm, generation).score;
}

function getGenerationStartingFinances(generation) {
  const cashBenefitsTotal = (generation?.benefits || []).reduce((total, benefit) => {
    if (benefit.table !== "cash" || !benefit.outcome) return total;
    const match = benefit.outcome.match(/Cr\s*([\d,]+)/i);
    return total + (match ? Number(match[1].replace(/,/g, "")) : 0);
  }, 0);
  const windfallTotal = (generation?.events || []).reduce((total, ev) => (
    total + (Number(ev?.lifeRoll) === 3 ? Math.max(0, Number(ev.lifeWindfallCredits || 0)) : 0)
  ), 0);

  let totalPaidBills = 0;
  let totalDeferredDebt = 0;

  (generation?.aging || []).forEach((agingEntry) => {
    if (!agingEntry) return;
    const hasAutoCrisis = ATTRIBUTE_KEYS.some((k) => {
      const ev = getCharacteristicEvaluation(k, Number(agingEntry.term), generation);
      return ev.crisisTerms.includes(Number(agingEntry.term));
    });
    if (!agingEntry.crisisTriggered && !hasAutoCrisis) return;
    const bill = Number.isFinite(Number(agingEntry.medicalBill)) ? Math.max(0, Number(agingEntry.medicalBill)) : 0;
    const resolution = agingEntry.crisisResolution || "debt";
    if (resolution === "paid") totalPaidBills += bill;
    else totalDeferredDebt += bill;
  });

  (generation?.events || []).forEach((ev) => {
    if (!ev?.crisisCare) return;
    const bill = Number.isFinite(Number(ev.medicalBill)) ? Math.max(0, Number(ev.medicalBill)) : 0;
    const resolution = ev.crisisResolution || "debt";
    if (resolution === "paid") totalPaidBills += bill;
    else totalDeferredDebt += bill;
  });

  const grossCredits = cashBenefitsTotal + windfallTotal;
  const credits = Math.max(0, grossCredits - totalPaidBills);
  const unpaidShortfall = Math.max(0, totalPaidBills - grossCredits);
  const medicalDebt = totalDeferredDebt + unpaidShortfall;
  return { credits, medicalDebt, cashBenefitsTotal, windfallTotal, totalPaidBills, totalDeferredDebt };
}

function getCareerEventEffect(careerName, roll, isPrison = false) {
  const career = getEventTableDefinition(careerName, isPrison);
  return career?.eventDetails?.[roll] || (career?.eventNames?.[roll]
    ? `${career.eventNames[roll]}. See the ${isPrison ? "Prison" : careerName} career rules for this event's effects.`
    : "");
}

function getLifeEventEffect(roll, detailRoll) {
  const effect = LIFE_EVENT_DETAILS[Number(roll)] || "";
  if (Number(roll) !== 12 || !detailRoll) return effect;
  return `${effect} ${UNUSUAL_EVENT_DETAILS[Number(detailRoll)] || ""}`.trim();
}

function getCareerEventChecks(effect) {
  const checks = [];
  const checkExpression = /\b(?:roll|throw|with)\s+((?:(?!\b(?:roll|throw)\b)[^.;])+?)(?=\.|;|\b(?:roll|throw)\b|$)/gi;
  const getOutcome = (text, isSuccess) => {
    const direct = isSuccess
      ? text.match(/\b(?:if you\s+)?(?:succeed(?:s|ed)?|success)\b\s*(?:,|:)?\s*([^.;]+)/i)
        || text.match(/\bsuccess\s+(?:also\s+)?([^.;]+)/i)
      : text.match(/\b(?:if you\s+)?(?:fail(?:s|ed)?|failure)\b\s*(?:,|:)?\s*([^.;]+)/i);
    if (direct) return direct[1].replace(/^[,:\s]+/, "").trim();
    if (isSuccess) {
      const implied = text.match(/\bsuccessful(?:ly)?\s+[^.;]*?\b(grants?|gains?|earns?|receives?|increases?)\s+([^.;]+)/i);
      if (implied) return `${implied[1]} ${implied[2]}`.trim();
    }
    return "";
  };
  for (const match of effect.matchAll(checkExpression)) {
    const candidates = [...match[1].matchAll(EVENT_CHECK_PATTERN)];
    const options = candidates.map((candidate) => {
      const isCharacteristic = ATTRIBUTE_KEYS.some((key) => key.toUpperCase() === candidate[1].toUpperCase());
      return {
        skill: isCharacteristic ? candidate[1].toUpperCase() : canonicalSkillName(candidate[1]),
        target: Number(candidate[2]),
        kind: isCharacteristic ? "characteristic" : "skill",
        sourceStart: match.index + match[0].indexOf(match[1]) + candidate.index,
        sourceEnd: match.index + match[0].indexOf(match[1]) + candidate.index + candidate[0].length
      };
    });
    options.forEach((option, optionIndex) => {
      if (optionIndex >= candidates.length - 1) return;
      const afterOption = match[1].slice(candidates[optionIndex].index + candidates[optionIndex][0].length, candidates[optionIndex + 1].index);
      const directedOutcome = afterOption.match(/^\s*to\s+([^,.;]+?)(?=\s*,?\s+or\b|$)/i);
      if (directedOutcome) option.successOutcome = directedOutcome[1].trim();
    });
    if (!options.length) continue;

    const afterCheck = match[1].slice(candidates.at(-1).index + candidates.at(-1)[0].length).trim();
    let successOutcome = getOutcome(afterCheck, true);
    if (!successOutcome && /^to\b/i.test(afterCheck)) {
      successOutcome = afterCheck
        .replace(/^to\s+/i, "")
        .replace(/\s*,?\s+or\s+(?:roll|throw|stay|refuse|change|pay|turn|avoid|attack|suppress|scab|inform|keep|sell|exploit)\b[\s\S]*$/i, "")
        .trim();
    }
    const effectSuccess = getOutcome(effect, true);
    successOutcome ||= effectSuccess;
    let failureOutcome = getOutcome(afterCheck, false) || getOutcome(effect, false);
    if (failureOutcome) failureOutcome = failureOutcome.replace(/^in either case\s+/i, "");
    const eitherWayMatch = effect.match(/\beither way\s*(?:,|:)?\s*([^.;]+)/i);
    const inEitherCaseMatch = effect.match(/\bin either case\s*(?:,|:)?\s*([^.;]+)/i);
    const inEitherCaseIsFailure = inEitherCaseMatch
      && /\bfailure\s*$/i.test(effect.slice(0, inEitherCaseMatch.index));
    const commonMatch = eitherWayMatch || (inEitherCaseIsFailure ? null : inEitherCaseMatch);
    if (/to avoid injury/i.test(afterCheck)) {
      failureOutcome ||= "roll on the Injury table";
      successOutcome ||= "avoid Injury";
    }
    if (/^(?:avoid injury|escape)$/i.test(successOutcome) && effectSuccess && !successOutcome.toLocaleLowerCase().includes(effectSuccess.toLocaleLowerCase())) {
      successOutcome = `${successOutcome}; ${effectSuccess}`;
    }
    checks.push({
      options,
      successOutcome: successOutcome ? successOutcome.replace(/^[,:\s]+/, "") : "Event effect as described above.",
      failureOutcome: failureOutcome ? failureOutcome.replace(/^[,:\s]+/, "") : "No separate failure effect is specified.",
      commonOutcome: commonMatch?.[1]?.trim() || ""
    });
  }
  const groupedChecks = [];
  checks.forEach((check) => {
    const previous = groupedChecks.at(-1);
    const lastOption = previous?.options.at(-1);
    const firstOption = check.options[0];
    const connector = previous && effect.slice(lastOption.sourceEnd, firstOption.sourceStart);
    if (previous && /\bor\b/i.test(connector) && !/[.;]/.test(connector)) {
      previous.options.at(-1).successOutcome ||= previous.successOutcome;
      previous.options.at(-1).failureOutcome ||= previous.failureOutcome;
      check.options[0].successOutcome ||= check.successOutcome;
      check.options[0].failureOutcome ||= check.failureOutcome;
      previous.options.push(...check.options);
      previous.successOutcome ||= check.successOutcome;
      previous.failureOutcome ||= check.failureOutcome;
      previous.commonOutcome ||= check.commonOutcome;
    } else {
      groupedChecks.push(check);
    }
  });
  groupedChecks.forEach((check) => {
    check.options.forEach((option) => {
      delete option.sourceStart;
      delete option.sourceEnd;
    });
  });
  return groupedChecks;
}

function getEventCheckResult(check, selectedSkill, roll, dm, modifiers = {}) {
  if (!roll) return "Enter the 2D6 total or roll 2D6; add the applicable DM.";
  if (!isValidManualRoll(roll, 2, 12)) return "Enter a valid 2D6 total from 2 to 12.";
  const option = check.options.find((candidate) => candidate.skill === selectedSkill) || check.options[0];
  const kind = modifiers.kind || option.kind;
  const skillLevel = Math.max(0, Number(modifiers.skillLevel || 0));
  const characteristicDm = kind === "characteristic"
    ? getCharacteristicDm(getCharacteristicScore(option.skill.toLocaleLowerCase(), modifiers.throughTerm, modifiers.generation))
    : 0;
  const skillDm = kind === "skill" ? skillLevel : 0;
  const total = Number(roll) + Number(dm || 0) + characteristicDm + skillDm;
  const success = total >= option.target;
  const outcome = (success ? option.successOutcome || check.successOutcome : option.failureOutcome || check.failureOutcome)
    .replace(/the skill (?:you )?rolled/gi, option.skill)
    .replace(/the skill you tested/gi, option.skill);
  const commonOutcome = (check.commonOutcome || "")
    .replace(/the skill (?:you )?rolled/gi, option.skill)
    .replace(/the skill you tested/gi, option.skill);
  const modifiersText = [
    characteristicDm ? `${characteristicDm > 0 ? "+" : ""}${characteristicDm} ${option.skill} DM` : "",
    skillDm ? `+${skillDm} ${option.skill} skill` : ""
  ].filter(Boolean).join(" ");
  return `${success ? "Success" : "Failure"} · ${roll}${Number(dm) ? ` ${Number(dm) > 0 ? "+" : ""}${Number(dm)}` : ""}${modifiersText ? ` ${modifiersText}` : ""} = ${total} vs ${option.target}+ · ${outcome}${commonOutcome ? ` · Either way, ${commonOutcome}` : ""}`;
}

function getSelectedEventCheckSkill(row) {
  const selectedRadio = row.querySelector("[data-event-check-skill]:checked");
  if (selectedRadio) return selectedRadio.value;
  return row.querySelector("select[data-event-check-skill]")?.value || row.dataset.checkSkill || "";
}

function isValidManualRoll(value, minimum, maximum) {
  return /^\d+$/.test(String(value)) && Number(value) >= minimum && Number(value) <= maximum;
}

function getInjuryTableEffect(effect) {
  if (effect <= -6) return { text: "Nearly killed: reduce one physical characteristic by 1D and the other two by 2 (or one by 4); roll 1D6 for the injury.", needsDetailRoll: true };
  if (effect <= -2) return { text: "Severely injured: reduce one physical characteristic by 1D; roll 1D6 for the injury.", needsDetailRoll: true };
  if (effect <= 0) return { text: "Lasting injury: roll 1D6 for the injury.", needsDetailRoll: true };
  if (effect <= 5) return { text: "Mild lasting injury: roll 1D6 for the injury.", needsDetailRoll: true };
  return { text: "Light injury; no permanent effects.", needsDetailRoll: false };
}

function getInjuryDetail(throwEffect, roll) {
  if (throwEffect <= -6) return [
    "Loses a leg", "Loses a leg", "Loses an arm", "Loses an arm", "Loses an eye", "Loses both eyes"
  ][roll - 1];
  if (throwEffect <= -2) return [
    "Loses a leg", "Loses an arm", "Loses both eyes", "Otherwise unharmed", "Otherwise unharmed", "Otherwise unharmed"
  ][roll - 1];
  if (throwEffect <= 0) return [
    "Loses a hand", "Loses a hand", "Loses one eye", "Loses one eye", "Loses an arm", "Reduces one physical characteristic by 2"
  ][roll - 1];
  return [
    "Badly scarred", "Badly scarred", "Loses 1D fingers", "Loses 1D fingers", "Loses most teeth", "Reduces one physical characteristic by 1"
  ][roll - 1];
}

function getInjuryCareerDm(careerName) {
  const normalizedCareer = careerName.toLocaleLowerCase();
  if (normalizedCareer === "pirate" || normalizedCareer === "scout") return -2;
  if (MILITARY_CAREERS.has(normalizedCareer)) return -1;
  return 0;
}

function getCareerAwards(generation, careerName) {
  return getGenerationSkillRanks(generation, careerName);
}

function canonicalSkillName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return "";
  const alias = SKILL_ALIASES[trimmed.toLocaleLowerCase()];
  if (alias) return alias;
  return SKILL_NAMES.find((skill) => skill.toLocaleLowerCase() === trimmed.toLocaleLowerCase()) || trimmed;
}

function getNamedSkillAwards(text) {
  const body = String(text || "").replace(/^[^:]{1,45}:\s*/, "");
  if (!/(?:gain|increase|improve|grant|award)/i.test(body)) return [];
  const knownSkills = [...new Set([
    ...SKILL_NAMES,
    ...Object.values(CAREER_DATA).flatMap((career) => [...career.service, ...career.specialist, ...career.advanced])
  ])];
  return [...new Set(knownSkills
    .filter((skill) => new RegExp(`\\b${escapeRegExp(skill)}\\b`, "i").test(body))
    .map(canonicalSkillName))];
}

function addSkillRanks(skillRanks, skill, amount = 1) {
  const name = canonicalSkillName(skill);
  if (!name || !Number.isFinite(amount)) return;
  const key = name.toLocaleLowerCase();
  const current = skillRanks.get(key);
  skillRanks.set(key, { name: current?.name || name, level: Math.max(0, (current?.level || 0) + amount) });
}

function getEffectiveCareerEventChecks(effect, event, careerName, isPrison = false) {
  const checks = getCareerEventChecks(effect);
  const choice = getSelectedEventChoiceOption(event, careerName, isPrison);
  if (choice?.skipChecks) return [];
  return checks.map((check, checkIndex) => {
    if (checkIndex === 0 && choice?.allowedSkills?.length) {
      return {
        ...check,
        options: check.options.filter((opt) => choice.allowedSkills.includes(opt.skill))
      };
    }
    return check;
  });
}

function isCareerCheckVisible(checkIndex, event, effect, eventIndex, careerName, isPrison = false, generation = null) {
  const effectiveCareer = isPrison ? "Prison" : careerName;
  if (effectiveCareer === "Elite" && Number(event?.roll) === 6 && checkIndex === 1) {
    const check0 = event?.checks?.[0];
    const checks = getEffectiveCareerEventChecks(effect, event, careerName, isPrison);
    if (!check0?.roll || !checks[0]) return false;
    const gen = generation || readGenerationCore();
    const skillLevel = check0.kind === "skill"
      ? getSkillRankBeforeEventCheck(gen, eventIndex, 0, check0.skill)
      : 0;
    const res = getEventCheckResult(checks[0], check0.skill, check0.roll, check0.dm, {
      kind: check0.kind,
      skillLevel,
      throughTerm: eventIndex + 1,
      generation: gen
    });
    return res.startsWith("Failure");
  }
  return true;
}

function getCareerEventConnectionGrants(careerName, roll, isPrison = false, choiceValue = "", check0Outcome = "") {
  const r = Number(roll);
  if (!r) return [];
  if (isPrison || careerName === "Prison") {
    if (r === 4) {
      if (choiceValue === "agree") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Prison gang criminal", label: "Criminal Contact (Gang Recruitment)" }];
      if (choiceValue === "refuse" && check0Outcome) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Law enforcement contact", label: "Law Enforcement Contact" }];
      return [];
    }
    if (r === 7) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Former cellmate", label: "Cellmate Contact" }];
    if (r === 10 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Criminal contact", label: "Criminal Contact (Assault a Guard)" }];
    return [];
  }
  switch (careerName) {
    case "Agent":
      if (r === 6 && choiceValue === "avoid") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Union leader", label: "Union Leader Contact" }];
      if (r === 6 && choiceValue === "suppress") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Union leader", label: "Union Leader Enemy" }];
      if (r === 9 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Trusted informant", label: "Trusted Informant Contact" }];
      if (r === 10 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Rescued VIP", label: "VIP Contact" }];
      if (r === 11) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Career mentor", label: "Mentor Contact" }];
      return [];
    case "Army":
      if (r === 6 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Unit commander", label: "Unit Commander Contact" }];
      if (r === 6 && check0Outcome === "Failure") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Government official", label: "Government Official Enemy" }];
      return [];
    case "Belter":
      if (r === 5 && choiceValue === "resist" && check0Outcome === "Success") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Pirate racketeer", label: "Pirate Enemy" }];
      if (r === 9 && choiceValue === "support") return [
        { slotKey: "career-contact-1", kind: "contact", defaultRole: "Union organizer", label: "Union Contact" },
        { slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Corporate management", label: "Management Enemy" }
      ];
      if (r === 9 && choiceValue === "scab") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Union rival", label: "Union Enemy" }];
      return [];
    case "Colonist":
      if (r === 3) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Senior corporate or government official", label: "High-Placed Official Contact" }];
      if (r === 5 && choiceValue === "avoid") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Gang leader", label: "Gang Leader Enemy" }];
      if (r === 10 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Colonial administrator", label: "Colonial Admin Contact" }];
      if (r === 11 && choiceValue === "inform") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Underground movement leader", label: "Underground Leader Enemy" }];
      if (r === 11 && choiceValue === "join" && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Underground movement contact", label: "Underground Movement Contact" }];
      return [];
    case "Elite":
      if (r === 6 && choiceValue === "refuse") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Conspiracy operative", label: "Conspiracy Enemy" }];
      if (r === 8 && choiceValue === "support") return [
        { slotKey: "career-contact-1", kind: "contact", defaultRole: "Corporate executive", label: "Executive Contact" },
        { slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Rival executive", label: "Rival Executive Enemy" }
      ];
      if (r === 8 && choiceValue === "discredit" && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Rival executive", label: "Rival Executive Contact" }];
      if (r === 9) return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Political or social rival", label: "Rival Enemy (Acclaimed Leadership)" }];
      if (r === 11) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "High-society ally", label: "Alliance Contact" }];
      return [];
    case "Marine":
      if (r === 9 && choiceValue === "avoid") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Union leader", label: "Union Leader Contact" }];
      if (r === 9 && choiceValue === "suppress") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Labor activist", label: "Labor Enemy" }];
      if (r === 11) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Political ally", label: "Political Ally Contact" }];
      return [];
    case "Merchant":
      if (r === 4 && choiceValue === "accept" && check0Outcome === "Failure") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Smuggling rival / authorities", label: "Smuggling Enemy" }];
      return [];
    case "Navy":
      if (r === 5 && choiceValue === "crew" && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Rescued crewmate", label: "Rescued Crew Contact" }];
      if (r === 9) return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Escaped mutineer", label: "Mutineer Enemy" }];
      return [];
    case "Pirate":
      if (r === 10) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Famous pirate", label: "Famous Pirate Contact" }];
      return [];
    case "Rogue":
      if (r === 3 && choiceValue === "inform") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Betrayed criminal rival", label: "Rival Enemy" }];
      if (r === 3 && choiceValue === "quiet") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Criminal rival", label: "Rival Contact" }];
      if (r === 6 && choiceValue === "bribe") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Defense lawyer", label: "Lawyer Contact" }];
      if (r === 9) return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Rival gang member", label: "Rival Gang Enemy" }];
      if (r === 11) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Famous criminal gang boss", label: "Gang Boss Contact" }];
      return [];
    case "Scholar":
      if (r === 6 && choiceValue === "whistle") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Discredited project lead", label: "Project Lead Enemy" }];
      if (r === 8 && choiceValue === "sell") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Research organization", label: "Organization Enemy" }];
      if (r === 9 && choiceValue === "exploit") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Academic rival", label: "Academic Enemy" }];
      if (r === 10 && choiceValue === "switch") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Former employer", label: "Former Employer Enemy" }];
      if (r === 11) return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Famous academic", label: "Famous Academic Contact" }];
      return [];
    case "Scout":
      if (r === 9 && check0Outcome === "Success") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Rescued spacer", label: "Rescued Spacer Contact" }];
      if (r === 9 && check0Outcome === "Failure") return [{ slotKey: "career-enemy-1", kind: "enemy", defaultRole: "Blaming survivor / rival", label: "Rescue Enemy" }];
      if (r === 11 && choiceValue === "contact") return [{ slotKey: "career-contact-1", kind: "contact", defaultRole: "Senior megacorporation contact", label: "Megacorporation Contact" }];
      return [];
    default:
      return [];
  }
}

function deriveGenerationConnections(generation, careerName, options = {}) {
  const events = generation?.events || [];
  const careerSkills = generation?.careerSkills || [];
  const activeContacts = [];
  const activeEnemies = [];
  const romanticRelationships = [];
  const lifeTargetsByTerm = [];
  const isFinal = options.includePostCareer !== false;
  const fallbackCareer = careerName || generation?.trackedCareer || "";

  const evaluateCheck0Outcome = (event, index, termCareer, isPrison) => {
    const roll = Number(event?.roll);
    const effect = event?.effect || (roll ? getCareerEventEffect(termCareer, roll, isPrison) : "");
    const checks = getEffectiveCareerEventChecks(effect, event, termCareer, isPrison);
    const check0 = event?.checks?.[0];
    if (!check0?.roll || !checks[0]) return "";
    const option = checks[0].options.find((c) => c.skill === check0.skill) || checks[0].options[0];
    const kind = check0.kind || option.kind;
    const skillLevel = kind === "skill" ? getSkillRankBeforeEventCheck(generation, index, 0, check0.skill) : 0;
    const res = getEventCheckResult(checks[0], check0.skill, check0.roll, check0.dm, {
      kind,
      skillLevel,
      throughTerm: index + 1,
      generation
    });
    return res.startsWith("Success") ? "Success" : "Failure";
  };

  events.forEach((event, index) => {
    const careerSkill = careerSkills[index];
    const isPrison = Boolean(careerSkill?.isPrison || String(event?.career || "").toLocaleLowerCase() === "prison");
    const termCareer = isPrison ? "Prison" : (event?.career || careerSkill?.career || fallbackCareer);
    const choice = getSelectedEventChoiceOption(event, termCareer, isPrison);
    const check0Outcome = evaluateCheck0Outcome(event, index, termCareer, isPrison);
    const grants = getCareerEventConnectionGrants(termCareer, event?.roll, isPrison, choice?.value || "", check0Outcome);

    grants.forEach((grant) => {
      const saved = event?.connectionDetails?.[grant.slotKey] || {};
      const legacyName = grants.length === 1 && !saved.name && event?.detailNote ? event.detailNote : "";
      const record = {
        id: `term-${index + 1}-${grant.slotKey}`,
        kind: grant.kind,
        name: (saved.name || legacyName || "").trim(),
        role: (saved.role || grant.defaultRole || "").trim(),
        notes: (saved.notes || "").trim(),
        source: `Term ${index + 1} (${termCareer})`
      };
      if (grant.kind === "contact") activeContacts.push(record);
      else activeEnemies.push(record);
    });

    const lifeRoll = Number(event?.lifeRoll);
    const lifeDetailRoll = Number(event?.lifeDetailRoll);
    const detailsMap = event?.connectionDetails || {};

    if (!isPrison && lifeRoll === 12 && (lifeDetailRoll === 4 || lifeDetailRoll === 5)) {
      const slotKey = `life-unusual-${lifeDetailRoll}`;
      const saved = detailsMap[slotKey] || {};
      const defaultRole = lifeDetailRoll === 4 ? "Senior criminal figure" : "Senior government or corporate VIP";
      const legacyName = !saved.name && event?.lifeDetailNote ? event.lifeDetailNote : "";
      activeContacts.push({
        id: `term-${index + 1}-${slotKey}`,
        kind: "contact",
        name: (saved.name || legacyName || "").trim(),
        role: (saved.role || defaultRole).trim(),
        notes: (saved.notes || "").trim(),
        source: `Term ${index + 1} (Unusual Event)`
      });
    }

    if (!isPrison && lifeRoll === 5) {
      const eligible = activeContacts.map((c) => ({ ...c }));
      if (eligible.length > 0) {
        const targetId = eligible.some((c) => c.id === event?.lifeConnectionTargetId)
          ? event.lifeConnectionTargetId
          : eligible[0].id;
        const idx = activeContacts.findIndex((c) => c.id === targetId);
        const [converted] = activeContacts.splice(idx, 1);
        const extraNote = (detailsMap["life-5"]?.notes || event?.lifeDetailNote || "").trim();
        const combinedNotes = [converted.notes, extraNote ? `Estranged (Term ${index + 1}): ${extraNote}` : `Converted from Contact in Term ${index + 1}`].filter(Boolean).join(" · ");
        activeEnemies.push({
          ...converted,
          kind: "enemy",
          notes: combinedNotes,
          convertedFrom: `Contact (${converted.source}) -> Enemy (Term ${index + 1} Life Event)`
        });
        lifeTargetsByTerm[index] = { mode: "convert-contact", eligible, selectedTargetId: targetId, resolvedRecord: activeEnemies.at(-1) };
      } else {
        const saved = detailsMap["life-5"] || {};
        const legacyName = !saved.name && event?.lifeDetailNote ? event.lifeDetailNote : "";
        const enemy = {
          id: `term-${index + 1}-life-enemy`,
          kind: "enemy",
          name: (saved.name || legacyName || "").trim(),
          role: (saved.role || "Estranged relationship").trim(),
          notes: (saved.notes || "").trim(),
          source: `Term ${index + 1} (Ending of Relationship)`
        };
        activeEnemies.push(enemy);
        lifeTargetsByTerm[index] = { mode: "new-enemy", eligible: [], selectedTargetId: "", resolvedRecord: enemy };
      }
    } else if (!isPrison && lifeRoll === 6) {
      const eligible = activeEnemies.map((e) => ({ ...e }));
      if (eligible.length > 0) {
        const targetId = eligible.some((e) => e.id === event?.lifeConnectionTargetId)
          ? event.lifeConnectionTargetId
          : eligible[0].id;
        const idx = activeEnemies.findIndex((e) => e.id === targetId);
        const [converted] = activeEnemies.splice(idx, 1);
        const extraNote = (detailsMap["life-6"]?.notes || event?.lifeDetailNote || "").trim();
        const combinedNotes = [converted.notes, extraNote ? `Reconciled (Term ${index + 1}): ${extraNote}` : `Converted from Enemy in Term ${index + 1}`].filter(Boolean).join(" · ");
        activeContacts.push({
          ...converted,
          kind: "contact",
          notes: combinedNotes,
          convertedFrom: `Enemy (${converted.source}) -> Contact (Term ${index + 1} Life Event)`
        });
        lifeTargetsByTerm[index] = { mode: "convert-enemy", eligible, selectedTargetId: targetId, resolvedRecord: activeContacts.at(-1) };
      } else {
        const saved = detailsMap["life-6"] || {};
        const legacyName = !saved.name && event?.lifeDetailNote ? event.lifeDetailNote : "";
        const contact = {
          id: `term-${index + 1}-life-contact`,
          kind: "contact",
          name: (saved.name || legacyName || "").trim(),
          role: (saved.role || "Close ally / spouse").trim(),
          notes: (saved.notes || "").trim(),
          source: `Term ${index + 1} (Improved Relationship)`
        };
        activeContacts.push(contact);
        lifeTargetsByTerm[index] = { mode: "new-contact", eligible: [], selectedTargetId: "", resolvedRecord: contact };
      }
    } else if (!isPrison && lifeRoll === 7) {
      const saved = detailsMap["life-7"] || {};
      const legacyName = !saved.name && event?.lifeDetailNote ? event.lifeDetailNote : "";
      romanticRelationships.push({
        termIndex: index,
        name: (saved.name || legacyName || "").trim(),
        notes: (saved.notes || "").trim(),
        source: `Term ${index + 1} (New Relationship)`
      });
    }
  });

  let socDmContactsCount = 0;
  if (isFinal) {
    const isMusteredOut = generation?.musteredOut ?? events.length > 0;
    if (isMusteredOut) {
      (generation?.benefits || []).forEach((benefit, bIndex) => {
        if (benefit.table === "material" && /^Contact\b/i.test(benefit.outcome || "")) {
          activeContacts.push({
            id: `benefit-contact-${bIndex + 1}`,
            kind: "contact",
            name: (benefit.connectionName || "").trim(),
            role: "Patron / ally (Mustering-out Benefit)",
            notes: (benefit.connectionNotes || "").trim(),
            source: `Mustering Out · Benefit ${bIndex + 1}`
          });
        }
      });
    }
    const socScore = options.socScore !== undefined
      ? Number(options.socScore)
      : getCharacteristicScore("soc", Number.POSITIVE_INFINITY, generation);
    const socDm = getCharacteristicDm(socScore);
    if (socDm > 0) {
      socDmContactsCount = socDm;
      const savedSocContacts = generation?.socContacts || [];
      for (let i = 0; i < socDm; i += 1) {
        const entry = savedSocContacts[i] || {};
        activeContacts.push({
          id: `soc-contact-${i + 1}`,
          kind: "contact",
          name: (entry.name || "").trim(),
          role: `Free Contact from SOC DM+${socDm}`,
          notes: (entry.notes || "").trim(),
          source: `SOC ${socScore} (DM+${socDm})`
        });
      }
    }
  }

  return {
    contacts: activeContacts,
    enemies: activeEnemies,
    romanticRelationships,
    lifeTargetsByTerm,
    socDmContactsCount
  };
}

function getGenerationSkillRanks(generation, careerName, throughTerm = Number.POSITIVE_INFINITY) {
  const ranks = new Map();
  const add = (skill, amount = 1) => addSkillRanks(ranks, skill, amount);
  add(generation.homeworldSkill);
  const careerSkills = generation.careerSkills || [];
  let previousCareer = "";
  careerSkills.forEach((entry, index) => {
    if (index >= throughTerm) return;
    const isPrison = Boolean(entry.isPrison || String(entry.career || "").toLocaleLowerCase() === "prison");
    const termCareer = entry.career || careerName;
    if (!isPrison) {
      const startsCareer = !previousCareer || termCareer.toLocaleLowerCase() !== previousCareer.toLocaleLowerCase();
      if (entry.term === 1) {
        const firstCareer = getCareerDefinition(termCareer);
        firstCareer?.service.forEach((skill) => add(skill, 0));
        add(entry.service);
      } else if (startsCareer) {
        const newCareer = getCareerDefinition(termCareer);
        newCareer?.service.forEach((skill) => add(skill, 0));
      }
      entry.picks.forEach((skill) => add(skill));
      const career = getCareerDefinition(termCareer);
      if (career) {
        const attainedRank = getCareerRankAtTerm(careerSkills, index, careerName, generation.events || []);
        const previousRank = index ? getCareerRankAtTerm(careerSkills, index - 1, careerName, generation.events || []) : 0;
        if (attainedRank > previousRank) (career.rankSkills[attainedRank] || []).forEach((skill) => add(skill));
      }
      previousCareer = termCareer;
    }

    const event = generation.events?.[index];
    const eventCareer = event?.career || termCareer;
    const eventEffect = event?.effect || getCareerEventEffect(eventCareer, Number(event?.roll), isPrison);
    const choiceDef = getEventChoiceDef(eventCareer, event?.roll, isPrison);
    const selectedChoice = getSelectedEventChoiceOption(event, eventCareer, isPrison);
    const suppressSkillAward = Boolean(selectedChoice?.skipSkillAward || (choiceDef && choiceDef.options.length > 1 && !event?.eventChoice));

    if (event?.skillAwards?.length && !suppressSkillAward) {
      const awardCheckIndex = event.skillAwardCheckIndex;
      const awardCheck = Number.isInteger(awardCheckIndex) ? event.checks?.[awardCheckIndex] : null;
      const parsedAwardCheck = Number.isInteger(awardCheckIndex)
        ? getEffectiveCareerEventChecks(eventEffect, event, eventCareer, isPrison)[awardCheckIndex]
        : null;
      const awardCheckResult = awardCheck && parsedAwardCheck
        ? getEventCheckResult(parsedAwardCheck, awardCheck.skill, awardCheck.roll, awardCheck.dm, {
          skillLevel: ranks.get(canonicalSkillName(awardCheck.skill).toLocaleLowerCase())?.level || 0,
          kind: awardCheck.kind,
          throughTerm: index + 1,
          generation
        })
        : "";
      if (!event.skillAwardRequiresSuccess || awardCheckResult.startsWith("Success")) {
        event.skillAwards.forEach((skill) => add(skill));
      }
    }
    const parsedChecks = getEffectiveCareerEventChecks(eventEffect, event, eventCareer, isPrison);
    if (!selectedChoice?.skipChecks) {
      (event?.checks || []).forEach((check, checkIndex) => {
        if (!check.roll) return;
        const parsedCheck = parsedChecks[checkIndex];
        if (!parsedCheck) return;
        const result = getEventCheckResult(parsedCheck, check.skill, check.roll, check.dm, {
          skillLevel: ranks.get(canonicalSkillName(check.skill).toLocaleLowerCase())?.level || 0,
          kind: check.kind,
          throughTerm: index + 1,
          generation
        });
        const outcomeAwardsRolledSkill = (outcome) => /(?:gain|increase|improve)\w*[^.;]{0,50}\bskill\b[^.;]{0,30}\b(?:rolled|tested)\b/i.test(outcome);
        const success = result.startsWith("Success");
        const outcome = success ? parsedCheck.successOutcome : parsedCheck.failureOutcome;
        const appliesEitherWay = /\beither way\b[^.;]{0,120}/i.test(eventEffect) && outcomeAwardsRolledSkill(eventEffect);
        if ((success && outcomeAwardsRolledSkill(outcome)) || (!success && appliesEitherWay && outcomeAwardsRolledSkill(eventEffect))) {
          add(check.skill);
        }
        if (success && !suppressSkillAward) {
          const namedAwards = getNamedSkillAwards(outcome);
          if (namedAwards.length === 1) add(namedAwards[0]);
        }
      });
    }
    if (!parsedChecks.length && !suppressSkillAward) {
      const namedAwards = getNamedSkillAwards(eventEffect);
      if (namedAwards.length === 1) add(namedAwards[0]);
    }
    if (isPrison && Number(event?.roll) === 6) add("Athletics", 1);
    if (Number(event?.lifeRoll) === 8 && event.lifeSkillAward) add(event.lifeSkillAward);
  });
  if (careerSkills.length && careerSkills.length <= throughTerm) {
    const lastNonPrison = [...careerSkills].reverse().find((entry) => !entry.isPrison && String(entry.career || "").toLocaleLowerCase() !== "prison");
    const finalCareerName = lastNonPrison?.career || careerName;
    const finalCareer = getCareerDefinition(finalCareerName);
    const finalRank = getCareerRankAtTerm(careerSkills, careerSkills.length - 1, careerName, generation.events || []);
    const rankPurchases = (generation.benefits || []).filter((entry) => entry.table === "rank").length;
    for (let rank = finalRank + 1; rank <= Math.min(6, finalRank + rankPurchases); rank += 1) {
      (finalCareer?.rankSkills[rank] || []).forEach((skill) => add(skill));
    }
  }
  (generation.skillAdjustments || []).forEach((entry) => add(entry.skill, entry.delta));
  return ranks;
}

function getGenerationBenefitAdjustments(generation) {
  let rollDelta = 0;
  const dmNotes = [];
  const dmModifiers = [];
  const events = generation.events || [];
  events.forEach((event, index) => {
    const careerSkill = generation.careerSkills?.[index];
    const isPrison = Boolean(careerSkill?.isPrison || String(event.career || "").toLocaleLowerCase() === "prison");
    const careerName = isPrison ? "Prison" : (event.career || careerSkill?.career || generation.trackedCareer || "");
    const roll = Number(event.roll);
    const effect = event.effect || (roll ? getCareerEventEffect(careerName, roll, isPrison) : "");
    const choice = getSelectedEventChoiceOption(event, careerName, isPrison);
    const checks = getEffectiveCareerEventChecks(effect, event, careerName, isPrison);
    const check0 = event.checks?.[0];
    let check0Outcome = "";
    if (check0?.roll && checks[0]) {
      const skillLevel = check0.kind === "skill" ? getSkillRankBeforeEventCheck(generation, index, 0, check0.skill) : 0;
      const res = getEventCheckResult(checks[0], check0.skill, check0.roll, check0.dm, {
        kind: check0.kind,
        skillLevel,
        throughTerm: index + 1,
        generation
      });
      check0Outcome = res.startsWith("Success") ? "Success" : "Failure";
    }

    const pushCareerMod = (label, dm, noteText) => {
      dmNotes.push(`Term ${index + 1} (${label}): ${noteText}`);
      dmModifiers.push({
        id: `career-${index}`,
        termIndex: index,
        source: "career",
        label,
        dm,
        scope: "any"
      });
    };

    if (Number.isInteger(choice?.benefitDelta)) rollDelta += choice.benefitDelta;
    if (choice?.benefitDm) pushCareerMod(careerName, choice.benefitDm, `DM+${choice.benefitDm} on next Benefit roll`);

    if (isPrison) {
      if (roll === 5 && check0Outcome === "Success") rollDelta += 1;
      if (roll === 5 && check0Outcome === "Failure") rollDelta -= 1;
    } else if (roll) {
      if ((careerName === "Elite" && roll === 5) || (careerName === "Scout" && roll === 12)) rollDelta += 1;
      if ((careerName === "Agent" && roll === 4 && check0Outcome === "Success")
        || (careerName === "Belter" && (roll === 8 || roll === 10) && check0Outcome === "Success")
        || (careerName === "Colonist" && roll === 5 && choice?.value === "join" && check0Outcome === "Success")
        || (careerName === "Merchant" && (roll === 4 || roll === 10) && check0Outcome === "Success")
        || (careerName === "Pirate" && [4, 6, 8].includes(roll) && check0Outcome === "Success")
        || (careerName === "Rogue" && (roll === 5 || roll === 8) && check0Outcome === "Success")) {
        rollDelta += 1;
      }
      if (careerName === "Colonist" && roll === 10 && check0Outcome === "Failure") rollDelta -= 1;
      if (["Navy", "Pirate", "Rogue"].includes(careerName) && ((careerName === "Rogue" && roll === 10) || (careerName !== "Rogue" && roll === 3)) && choice?.value === "risk") {
        if (check0Outcome === "Success") rollDelta += 1;
        if (check0Outcome === "Failure") rollDelta -= 1;
      }
      if (careerName === "Merchant" && roll === 5 && choice?.value === "risk") {
        const risked = Number.isInteger(event.riskedBenefits) ? event.riskedBenefits : 1;
        if (risked > 0) {
          if (check0Outcome === "Success") rollDelta += Math.ceil(risked / 2);
          else if (check0Outcome === "Failure") rollDelta -= risked;
          else dmNotes.push(`Term ${index + 1} (Risky Business): risking ${risked} benefit${risked === 1 ? "" : "s"} — roll Admin or Streetwise 8+ to resolve`);
        }
      }

      if (careerName === "Colonist" && roll === 6) pushCareerMod("Growth", 2, "DM+2 on one Benefit roll");
      if (careerName === "Elite" && roll === 9) pushCareerMod("Acclaimed Leadership", 2, "DM+2 on next Benefit roll");
      if (careerName === "Marine" && roll === 3 && check0Outcome === "Failure") pushCareerMod("Special Forces", -1, "DM-1 on one Benefit roll");
      if (careerName === "Marine" && roll === 6 && check0Outcome === "Success") pushCareerMod("Counterterrorism", 4, "DM+4 on next Benefit roll");
      if (careerName === "Marine" && roll === 11) pushCareerMod("Political Ally", 2, "DM+2 on one Benefit roll");
      if (careerName === "Merchant" && roll === 6) pushCareerMod("Good Deal", 1, "DM+1 on a Benefit roll");
      if (careerName === "Navy" && roll === 5 && choice?.value === "crew" && check0Outcome === "Success") pushCareerMod("Ship Destroyed", 2, "DM+2 on a Benefit roll");
      if (careerName === "Navy" && roll === 9) pushCareerMod("Mutiny", 2, "DM+2 on one Benefit roll");
      if (careerName === "Scholar" && roll === 4) pushCareerMod("Breakthrough", 2, "DM+2 on one Benefit roll");
      if (careerName === "Scout" && roll === 3 && choice?.value === "fight" && check0Outcome === "Success") pushCareerMod("Ambushed", 1, "DM+1 on one Benefit roll");
      if (careerName === "Scout" && roll === 6) pushCareerMod("Exemplary Service", 1, "DM+1 on one Benefit roll");
    }

    if (Number(event.lifeRoll) === 4) {
      dmNotes.push(`Term ${index + 1} (Life Event · Good Fortune): DM+1 on one Cash Benefit roll`);
      dmModifiers.push({
        id: `life-${index}`,
        termIndex: index,
        source: "life",
        label: "Good Fortune",
        dm: 1,
        scope: "cash"
      });
    }
    if (Number(event.lifeRoll) === 10) rollDelta -= 1;
  });
  return { rollDelta, dmNotes, dmModifiers };
}

function getBenefitRollCount(generation) {
  const careerTerms = Array.isArray(generation.careerSkills)
    ? generation.careerSkills.filter((entry) => !entry.isPrison && String(entry.career || "").toLocaleLowerCase() !== "prison").length
    : generation.terms;
  const careerChanges = getCareerChangeCount((generation.careerSkills || []).filter((entry) => !entry.isPrison));
  const { rollDelta } = getGenerationBenefitAdjustments(generation);
  return Math.max(1, Math.min(30, 1 + careerTerms + (generation.bonusBenefits || 0) - careerChanges + rollDelta));
}

function doesEventTriggerPrison(event, eventIndex, generation) {
  if (!event) return false;
  const careerSkill = generation.careerSkills?.[eventIndex];
  const isPrison = Boolean(careerSkill?.isPrison || String(event.career || "").toLocaleLowerCase() === "prison");
  const careerName = isPrison ? "Prison" : (event.career || careerSkill?.career || generation.trackedCareer || "");
  const roll = Number(event.roll);
  const effect = event.effect || (roll ? getCareerEventEffect(careerName, roll, isPrison) : "");
  const checks = getEffectiveCareerEventChecks(effect, event, careerName, isPrison);
  const choice = getSelectedEventChoiceOption(event, careerName, isPrison);

  const checkResultAt = (idx) => {
    const check = event.checks?.[idx];
    if (!check?.roll || !checks[idx]) return "";
    const skillLevel = check.kind === "skill" ? getSkillRankBeforeEventCheck(generation, eventIndex, idx, check.skill) : 0;
    return getEventCheckResult(checks[idx], check.skill, check.roll, check.dm, {
      kind: check.kind,
      skillLevel,
      throughTerm: eventIndex + 1,
      generation
    });
  };

  if (Number(event.lifeRoll) === 10) {
    const lifeEffect = getLifeEventEffect(10);
    const lifeChecks = getCareerEventChecks(lifeEffect);
    const lc = event.lifeChecks?.[0];
    if (lc?.roll && lifeChecks[0]) {
      const skillLevel = getGenerationSkillRanks(generation, careerName, eventIndex + 1)
        .get(canonicalSkillName(lc.skill).toLocaleLowerCase())?.level || 0;
      const res = getEventCheckResult(lifeChecks[0], lc.skill, lc.roll, lc.dm, {
        kind: lc.kind,
        skillLevel,
        throughTerm: eventIndex + 1,
        generation
      });
      if (res.startsWith("Failure")) return true;
    }
  }
  if (isPrison && roll === 3) return checkResultAt(0).startsWith("Failure");
  if ((careerName === "Colonist" && (roll === 5 || roll === 11) && choice?.value === "join")
    || (careerName === "Merchant" && roll === 8)
    || (careerName === "Pirate" && roll === 4)
    || (careerName === "Rogue" && (roll === 5 || roll === 8))
    || (careerName === "Rogue" && roll === 6 && choice?.value === "trial")) {
    return checkResultAt(0).startsWith("Failure");
  }
  if (careerName === "Elite" && roll === 6 && choice?.value === "accept") {
    return checkResultAt(0).startsWith("Failure") && checkResultAt(1).startsWith("Failure");
  }
  return false;
}

function getExtraAutoTraits(generation) {
  const autoTraits = [];
  (generation.events || []).forEach((event, index) => {
    const careerSkill = generation.careerSkills?.[index];
    const isPrison = Boolean(careerSkill?.isPrison || String(event.career || "").toLocaleLowerCase() === "prison");
    if (isPrison && Number(event.roll) === 11) {
      const check0 = event.checks?.[0];
      const parsed = getCareerEventChecks(getCareerEventEffect("Prison", 11, true))[0];
      if (check0?.roll && parsed) {
        const res = getEventCheckResult(parsed, check0.skill, check0.roll, check0.dm, {
          kind: "characteristic",
          throughTerm: index,
          generation
        });
        if (res.startsWith("Success")) autoTraits.push("Hard to Kill");
      }
    }
  });
  if ((generation.musteredOut ?? (generation.terms || 0) > 0)
    && (generation.benefits || []).some((entry) => entry.table === "material" && /^Explorer['’]s Society\b/i.test(entry.outcome || ""))) {
    autoTraits.push("Explorer's Society");
  }
  return [...new Set(autoTraits)];
}

function getSkillRankBeforeEventCheck(generation, eventIndex, checkIndex, skillName) {
  const event = generation.events?.[eventIndex];
  if (!event) return 0;
  const eventWithoutCheck = {
    ...event,
    checks: (event.checks || []).map((check, index) => index === checkIndex ? { ...check, roll: "" } : check)
  };
  if (event.skillAwardCheckIndex === checkIndex) {
    eventWithoutCheck.skillAwards = [];
    eventWithoutCheck.skillAwardCheckIndex = null;
    eventWithoutCheck.skillAwardRequiresSuccess = false;
  }
  const beforeCheck = {
    ...generation,
    events: generation.events.map((entry, index) => index === eventIndex ? eventWithoutCheck : entry)
  };
  const ranks = getGenerationSkillRanks(beforeCheck, generation.trackedCareer || trackedCareerName);
  return ranks.get(canonicalSkillName(skillName).toLocaleLowerCase())?.level || 0;
}

function getFirstTermSkillViolations(generation) {
  const firstTerm = generation.careerSkills?.[0];
  if (!firstTerm) return [];
  return [...getGenerationSkillRanks(generation, generation.trackedCareer || firstTerm.career, 1).entries()]
    .filter(([, skill]) => skill.level > 2)
    .map(([skill]) => skill);
}

function getSavedSkillRanks(character) {
  const ranks = new Map();
  (character.skills || []).forEach((line) => {
    const match = String(line).trim().match(/^(.*?)(?:\s+(\d+))?$/);
    if (!match || !match[1]) return;
    const name = canonicalSkillName(match[1]);
    const level = Math.min(5, Math.max(0, Number(match[2] || 1)));
    const key = name.toLocaleLowerCase();
    const current = ranks.get(key);
    ranks.set(key, { name: current?.name || name, level: (current?.level || 0) + level });
  });
  return ranks;
}

function serializeSkillRanks(ranks) {
  return [...ranks.values()]
    .map((skill) => `${skill.name} ${skill.level}`)
    .sort((a, b) => a.localeCompare(b));
}

function getCurrentSkillRanks() {
  if (editingCharacterId) return currentSkillLevels;
  return getGenerationSkillRanks(readGeneration(), trackedCareerName || document.querySelector("#character-career").value.trim());
}

function updateDerivedCharacteristics() {
  const end = getCharacteristicScore("end");
  const skillRanks = getCurrentSkillRanks();
  const athletics = skillRanks.get("athletics")?.level || 0;
  const stamina = end + athletics;
  document.querySelector("#derived-stamina").textContent = String(stamina);
  document.querySelector("#derived-lifeblood").textContent = String(stamina * 2);
  const totalRanks = [...skillRanks.values()].reduce((total, skill) => total + skill.level, 0);
  const skillLimit = getCharacteristicScore("int") + getCharacteristicScore("edu");
  const skillRankDisplay = document.querySelector("#derived-skill-ranks");
  skillRankDisplay.textContent = `${totalRanks} / ${skillLimit}`;
  skillRankDisplay.classList.toggle("over-limit", totalRanks > skillLimit);
  const skillCapStatus = document.querySelector("#skill-cap-status");
  const overLimit = totalRanks > skillLimit;
  skillCapStatus.textContent = editingCharacterId
    ? `${totalRanks} / ${skillLimit} skill ranks · ${overLimit ? "reduce ranks to meet the character limit" : "within INT + EDU limit"}`
    : careerMusteredOut
      ? `${totalRanks} / ${skillLimit} skill ranks · ${overLimit ? "reduce ranks to meet the mustering-out limit" : "within INT + EDU limit"}`
      : `${totalRanks} skill ranks earned so far · final INT + EDU limit is applied at mustering out.`;
  skillCapStatus.classList.toggle("over-limit", overLimit && (editingCharacterId || careerMusteredOut));
}

function getAllSkillNames(skillRanks = getCurrentSkillRanks()) {
  const names = new Map(SKILL_NAMES.map((skill) => [skill.toLocaleLowerCase(), skill]));
  Object.values(CAREER_DATA).forEach((career) => {
    [...career.service, ...career.specialist, ...career.advanced].forEach((skill) => {
      const name = canonicalSkillName(skill);
      names.set(name.toLocaleLowerCase(), name);
    });
  });
  skillRanks.forEach((skill) => names.set(skill.name.toLocaleLowerCase(), skill.name));
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}

function getSkillTraitAdvantages(skill) {
  const generation = editingCharacterId
    ? characters.find((character) => character.id === editingCharacterId)?.generation || {}
    : readGeneration();
  const traits = [...(generation.traits || []), ...(generation.events || []).map((entry) => entry.lifeTraitAward).filter(Boolean)];
  const available = SKILL_ADVANTAGE_TRAITS[canonicalSkillName(skill)] || [];
  return available.filter((trait) => traits.includes(trait));
}

function renderSkillRow(skill, canAdjust, proficiency) {
  const key = skill.name.toLocaleLowerCase();
  const level = skill.level;
  const advantages = getSkillTraitAdvantages(skill.name);
  const skillLabel = level === 0 ? `${skill.name} · Level 0` : `${skill.name} · Level ${level}`;
  const adjustmentControls = canAdjust
    ? `<div class="skill-adjustments">
        <button type="button" class="skill-rank-button" data-skill-adjust="${escapeHtml(key)}" data-adjustment="-1" aria-label="Reduce ${escapeHtml(skill.name)} by one level" ${level <= 0 ? "disabled" : ""}>−</button>
        <button type="button" class="skill-rank-button" data-skill-adjust="${escapeHtml(key)}" data-adjustment="1" aria-label="Increase ${escapeHtml(skill.name)} by one level" ${level >= (key === "jack of all trades" ? 3 : 5) ? "disabled" : ""}>+</button>
      </div>`
    : "";
  const sourceBadge = !editingCharacterId && skill.source ? `<small class="skill-source">${escapeHtml(skill.source)}</small>` : "";
  return `<article class="skill-row ${proficiency ? "skill-row-proficient" : "skill-row-untrained"}" data-skill-key="${escapeHtml(key)}">
    <button type="button" class="skill-roll-button" data-open-skill-check="${escapeHtml(key)}" aria-label="Set up a skill check for ${escapeHtml(skill.name)}">
      <span class="skill-row-name">${escapeHtml(skillLabel)}</span>
      <small>${level > 0 ? "Click to set up a check" : level === 0 ? "Trained; no unskilled penalty" : "Untrained"}</small>
    </button>
    ${sourceBadge}
    ${advantages.length ? `<small class="skill-trait-hint">Trait advantage: ${advantages.map(escapeHtml).join(", ")} (apply when relevant)</small>` : ""}
    ${adjustmentControls}
  </article>`;
}

function renderSkillSections() {
  const ranks = getCurrentSkillRanks();
  const skills = getAllSkillNames(ranks).map((name) => {
    const skill = ranks.get(name.toLocaleLowerCase());
    return skill
      ? { ...skill, source: skill.level > 0 ? "Tracked" : "Level 0" }
      : { name, level: -1, source: "" };
  });
  const proficient = skills.filter((skill) => skill.level > 0);
  const remaining = skills.filter((skill) => skill.level <= 0);
  const canAdjust = Boolean(editingCharacterId || careerMusteredOut);
  proficientSkillList.innerHTML = proficient.length
    ? proficient.map((skill) => renderSkillRow(skill, canAdjust, true)).join("")
    : '<p class="section-helper skill-empty-state">No proficient skills yet. Career and homeworld selections appear here automatically.</p>';
  remainingSkillList.innerHTML = remaining.map((skill) => renderSkillRow(skill, canAdjust, false)).join("");
  document.querySelector("#proficient-skill-count").textContent = String(proficient.length);
  document.querySelector("#remaining-skill-count").textContent = String(remaining.length);
  updateDerivedCharacteristics();
}

function updateSkillAdjustment(skillName, adjustment) {
  const name = canonicalSkillName(skillName);
  const key = name.toLocaleLowerCase();
  const current = getCurrentSkillRanks().get(key)?.level ?? 0;
  const maxLevel = key === "jack of all trades" ? 3 : 5;
  const next = Math.min(maxLevel, Math.max(0, current + adjustment));
  if (next === current) return;

  if (editingCharacterId) {
    currentSkillLevels = new Map(currentSkillLevels);
    currentSkillLevels.set(key, { name, level: next });
  } else {
    const generation = readGeneration();
    const baseRanks = getGenerationSkillRanks({ ...generation, skillAdjustments: [] }, trackedCareerName);
    const baseLevel = baseRanks.get(key)?.level || 0;
    const totalRanks = [...getCurrentSkillRanks().values()].reduce((total, skill) => total + skill.level, 0);
    const skillLimit = getCharacteristicScore("int") + getCharacteristicScore("edu");
    if (adjustment > 0 && careerMusteredOut && totalRanks >= skillLimit) {
      showNotice("This character has reached the INT + EDU skill-rank limit for character creation.", true);
      return;
    }
    generationSkillAdjustments.set(key, { skill: name, delta: next - baseLevel });
  }
  renderSkillSections();
  updateSkillCheckModifiers();
}

function getActiveSkillCheckSituationalDm(characteristic) {
  if (!activeSkillCheck) return { autoDm: 0, notes: [] };
  const char = editingCharacterId ? characters.find((c) => c.id === editingCharacterId) : null;
  const cyber = window.CampaignStore
    ? window.CampaignStore.getCharacterCyberEffects({ inventory: currentInventory }, getInventoryItem)
    : null;
  let autoDm = 0;
  const notes = [];
  if (char?.playState?.fatigued || char?.playState?.livingTier === "starvation") {
    autoDm -= 2;
    notes.push("Fatigued DM-2");
  }
  const socialSkills = new Set(["Carousing", "Deception", "Leadership", "Liaison", "Streetwise"]);
  if (cyber?.cyberDissociation && (socialSkills.has(activeSkillCheck.name) || characteristic === "soc")) {
    autoDm -= 2;
    notes.push("Cyber-Dissociation DM-2");
  }
  if (cyber?.hasHacking && activeSkillCheck.name === "Computer") {
    autoDm += 1;
    notes.push("Hacking Module DM+1");
  }
  if (skillCheckPanel.querySelector("[data-skill-check-assist]")?.checked) {
    autoDm += 1;
    notes.push("Collaboration +1");
  }
  return { autoDm, notes };
}

function openSkillCheck(skillKey) {
  const ranks = getCurrentSkillRanks();
  const key = canonicalSkillName(skillKey).toLocaleLowerCase();
  const skill = ranks.get(key);
  const skillName = skill?.name || getAllSkillNames(ranks).find((name) => name.toLocaleLowerCase() === key) || canonicalSkillName(skillKey);
  if (!skillName) return;
  activeSkillCheck = { name: skillName, level: skill?.level ?? -1 };
  const isUntrained = activeSkillCheck.level < 0;
  const traits = getSkillTraitAdvantages(skillName);
  skillCheckPanel.hidden = false;
  skillCheckPanel.innerHTML = `<div class="skill-check-heading">
      <div><p class="eyebrow">SKILL CHECK</p><h3>${escapeHtml(skillName)}${isUntrained ? " · Untrained" : ` · Level ${activeSkillCheck.level}`}</h3></div>
      <button type="button" class="icon-button" data-close-skill-check aria-label="Close skill check">×</button>
    </div>
    <div class="skill-check-controls">
      <label class="field"><span>Task characteristic</span>
        <select data-skill-check-characteristic>
          ${ATTRIBUTE_KEYS.map((key) => `<option value="${key}" ${key === "int" ? "selected" : ""}>${key.toUpperCase()} (${escapeHtml(form.elements.namedItem(key).value)})</option>`).join("")}
        </select>
      </label>
      <label class="field"><span>Target</span><input data-skill-check-target type="number" min="2" max="30" value="8"></label>
      <label class="field"><span>Other DM</span><input data-skill-check-dm type="number" min="-20" max="20" value="0"></label>
      ${traits.length ? `<label class="skill-advantage-toggle"><input data-skill-check-advantage type="checkbox"><span>Apply relevant trait Advantage: ${traits.map(escapeHtml).join(", ")}</span></label>` : ""}
      <label class="skill-advantage-toggle"><input data-skill-check-assist type="checkbox"><span>Collaborating ally assist (+1 DM)</span></label>
    </div>
    <p class="skill-check-modifiers" data-skill-check-modifiers></p>
    <button type="button" class="button button-primary" data-roll-skill-check>Roll skill check</button>
    <p class="skill-check-result" data-skill-check-result aria-live="polite"></p>`;
  updateSkillCheckModifiers();
}

function updateSkillCheckModifiers() {
  if (!activeSkillCheck || skillCheckPanel.hidden) return;
  const ranks = getCurrentSkillRanks();
  const skill = ranks.get(activeSkillCheck.name.toLocaleLowerCase());
  const level = skill?.level ?? -1;
  const characteristic = skillCheckPanel.querySelector("[data-skill-check-characteristic]").value;
  const characteristicScore = getCharacteristicScore(characteristic);
  const characteristicDm = getCharacteristicDm(characteristicScore);
  const jackOfAllTrades = ranks.get("jack of all trades")?.level || 0;
  const unskilledDm = level < 0 && activeSkillCheck.name !== "Athletics" ? -Math.max(0, 3 - jackOfAllTrades) : 0;
  const { autoDm, notes } = getActiveSkillCheckSituationalDm(characteristic);
  const extraDm = Number(skillCheckPanel.querySelector("[data-skill-check-dm]").value || 0);
  const totalMod = (level > 0 ? level : unskilledDm) + characteristicDm + autoDm + extraDm;
  const resultText = `${characteristic.toUpperCase()} DM ${characteristicDm >= 0 ? "+" : ""}${characteristicDm}`
    + `${level > 0 ? ` · ${activeSkillCheck.name} ${level}` : level === 0 ? " · Level 0 (no skill DM)" : ` · Unskilled DM ${unskilledDm}${jackOfAllTrades ? ` (Jack of All Trades ${jackOfAllTrades})` : ""}`}`
    + `${notes.length ? ` · ${notes.join(", ")}` : ""}`
    + ` · Total modifier ${totalMod >= 0 ? "+" : ""}${totalMod}`;
  skillCheckPanel.querySelector("[data-skill-check-modifiers]").textContent = resultText;
}

function rollSkillCheck() {
  if (!activeSkillCheck) return;
  const ranks = getCurrentSkillRanks();
  const skill = ranks.get(activeSkillCheck.name.toLocaleLowerCase());
  const level = skill?.level ?? -1;
  const characteristic = skillCheckPanel.querySelector("[data-skill-check-characteristic]").value;
  const score = getCharacteristicScore(characteristic);
  const characteristicDm = getCharacteristicDm(score);
  const jackOfAllTrades = ranks.get("jack of all trades")?.level || 0;
  const unskilledDm = level < 0 && activeSkillCheck.name !== "Athletics" ? -Math.max(0, 3 - jackOfAllTrades) : 0;
  const extraDm = Number(skillCheckPanel.querySelector("[data-skill-check-dm]").value || 0);
  const { autoDm, notes } = getActiveSkillCheckSituationalDm(characteristic);
  const target = Number(skillCheckPanel.querySelector("[data-skill-check-target]").value || 8);
  if (!Number.isInteger(extraDm) || extraDm < -20 || extraDm > 20 || !Number.isInteger(target) || target < 2 || target > 30) {
    skillCheckPanel.querySelector("[data-skill-check-result]").textContent = "Enter an integer target from 2 to 30 and an integer situational DM from −20 to +20.";
    return;
  }
  const hasAdvantage = Boolean(skillCheckPanel.querySelector("[data-skill-check-advantage]")?.checked);
  const dice = Array.from({ length: hasAdvantage ? 3 : 2 }, () => Math.floor(Math.random() * 6) + 1);
  const usedDice = hasAdvantage ? dice.slice().sort((a, b) => b - a).slice(0, 2) : dice;
  const diceTotal = usedDice.reduce((sum, die) => sum + die, 0);
  const skillDm = level > 0 ? level : 0;
  const totalDm = characteristicDm + skillDm + unskilledDm + autoDm + extraDm;
  const total = diceTotal + totalDm;
  const natural = usedDice.reduce((sum, die) => sum + die, 0);
  const success = natural === 12 || (natural !== 2 && total >= target);
  const result = skillCheckPanel.querySelector("[data-skill-check-result]");
  const signedDm = totalDm >= 0 ? `+ ${totalDm}` : `− ${Math.abs(totalDm)}`;
  const summaryLine = `${success ? "Success" : "Failure"} · ${usedDice.join(" + ")}${hasAdvantage ? ` (Advantage; rolled ${dice.join(", ")})` : ""} = ${diceTotal} ${signedDm} = ${total} vs ${target}+`;
  result.textContent = summaryLine;

  if (window.CampaignStore) {
    const actorName = document.querySelector("#character-name").value.trim() || "Character";
    window.CampaignStore.publishRoll({
      actorName,
      source: "skill",
      formula: `${activeSkillCheck.name} (${characteristic.toUpperCase()})${notes.length ? ` · ${notes.join(", ")}` : ""}`,
      dice: usedDice,
      modifier: totalDm,
      total,
      target,
      outcome: success ? "Success" : "Failure",
      effect: total - target,
      summary: `${activeSkillCheck.name} (${characteristic.toUpperCase()}): ${total} vs ${target}+ (${success ? "Success" : "Failure"})`
    });
  }
}

function readGenerationCore() {
  const numericValue = (input, maximum) => {
    const value = Number(input.value || 0);
    return Number.isFinite(value) ? Math.min(maximum, Math.max(0, Math.floor(value))) : 0;
  };
  const parseIdList = (raw) => {
    try {
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  };
  const terms = numericValue(careerTermsInput, 7);
  const bonusBenefits = numericValue(bonusBenefitsInput, 20);
  const events = Array.from(termEventRows.querySelectorAll("[data-event-roll]"), (input) => {
    const eventIndex = input.dataset.eventRoll;
    const injuryRoll = termEventRows.querySelector(`[data-event-injury-roll="${eventIndex}"]`)?.value || "";
    const skillAwardSelect = termEventRows.querySelector(`[data-event-skill-award="${eventIndex}"]`);
    const eventCard = input.closest("[data-event-card]");
    const checks = Array.from(termEventRows.querySelectorAll(`[data-check-event="${eventIndex}"][data-check-source="career"]`), (checkRow) => ({
      skill: getSelectedEventCheckSkill(checkRow) || checkRow.dataset.checkSkill || "",
      kind: checkRow.querySelector("[data-event-check-skill]:checked")?.dataset.kind || checkRow.dataset.checkKind || "skill",
      roll: checkRow.querySelector("[data-event-check-roll]")?.value || "",
      dm: Number(checkRow.querySelector("[data-event-check-dm]")?.value || 0)
    }));
    const lifeChecks = Array.from(termEventRows.querySelectorAll(`[data-check-event="${eventIndex}"][data-check-source="life"]`), (checkRow) => ({
      skill: getSelectedEventCheckSkill(checkRow) || checkRow.dataset.checkSkill || "",
      kind: checkRow.querySelector("[data-event-check-skill]:checked")?.dataset.kind || checkRow.dataset.checkKind || "skill",
      roll: checkRow.querySelector("[data-event-check-roll]")?.value || "",
      dm: Number(checkRow.querySelector("[data-event-check-dm]")?.value || 0)
    }));
    const awardIdxRaw = skillAwardSelect?.dataset.awardCheckIndex;
    const awardIdx = awardIdxRaw === "" || awardIdxRaw === undefined || !skillAwardSelect
      ? null
      : Number(awardIdxRaw);
    const requiresSuccess = Boolean(skillAwardSelect && awardIdx !== null && checks[awardIdx] !== undefined);
    const riskedInput = termEventRows.querySelector(`[data-event-risked-benefits="${eventIndex}"]`);
    let riskedBenefits;
    if (riskedInput) {
      const parsedRisk = Number(riskedInput.value === "" ? 1 : riskedInput.value);
      riskedBenefits = Number.isFinite(parsedRisk) ? Math.min(20, Math.max(0, Math.trunc(parsedRisk))) : 1;
    }
    const connectionDetails = {};
    termEventRows.querySelectorAll(`[data-conn-event="${eventIndex}"][data-conn-slot]`).forEach((box) => {
      const slotKey = box.dataset.connSlot;
      if (!slotKey) return;
      const name = box.querySelector('[data-conn-field="name"]')?.value.trim() || "";
      const role = box.querySelector('[data-conn-field="role"]')?.value.trim() || "";
      const notes = box.querySelector('[data-conn-field="notes"]')?.value.trim() || "";
      if (name || role || notes) connectionDetails[slotKey] = { name, role, notes };
    });
    const lifeConnectionTargetId = termEventRows.querySelector(`[data-life-connection-target="${eventIndex}"]`)?.value || undefined;
    const missingDaysRaw = termEventRows.querySelector(`[data-life-missing-days="${eventIndex}"]`)?.value;
    const unusualMissingDays = missingDaysRaw !== undefined && missingDaysRaw !== "" ? String(Math.min(99, Math.max(0, Math.trunc(Number(missingDaysRaw) || 0)))) : undefined;
    const psiScoreRaw = termEventRows.querySelector(`[data-life-psi-score="${eventIndex}"]`)?.value;
    const psiScore = psiScoreRaw !== undefined && psiScoreRaw !== "" ? String(Math.min(18, Math.max(1, Math.trunc(Number(psiScoreRaw) || 1)))) : undefined;
    const psiTalent = termEventRows.querySelector(`[data-life-psi-talent="${eventIndex}"]`)?.value || undefined;
    const psiNotes = termEventRows.querySelector(`[data-life-psi-notes="${eventIndex}"]`)?.value.trim() || undefined;

    const windfallRaw = termEventRows.querySelector(`[data-life-windfall="${eventIndex}"]`)?.value;
    const lifeWindfallCredits = windfallRaw !== undefined && windfallRaw !== ""
      ? Math.min(10000000, Math.max(0, Math.trunc(Number(windfallRaw) || 0)))
      : undefined;
    const lifeOutcomeKind = termEventRows.querySelector(`[data-life-outcome-kind="${eventIndex}"]`)?.value || undefined;
    const artifactBox = termEventRows.querySelector(`[data-artifact-box="${eventIndex}"]`);
    const artifactName = artifactBox?.querySelector(`[data-artifact-name="${eventIndex}"]`)?.value.trim() || undefined;
    const artifactTechLevel = artifactBox?.querySelector(`[data-artifact-tl="${eventIndex}"]`)?.value.trim() || undefined;
    const artifactEncRaw = artifactBox?.querySelector(`[data-artifact-enc="${eventIndex}"]`)?.value;
    const artifactEncumbrance = artifactEncRaw !== undefined && artifactEncRaw !== "" && Number.isFinite(Number(artifactEncRaw))
      ? Math.min(100, Math.max(0, Number(artifactEncRaw)))
      : undefined;
    const artifactValue = artifactBox?.querySelector(`[data-artifact-value="${eventIndex}"]`)?.value.trim() || undefined;
    const artifactNotes = artifactBox?.querySelector(`[data-artifact-notes="${eventIndex}"]`)?.value.trim() || undefined;
    const artifactHidden = artifactBox?.querySelector(`[data-artifact-hidden="${eventIndex}"]`)?.checked || undefined;
    const artifactItemId = eventCard?.dataset.artifactItemId || undefined;

    const eventCrisisCare = termEventRows.querySelector(`[data-event-crisis-care="${eventIndex}"]`)?.checked || undefined;
    const eventCrisisResolution = eventCrisisCare
      ? (termEventRows.querySelector(`[data-event-crisis-resolution="${eventIndex}"]`)?.value || "debt")
      : undefined;
    const eventBillRaw = termEventRows.querySelector(`[data-event-medical-bill="${eventIndex}"]`)?.value;
    const eventMedicalBill = eventCrisisCare && eventBillRaw !== undefined && eventBillRaw !== ""
      ? Math.min(10000000, Math.max(0, Math.trunc(Number(eventBillRaw) || 0)))
      : undefined;

    return {
      roll: input.value,
      career: input.dataset.eventCareer || "",
      outcome: document.querySelector(`#event-outcome-${eventIndex}`).value.trim(),
      effect: document.querySelector(`#event-outcome-${eventIndex}`).dataset.eventEffect || "",
      eventChoice: termEventRows.querySelector(`[data-event-choice="${eventIndex}"]`)?.value || "",
      detailNote: termEventRows.querySelector(`[data-event-detail-note="${eventIndex}"]`)?.value.trim() || "",
      riskedBenefits,
      connectionDetails: Object.keys(connectionDetails).length ? connectionDetails : undefined,
      cyberAwards: parseIdList(eventCard?.dataset.cyberAwards),
      injury: Boolean(injuryRoll) || eventCard?.dataset.injuryRecorded === "true",
      injuryRoll,
      injuryDetailRoll: termEventRows.querySelector(`[data-injury-detail-roll="${eventIndex}"]`)?.value || "",
      crisisCare: eventCrisisCare,
      crisisResolution: eventCrisisResolution,
      medicalBill: eventMedicalBill,
      lifeRoll: termEventRows.querySelector(`[data-life-event-roll="${eventIndex}"]`)?.value || "",
      lifeDetailRoll: termEventRows.querySelector(`[data-life-event-detail-roll="${eventIndex}"]`)?.value || "",
      lifeSkillAward: termEventRows.querySelector(`[data-life-skill-award="${eventIndex}"]`)?.value || "",
      lifeTraitAward: termEventRows.querySelector(`[data-life-trait-award="${eventIndex}"]`)?.value || "",
      lifeDetailNote: termEventRows.querySelector(`[data-life-detail-note="${eventIndex}"]`)?.value.trim() || "",
      lifeOutcomeKind,
      lifeWindfallCredits,
      artifactName,
      artifactTechLevel,
      artifactEncumbrance,
      artifactValue,
      artifactNotes,
      artifactHidden,
      artifactItemId,
      lifeConnectionTargetId,
      unusualMissingDays,
      psiScore,
      psiTalent,
      psiNotes,
      lifeCyberAwards: parseIdList(eventCard?.dataset.lifeCyberAwards),
      termYears: termEventRows.querySelector(`[data-term-years="${eventIndex}"]`)?.value || "",
      skillAwards: skillAwardSelect?.value ? [skillAwardSelect.value] : [],
      skillAwardCheckIndex: awardIdx,
      skillAwardRequiresSuccess: requiresSuccess,
      skillChoicesLocked: Boolean(eventCard?.dataset.skillChoicesLocked === "true"
        || isValidManualRoll(input.value, 2, 12)),
      checks,
      lifeChecks
    };
  });

  const rawBenefits = Array.from(benefitRows.querySelectorAll("[data-benefit-table]"), (select) => {
    const index = select.dataset.benefitTable;
    const table = select.value;
    const manualInput = benefitRows.querySelector(`[data-benefit-manual-dm="${index}"]`);
    const rawManual = Number(manualInput?.value || 0);
    const manualDm = Number.isFinite(rawManual) ? Math.min(5, Math.max(-5, Math.trunc(rawManual))) : 0;
    const appliedModifiers = Array.from(
      benefitRows.querySelectorAll(`[data-benefit-mod-toggle][data-benefit-index="${index}"]:checked`),
      (checkbox) => checkbox.dataset.benefitModToggle
    );
    const connectionName = benefitRows.querySelector(`[data-benefit-contact-name="${index}"]`)?.value.trim() || undefined;
    const connectionNotes = benefitRows.querySelector(`[data-benefit-contact-notes="${index}"]`)?.value.trim() || undefined;
    return {
      table,
      roll: document.querySelector(`#benefit-roll-${index}`).value,
      outcome: document.querySelector(`#benefit-outcome-${index}`).value.trim(),
      manualDm,
      appliedModifiers,
      connectionName,
      connectionNotes
    };
  });

  const socContacts = Array.from(generationConnectionsSummary?.querySelectorAll("[data-soc-contact-idx]") || [], (row) => ({
    name: row.querySelector('[data-soc-field="name"]')?.value.trim() || "",
    notes: row.querySelector('[data-soc-field="notes"]')?.value.trim() || ""
  }));

  const agingTechDmVal = numericValue(agingTechDmInput, 3);
  const aging = Array.from(agingRows.querySelectorAll("[data-aging-roll]"), (input) => {
    const term = Number(input.dataset.agingRoll);
    const agingRowEl = input.closest(".aging-row");
    const physicalPicks = Array.from(agingRowEl?.querySelectorAll(`[data-aging-phys="${term}"]`) || [], (s) => s.value).filter(Boolean);
    const mentalPick = agingRowEl?.querySelector(`[data-aging-mental="${term}"]`)?.value || "";
    const evalAging = computeAgingAdjustments({ term, roll: input.value, physicalPicks, mentalPick }, agingTechDmVal);
    const adjustments = Object.values(evalAging.adjustments).some((v) => v !== 0) ? evalAging.adjustments : undefined;
    const outcomeInput = document.querySelector(`#aging-outcome-${term}`);
    const manualOutcome = outcomeInput?.value.trim() || "";
    const prevAuto = outcomeInput?.dataset.autoOutcome || "";
    const outcome = (!manualOutcome || manualOutcome === prevAuto) && evalAging.autoOutcome
      ? evalAging.autoOutcome
      : manualOutcome;
    const crisisToggle = agingRowEl?.querySelector(`[data-aging-crisis-toggle="${term}"]`);
    const crisisTriggered = Boolean(crisisToggle?.checked || agingRowEl?.dataset.autoCrisis === "true") || undefined;
    const crisisResolution = crisisTriggered
      ? (agingRowEl?.querySelector(`[data-aging-crisis-resolution="${term}"]`)?.value || "debt")
      : undefined;
    const billRaw = agingRowEl?.querySelector(`[data-aging-medical-bill="${term}"]`)?.value;
    const medicalBill = crisisTriggered && billRaw !== undefined && billRaw !== ""
      ? Math.min(10000000, Math.max(0, Math.trunc(Number(billRaw) || 0)))
      : undefined;
    return {
      term,
      roll: input.value,
      outcome,
      ...(adjustments ? { adjustments } : {}),
      ...(physicalPicks.length ? { physicalPicks } : {}),
      ...(mentalPick ? { mentalPick } : {}),
      ...(crisisTriggered ? { crisisTriggered } : {}),
      ...(crisisResolution ? { crisisResolution } : {}),
      ...(medicalBill !== undefined ? { medicalBill } : {})
    };
  });

  return {
    homeworldType: homeworldTypeInput.value,
    homeworldSkill: homeworldSkillInput.value,
    terms,
    bonusBenefits,
    agingTechDm: agingTechDmVal,
    rollTermLength: rollTermLengthInput.checked,
    trackedCareer: careerTrackingEnabled ? trackedCareerName : undefined,
    careerSkills: careerTrackingEnabled
      ? Array.from(careerSkillRows.querySelectorAll("[data-career-term]"), (row) => ({
        term: Number(row.dataset.careerTerm),
        career: row.dataset.careerName || "",
        isPrison: row.dataset.isPrison === "true" || undefined,
        prisonReturnCareer: row.dataset.prisonReturnCareer || undefined,
        service: row.querySelector("[data-career-service]")?.value || "",
        picks: Array.from(row.querySelectorAll("[data-career-pick]"), (select) => select.value).filter(Boolean),
        characteristicIncrease: row.querySelector("[data-career-characteristic]")?.value || ""
      }))
      : undefined,
    events,
    aging,
    benefits: rawBenefits,
    socContacts: socContacts.length ? socContacts : undefined,
    traits: Array.from(traitRows.querySelectorAll("[data-trait]"), (input) => input.value.trim()).filter(Boolean),
    skillAdjustments: [...generationSkillAdjustments.values()],
    musteredOut: careerMusteredOut,
    ironMan: ironManRuleInput.checked
  };
}

function readGeneration() {
  const generationCore = readGenerationCore();
  const { dmModifiers } = getGenerationBenefitAdjustments(generationCore);
  const modMap = new Map(dmModifiers.map((mod) => [mod.id, mod]));
  const claimedMods = new Set();
  const benefits = (generationCore.benefits || []).map((entry) => {
    const table = entry.table;
    const manualDm = entry.manualDm || 0;
    const appliedModifiers = (entry.appliedModifiers || []).filter((modId) => {
      const mod = modMap.get(modId);
      if (!mod || claimedMods.has(modId)) return false;
      if (table === "rank") return false;
      if (mod.scope === "cash" && table !== "cash") return false;
      claimedMods.add(modId);
      return true;
    });
    const appliedDmSum = appliedModifiers.reduce((sum, modId) => sum + (modMap.get(modId)?.dm || 0), 0);
    const dm = table === "rank" ? 0 : Math.min(15, Math.max(-10, manualDm + appliedDmSum));
    return {
      ...entry,
      dm,
      manualDm,
      appliedModifiers
    };
  });
  return { ...generationCore, benefits };
}

function getTraitDescription(traitName) {
  const details = getTraitDetails(traitName);
  if (!details) return traitName ? "No description is available for this saved trait." : "Choose a trait to see its prerequisite and effect.";
  return `Prerequisite: ${details.prerequisite} Effect: ${details.effect}`;
}

function getTraitDetails(traitName) {
  const normalizedName = String(traitName || "").replace(/[’‘]/g, "'");
  return TRAIT_DETAILS[normalizedName];
}

function updateTraitDescriptions() {
  traitRows.querySelectorAll("[data-trait]").forEach((select) => {
    const description = traitRows.querySelector(`#${select.dataset.traitDescription}`);
    const details = getTraitDetails(select.value);
    const text = getTraitDescription(select.value);
    description.textContent = text;
    select.title = details ? text : "";
  });
}

function renderSheetRecordGroup(title, entries) {
  if (!entries.length) return "";
  return `<section class="sheet-record-group">
    <h3>${escapeHtml(title)}</h3>
    <ul>${entries.map((entry) => `<li>${entry}</li>`).join("")}</ul>
  </section>`;
}

function renderCharacterSheetRecord(character) {
  const generation = character.generation || {};
  const careerTerms = generation.careerSkills || [];
  const careerPath = careerTerms.reduce((terms, entry) => {
    const career = entry.isPrison ? "Prison" : (entry.career || generation.trackedCareer || character.career || "Unspecified career");
    const last = terms.at(-1);
    if (last?.career === career) last.count += 1;
    else terms.push({ career, count: 1 });
    return terms;
  }, []);
  const careerEntries = careerPath.map(({ career, count }) => (
    `${escapeHtml(career)}${count > 1 ? ` · ${count} terms` : ""}`
  ));
  const originEntries = [
    generation.homeworldType ? `Homeworld type: ${escapeHtml(generation.homeworldType)}` : "",
    generation.homeworldSkill ? `Homeworld skill: ${escapeHtml(generation.homeworldSkill)} 1` : ""
  ].filter(Boolean);
  const savedTraits = [...(generation.traits || []), ...getExtraAutoTraits(generation), ...(generation.events || []).map((entry) => entry.lifeTraitAward).filter(Boolean)];
  const traitEntries = [...new Set(savedTraits)].map((trait) => {
    const details = getTraitDetails(trait);
    const description = details
      ? `<small>Prerequisite: ${escapeHtml(details.prerequisite)} Effect: ${escapeHtml(details.effect)}</small>`
      : "<small>No description is available for this saved trait.</small>";
    return `<strong>${escapeHtml(trait)}</strong>${description}`;
  });
  const derivedConnections = deriveGenerationConnections(generation, character.career, {
    socScore: Number(character.attributes?.soc || 0)
  });
  const eventEntries = (generation.events || []).flatMap((entry, index) => {
    const records = [];
    const termSkill = careerTerms[index];
    const isPrison = Boolean(termSkill?.isPrison || String(entry.career || "").toLocaleLowerCase() === "prison");
    const termCareer = isPrison ? "Prison" : (entry.career || character.career);
    if (entry.outcome) {
      const roll = entry.roll ? ` · Roll ${escapeHtml(entry.roll)}` : "";
      const effect = entry.effect ? ` ${escapeHtml(entry.effect)}` : "";
      records.push(`<strong>Term ${index + 1} (${escapeHtml(termCareer)})${roll}:</strong> ${escapeHtml(entry.outcome)}${effect}`);
    }
    if (entry.eventChoice) {
      const opt = getSelectedEventChoiceOption(entry, termCareer, isPrison);
      if (opt) records.push(`<strong>Term ${index + 1} decision:</strong> ${escapeHtml(opt.label)}`);
    }
    if (termCareer === "Merchant" && Number(entry.roll) === 5 && entry.eventChoice === "risk") {
      const risked = Number.isInteger(entry.riskedBenefits) ? entry.riskedBenefits : 1;
      records.push(`<strong>Term ${index + 1} risked benefits:</strong> ${risked} benefit roll${risked === 1 ? "" : "s"}`);
    }
    const connEntries = Object.entries(entry.connectionDetails || {}).filter(([slot]) => !slot.startsWith("life-"));
    if (connEntries.length) {
      connEntries.forEach(([, detail]) => {
        const label = [detail.name, detail.role].filter(Boolean).join(" — ") || detail.notes;
        if (label) records.push(`<strong>Term ${index + 1} connection:</strong> ${escapeHtml(label)}${detail.notes && detail.notes !== label ? ` (${escapeHtml(detail.notes)})` : ""}`);
      });
    } else if (entry.detailNote) {
      records.push(`<strong>Term ${index + 1} contact / enemy note:</strong> ${escapeHtml(entry.detailNote)}`);
    }
    if (entry.cyberAwards?.length) {
      const names = entry.cyberAwards.map((id) => getInventoryItem(id)?.name || id);
      records.push(`<strong>Term ${index + 1} cybernetics installed:</strong> ${names.map(escapeHtml).join(", ")}`);
    }
    const effect = entry.effect || getCareerEventEffect(termCareer, Number(entry.roll), isPrison);
    const checks = getEffectiveCareerEventChecks(effect, entry, termCareer, isPrison);
    const savedRanks = getSavedSkillRanks(character);
    (entry.checks || []).forEach((check, checkIndex) => {
      if (!check.roll || !checks[checkIndex]) return;
      const option = checks[checkIndex].options.find((candidate) => candidate.skill === check.skill) || checks[checkIndex].options[0];
      const result = getEventCheckResult(checks[checkIndex], check.skill, check.roll, check.dm, {
        kind: check.kind || option.kind,
        skillLevel: check.skillLevel ?? (option.kind === "skill" ? savedRanks.get(canonicalSkillName(check.skill).toLocaleLowerCase())?.level || 0 : 0)
      });
      records.push(`<strong>Term ${index + 1} throw:</strong> ${escapeHtml(result)}`);
    });
    const lifeEffect = getLifeEventEffect(entry.lifeRoll, entry.lifeDetailRoll);
    if (isValidManualRoll(entry.lifeRoll, 2, 12)) {
      records.push(`<strong>Term ${index + 1} Life Event · Roll ${escapeHtml(entry.lifeRoll)}:</strong> ${escapeHtml(lifeEffect)}`);
      const lifeTarget = derivedConnections.lifeTargetsByTerm[index];
      if (lifeTarget?.mode === "convert-contact" && lifeTarget.resolvedRecord) {
        records.push(`<strong>Term ${index + 1} relationship shift:</strong> ${escapeHtml(lifeTarget.resolvedRecord.name || lifeTarget.resolvedRecord.role || "Contact")} converted to Enemy`);
      } else if (lifeTarget?.mode === "convert-enemy" && lifeTarget.resolvedRecord) {
        records.push(`<strong>Term ${index + 1} relationship shift:</strong> ${escapeHtml(lifeTarget.resolvedRecord.name || lifeTarget.resolvedRecord.role || "Enemy")} reconciled as Contact`);
      } else if (lifeTarget?.resolvedRecord) {
        const rec = lifeTarget.resolvedRecord;
        const label = [rec.name, rec.role].filter(Boolean).join(" — ");
        if (label) records.push(`<strong>Term ${index + 1} ${rec.kind === "enemy" ? "Enemy" : "Contact"}:</strong> ${escapeHtml(label)}${rec.notes ? ` (${escapeHtml(rec.notes)})` : ""}`);
      } else if (Number(entry.lifeRoll) === 7) {
        const rom = derivedConnections.romanticRelationships.find((item) => item.termIndex === index);
        if (rom && (rom.name || rom.notes)) {
          records.push(`<strong>Term ${index + 1} romance:</strong> ${escapeHtml(rom.name || "Romantic partner")}${rom.notes ? ` — ${escapeHtml(rom.notes)}` : ""}`);
        }
      } else if (Number(entry.lifeRoll) === 3 && (entry.lifeOutcomeKind || entry.lifeWindfallCredits)) {
        const kindLabel = entry.lifeOutcomeKind === "birth" ? "Birth"
          : entry.lifeOutcomeKind === "heirloom" ? "Death with Inheritance / Heirloom"
            : entry.lifeOutcomeKind === "death" ? "Death"
              : "Family Event";
        const windfallStr = entry.lifeWindfallCredits ? ` · Heirloom/Windfall: Cr ${Number(entry.lifeWindfallCredits).toLocaleString()}` : "";
        records.push(`<strong>Term ${index + 1} ${escapeHtml(kindLabel)}:</strong> ${escapeHtml(entry.lifeDetailNote || "Recorded")}${escapeHtml(windfallStr)}`);
      } else if (Number(entry.lifeRoll) === 12 && Number(entry.lifeDetailRoll) === 6 && (entry.artifactName || entry.lifeDetailNote)) {
        const artName = entry.artifactName || "Unidentified Alien Artifact";
        const artMeta = [
          entry.artifactTechLevel ? `TL ${entry.artifactTechLevel}` : "",
          entry.artifactValue ? `Est. ${entry.artifactValue}` : "",
          entry.artifactNotes || entry.lifeDetailNote || ""
        ].filter(Boolean).join(" · ");
        if (!window.CampaignStore?.isPlayerView() || !entry.artifactHidden) {
          records.push(`<strong>Term ${index + 1} Alien Artifact:</strong> ${escapeHtml(artName)}${artMeta ? ` (${escapeHtml(artMeta)})` : ""}`);
        }
      } else if (entry.lifeDetailNote) {
        records.push(`<strong>Term ${index + 1} Life Event note:</strong> ${escapeHtml(entry.lifeDetailNote)}`);
      }
      if (Number(entry.lifeRoll) === 12 && Number(entry.lifeDetailRoll) === 1 && entry.unusualMissingDays) {
        records.push(`<strong>Term ${index + 1} Missing Time:</strong> ${escapeHtml(entry.unusualMissingDays)} days lost`);
      }
      if (Number(entry.lifeRoll) === 12 && Number(entry.lifeDetailRoll) === 2) {
        records.push(`<strong>Term ${index + 1} Psionic training:</strong> PSI ${escapeHtml(entry.psiScore || "?")}${entry.psiTalent ? ` · ${escapeHtml(entry.psiTalent)}` : ""}${entry.psiNotes ? ` — ${escapeHtml(entry.psiNotes)}` : ""}`);
      }
      if (entry.lifeCyberAwards?.length) {
        const names = entry.lifeCyberAwards.map((id) => getInventoryItem(id)?.name || id);
        records.push(`<strong>Term ${index + 1} Cybersurgery implants:</strong> ${names.map(escapeHtml).join(", ")}`);
      }
      const lifeChecks = getCareerEventChecks(lifeEffect);
      (entry.lifeChecks || []).forEach((check, checkIndex) => {
        if (!check.roll || !lifeChecks[checkIndex]) return;
        const option = lifeChecks[checkIndex].options.find((candidate) => candidate.skill === check.skill) || lifeChecks[checkIndex].options[0];
        const result = getEventCheckResult(lifeChecks[checkIndex], check.skill, check.roll, check.dm, {
          kind: check.kind || option.kind,
          skillLevel: option.kind === "skill" ? savedRanks.get(canonicalSkillName(check.skill).toLocaleLowerCase())?.level || 0 : 0
        });
        records.push(`<strong>Term ${index + 1} Life Event throw:</strong> ${escapeHtml(result)}`);
      });
    }
    if (isValidManualRoll(entry.termYears, 1, 6)) {
      records.push(`<strong>Term ${index + 1} length:</strong> ${escapeHtml(entry.termYears)} years`);
    }
    if (isValidManualRoll(entry.injuryRoll, 2, 12)) {
      const endDm = getCharacteristicDm(Number(character.attributes.end || 0));
      const careerDm = getInjuryCareerDm(termCareer);
      const total = Number(entry.injuryRoll) + endDm + careerDm;
      const injury = getInjuryTableEffect(total - 6);
      const detail = isValidManualRoll(entry.injuryDetailRoll, 1, 6)
        ? ` ${getInjuryDetail(total - 6, Number(entry.injuryDetailRoll))}.`
        : "";
      records.push(`<strong>Term ${index + 1} Injury:</strong> ${escapeHtml(injury.text)}${escapeHtml(detail)}`);
    }
    if (entry.crisisCare) {
      const billAmt = Number(entry.medicalBill ?? 0);
      const billStr = billAmt > 0 ? `: Cr ${billAmt.toLocaleString()} (${entry.crisisResolution === "paid" ? "paid from benefits" : "accepted as Medical Debt"})` : "";
      records.push(`<strong>Term ${index + 1} Corrective Cybernetics / Medical Care</strong>${billStr}`);
    }
    return records;
  });
  const agingEntries = (generation.aging || []).filter((entry) => entry.outcome || entry.crisisTriggered).map((entry) => {
    const billAmt = Number(entry.medicalBill ?? 0);
    const crisisNote = entry.crisisTriggered
      ? ` · Aging Crisis (END 6+ survival, forced retirement${billAmt > 0 ? ` · Cr ${billAmt.toLocaleString()} ${entry.crisisResolution === "paid" ? "paid from benefits" : "Medical Debt"}` : ""})`
      : "";
    return `<strong>After term ${escapeHtml(entry.term)}:</strong> ${escapeHtml(entry.outcome || "Aging check resolved")}${escapeHtml(crisisNote)}`;
  });
  const benefitEntries = (generation.benefits || []).filter((entry) => entry.outcome).map((entry) => (
    `<strong>${escapeHtml(entry.table)}${entry.roll ? ` · Roll ${escapeHtml(entry.roll)}` : ""}:</strong> ${escapeHtml(entry.outcome)}${entry.connectionName ? ` · Contact: ${escapeHtml(entry.connectionName)}` : ""}`
  ));
  const finalContacts = character.contacts ?? derivedConnections.contacts;
  const finalEnemies = character.enemies ?? derivedConnections.enemies;
  const connectionEntries = [
    ...finalContacts.map((c) => `<strong>Contact · ${escapeHtml(c.name || c.role || "Unnamed")}:</strong> ${escapeHtml([c.role, c.source, c.notes, c.convertedFrom].filter(Boolean).join(" · ") || "Ally")}`),
    ...finalEnemies.map((e) => `<strong>Enemy · ${escapeHtml(e.name || e.role || "Unnamed")}:</strong> ${escapeHtml([e.role, e.source, e.notes, e.convertedFrom].filter(Boolean).join(" · ") || "Rival")}`),
    ...derivedConnections.romanticRelationships.map((r) => `<strong>Relationship:</strong> ${escapeHtml(r.name || "Romantic partner")}${r.notes ? ` · ${escapeHtml(r.notes)}` : ""} (${escapeHtml(r.source)})`)
  ];
  const groups = [
    renderSheetRecordGroup("Career path", careerEntries),
    renderSheetRecordGroup("Homeworld", originEntries),
    renderSheetRecordGroup("Traits", traitEntries),
    renderSheetRecordGroup("Contacts, enemies & relationships", connectionEntries),
    renderSheetRecordGroup("Career events", eventEntries),
    renderSheetRecordGroup("Aging", agingEntries),
    renderSheetRecordGroup("Mustering-out benefits", benefitEntries)
  ].filter(Boolean);
  characterSheetRecordContent.innerHTML = groups.length
    ? groups.join("")
    : '<p class="section-helper">No character-generation outcomes were saved for this character.</p>';
}

function renderCareerSkillRows(generation) {
  const careerName = document.querySelector("#character-career").value.trim();
  const requireCareerChoices = careerTrackingEnabled;
  let previousCareer = "";
  let termsInCareer = 0;
  return Array.from({ length: generation.terms }, (_, index) => {
    const term = index + 1;
    const entry = generation.careerSkills?.[index] || { service: "", picks: [] };
    const isPrison = Boolean(entry.isPrison || String(entry.career || "").toLocaleLowerCase() === "prison");
    if (isPrison) {
      return `<article class="generation-row career-skill-row is-prison-term" data-career-term="${term}" data-career-name="Prison" data-is-prison="true" data-prison-return-career="${escapeHtml(entry.prisonReturnCareer || careerName)}">
        <div class="generation-row-heading"><strong>Term ${term} · Prison Term</strong></div>
        <p class="section-helper">Prison terms grant no regular career skill picks or mustering-out benefit roll. Roll your Prison Event below.${entry.prisonReturnCareer ? ` Resume <strong>${escapeHtml(entry.prisonReturnCareer)}</strong> afterward (or enter Rogue if you escape).` : ""}</p>
      </article>`;
    }
    const eventEntry = generation.events?.[index];
    const locked = Boolean(eventEntry?.skillChoicesLocked || isValidManualRoll(eventEntry?.roll, 2, 12));
    const canUseAdvanced = getCharacteristicScore("edu", index + 1, generation) >= 8;
    const termCareerName = entry.career || careerName;
    const career = getCareerDefinition(termCareerName);
    if (termCareerName.toLocaleLowerCase() === previousCareer.toLocaleLowerCase()) termsInCareer += 1;
    else {
      previousCareer = termCareerName;
      termsInCareer = 1;
    }
    if (!career) {
      return `<article class="generation-row career-skill-row" data-career-term="${term}" data-career-name="${escapeHtml(termCareerName)}">
        <div class="generation-row-heading"><strong>Term ${term} skill choices</strong></div>
        <p class="section-helper">${termCareerName ? `Choose a listed career to use its skill tables.` : "Choose a career above to begin this term."}</p>
      </article>`;
    }
    const categories = [
      ["Service", career.service],
      ["Specialist", career.specialist],
      ["Advanced Education · EDU 8+", career.advanced]
    ];
    const skillOptions = (selected, serviceOnly = false) => {
      const optionGroups = serviceOnly ? categories.slice(0, 1) : categories;
      let selectedAssigned = false;
      return `<option value="">Choose a skill</option>${optionGroups.map(([label, skills]) => (
        `<optgroup label="${escapeHtml(label)}">${skills.map((skill) => {
          const isSelected = selected === skill && !selectedAssigned;
          if (isSelected) selectedAssigned = true;
          const isAdvanced = label.startsWith("Advanced");
          return `<option value="${escapeHtml(skill)}" ${isSelected ? "selected" : ""} ${isAdvanced && !canUseAdvanced ? "disabled" : ""}>${escapeHtml(skill)}</option>`;
        }).join("")}</optgroup>`
      )).join("")}`;
    };
    const skillLevelCount = term <= 3 ? 2 : 1;
    const characteristicIncrease = entry.characteristicIncrease || "";
    const pickCount = skillLevelCount - (characteristicIncrease ? 1 : 0);
    const allowedPicks = entry.picks.map((skill) => (
      !canUseAdvanced && career.advanced.includes(skill)
        && !career.service.includes(skill) && !career.specialist.includes(skill)
        ? ""
        : skill
    ));
    const rank = getCareerRankAtTerm(generation.careerSkills || [], index, careerName, generation.events || []);
    const previousRank = index ? getCareerRankAtTerm(generation.careerSkills || [], index - 1, careerName, generation.events || []) : 0;
    const rankIncrease = rank > previousRank ? rank : 0;
    const rankSkills = (career.rankSkills[rankIncrease] || []).join(", ");
    const rankAttribute = career.rankAttributes?.[rankIncrease] || "";
    const startsNewCareer = termsInCareer === 1;
    const serviceRow = startsNewCareer
      ? `<label class="field"><span>${term === 1 ? "Choose one Service skill · level 1" : "New-career Service skill · level 0"}</span>
          <select data-career-service aria-label="Term ${term} service skill" ${requireCareerChoices ? "required" : ""} ${locked ? "disabled" : ""}>${skillOptions(entry.service, true)}</select>
        </label>`
      : "";
    const pickRows = Array.from({ length: pickCount }, (_, pickIndex) => `
      <label class="field"><span>Skill level ${pickIndex + 1} of ${skillLevelCount}</span>
        <select data-career-pick aria-label="Term ${term} skill choice ${pickIndex + 1}" ${requireCareerChoices ? "required" : ""} ${locked ? "disabled" : ""}>
          ${skillOptions(allowedPicks[pickIndex] || "")}
        </select>
      </label>`).join("");
    const characteristicOptions = `<option value="">Keep all skill levels</option>${ATTRIBUTE_KEYS.map((key) => (
      `<option value="${key}" ${characteristicIncrease === key ? "selected" : ""}>${key.toUpperCase()} +1</option>`
    )).join("")}`;
    const characteristicChoice = `<label class="field field-wide"><span>Optional: spend one skill level to improve a characteristic</span>
      <select data-career-characteristic aria-label="Term ${term} characteristic increase" ${locked ? "disabled" : ""}>${characteristicOptions}</select>
      <small class="field-helper">Choose one characteristic for +1 instead of one skill level this term.</small>
    </label>`;
    const skillCap = term === 1 ? "Skill levels cannot exceed level 2 during the first term." : "";
    const rankInfo = rankIncrease ? [
      rankSkills ? `Rank ${rank} bonus: ${escapeHtml(rankSkills)} 1.` : "",
      rankAttribute ? `Rank ${rank} characteristic benefit: ${escapeHtml(rankAttribute)}.` : ""
    ].filter(Boolean).join(" ") : "";

    return `<article class="generation-row career-skill-row" data-career-term="${term}" data-career-name="${escapeHtml(termCareerName)}" data-skill-choices-locked="${locked}">
      <div class="generation-row-heading"><strong>Term ${term} · ${escapeHtml(termCareerName)} skill choices${rank > 0 ? ` · Rank ${rank}` : ""}</strong></div>
      <div class="form-grid career-skill-grid">${serviceRow}${pickRows}${characteristicChoice}</div>
      <p class="section-helper">${term === 1 ? "All other Service skills start at level 0. " : ""}${locked ? "Skill choices locked because this term's event has been rolled. " : ""}${skillCap} ${rankInfo}</p>
    </article>`;
  });
}

function renderCyberGrantPicker(eventIndex, grant, selectedIds = [], source = "career") {
  if (!grant) return "";
  const eligible = getEligibleCybernetics(grant);
  const spent = getCyberGrantSpent(selectedIds);
  const remaining = Math.max(0, grant.budget - spent);
  const chosenHtml = selectedIds.length
    ? `<div class="cyber-award-list">${selectedIds.map((itemId, awardIdx) => {
      const item = getInventoryItem(itemId);
      const cp = item ? getCyberPointCost(item) : 0;
      const cost = Number(item?.cost || 0);
      return `<div class="cyber-award-row">
        <span><strong>${escapeHtml(item?.name || itemId)}</strong> · Cr ${cost.toLocaleString()}${item?.cyberGrade ? ` · Grade ${escapeHtml(item.cyberGrade)}` : ""} · ${cp} CP</span>
        <button class="text-button" type="button" data-remove-cyber-award="${eventIndex}" data-cyber-source="${source}" data-cyber-index="${awardIdx}">Remove</button>
      </div>`;
    }).join("")}</div>`
    : `<p class="section-helper">No implants chosen yet. Added implants sync automatically to Carried Items below.</p>`;
  return `<section class="cyber-grant-box" data-cyber-grant-box="${eventIndex}" data-cyber-source="${source}">
    <div class="cyber-grant-head">
      <strong>${escapeHtml(grant.label)}</strong>
      <span class="cyber-grant-budget">Cr ${spent.toLocaleString()} / ${grant.budget.toLocaleString()} spent · <strong>Cr ${remaining.toLocaleString()} remaining</strong></span>
    </div>
    <div class="cyber-grant-controls">
      <select data-cyber-select="${eventIndex}" data-cyber-source="${source}" aria-label="Choose cybernetic implant">
        <option value="">Choose an implant (up to Cr ${remaining.toLocaleString()})</option>
        ${eligible.map((item) => {
          const cost = Number(item.cost || 0);
          const cp = getCyberPointCost(item);
          const disabled = cost > remaining;
          return `<option value="${escapeHtml(item.id)}" ${disabled ? "disabled" : ""}>${escapeHtml(item.name)} · Cr ${cost.toLocaleString()} · Grade ${escapeHtml(item.cyberGrade || "?")} (${cp} CP)</option>`;
        }).join("")}
      </select>
      <button class="button button-quiet" type="button" data-add-cyber-award="${eventIndex}" data-cyber-source="${source}" ${remaining <= 0 ? "disabled" : ""}>Add implant</button>
    </div>
    ${chosenHtml}
  </section>`;
}

function renderCareerEventChecks(eventIndex, effect, savedChecks = [], source = "career", event = null, careerName = "", isPrison = false, generation = null) {
  const checks = source === "career"
    ? getEffectiveCareerEventChecks(effect, event, careerName, isPrison)
    : getCareerEventChecks(effect);
  return checks.map((check, checkIndex) => {
    if (source === "career" && !isCareerCheckVisible(checkIndex, event, effect, Number(eventIndex), careerName, isPrison, generation)) {
      return "";
    }
    const saved = savedChecks[checkIndex] || {};
    const selectedSkill = check.options.some((option) => option.skill === saved.skill)
      ? saved.skill
      : check.options[0].skill;
    const option = check.options.find((candidate) => candidate.skill === selectedSkill) || check.options[0];
    const choice = check.options.length > 1
      ? `<fieldset class="event-check-choice">
          <legend>Choose one check</legend>
          ${check.options.map((candidate) => (
            `<label class="event-check-option"><input type="radio" name="${source}-event-check-${eventIndex}-${checkIndex}" data-event-check-skill value="${escapeHtml(candidate.skill)}" data-kind="${candidate.kind}" ${candidate.skill === selectedSkill ? "checked" : ""}><span>${escapeHtml(candidate.skill)} ${candidate.target}+</span></label>`
          )).join("")}
        </fieldset>`
      : `<strong class="event-check-name">${escapeHtml(option.skill)} ${option.target}+</strong>`;
    return `<div class="event-check-row" data-check-event="${eventIndex}" data-check-source="${source}" data-check-index="${checkIndex}" data-check-skill="${escapeHtml(option.skill)}" data-check-kind="${option.kind}">
      ${choice}
      <label class="visually-hidden" for="${source}-event-check-roll-${eventIndex}-${checkIndex}">2D6 result for ${escapeHtml(option.skill)} check</label>
      <input id="${source}-event-check-roll-${eventIndex}-${checkIndex}" data-event-check-roll type="number" min="2" max="12" value="${escapeHtml(saved.roll || "")}" inputmode="numeric" placeholder="2D6" ${isValidManualRoll(saved.roll, 2, 12) ? "data-roll-locked=\"true\" disabled" : ""}>
      <button class="button button-quiet dice-button" type="button" data-roll-sides="2" data-roll-target="${source}-event-check-roll-${eventIndex}-${checkIndex}" ${isValidManualRoll(saved.roll, 2, 12) ? "disabled" : ""}>Roll 2D6</button>
      <label class="event-check-dm"><span>DM</span>
        <input data-event-check-dm type="number" min="-20" max="20" value="${escapeHtml(saved.dm ?? 0)}" inputmode="numeric">
      </label>
      <p class="event-check-result" data-event-check-result aria-live="polite"></p>
    </div>`;
  }).join("");
}

function renderEventSkillAward(eventIndex, effect, savedAwards = [], checkCount = 0, careerName = "", event = null, isPrison = false, returnCareer = "", generation = null) {
  const choiceDef = getEventChoiceDef(careerName, event?.roll, isPrison);
  const selectedChoice = getSelectedEventChoiceOption(event, careerName, isPrison);
  if (selectedChoice?.skipSkillAward || (choiceDef && choiceDef.options.length > 1 && !event?.eventChoice)) {
    return "";
  }
  if (!isPrison && careerName === "Colonist" && Number(event?.roll) === 9 && selectedChoice?.value === "rebel") {
    const selectedSkill = savedAwards[0] || "";
    return `<label class="field event-skill-award">
      <span>Freedom Fighter reward: choose a skill level</span>
      <select data-event-skill-award="${eventIndex}" data-award-check-index="" required>
        <option value="">Choose a skill</option>
        ${["Gun Combat", "Demolitions"].map((skill) => `<option value="${escapeHtml(skill)}" ${selectedSkill === skill ? "selected" : ""}>${escapeHtml(skill)} 1</option>`).join("")}
      </select>
    </label>`;
  }
  if (isPrison && Number(event?.roll) === 12) {
    const refCareer = getCareerDefinition(returnCareer || trackedCareerName || document.querySelector("#character-career").value.trim());
    const options = refCareer ? [...new Set([...refCareer.service, ...refCareer.specialist, ...refCareer.advanced])] : SKILL_NAMES;
    const selectedSkill = savedAwards[0] || "";
    return `<label class="field event-skill-award">
      <span>Parole reward: select one eligible career skill</span>
      <select data-event-skill-award="${eventIndex}" data-award-check-index="" required>
        <option value="">Choose a skill</option>
        ${options.map((skill) => `<option value="${escapeHtml(skill)}" ${selectedSkill === skill ? "selected" : ""}>${escapeHtml(skill)}</option>`).join("")}
      </select>
    </label>`;
  }
  const effectiveChecks = getEffectiveCareerEventChecks(effect, event, careerName, isPrison);
  const outcomes = effectiveChecks.map((check) => check.successOutcome);
  const awardText = outcomes.length ? outcomes.join(" ") : effect;
  const namedChoices = getNamedSkillAwards(awardText);
  const categoryMatch = awardText.match(/\b(?:one|a)\s+(?:(\w+)\s+)?(service|specialist|advanced education)\s+skills?\b/i);
  const categoryCareer = getCareerDefinition(categoryMatch?.[1] || careerName);
  const category = categoryMatch?.[2].toLocaleLowerCase();
  const categoryChoices = category === "service" ? categoryCareer?.service
    : category === "specialist" ? categoryCareer?.specialist
      : category === "advanced education" ? categoryCareer?.advanced
        : null;
  const isExistingSkillAward = /\balready have\b/i.test(awardText);
  const hasGenericAward = /(?:any|one|a)\s+(?:one\s+)?skill[^.;]{0,50}(?:level|increase)|free skill level|skill level/i.test(awardText);
  const requiresSelection = Boolean(categoryMatch) || isExistingSkillAward || (hasGenericAward && !namedChoices.length) || namedChoices.length > 1;
  if (!requiresSelection) return "";
  const selectedSkill = savedAwards[0] || "";
  const awardCheckIndex = effectiveChecks.length ? 0 : "";
  let options = categoryChoices?.length ? categoryChoices
    : namedChoices.length ? [...new Set(namedChoices)] : SKILL_NAMES;
  if (isExistingSkillAward && !categoryChoices?.length && !namedChoices.length) {
    const gen = generation || readGenerationCore();
    const idxNum = Number(eventIndex);
    const withoutCurrentAward = {
      ...gen,
      events: (gen.events || []).map((ev, i) => i === idxNum ? { ...ev, skillAwards: [] } : ev)
    };
    const priorRanks = getGenerationSkillRanks(withoutCurrentAward, gen.trackedCareer || careerName, idxNum + 1);
    const ownedSkills = [...priorRanks.values()]
      .filter((skill) => skill.level >= 0)
      .map((skill) => skill.name)
      .sort((a, b) => a.localeCompare(b));
    if (ownedSkills.length) {
      options = selectedSkill && !ownedSkills.includes(selectedSkill)
        ? [selectedSkill, ...ownedSkills]
        : ownedSkills;
    }
  }
  return `<label class="field event-skill-award">
    <span>${isExistingSkillAward ? "Skill you already have to increase by 1" : effectiveChecks.length ? "Skill to gain on a successful check" : "Skill to gain from this event"}</span>
    <select data-event-skill-award="${eventIndex}" data-award-check-index="${awardCheckIndex}" required>
      <option value="">Choose a skill</option>
      ${options.map((skill) => `<option value="${escapeHtml(skill)}" ${selectedSkill === skill ? "selected" : ""}>${escapeHtml(skill)}</option>`).join("")}
    </select>
  </label>`;
}

function renderConnectionInputs(eventIndex, slotKey, heading, badgeKind, saved = {}, defaultRole = "", isConvertNote = false, extraHelper = "") {
  const badgeText = badgeKind === "enemy" ? "ENEMY" : badgeKind === "romantic" ? "RELATIONSHIP" : "CONTACT";
  const badgeClass = badgeKind === "enemy" ? "is-enemy" : badgeKind === "romantic" ? "is-romantic" : "is-contact";
  if (isConvertNote) {
    return `<div class="connection-outcome-box" data-conn-event="${eventIndex}" data-conn-slot="${escapeHtml(slotKey)}">
      <div class="connection-outcome-head">
        <strong>${escapeHtml(heading)}</strong>
        <span class="connection-kind-badge ${badgeClass}">${badgeText}</span>
      </div>
      ${extraHelper ? `<p class="section-helper">${escapeHtml(extraHelper)}</p>` : ""}
      <label class="field"><span>Relationship change notes (optional)</span>
        <input data-conn-field="notes" maxlength="180" value="${escapeHtml(saved.notes || "")}" placeholder="What caused the shift?">
      </label>
    </div>`;
  }
  return `<div class="connection-outcome-box" data-conn-event="${eventIndex}" data-conn-slot="${escapeHtml(slotKey)}">
    <div class="connection-outcome-head">
      <strong>${escapeHtml(heading)}</strong>
      <span class="connection-kind-badge ${badgeClass}">${badgeText}</span>
    </div>
    ${extraHelper ? `<p class="section-helper">${escapeHtml(extraHelper)}</p>` : ""}
    <div class="connection-fields-grid">
      <label class="field"><span>Name</span>
        <input data-conn-field="name" maxlength="80" value="${escapeHtml(saved.name || "")}" placeholder="${badgeKind === "romantic" ? "Partner name" : "Contact or rival name"}">
      </label>
      ${badgeKind === "romantic" ? "" : `<label class="field"><span>Role / affiliation</span>
        <input data-conn-field="role" maxlength="80" value="${escapeHtml(saved.role || defaultRole)}" placeholder="${escapeHtml(defaultRole || "Role or faction")}">
      </label>`}
      <label class="field ${badgeKind === "romantic" ? "" : "field-wide"}"><span>Notes</span>
        <input data-conn-field="notes" maxlength="180" value="${escapeHtml(saved.notes || "")}" placeholder="Background, favors owed, or tension">
      </label>
    </div>
  </div>`;
}

function renderConnectionsSummaryGridHtml(generation, careerName, derived) {
  const psiEvent = (generation.events || []).find((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 2);
  const missingDaysTotal = (generation.events || []).reduce((sum, ev) => (
    Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 1 ? sum + (Number(ev.unusualMissingDays) || 0) : sum
  ), 0);
  const hasLatentPsion = (generation.traits || []).includes("Latent Psion");

  const contactsHtml = derived.contacts.length
    ? `<ul class="summary-connection-list">${derived.contacts.map((c) => `<li><strong>${escapeHtml(c.name || c.role || "Unnamed Contact")}</strong>${c.name && c.role ? ` · ${escapeHtml(c.role)}` : ""} <small>(${escapeHtml(c.convertedFrom || c.source)})</small></li>`).join("")}</ul>`
    : `<p class="section-helper">No Contacts earned yet.</p>`;

  const enemiesHtml = derived.enemies.length
    ? `<ul class="summary-connection-list">${derived.enemies.map((e) => `<li><strong>${escapeHtml(e.name || e.role || "Unnamed Enemy")}</strong>${e.name && e.role ? ` · ${escapeHtml(e.role)}` : ""} <small>(${escapeHtml(e.convertedFrom || e.source)})</small></li>`).join("")}</ul>`
    : `<p class="section-helper">No Enemies gained.</p>`;

  const artifactEvents = (generation.events || []).filter((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 6 && (ev.artifactName || ev.artifactItemId));
  const finances = getGenerationStartingFinances(generation);

  const extraLines = [
    ...derived.romanticRelationships.map((r) => `Romantic Relationship: <strong>${escapeHtml(r.name || "Unnamed partner")}</strong> (${escapeHtml(r.source)})`),
    psiEvent ? `Psionics Training: PSI <strong>${escapeHtml(psiEvent.psiScore || "pending")}</strong>${psiEvent.psiTalent ? ` · ${escapeHtml(psiEvent.psiTalent)}` : ""}` : "",
    !psiEvent && hasLatentPsion ? "Trait: <strong>Latent Psion</strong> (1 PSI point + minor talent)" : "",
    missingDaysTotal > 0 ? `Missing Time: <strong>${missingDaysTotal} days</strong> unaccounted for` : "",
    ...artifactEvents.map((ev) => `Alien Artifact: <strong>${escapeHtml(ev.artifactName || "Unidentified Artifact")}</strong>${ev.artifactTechLevel ? ` · TL ${escapeHtml(ev.artifactTechLevel)}` : ""}${ev.artifactItemId ? " (In Inventory)" : ""}`),
    finances.windfallTotal > 0 ? `Heirloom / Inheritance Windfall: <strong>Cr ${finances.windfallTotal.toLocaleString()}</strong>` : "",
    finances.medicalDebt > 0 ? `Outstanding Medical Debt: <strong>Cr ${finances.medicalDebt.toLocaleString()}</strong>` : ""
  ].filter(Boolean);

  return `<div class="connections-summary-grid" data-connections-summary-grid>
    <div class="connections-summary-col">
      <strong class="summary-col-title">Contacts (${derived.contacts.length})</strong>
      ${contactsHtml}
    </div>
    <div class="connections-summary-col">
      <strong class="summary-col-title">Enemies (${derived.enemies.length})</strong>
      ${enemiesHtml}
    </div>
    ${extraLines.length ? `<div class="connections-summary-extras">${extraLines.map((line) => `<p>${line}</p>`).join("")}</div>` : ""}
  </div>`;
}

function renderGenerationConnectionsSummary(generation, careerName, derived) {
  if (!generationConnectionsSummary) return;
  const psiEvent = (generation.events || []).find((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 2);
  const missingEvent = (generation.events || []).find((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 1);
  const artifactEvent = (generation.events || []).find((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 6);
  const finances = getGenerationStartingFinances(generation);
  const hasAnything = derived.socDmContactsCount > 0
    || derived.contacts.length > 0
    || derived.enemies.length > 0
    || derived.romanticRelationships.length > 0
    || Boolean(psiEvent)
    || Boolean(missingEvent)
    || Boolean(artifactEvent)
    || finances.windfallTotal > 0
    || finances.medicalDebt > 0;

  generationConnectionsSummary.hidden = !hasAnything;
  if (!hasAnything) {
    generationConnectionsSummary.innerHTML = "";
    return;
  }

  const socContactsHtml = derived.socDmContactsCount > 0
    ? `<div class="soc-contacts-box">
        <div class="connection-outcome-head">
          <strong>Free Contacts from Social Standing (${derived.socDmContactsCount})</strong>
          <span class="connection-kind-badge is-contact">SOC DM+${derived.socDmContactsCount}</span>
        </div>
        <p class="section-helper">Characters gain one free Contact for each +1 SOC DM.</p>
        <div class="soc-contacts-rows">
          ${Array.from({ length: derived.socDmContactsCount }, (_, i) => {
            const saved = generation.socContacts?.[i] || {};
            return `<div class="connection-fields-grid" data-soc-contact-idx="${i}">
              <label class="field"><span>SOC Contact ${i + 1} name</span>
                <input data-soc-field="name" maxlength="80" value="${escapeHtml(saved.name || "")}" placeholder="Patron, noble, or guild contact">
              </label>
              <label class="field"><span>Notes</span>
                <input data-soc-field="notes" maxlength="160" value="${escapeHtml(saved.notes || "")}" placeholder="Affiliation or favor">
              </label>
            </div>`;
          }).join("")}
        </div>
      </div>`
    : "";

  generationConnectionsSummary.innerHTML = `<article class="generation-row connections-summary-card">
    <div class="generation-row-heading"><strong>Network, Relationships &amp; Unusual Outcomes</strong></div>
    ${socContactsHtml}
    ${renderConnectionsSummaryGridHtml(generation, careerName, derived)}
  </article>`;
}

function refreshGenerationConnectionsSummary() {
  if (!generationConnectionsSummary || editingCharacterId) return;
  const generation = readGenerationCore();
  const careerName = document.querySelector("#character-career").value.trim();
  const derived = deriveGenerationConnections(generation, careerName);
  const existingGrid = generationConnectionsSummary.querySelector("[data-connections-summary-grid]");
  const existingSocCount = generationConnectionsSummary.querySelectorAll("[data-soc-contact-idx]").length;
  if (existingGrid && existingSocCount === derived.socDmContactsCount) {
    existingGrid.outerHTML = renderConnectionsSummaryGridHtml(generation, careerName, derived);
  } else {
    renderGenerationConnectionsSummary(generation, careerName, derived);
  }
}

function renderBenefitModifiersSummaryHtml(dmNotes, dmModifiers, modifierAssignment) {
  if (!dmModifiers.length && !dmNotes.length) return "";
  if (!dmModifiers.length) {
    return `<p class="benefit-modifiers-summary" data-benefit-modifiers-summary><strong>Benefit modifiers earned:</strong> ${dmNotes.map(escapeHtml).join(" · ")}</p>`;
  }
  const modBadges = dmModifiers.map((mod) => {
    const assignedIdx = modifierAssignment.get(mod.id);
    const dmLabel = `DM${mod.dm >= 0 ? "+" : ""}${mod.dm}${mod.scope === "cash" ? " Cash" : ""}`;
    const status = assignedIdx !== undefined ? `✓ Benefit ${assignedIdx + 1}` : "Unapplied";
    return `<span class="benefit-summary-pill${assignedIdx !== undefined ? " is-applied" : ""}">Term ${mod.termIndex + 1} ${escapeHtml(mod.label)} (${dmLabel}) — ${status}</span>`;
  }).join("");
  const extraNotes = dmNotes.filter((note) => note.includes("adjust Bonus benefit rolls") || note.includes("Risky Business")).map(escapeHtml);
  return `<div class="benefit-modifiers-summary" data-benefit-modifiers-summary>
    <strong>Benefit modifiers earned:</strong>
    <div class="benefit-summary-list">${modBadges}${extraNotes.length ? `<span class="benefit-summary-note">${extraNotes.join(" · ")}</span>` : ""}</div>
  </div>`;
}

function renderGenerationRows(generation = readGeneration()) {
  const { terms } = generation;
  const isMusteredOut = generation.musteredOut ?? terms > 0;
  const careerName = document.querySelector("#character-career").value.trim();
  const derivedConnections = deriveGenerationConnections(generation, careerName, { includePostCareer: true });
  const benefitCount = getBenefitRollCount(generation);
  const { rollDelta, dmNotes, dmModifiers } = getGenerationBenefitAdjustments(generation);
  const modMap = new Map(dmModifiers.map((mod) => [mod.id, mod]));
  const modifierAssignment = new Map();
  const normalizedBenefits = Array.from({ length: benefitCount }, (_, index) => {
    const entry = generation.benefits?.[index] || { table: "material", roll: "", outcome: "" };
    const hasStructuredMods = Array.isArray(entry.appliedModifiers) || entry.manualDm !== undefined;
    const manualDm = hasStructuredMods ? Number(entry.manualDm || 0) : Number(entry.dm || 0);
    const applied = [];
    if (Array.isArray(entry.appliedModifiers)) {
      entry.appliedModifiers.forEach((modId) => {
        const mod = modMap.get(modId);
        if (!mod || modifierAssignment.has(modId)) return;
        if (entry.table === "rank") return;
        if (mod.scope === "cash" && entry.table !== "cash") return;
        modifierAssignment.set(modId, index);
        applied.push(modId);
      });
    }
    return { ...entry, manualDm, appliedModifiers: applied };
  });

  const renderEventBenefitBonusBox = (termIndex, source) => {
    const mods = dmModifiers.filter((mod) => mod.termIndex === termIndex && mod.source === source);
    if (!mods.length) return "";
    return mods.map((mod) => {
      const dmSign = mod.dm >= 0 ? "+" : "";
      const scopeText = mod.scope === "cash" ? "Cash Benefit roll" : "Benefit roll";
      const bubblesHtml = isMusteredOut
        ? `<div class="event-benefit-bubbles" role="group" aria-label="Apply ${escapeHtml(mod.label)} modifier to a benefit roll">
            ${normalizedBenefits.map((benefitEntry, bIndex) => {
              const compatible = benefitEntry.table !== "rank" && (mod.scope !== "cash" || benefitEntry.table === "cash");
              const isSelected = modifierAssignment.get(mod.id) === bIndex;
              return `<button class="event-benefit-bubble${isSelected ? " is-selected" : ""}" type="button" data-event-assign-mod="${escapeHtml(mod.id)}" data-target-benefit="${bIndex}" aria-pressed="${isSelected ? "true" : "false"}" ${compatible ? "" : "disabled"} title="${compatible ? `Apply ${escapeHtml(mod.label)} (DM${dmSign}${mod.dm}) to Benefit ${bIndex + 1}` : `Incompatible with ${escapeHtml(benefitEntry.table)} benefit`}">${isSelected ? "✓" : "○"} Benefit ${bIndex + 1}</button>`;
            }).join("")}
          </div>`
        : `<p class="section-helper">Banked for mustering out — pick which Benefit roll gets this bonus once you muster out.</p>`;
      return `<div class="event-benefit-bonus-box" data-event-benefit-mod="${escapeHtml(mod.id)}">
        <div class="event-benefit-bonus-head">
          <strong>★ ${escapeHtml(mod.label)}</strong>
          <span>DM${dmSign}${mod.dm} on one ${scopeText}</span>
        </div>
        ${bubblesHtml}
      </div>`;
    }).join("");
  };

  const evaluateCareerCheck0Outcome = (entry, index, termCareer, isPrison, eventEffect) => {
    const checks = getEffectiveCareerEventChecks(eventEffect, entry, termCareer, isPrison);
    const check0 = entry.checks?.[0];
    if (!check0?.roll || !checks[0]) return "";
    const option = checks[0].options.find((c) => c.skill === check0.skill) || checks[0].options[0];
    const kind = check0.kind || option.kind;
    const skillLevel = kind === "skill" ? getSkillRankBeforeEventCheck(generation, index, 0, check0.skill) : 0;
    const res = getEventCheckResult(checks[0], check0.skill, check0.roll, check0.dm, {
      kind,
      skillLevel,
      throughTerm: index + 1,
      generation
    });
    return res.startsWith("Success") ? "Success" : "Failure";
  };

  const skillRows = renderCareerSkillRows(generation);
  termEventRows.innerHTML = Array.from({ length: terms }, (_, index) => {
    const entry = generation.events[index] || { roll: "", outcome: "", checks: [] };
    const number = index + 1;
    const careerSkill = generation.careerSkills?.[index];
    const isPrison = Boolean(careerSkill?.isPrison || String(entry.career || "").toLocaleLowerCase() === "prison");
    const termCareer = isPrison ? "Prison" : (entry.career || careerSkill?.career || careerName);
    const returnCareer = careerSkill?.prisonReturnCareer || trackedCareerName || careerName;
    const eventEffect = entry.roll ? getCareerEventEffect(termCareer, Number(entry.roll), isPrison) : "";
    const eventDef = getEventTableDefinition(termCareer, isPrison);
    const eventName = eventDef?.eventNames?.[Number(entry.roll)] || "";
    const lifeEvent = !isPrison && eventName === "Life Event";
    const lifeEffect = lifeEvent && entry.lifeRoll ? getLifeEventEffect(entry.lifeRoll, entry.lifeDetailRoll) : "";

    const choiceDef = entry.roll ? getEventChoiceDef(termCareer, Number(entry.roll), isPrison) : null;
    const choiceControl = choiceDef && choiceDef.options.length > 1
      ? `<label class="field event-choice-field">
          <span>${escapeHtml(choiceDef.label)}</span>
          <select data-event-choice="${index}" required>
            <option value="">Choose your action…</option>
            ${choiceDef.options.map((opt) => `<option value="${escapeHtml(opt.value)}" ${entry.eventChoice === opt.value ? "selected" : ""}>${escapeHtml(opt.label)}</option>`).join("")}
          </select>
        </label>`
      : "";
    const selectedChoice = getSelectedEventChoiceOption(entry, termCareer, isPrison);
    const riskyBusinessInput = !isPrison && termCareer === "Merchant" && Number(entry.roll) === 5 && selectedChoice?.value === "risk"
      ? `<label class="field">
          <span>Benefit rolls risked on Risky Business (success: +½ rounded up; failure: lose risked)</span>
          <input data-event-risked-benefits="${index}" type="number" min="0" max="20" step="1" value="${escapeHtml(Number.isInteger(entry.riskedBenefits) ? entry.riskedBenefits : 1)}">
        </label>`
      : "";

    const check0Outcome = eventEffect ? evaluateCareerCheck0Outcome(entry, index, termCareer, isPrison, eventEffect) : "";
    const careerGrants = entry.roll
      ? getCareerEventConnectionGrants(termCareer, Number(entry.roll), isPrison, selectedChoice?.value || "", check0Outcome)
      : [];
    const careerConnectionsHtml = careerGrants.map((grant) => {
      const saved = entry.connectionDetails?.[grant.slotKey] || {};
      const withLegacy = !saved.name && careerGrants.length === 1 && entry.detailNote
        ? { ...saved, name: entry.detailNote }
        : saved;
      return renderConnectionInputs(index, grant.slotKey, grant.label, grant.kind, withLegacy, grant.defaultRole);
    }).join("");

    const careerDetailPrompt = !careerGrants.length && !choiceDef && /Contact|Enemy/i.test(eventEffect)
      ? "Contact / Enemy name & details (optional)"
      : "";
    const careerDetailNote = entry.roll && careerDetailPrompt
      ? `<label class="field"><span>${escapeHtml(careerDetailPrompt)}</span>
          <input data-event-detail-note="${index}" maxlength="160" value="${escapeHtml(entry.detailNote || "")}" placeholder="Optional name, faction, or note">
        </label>`
      : "";

    const effectiveChecks = eventEffect ? getEffectiveCareerEventChecks(eventEffect, entry, termCareer, isPrison) : [];
    const eventChecks = eventEffect
      ? renderCareerEventChecks(index, eventEffect, entry.checks, "career", entry, termCareer, isPrison, generation)
      : "";
    const eventSkillAward = eventEffect
      ? renderEventSkillAward(index, eventEffect, entry.skillAwards || [], effectiveChecks.length, termCareer, entry, isPrison, returnCareer, generation)
      : "";
    const careerCyberGrant = eventEffect ? getEventCyberGrant(eventEffect, false) : null;
    const careerCyberPicker = careerCyberGrant
      ? renderCyberGrantPicker(index, careerCyberGrant, entry.cyberAwards || [], "career")
      : "";
    const careerBenefitBonusBox = renderEventBenefitBonusBox(index, "career");

    const lifeChecks = lifeEffect ? renderCareerEventChecks(index, lifeEffect, entry.lifeChecks || [], "life") : "";
    const lifeBenefitBonusBox = lifeEvent ? renderEventBenefitBonusBox(index, "life") : "";
    const lifeSkillOptions = Number(entry.lifeRoll) === 8
      ? `<label class="field"><span>Skill gained from Travel</span>
          <select data-life-skill-award="${index}" required>
            <option value="">Choose Steward or Carousing</option>
            <option value="Steward" ${entry.lifeSkillAward === "Steward" ? "selected" : ""}>Steward 1</option>
            <option value="Carousing" ${entry.lifeSkillAward === "Carousing" ? "selected" : ""}>Carousing 1</option>
          </select>
        </label>`
      : "";
    const lifeTraitOptions = Number(entry.lifeRoll) === 12 && Number(entry.lifeDetailRoll) === 3
      ? `<label class="field"><span>Trait gained from the Unusual Event</span>
          <select data-life-trait-award="${index}" required>
            <option value="">Choose a trait</option>
            ${TRAIT_NAMES.map((trait) => `<option value="${escapeHtml(trait)}" ${entry.lifeTraitAward === trait ? "selected" : ""}>${escapeHtml(trait)}</option>`).join("")}
          </select>
          <small class="trait-description">${escapeHtml(getTraitDescription(entry.lifeTraitAward || ""))}</small>
        </label>`
      : "";
    const lifeCyberGrant = Number(entry.lifeRoll) === 11 ? getEventCyberGrant("", true) : null;
    const lifeCyberPicker = lifeCyberGrant
      ? renderCyberGrantPicker(index, lifeCyberGrant, entry.lifeCyberAwards || [], "life")
      : "";

    const lifeTarget = derivedConnections.lifeTargetsByTerm[index];
    const lifeRollNum = Number(entry.lifeRoll);
    const lifeDetailNum = Number(entry.lifeDetailRoll);
    let lifeSpecialHtml = "";
    if (lifeRollNum === 3) {
      const outcomeKind = entry.lifeOutcomeKind || "";
      lifeSpecialHtml = `<div class="connection-outcome-box">
        <div class="connection-outcome-head">
          <strong>Birth or Death · Inheritance &amp; Family Event</strong>
          <span class="connection-kind-badge">LIFE EVENT</span>
        </div>
        <div class="connection-fields-grid">
          <label class="field"><span>Event outcome</span>
            <select data-life-outcome-kind="${index}">
              <option value="">Choose outcome (optional)…</option>
              <option value="birth" ${outcomeKind === "birth" ? "selected" : ""}>Birth / New dependent</option>
              <option value="death" ${outcomeKind === "death" ? "selected" : ""}>Death in family</option>
              <option value="heirloom" ${outcomeKind === "heirloom" ? "selected" : ""}>Death with Inheritance / Heirloom</option>
            </select>
          </label>
          <label class="field"><span>Heirloom / Windfall Credits (Cr)</span>
            <input data-life-windfall="${index}" type="number" min="0" max="10000000" step="100" value="${escapeHtml(entry.lifeWindfallCredits ?? "")}" inputmode="numeric" placeholder="0">
          </label>
          <label class="field field-wide"><span>Family event / heirloom details</span>
            <input data-life-detail-note="${index}" maxlength="160" value="${escapeHtml(entry.lifeDetailNote || "")}" placeholder="Name, relationship, or heirloom origin">
          </label>
        </div>
      </div>`;
    } else if (lifeRollNum === 5 && lifeTarget) {
      if (lifeTarget.mode === "convert-contact") {
        lifeSpecialHtml = `<div class="life-relationship-shift">
          <label class="field"><span>Select which earlier Contact becomes an Enemy</span>
            <select data-life-connection-target="${index}">
              ${lifeTarget.eligible.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === lifeTarget.selectedTargetId ? "selected" : ""}>${escapeHtml(c.name || c.role || "Unnamed Contact")} (${escapeHtml(c.source)})</option>`).join("")}
            </select>
          </label>
          ${renderConnectionInputs(index, "life-5", "Ending of Relationship -> Converted to Enemy", "enemy", entry.connectionDetails?.["life-5"], "", true)}
        </div>`;
      } else {
        const saved = entry.connectionDetails?.["life-5"] || {};
        lifeSpecialHtml = renderConnectionInputs(index, "life-5", "Ending of Relationship -> Gain an Enemy", "enemy", { ...saved, name: saved.name || entry.lifeDetailNote || "" }, "Estranged relationship");
      }
    } else if (lifeRollNum === 6 && lifeTarget) {
      if (lifeTarget.mode === "convert-enemy") {
        lifeSpecialHtml = `<div class="life-relationship-shift">
          <label class="field"><span>Select which earlier Enemy becomes a Contact</span>
            <select data-life-connection-target="${index}">
              ${lifeTarget.eligible.map((e) => `<option value="${escapeHtml(e.id)}" ${e.id === lifeTarget.selectedTargetId ? "selected" : ""}>${escapeHtml(e.name || e.role || "Unnamed Enemy")} (${escapeHtml(e.source)})</option>`).join("")}
            </select>
          </label>
          ${renderConnectionInputs(index, "life-6", "Improved Relationship -> Reconciled as Contact", "contact", entry.connectionDetails?.["life-6"], "", true)}
        </div>`;
      } else {
        const saved = entry.connectionDetails?.["life-6"] || {};
        lifeSpecialHtml = renderConnectionInputs(index, "life-6", "Improved Relationship -> Gain a Contact", "contact", { ...saved, name: saved.name || entry.lifeDetailNote || "" }, "Close ally / spouse");
      }
    } else if (lifeRollNum === 7) {
      const saved = entry.connectionDetails?.["life-7"] || {};
      lifeSpecialHtml = renderConnectionInputs(index, "life-7", "New Romantic Relationship", "romantic", { ...saved, name: saved.name || entry.lifeDetailNote || "" });
    } else if (lifeRollNum === 9) {
      const eduEval = getCharacteristicEvaluation("edu", index + 1, generation);
      lifeSpecialHtml = `<div class="life-study-confirm">
        <strong>✓ Study (+1 EDU applied automatically)</strong>
        <span>EDU is now <strong>${eduEval.score}</strong>${eduEval.score >= 8 ? " · Advanced Education eligible" : ""}</span>
      </div>`;
    } else if (lifeRollNum === 12) {
      if (lifeDetailNum === 1) {
        lifeSpecialHtml = `<div class="connection-outcome-box">
          <div class="connection-outcome-head">
            <strong>Missing Time · 3D days lost</strong>
            <span class="connection-kind-badge is-enemy">UNUSUAL</span>
          </div>
          <label class="field"><span>Days you cannot remember (3D6)</span>
            <div class="event-injury-controls">
              <input id="life-missing-days-${index}" data-life-missing-days="${index}" type="number" min="0" max="99" value="${escapeHtml(entry.unusualMissingDays || "")}" inputmode="numeric" placeholder="3D6">
              <button class="button button-quiet dice-button" type="button" data-roll-sides="3" data-roll-target="life-missing-days-${index}">Roll 3D6</button>
            </div>
          </label>
        </div>`;
      } else if (lifeDetailNum === 2) {
        const powerfulPsions = Boolean(window.CampaignStore?.getActiveCampaign()?.optionalRules?.powerfulPsions);
        const psiDice = powerfulPsions ? 1 : 2;
        const psiBonus = powerfulPsions ? 6 : 0;
        const psiLabel = powerfulPsions ? "PSI Strength · 1D+6 (Powerful Psions)" : "PSI Strength · 2D6";
        const psiBtnLabel = powerfulPsions ? "Roll 1D+6" : "Roll 2D6";
        const psiPlaceholder = powerfulPsions ? "1D+6" : "2D6";
        lifeSpecialHtml = `<div class="psionics-training-box">
          <div class="connection-outcome-head">
            <strong>Psionics · Basic Psionic Training unlocked</strong>
            <span class="connection-kind-badge is-contact">PSIONIC</span>
          </div>
          <p class="section-helper">Roll ${powerfulPsions ? "1D+6 (Powerful Psions campaign rule)" : "2D6"} for PSI strength and pick your starting Psionic Talent. These transfer automatically to your Character Sheet.</p>
          <div class="psionics-training-grid">
            <label class="field"><span>${psiLabel}</span>
              <div class="event-injury-controls">
                <input id="life-psi-score-${index}" data-life-psi-score="${index}" type="number" min="1" max="18" value="${escapeHtml(entry.psiScore || "")}" inputmode="numeric" placeholder="${psiPlaceholder}">
                <button class="button button-quiet dice-button" type="button" data-roll-sides="${psiDice}" ${psiBonus ? `data-roll-bonus="${psiBonus}"` : ""} data-roll-target="life-psi-score-${index}">${psiBtnLabel}</button>
              </div>
            </label>
            <label class="field"><span>Primary Psionic Talent</span>
              <select data-life-psi-talent="${index}">
                <option value="">Choose talent…</option>
                ${PSIONIC_TALENTS.map((t) => `<option value="${escapeHtml(t)}" ${entry.psiTalent === t ? "selected" : ""}>${escapeHtml(t)}</option>`).join("")}
              </select>
            </label>
            <label class="field field-wide"><span>Training notes</span>
              <input data-life-psi-notes="${index}" maxlength="180" value="${escapeHtml(entry.psiNotes || "")}" placeholder="Institute, mentor, or strange awakening">
            </label>
          </div>
        </div>`;
      } else if (lifeDetailNum === 4 || lifeDetailNum === 5) {
        const slotKey = `life-unusual-${lifeDetailNum}`;
        const saved = entry.connectionDetails?.[slotKey] || {};
        const defaultRole = lifeDetailNum === 4 ? "Senior criminal figure" : "Senior government or corporate VIP";
        lifeSpecialHtml = renderConnectionInputs(
          index,
          slotKey,
          lifeDetailNum === 4 ? "Underworld Contacts -> Senior Criminal Contact" : "Senior Government / Corporate VIP Contact",
          "contact",
          { ...saved, name: saved.name || entry.lifeDetailNote || "" },
          defaultRole
        );
      } else if (lifeDetailNum === 6) {
        const isSynced = Boolean(entry.artifactItemId && getInventoryItem(entry.artifactItemId));
        const isPlayer = Boolean(window.CampaignStore?.isPlayerView());
        lifeSpecialHtml = `<div class="alien-artifact-box" data-artifact-box="${index}">
          <div class="connection-outcome-head">
            <strong>Alien Artifact · Unusual Discovery</strong>
            <span class="connection-kind-badge is-romantic">${isSynced ? "SYNCED TO INVENTORY" : "ARTIFACT"}</span>
          </div>
          <div class="connection-fields-grid">
            <label class="field"><span>Artifact name</span>
              <input data-artifact-name="${index}" maxlength="80" value="${escapeHtml(entry.artifactName || "")}" placeholder="e.g. Crystalline Resonance Shard">
            </label>
            <label class="field"><span>Tech Level</span>
              <input data-artifact-tl="${index}" maxlength="20" value="${escapeHtml(entry.artifactTechLevel || "")}" placeholder="e.g. 17 or Unknown">
            </label>
            <label class="field"><span>Encumbrance</span>
              <input data-artifact-enc="${index}" type="number" min="0" max="100" step="0.5" value="${escapeHtml(entry.artifactEncumbrance ?? 1)}">
            </label>
            <label class="field"><span>Estimated value (Cr)</span>
              <input data-artifact-value="${index}" maxlength="40" value="${escapeHtml(entry.artifactValue || "")}" placeholder="e.g. 100000 or Priceless">
            </label>
            <label class="field field-wide"><span>Properties &amp; GM notes</span>
              <input data-artifact-notes="${index}" maxlength="220" value="${escapeHtml(entry.artifactNotes || entry.lifeDetailNote || "")}" placeholder="Origin, anomalous signal, activation trigger, or plot hook">
            </label>
          </div>
          ${!isPlayer ? `<label class="inline-check"><input type="checkbox" data-artifact-hidden="${index}" ${entry.artifactHidden ? "checked" : ""}><span>Hide catalog item details from players (GM secret)</span></label>` : ""}
          <div class="alien-artifact-actions">
            <button class="button button-quiet vital-btn" type="button" data-add-artifact="${index}">${isSynced ? "Update Artifact in Inventory & Catalog" : "Add Artifact to Inventory & Catalog"}</button>
            ${isSynced ? `<button class="text-button" type="button" data-remove-artifact="${index}">Remove Artifact</button>` : ""}
          </div>
        </div>`;
      }
    }

    const lifeDetailPrompt = lifeRollNum === 4
      ? "Windfall / Good Fortune note (optional)"
      : lifeRollNum === 8
        ? "Travel / Destinations note (optional)"
        : lifeRollNum === 9
          ? "Field of study / Institution note (optional)"
          : "";
    const lifeDetailNote = lifeDetailPrompt
      ? `<label class="field"><span>${escapeHtml(lifeDetailPrompt)}</span>
          <input data-life-detail-note="${index}" maxlength="160" value="${escapeHtml(entry.lifeDetailNote || "")}" placeholder="Optional name, world, or story note">
        </label>`
      : "";

    const lifeRollLocked = isValidManualRoll(entry.lifeRoll, 2, 12);
    const lifeDetailLocked = isValidManualRoll(entry.lifeDetailRoll, 1, 6);
    const termYearsLocked = isValidManualRoll(entry.termYears, 1, 6);
    const injuryRoll = entry.injuryRoll || "";
    const injuryDetailRoll = entry.injuryDetailRoll || "";
    const eventLocked = isValidManualRoll(entry.roll, 2, 12);
    const showCrisisControls = isValidManualRoll(injuryRoll, 2, 12) || Boolean(entry.crisisCare);
    return `<section class="term-generation-group">${skillRows[index]}
      <article class="generation-row" data-event-card="${index}" data-injury-recorded="${entry.injury ? "true" : "false"}" data-skill-choices-locked="${entry.skillChoicesLocked || eventLocked ? "true" : "false"}" data-cyber-awards="${escapeHtml(JSON.stringify(entry.cyberAwards || []))}" data-life-cyber-awards="${escapeHtml(JSON.stringify(entry.lifeCyberAwards || []))}" data-artifact-item-id="${escapeHtml(entry.artifactItemId || "")}">
      <div class="generation-row-heading"><strong>Term ${number} ${termCareer ? `${escapeHtml(termCareer)} ` : ""}event · 2D6</strong>
        <div class="dice-entry">
          <label class="visually-hidden" for="event-roll-${index}">Term ${number} event roll</label>
          <input id="event-roll-${index}" data-event-roll="${index}" data-event-career="${escapeHtml(termCareer)}" data-is-prison="${isPrison ? "true" : "false"}" type="number" min="2" max="12" value="${escapeHtml(entry.roll)}" inputmode="numeric" ${eventLocked ? "data-roll-locked=\"true\" disabled" : ""}>
          <button class="button button-quiet dice-button" type="button" data-roll-sides="2" data-roll-target="event-roll-${index}" ${eventLocked ? "disabled" : ""}>Roll 2D6</button>
        </div>
      </div>
      ${eventLocked ? '<p class="section-helper">Event result locked.</p>' : ""}
      <p class="aging-preview" id="event-result-${index}" aria-live="polite"></p>
      ${choiceControl}
      ${riskyBusinessInput}
      <label class="field"><span>Event checks, choices, and effects</span>
        <textarea id="event-outcome-${index}" data-event-outcome="${index}" data-event-effect="${escapeHtml(entry.effect || eventEffect)}" rows="3" maxlength="1200" placeholder="Roll to display the event result and effects">${escapeHtml(entry.outcome)}</textarea>
      </label>
      <div class="event-checks" data-event-checks="${index}" data-effect="${escapeHtml(eventEffect)}">${eventChecks}</div>
      <div class="event-skill-award-container" data-event-skill-award-container="${index}" data-effect="${escapeHtml(eventEffect)}">${eventSkillAward}</div>
      ${careerCyberPicker}
      ${careerBenefitBonusBox}
      ${careerConnectionsHtml}
      ${careerDetailNote}
      ${lifeEvent ? `<section class="life-event-box" data-life-event="${index}" data-effect="${escapeHtml(lifeEffect)}">
        <div class="generation-row-heading"><strong>Life Event · 2D6</strong>
          <div class="dice-entry">
            <label class="visually-hidden" for="life-event-roll-${index}">Term ${number} life event roll</label>
            <input id="life-event-roll-${index}" data-life-event-roll="${index}" type="number" min="2" max="12" value="${escapeHtml(entry.lifeRoll || "")}" inputmode="numeric" placeholder="2D6" ${lifeRollLocked ? "data-roll-locked=\"true\" disabled" : ""}>
            <button class="button button-quiet dice-button" type="button" data-roll-sides="2" data-roll-target="life-event-roll-${index}" ${lifeRollLocked ? "disabled" : ""}>Roll 2D6</button>
          </div>
        </div>
        <p class="life-event-result" data-life-event-result="${index}" aria-live="polite">${escapeHtml(lifeEffect)}</p>
        <div class="event-checks" data-life-event-checks="${index}" data-effect="${escapeHtml(lifeEffect)}">${lifeChecks}</div>
        ${lifeBenefitBonusBox}
        ${lifeSkillOptions}
        ${lifeCyberPicker}
        ${Number(entry.lifeRoll) === 12 ? `<div class="life-event-detail-controls">
          <label class="field"><span>Unusual Event · 1D6</span>
            <div class="event-injury-controls">
              <input id="life-event-detail-roll-${index}" data-life-event-detail-roll="${index}" type="number" min="1" max="6" value="${escapeHtml(entry.lifeDetailRoll || "")}" inputmode="numeric" placeholder="1D6" ${lifeDetailLocked ? "data-roll-locked=\"true\" disabled" : ""}>
              <button class="button button-quiet dice-button" type="button" data-roll-sides="1" data-roll-target="life-event-detail-roll-${index}" ${lifeDetailLocked ? "disabled" : ""}>Roll 1D6</button>
            </div>
          </label>
        </div>` : `<div class="life-event-detail-controls" data-life-event-detail-placeholder></div>`}
        ${lifeTraitOptions}
        ${lifeSpecialHtml}
        ${lifeDetailNote}
      </section>` : ""}
      <section class="event-injury-roll" data-event-injury-roll-row="${index}" ${/injury table/i.test(eventEffect) || Number(entry.lifeRoll) === 2 || entry.injury ? "" : "hidden"}>
        <strong>Injury table · END 6+</strong>
        <p class="section-helper">Roll 2D6 or enter your result. The app applies END and career DMs and shows the injury-table outcome.</p>
        <div class="event-injury-controls">
          <label class="visually-hidden" for="injury-roll-${index}">Injury END throw 2D6 result</label>
          <input id="injury-roll-${index}" data-event-injury-roll="${index}" type="number" min="2" max="12" value="${escapeHtml(injuryRoll)}" inputmode="numeric" placeholder="2D6" ${isValidManualRoll(injuryRoll, 2, 12) ? "data-roll-locked=\"true\" disabled" : ""}>
          <button class="button button-quiet dice-button" type="button" data-roll-sides="2" data-roll-target="injury-roll-${index}" ${isValidManualRoll(injuryRoll, 2, 12) ? "disabled" : ""}>Roll 2D6</button>
        </div>
        <p class="injury-roll-result" data-injury-roll-result="${index}" aria-live="polite"></p>
        <div class="event-injury-detail" data-injury-detail-row="${index}" hidden>
          <label class="field"><span>Injury detail · 1D6</span>
            <div class="event-injury-controls">
              <input id="injury-detail-roll-${index}" data-injury-detail-roll="${index}" type="number" min="1" max="6" value="${escapeHtml(injuryDetailRoll)}" inputmode="numeric" placeholder="1D6" ${isValidManualRoll(injuryDetailRoll, 1, 6) ? "data-roll-locked=\"true\" disabled" : ""}>
              <button class="button button-quiet dice-button" type="button" data-roll-sides="1" data-roll-target="injury-detail-roll-${index}" id="injury-detail-button-${index}" ${isValidManualRoll(injuryDetailRoll, 1, 6) ? "disabled" : ""}>Roll 1D6</button>
            </div>
          </label>
          <p class="injury-roll-result" data-injury-detail-result="${index}" aria-live="polite"></p>
        </div>
        <div class="aging-crisis-box" data-event-crisis-box="${index}" ${showCrisisControls ? "" : "hidden"}>
          <label class="inline-check">
            <input type="checkbox" data-event-crisis-care="${index}" ${entry.crisisCare ? "checked" : ""}>
            <span>Corrective Cybernetics / Medical Debt (deduct from starting funds; remainder becomes debt)</span>
          </label>
          ${entry.crisisCare ? `<div class="aging-crisis-grid">
            <label class="field"><span>Payment resolution</span>
              <select data-event-crisis-resolution="${index}">
                <option value="debt" ${(entry.crisisResolution || "debt") === "debt" ? "selected" : ""}>Accept Medical Debt</option>
                <option value="paid" ${entry.crisisResolution === "paid" ? "selected" : ""}>Pay from Cash Benefits</option>
              </select>
            </label>
            <label class="field"><span>Corrective cybernetics cost (Cr)</span>
              <input id="event-medical-bill-${index}" data-event-medical-bill="${index}" type="number" min="0" max="10000000" step="100" value="${escapeHtml(entry.medicalBill ?? 0)}" inputmode="numeric">
            </label>
          </div>` : ""}
        </div>
      </section>
      ${generation.rollTermLength ? `<div class="term-length-controls">
        <label class="field"><span>Term ${number} length · 1D6 years</span>
          <div class="event-injury-controls">
            <input id="term-years-${index}" data-term-years="${index}" type="number" min="1" max="6" value="${escapeHtml(entry.termYears || "")}" inputmode="numeric" placeholder="1D6" ${termYearsLocked ? "data-roll-locked=\"true\" disabled" : ""}>
            <button class="button button-quiet dice-button" type="button" data-roll-sides="1" data-roll-target="term-years-${index}" ${termYearsLocked ? "disabled" : ""}>Roll 1D6</button>
          </div>
        </label>
        <p class="section-helper">Age after this term: ${getActiveSpeciesProfile().startAge + generation.events.slice(0, index).reduce((sum, termEvent) => sum + (Number(termEvent.termYears) || 4), 0) + (Number(entry.termYears) || 0)}.</p>
      </div>` : ""}
      </article>
    </section>`;
  }).join("");

  agingRows.innerHTML = Array.from({ length: Math.max(0, terms - 3) }, (_, index) => {
    const term = index + 4;
    const entry = generation.aging.find((record) => record.term === term) || { term, roll: "", outcome: "" };
    return `<article class="generation-row aging-row" data-aging-term="${term}">
      <div class="generation-row-heading"><strong>End of term ${term} aging · 2D6</strong>
        <div class="dice-entry">
          <label class="visually-hidden" for="aging-roll-${term}">Term ${term} aging roll</label>
          <input id="aging-roll-${term}" data-aging-roll="${term}" type="number" min="2" max="12" value="${escapeHtml(entry.roll)}" inputmode="numeric">
          <button class="button button-quiet dice-button" type="button" data-roll-sides="2" data-roll-target="aging-roll-${term}">Roll 2D6</button>
        </div>
      </div>
      <p class="aging-preview" id="aging-preview-${term}" aria-live="polite"></p>
      <div class="aging-details" data-aging-details="${term}"></div>
      <label class="field"><span>Characteristic changes / notes</span>
        <input id="aging-outcome-${term}" maxlength="240" value="${escapeHtml(entry.outcome)}" placeholder="Record the affected characteristics">
      </label>
    </article>`;
  }).join("");
  agingRows.querySelectorAll("[data-aging-term]").forEach((row) => {
    const termNum = Number(row.dataset.agingTerm);
    const savedEntry = generation.aging.find((record) => record.term === termNum) || { term: termNum, roll: "", outcome: "" };
    renderAgingDetailsIntoRow(row, savedEntry, generation);
  });

  const finances = getGenerationStartingFinances(generation);
  const deltaSummary = rollDelta ? ` (${rollDelta > 0 ? `+${rollDelta}` : rollDelta} from events)` : "";
  const dmSummaryHtml = renderBenefitModifiersSummaryHtml(dmNotes, dmModifiers, modifierAssignment);
  const financesBarHtml = `<div class="finances-summary-bar" data-finances-summary-bar>
    <span>Starting Credits: <strong>Cr ${finances.credits.toLocaleString()}</strong>${finances.windfallTotal > 0 ? ` (includes Cr ${finances.windfallTotal.toLocaleString()} heirloom/windfall)` : ""}</span>
    ${finances.totalPaidBills > 0 ? `<span>Paid Medical Bills: <strong>Cr ${finances.totalPaidBills.toLocaleString()}</strong></span>` : ""}
    ${finances.medicalDebt > 0 ? `<span class="vitals-debt">Starting Medical Debt: <strong>Cr ${finances.medicalDebt.toLocaleString()}</strong></span>` : ""}
  </div>`;
  benefitRows.innerHTML = `<p class="generation-subheading">Mustering out · ${benefitCount} benefit roll${benefitCount === 1 ? "" : "s"}${escapeHtml(deltaSummary)}</p>`
    + financesBarHtml
    + dmSummaryHtml
    + normalizedBenefits.map((entry, index) => {
      const modBubblesHtml = dmModifiers.length
        ? `<div class="benefit-mod-group" id="benefit-mod-group-${index}">
            <span class="benefit-mod-label">Apply earned event bonus to this roll</span>
            <div class="benefit-mod-bubbles">
              ${dmModifiers.map((mod) => {
                const assignedIdx = modifierAssignment.get(mod.id);
                const checked = assignedIdx === index;
                const elsewhere = assignedIdx !== undefined && assignedIdx !== index;
                const compatible = entry.table !== "rank" && (mod.scope !== "cash" || entry.table === "cash");
                const dmSign = mod.dm >= 0 ? "+" : "";
                const statusText = !compatible
                  ? (entry.table === "rank" ? "Rank roll" : "Cash only")
                  : elsewhere
                    ? `On Benefit ${assignedIdx + 1}`
                    : "";
                return `<label class="benefit-mod-chip${checked ? " is-applied" : ""}${elsewhere ? " is-elsewhere" : ""}${compatible ? "" : " is-disabled"}" data-benefit-mod-chip="${escapeHtml(mod.id)}" data-benefit-index="${index}">
                  <input type="checkbox" data-benefit-mod-toggle="${escapeHtml(mod.id)}" data-benefit-index="${index}" data-mod-scope="${escapeHtml(mod.scope)}" ${checked ? "checked" : ""} ${compatible ? "" : "disabled"}>
                  <span class="benefit-mod-check" aria-hidden="true">${checked ? "✓" : ""}</span>
                  <span class="benefit-mod-text">${escapeHtml(mod.label)} · Term ${mod.termIndex + 1} · ${mod.scope === "cash" ? "Cash " : ""}DM${dmSign}${mod.dm}</span>
                  <small class="benefit-mod-status" data-benefit-mod-status>${escapeHtml(statusText)}</small>
                </label>`;
              }).join("")}
            </div>
          </div>`
        : "";
      const isBenefitContact = entry.table === "material" && /^Contact\b/i.test(entry.outcome || "");
      return `<article class="generation-row benefit-row">
        <div class="generation-row-heading"><strong>Benefit ${index + 1}</strong>
          <div class="benefit-controls">
            <label class="visually-hidden" for="benefit-table-${index}">Benefit ${index + 1} type</label>
            <select id="benefit-table-${index}" data-benefit-table="${index}">
              <option value="material" ${entry.table === "material" ? "selected" : ""}>Material</option>
              <option value="cash" ${entry.table === "cash" ? "selected" : ""}>Cash</option>
              <option value="rank" ${entry.table === "rank" ? "selected" : ""}>Rank</option>
            </select>
            <label class="visually-hidden" for="benefit-roll-${index}">Benefit ${index + 1} 1D6 roll</label>
            <input id="benefit-roll-${index}" data-benefit-roll="${index}" type="number" min="1" max="6" value="${escapeHtml(entry.roll)}" inputmode="numeric">
            <button class="button button-quiet dice-button" type="button" data-roll-sides="1" data-roll-target="benefit-roll-${index}">Roll 1D6</button>
          </div>
        </div>
        ${modBubblesHtml}
        <div class="benefit-dm-row" id="benefit-modifier-field-${index}">
          <label class="field benefit-modifier-field">
            <span>Extra manual DM</span>
            <input data-benefit-manual-dm="${index}" type="number" min="-5" max="5" step="1" value="${escapeHtml(entry.manualDm)}">
          </label>
          <p class="benefit-total-dm" data-benefit-total-dm="${index}" aria-live="polite"></p>
        </div>
        <label class="field"><span>Benefit result</span>
          <textarea id="benefit-outcome-${index}" data-benefit-outcome="${index}" rows="2" maxlength="400" readonly placeholder="Roll to see the result">${escapeHtml(entry.outcome)}</textarea>
        </label>
        <div class="benefit-contact-box" data-benefit-contact-box="${index}" ${isBenefitContact ? "" : "hidden"}>
          <div class="connection-fields-grid">
            <label class="field"><span>Mustering-out Contact name</span>
              <input data-benefit-contact-name="${index}" maxlength="80" value="${escapeHtml(entry.connectionName || "")}" placeholder="Name or patron handle">
            </label>
            <label class="field"><span>Notes</span>
              <input data-benefit-contact-notes="${index}" maxlength="160" value="${escapeHtml(entry.connectionNotes || "")}" placeholder="Sector, organization, or favor">
            </label>
          </div>
        </div>
      </article>`;
    }).join("");
  benefitRows.querySelectorAll("[data-benefit-table]").forEach(updateBenefitControls);
  syncBenefitModifierUi();

  const traitCount = Math.ceil(terms / 2);
  const currentTraits = generation.traits || [];
  const autoTraits = getExtraAutoTraits(generation);
  benefitRows.hidden = !isMusteredOut;
  traitRows.hidden = !isMusteredOut;
  document.querySelector("#mustered-out-note").hidden = !isMusteredOut;
  document.querySelector("#career-progression-actions").hidden = isMusteredOut;
  document.querySelector("#career-switch-picker").hidden = true;
  document.querySelector("#career-progress-summary").textContent = isMusteredOut
    ? `${terms} career term${terms === 1 ? "" : "s"} completed · mustered out`
    : `Term ${terms} in progress · ${Math.max(0, terms - 1)} term${terms === 2 ? "" : "s"} completed`;
  const activeIdx = Math.max(0, terms - 1);
  const lastEvent = generation.events?.[activeIdx];
  const lastIsPrison = Boolean(generation.careerSkills?.[activeIdx]?.isPrison);
  const prisonTriggered = doesEventTriggerPrison(lastEvent, activeIdx, generation);
  const maxTermsAllowed = getActiveSpeciesProfile().maxTerms || 7;
  const prisonBtn = document.querySelector("#prison-term-button");
  if (prisonBtn) {
    prisonBtn.hidden = !prisonTriggered || terms >= maxTermsAllowed;
    prisonBtn.textContent = lastIsPrison ? "Serve another Prison term" : "Serve Prison term";
  }
  const continueBtn = document.querySelector("#continue-career-button");
  if (continueBtn) {
    continueBtn.disabled = terms >= maxTermsAllowed || prisonTriggered;
    continueBtn.textContent = lastIsPrison
      ? (Number(lastEvent?.roll) === 3 ? "Escape into Rogue career" : `Resume ${returnCareer || "previous career"}`)
      : "Continue for another term";
  }
  document.querySelector("#switch-career-button").disabled = terms >= maxTermsAllowed || prisonTriggered;
  traitRows.innerHTML = (traitCount || autoTraits.length)
    ? `<p class="generation-subheading">Traits · choose up to ${traitCount}</p>`
      + (autoTraits.length ? `<p class="section-helper">Event traits earned automatically: <strong>${autoTraits.map(escapeHtml).join(", ")}</strong></p>` : "")
      + Array.from({ length: traitCount }, (_, index) => {
        const selectedTrait = currentTraits[index] || "";
        const legacyOption = selectedTrait && !TRAIT_NAMES.includes(selectedTrait)
          ? `<option value="${escapeHtml(selectedTrait)}" selected>${escapeHtml(selectedTrait)} (saved selection)</option>`
          : "";
        return `<label class="field trait-field"><span>Trait ${index + 1}</span>
          <select data-trait data-trait-description="trait-description-${index}" aria-describedby="trait-description-${index}">
            <option value="">Choose a trait</option>
            ${legacyOption}
            ${TRAIT_NAMES.map((trait) => `<option value="${escapeHtml(trait)}" ${selectedTrait === trait ? "selected" : ""}>${escapeHtml(trait)}</option>`).join("")}
          </select>
          <small class="trait-description" id="trait-description-${index}" data-trait-detail></small>
        </label>`;
      }).join("")
    : "";

  renderGenerationConnectionsSummary(generation, careerName, derivedConnections);
  renderClassicCareerRollsBox(generation);
  updateTraitDescriptions();
  updateAgingPreviews();
  updateEventPreviews();
  renderSkillSections();
  updateDerivedCharacteristics();
}

function lockTermSkillChoices(eventInput) {
  const eventCard = eventInput.closest("[data-event-card]");
  if (!eventCard || !isValidManualRoll(eventInput.value, 2, 12)) return true;
  const isPrison = eventInput.dataset.isPrison === "true";
  if (!isPrison && !getCareerDefinition(eventInput.dataset.eventCareer || "")) {
    eventInput.value = "";
    setCareerProgressError("Choose a listed career before rolling its event.");
    document.querySelector("#character-career").focus();
    return false;
  }
  const eventIndex = Number(eventInput.dataset.eventRoll);
  const skillRow = careerSkillRows.querySelector(`[data-career-term="${eventIndex + 1}"]`);
  const missingChoice = !isPrison && careerTrackingEnabled
    ? Array.from(skillRow?.querySelectorAll("select[required]") || []).find((select) => !select.value)
    : null;
  if (missingChoice) {
    eventInput.value = "";
    setCareerProgressError("Choose this term's career skills before rolling its event; those choices lock once the event is rolled.");
    missingChoice.focus();
    return false;
  }
  eventCard.dataset.skillChoicesLocked = "true";
  eventInput.dataset.rollLocked = "true";
  eventInput.disabled = true;
  const eventRollButton = termEventRows.querySelector(`[data-roll-target="${eventInput.id}"]`);
  if (eventRollButton) eventRollButton.disabled = true;
  if (skillRow) {
    skillRow.dataset.skillChoicesLocked = "true";
    skillRow.querySelectorAll("select").forEach((select) => {
      select.disabled = true;
    });
    const helper = skillRow.querySelector(".section-helper");
    if (helper && !helper.textContent.includes("Skill choices locked")) {
      helper.textContent = `Skill choices locked because this term's event has been rolled. ${helper.textContent}`.trim();
    }
  }
  return true;
}

function lockEventRollResult(input, minimum, maximum) {
  if (!isValidManualRoll(input.value, minimum, maximum)) return;
  input.dataset.rollLocked = "true";
  input.disabled = true;
  const rollButton = termEventRows.querySelector(`[data-roll-target="${input.id}"]`);
  if (rollButton) rollButton.disabled = true;
}

function updateEventPreviews(replaceEffects = false) {
  const generation = readGeneration();
  termEventRows.querySelectorAll("[data-event-roll]").forEach((input) => {
    const eventIndex = Number(input.dataset.eventRoll);
    const preview = document.querySelector(`#event-result-${eventIndex}`);
    const outcome = document.querySelector(`#event-outcome-${eventIndex}`);
    const injuryRow = termEventRows.querySelector(`[data-event-injury-roll-row="${eventIndex}"]`);
    const checkRows = termEventRows.querySelector(`[data-event-checks="${eventIndex}"]`);
    const skillAwardContainer = termEventRows.querySelector(`[data-event-skill-award-container="${eventIndex}"]`);
    const isPrison = input.dataset.isPrison === "true";
    if (!preview) return;
    if (!input.value) {
      preview.textContent = "";
      if (outcome && replaceEffects) outcome.value = "";
      if (injuryRow) injuryRow.hidden = true;
      if (checkRows) {
        checkRows.innerHTML = "";
        checkRows.dataset.effect = "";
      }
      if (skillAwardContainer) {
        skillAwardContainer.innerHTML = "";
        skillAwardContainer.dataset.effect = "";
      }
      if (replaceEffects) {
        termEventRows.querySelector(`[data-event-injury-roll="${eventIndex}"]`).value = "";
        termEventRows.querySelector(`[data-injury-detail-roll="${eventIndex}"]`).value = "";
        input.closest("[data-event-card]").dataset.injuryRecorded = "false";
      }
      return;
    }
    const careerName = isPrison ? "Prison" : (input.dataset.eventCareer || "");
    const eventTable = getEventTableDefinition(careerName, isPrison);
    const eventNames = eventTable?.eventNames || {};
    const result = eventNames[Number(input.value)];
    const effect = getCareerEventEffect(careerName, Number(input.value), isPrison);
    preview.textContent = result
      ? `${isPrison ? "Prison event" : "Career event"}: ${result}.`
      : `No career-table result is available for ${careerName || "this career"} at ${input.value}; verify the supplied rules.`;
    if (outcome && effect && (replaceEffects || !outcome.value.trim() || !outcome.value.includes(effect))) {
      const previousEffect = outcome.dataset.eventEffect || "";
      const notes = outcome.value.startsWith(previousEffect)
        ? outcome.value.slice(previousEffect.length).trim()
        : outcome.value.trim();
      outcome.value = `${effect}${notes ? `\n${notes}` : ""}`;
      outcome.dataset.eventEffect = effect;
    }
    const eventObj = generation.events[eventIndex] || {};
    const effectiveChecks = getEffectiveCareerEventChecks(effect, eventObj, careerName, isPrison);
    const checkStateKey = `${effect}|${eventObj.eventChoice || ""}|${effectiveChecks.map((c, ci) => isCareerCheckVisible(ci, eventObj, effect, eventIndex, careerName, isPrison, generation) ? "1" : "0").join("")}`;
    if (checkRows && checkRows.dataset.effect !== checkStateKey) {
      const effectChanged = Boolean(checkRows.dataset.effect);
      const currentChecks = Array.from(checkRows.querySelectorAll('[data-check-event][data-check-source="career"]'), (row) => ({
        skill: getSelectedEventCheckSkill(row) || row.querySelector("[data-event-check-roll]")?.dataset.skill || "",
        roll: row.querySelector("[data-event-check-roll]")?.value || "",
        dm: Number(row.querySelector("[data-event-check-dm]")?.value || 0)
      }));
      if (effectChanged && replaceEffects) {
        termEventRows.querySelector(`[data-event-injury-roll="${eventIndex}"]`).value = "";
        termEventRows.querySelector(`[data-injury-detail-roll="${eventIndex}"]`).value = "";
        input.closest("[data-event-card]").dataset.injuryRecorded = "false";
      }
      checkRows.innerHTML = renderCareerEventChecks(eventIndex, effect, currentChecks, "career", eventObj, careerName, isPrison, generation);
      checkRows.dataset.effect = checkStateKey;
    }
    const awardStateKey = `${effect}|${eventObj.eventChoice || ""}`;
    if (skillAwardContainer && skillAwardContainer.dataset.effect !== awardStateKey) {
      const selectedAwards = Array.from(skillAwardContainer.querySelectorAll("[data-event-skill-award]"), (select) => select.value).filter(Boolean);
      const returnCareer = generation.careerSkills?.[eventIndex]?.prisonReturnCareer || trackedCareerName || "";
      skillAwardContainer.innerHTML = renderEventSkillAward(
        eventIndex,
        effect,
        selectedAwards,
        effectiveChecks.length,
        careerName,
        eventObj,
        isPrison,
        returnCareer,
        generation
      );
      skillAwardContainer.dataset.effect = awardStateKey;
    }
    if (injuryRow) {
      const lifeRoll = termEventRows.querySelector(`[data-life-event-roll="${eventIndex}"]`)?.value;
      const injuryRecorded = input.closest("[data-event-card]")?.dataset.injuryRecorded === "true";
      const requiresInjury = injuryRecorded || result === "Injury" || result === "Sickness or Injury" || /roll on the Injury table/i.test(effect) || Number(lifeRoll) === 2
        || effectiveChecks.some((check, checkIndex) => {
          const row = checkRows.querySelector(`[data-check-index="${checkIndex}"]`);
          if (!row) return false;
          const skill = getSelectedEventCheckSkill(row) || row.querySelector("[data-event-check-roll]")?.dataset.skill || check.options[0].skill;
          const option = check.options.find((candidate) => candidate.skill === skill) || check.options[0];
          const roll = row?.querySelector("[data-event-check-roll]")?.value;
          const dm = Number(row?.querySelector("[data-event-check-dm]")?.value || 0);
          const skillLevel = option.kind === "skill"
            ? getSkillRankBeforeEventCheck(generation, eventIndex, checkIndex, skill)
            : 0;
          return roll && getEventCheckResult(check, skill, roll, dm, {
            kind: option.kind,
            skillLevel,
            throughTerm: eventIndex + 1
          }).startsWith("Failure")
            && /injury/i.test(check.failureOutcome);
        });
      injuryRow.hidden = !requiresInjury;
      injuryRow.dataset.requiresInjury = String(requiresInjury);
      injuryRow.dataset.result = result || "";
      injuryRow.dataset.eventIndex = String(eventIndex);
    }
  });
  updateCareerEventCheckPreviews();
  updateEventSkillAwardRequirements();
  updateInjuryRollPreviews();
  updateIronManDeathState();
}

function updateEventSkillAwardRequirements() {
  termEventRows.querySelectorAll("[data-event-skill-award]").forEach((select) => {
    const checkIndex = select.dataset.awardCheckIndex;
    if (checkIndex === "") {
      select.required = true;
      return;
    }
    const result = termEventRows.querySelector(
      `[data-check-event="${select.dataset.eventSkillAward}"][data-check-source="career"][data-check-index="${checkIndex}"] [data-event-check-result]`
    );
    select.required = Boolean(result?.textContent.startsWith("Success"));
  });
}

function updateCareerEventCheckPreviews() {
  const generation = readGeneration();
  termEventRows.querySelectorAll("[data-check-event]").forEach((row) => {
    const eventIndex = Number(row.dataset.checkEvent);
    const checkIndex = Number(row.dataset.checkIndex);
    const eventRoll = termEventRows.querySelector(`[data-event-roll="${eventIndex}"]`);
    const lifeRoll = termEventRows.querySelector(`[data-life-event-roll="${eventIndex}"]`);
    const isPrison = eventRoll?.dataset.isPrison === "true";
    const eventCareer = isPrison ? "Prison" : (eventRoll?.dataset.eventCareer || "");
    const eventEffect = row.dataset.checkSource === "life" && lifeRoll?.value
      ? getLifeEventEffect(lifeRoll.value, termEventRows.querySelector(`[data-life-event-detail-roll="${eventIndex}"]`)?.value)
      : eventRoll?.value
      ? getCareerEventEffect(eventCareer, Number(eventRoll.value), isPrison)
      : "";
    const checks = row.dataset.checkSource === "life"
      ? getCareerEventChecks(eventEffect)
      : getEffectiveCareerEventChecks(eventEffect, generation.events[eventIndex], eventCareer, isPrison);
    const check = checks[checkIndex];
    if (!check) return;
    const roll = row.querySelector("[data-event-check-roll]");
    const dm = row.querySelector("[data-event-check-dm]");
    const skill = getSelectedEventCheckSkill(row) || check.options[0].skill;
    const option = check.options.find((candidate) => candidate.skill === skill) || check.options[0];
    const skillLevel = option.kind !== "skill" ? 0
      : row.dataset.checkSource === "life"
        ? getGenerationSkillRanks(generation, eventCareer || trackedCareerName, eventIndex + 1)
          .get(canonicalSkillName(skill).toLocaleLowerCase())?.level || 0
        : getSkillRankBeforeEventCheck(generation, eventIndex, checkIndex, skill);
    const result = row.querySelector("[data-event-check-result]");
    const skillLabel = row.querySelector('label[for^="event-check-roll-"]');
    if (skillLabel) skillLabel.textContent = `2D6 result for ${skill} check`;
    roll.setAttribute("aria-label", `2D6 result for ${skill} check`);
    result.textContent = getEventCheckResult(check, skill, roll.value, dm.value, {
      kind: option.kind,
      skillLevel,
      throughTerm: eventIndex + 1
    });
  });
}

function updateInjuryRollPreviews() {
  termEventRows.querySelectorAll("[data-event-injury-roll-row]").forEach((row) => {
    const eventIndex = row.dataset.eventInjuryRollRow;
    const rollInput = row.querySelector("[data-event-injury-roll]");
    const detailInput = row.querySelector("[data-injury-detail-roll]");
    const result = row.querySelector("[data-injury-roll-result]");
    const detailRow = row.querySelector("[data-injury-detail-row]");
    const detailResult = row.querySelector("[data-injury-detail-result]");
    const crisisBox = row.querySelector(`[data-event-crisis-box="${eventIndex}"]`);
    const eventRoll = termEventRows.querySelector(`[data-event-roll="${eventIndex}"]`);
    const careerName = eventRoll?.dataset.eventCareer || "";
    if (!rollInput.value) {
      result.textContent = "Throw END 6+ using 2D6 + END DM + career DM.";
      detailRow.hidden = true;
      detailResult.textContent = "";
      if (crisisBox && !crisisBox.querySelector(`[data-event-crisis-care="${eventIndex}"]`)?.checked) {
        crisisBox.hidden = true;
      }
      return;
    }
    if (!isValidManualRoll(rollInput.value, 2, 12)) {
      result.textContent = "Enter a valid 2D6 total from 2 to 12.";
      detailRow.hidden = true;
      detailResult.textContent = "";
      return;
    }
    const endDm = getCharacteristicDm(getCharacteristicScore("end", Number(eventIndex) + 1));
    const careerDm = getInjuryCareerDm(careerName);
    const total = Number(rollInput.value) + endDm + careerDm;
    const throwEffect = total - 6;
    const injury = getInjuryTableEffect(throwEffect);
    result.textContent = `Adjusted throw ${total} (2D6 ${rollInput.value}${endDm ? ` ${endDm > 0 ? "+" : ""}${endDm} END DM` : ""}${careerDm ? ` ${careerDm} career DM` : ""}); Effect ${throwEffect >= 0 ? "+" : ""}${throwEffect}. ${injury.text}`;
    detailRow.hidden = !injury.needsDetailRoll;
    if (crisisBox) crisisBox.hidden = false;
    detailResult.textContent = detailInput.value && isValidManualRoll(detailInput.value, 1, 6)
      ? getInjuryDetail(throwEffect, Number(detailInput.value))
      : detailInput.value
        ? "Enter a valid 1D6 result from 1 to 6."
      : injury.needsDetailRoll ? "Roll or enter 1D6 for the injury detail." : "";
  });
}

function syncBenefitModifierUi() {
  const generation = readGeneration();
  const { dmNotes, dmModifiers } = getGenerationBenefitAdjustments(generation);
  const modifierAssignment = new Map();
  (generation.benefits || []).forEach((entry, bIndex) => {
    (entry.appliedModifiers || []).forEach((modId) => {
      if (!modifierAssignment.has(modId)) modifierAssignment.set(modId, bIndex);
    });
  });

  benefitRows.querySelectorAll("[data-benefit-table]").forEach((select) => {
    const bIndex = Number(select.dataset.benefitTable);
    const table = select.value;
    benefitRows.querySelectorAll(`[data-benefit-mod-toggle][data-benefit-index="${bIndex}"]`).forEach((checkbox) => {
      const modId = checkbox.dataset.benefitModToggle;
      const scope = checkbox.dataset.modScope || "any";
      const compatible = table !== "rank" && (scope !== "cash" || table === "cash");
      const assignedIdx = modifierAssignment.get(modId);
      const checked = assignedIdx === bIndex && compatible;
      const elsewhere = assignedIdx !== undefined && assignedIdx !== bIndex;
      checkbox.checked = checked;
      checkbox.disabled = !compatible;
      const chip = checkbox.closest("[data-benefit-mod-chip]");
      if (chip) {
        chip.classList.toggle("is-applied", checked);
        chip.classList.toggle("is-elsewhere", elsewhere);
        chip.classList.toggle("is-disabled", !compatible);
        const glyph = chip.querySelector(".benefit-mod-check");
        if (glyph) glyph.textContent = checked ? "✓" : "";
        const status = chip.querySelector("[data-benefit-mod-status]");
        if (status) {
          status.textContent = !compatible
            ? (table === "rank" ? "Rank roll" : "Cash only")
            : elsewhere
              ? `On Benefit ${assignedIdx + 1}`
              : "";
        }
      }
    });
  });

  termEventRows.querySelectorAll("[data-event-assign-mod]").forEach((button) => {
    const modId = button.dataset.eventAssignMod;
    const bIndex = Number(button.dataset.targetBenefit);
    const benefitEntry = generation.benefits?.[bIndex];
    const mod = dmModifiers.find((item) => item.id === modId);
    const compatible = Boolean(mod && benefitEntry && benefitEntry.table !== "rank" && (mod.scope !== "cash" || benefitEntry.table === "cash"));
    const isSelected = compatible && modifierAssignment.get(modId) === bIndex;
    button.disabled = !compatible;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", isSelected ? "true" : "false");
    button.textContent = `${isSelected ? "✓" : "○"} Benefit ${bIndex + 1}`;
  });

  const summaryEl = benefitRows.querySelector("[data-benefit-modifiers-summary]");
  if (summaryEl) {
    const nextHtml = renderBenefitModifiersSummaryHtml(dmNotes, dmModifiers, modifierAssignment);
    if (nextHtml) summaryEl.outerHTML = nextHtml;
  }

  updateBenefitResults();
}

function updateBenefitResults() {
  const careerName = document.querySelector("#character-career").value.trim();
  const career = getCareerDefinition(careerName);
  const generation = readGeneration();
  const { dmModifiers } = getGenerationBenefitAdjustments(generation);
  const modMap = new Map(dmModifiers.map((mod) => [mod.id, mod]));
  const earnedRank = generation.careerSkills?.length
    ? getCareerRankAtTerm(generation.careerSkills, generation.careerSkills.length - 1, careerName, generation.events || [])
    : 0;
  let rankBenefitsBefore = 0;
  benefitRows.querySelectorAll("[data-benefit-table]").forEach((select) => {
    const index = Number(select.dataset.benefitTable);
    const rollInput = benefitRows.querySelector(`[data-benefit-roll="${index}"]`);
    const outcome = benefitRows.querySelector(`[data-benefit-outcome="${index}"]`);
    const dmField = document.querySelector(`#benefit-modifier-field-${index}`);
    const modGroup = document.querySelector(`#benefit-mod-group-${index}`);
    const totalDmEl = benefitRows.querySelector(`[data-benefit-total-dm="${index}"]`);
    const contactBox = benefitRows.querySelector(`[data-benefit-contact-box="${index}"]`);
    const isRankBenefit = select.value === "rank";
    if (dmField) dmField.hidden = isRankBenefit;
    if (modGroup) modGroup.hidden = isRankBenefit;
    if (!outcome) return;
    if (isRankBenefit) {
      if (totalDmEl) totalDmEl.textContent = "";
      if (contactBox) contactBox.hidden = true;
      const newRank = earnedRank + rankBenefitsBefore + 1;
      rankBenefitsBefore += 1;
      if (newRank > 6) {
        outcome.value = "Rank is already at the career maximum (6).";
        return;
      }
      const rankSkill = career?.rankSkills[newRank]?.join(", ");
      const rankAttr = career?.rankAttributes?.[newRank] || "";
      outcome.value = `Promote to rank ${newRank}${rankSkill ? `; gain ${rankSkill} 1` : ""}${rankAttr ? `; ${rankAttr}` : ""}.`;
      return;
    }
    const entry = generation.benefits?.[index] || { dm: 0, manualDm: 0, appliedModifiers: [] };
    const dm = Number(entry.dm || 0);
    if (totalDmEl) {
      const appliedLabels = (entry.appliedModifiers || [])
        .map((id) => modMap.get(id))
        .filter(Boolean)
        .map((mod) => `${mod.label} ${mod.dm >= 0 ? "+" : ""}${mod.dm}`);
      const parts = [...appliedLabels];
      if (entry.manualDm) parts.push(`Manual ${entry.manualDm >= 0 ? "+" : ""}${entry.manualDm}`);
      totalDmEl.textContent = `Total DM: ${dm >= 0 ? "+" : ""}${dm}${parts.length ? ` (${parts.join(", ")})` : ""}`;
    }
    if (!career || !rollInput.value) {
      outcome.value = "";
      if (contactBox) contactBox.hidden = true;
      return;
    }
    const baseRoll = Number(rollInput.value);
    if (!Number.isInteger(baseRoll) || baseRoll < 1 || baseRoll > 6) {
      outcome.value = "";
      if (contactBox) contactBox.hidden = true;
      return;
    }
    const result = Math.min(6, Math.max(1, baseRoll + dm));
    const table = select.value === "cash" ? career.cashBenefits : career.materialBenefits;
    const benefit = table?.[result - 1];
    outcome.value = benefit
      ? `${select.value === "cash" ? `Cr ${Number(benefit).toLocaleString()}` : benefit} (result ${result}; ${careerName})`
      : `No ${select.value} result is available for ${careerName} at ${result}.`;
    if (contactBox) {
      contactBox.hidden = select.value !== "material" || !/^Contact\b/i.test(outcome.value);
    }
  });
  const financesBar = benefitRows.querySelector("[data-finances-summary-bar]");
  if (financesBar) {
    const finances = getGenerationStartingFinances(generation);
    financesBar.innerHTML = `<span>Starting Credits: <strong>Cr ${finances.credits.toLocaleString()}</strong>${finances.windfallTotal > 0 ? ` (includes Cr ${finances.windfallTotal.toLocaleString()} heirloom/windfall)` : ""}</span>`
      + (finances.totalPaidBills > 0 ? `<span>Paid Medical Bills: <strong>Cr ${finances.totalPaidBills.toLocaleString()}</strong></span>` : "")
      + (finances.medicalDebt > 0 ? `<span class="vitals-debt">Starting Medical Debt: <strong>Cr ${finances.medicalDebt.toLocaleString()}</strong></span>` : "");
  }
  refreshGenerationConnectionsSummary();
}

function updateBenefitControls(select) {
  const row = select.closest(".benefit-row");
  const isRankBenefit = select.value === "rank";
  const rollInput = row.querySelector("[data-benefit-roll]");
  const rollButton = row.querySelector("[data-roll-sides]");
  const manualDmInput = row.querySelector("[data-benefit-manual-dm]");
  if (isRankBenefit) rollInput.value = "";
  rollInput.disabled = isRankBenefit;
  rollButton.disabled = isRankBenefit;
  if (manualDmInput) manualDmInput.disabled = isRankBenefit;
}

function renderAgingDetailsIntoRow(row, agingEntry, generation) {
  if (!row) return;
  const term = Number(row.dataset.agingTerm);
  const detailsContainer = row.querySelector(`[data-aging-details="${term}"]`);
  if (!detailsContainer) return;
  const techDm = Number(agingTechDmInput.value || 0);
  const evalResult = computeAgingAdjustments(agingEntry, techDm);
  const spec = evalResult.spec;
  const physLabels = [
    ["str", "STR"],
    ["dex", "DEX"],
    ["end", "END"]
  ];
  const mentLabels = [
    ["int", "INT"],
    ["edu", "EDU"],
    ["soc", "SOC"]
  ];

  let pickersHtml = "";
  const picks = Array.isArray(agingEntry?.physicalPicks) ? agingEntry.physicalPicks : [];
  if (spec && spec.physicalMode !== "none") {
    if (spec.physicalMode === "all-1" || spec.physicalMode === "all-2") {
      const amt = spec.physicalMode === "all-2" ? -2 : -1;
      pickersHtml += `<p class="section-helper">Automatic physical reduction applied: <strong>STR ${amt}, DEX ${amt}, END ${amt}</strong>.</p>`;
    } else if (spec.physicalMode === "pick-one-1" || spec.physicalMode === "pick-one-2") {
      const label = spec.physicalMode === "pick-one-2"
        ? "Choose which physical characteristic gets -2 (the other two take -1)"
        : "Choose physical characteristic reduced by 1";
      pickersHtml += `<label class="field"><span>${label}</span>
        <select data-aging-phys="${term}">
          <option value="">Choose characteristic…</option>
          ${physLabels.map(([k, txt]) => `<option value="${k}" ${picks[0] === k ? "selected" : ""}>${txt}</option>`).join("")}
        </select>
      </label>`;
    } else if (spec.physicalMode === "pick-two-1" || spec.physicalMode === "pick-two-2") {
      const prefix = spec.physicalMode === "pick-two-2" ? "Choose 1st -2 characteristic (2nd -2, remaining -1)" : "Choose 1st -1 characteristic";
      const second = spec.physicalMode === "pick-two-2" ? "Choose 2nd -2 characteristic" : "Choose 2nd -1 characteristic";
      pickersHtml += `<div class="aging-pickers-grid">
        <label class="field"><span>${prefix}</span>
          <select data-aging-phys="${term}" data-aging-phys-slot="0">
            <option value="">Choose…</option>
            ${physLabels.map(([k, txt]) => `<option value="${k}" ${picks[0] === k ? "selected" : ""} ${picks[1] === k ? "disabled" : ""}>${txt}</option>`).join("")}
          </select>
        </label>
        <label class="field"><span>${second}</span>
          <select data-aging-phys="${term}" data-aging-phys-slot="1">
            <option value="">Choose…</option>
            ${physLabels.map(([k, txt]) => `<option value="${k}" ${picks[1] === k ? "selected" : ""} ${picks[0] === k ? "disabled" : ""}>${txt}</option>`).join("")}
          </select>
        </label>
      </div>`;
    }
    if (spec.mentalCount === 1) {
      pickersHtml += `<label class="field"><span>Choose mental characteristic reduced by 1</span>
        <select data-aging-mental="${term}">
          <option value="">Choose mental characteristic…</option>
          ${mentLabels.map(([k, txt]) => `<option value="${k}" ${agingEntry?.mentalPick === k ? "selected" : ""}>${txt}</option>`).join("")}
        </select>
      </label>`;
    }
  }

  const droppedStats = ATTRIBUTE_KEYS.filter((k) => {
    const statEval = getCharacteristicEvaluation(k, term, generation);
    return statEval.crisisTerms.includes(term) || statEval.unclampedScore <= 0;
  });
  const hasAutoCrisis = droppedStats.length > 0;
  row.dataset.autoCrisis = hasAutoCrisis ? "true" : "false";
  const showCrisisBox = hasAutoCrisis || Boolean(agingEntry?.crisisTriggered);
  const crisisChecked = hasAutoCrisis || Boolean(agingEntry?.crisisTriggered);
  const crisisHtml = `<div class="aging-crisis-box ${hasAutoCrisis ? "is-triggered" : ""}" data-aging-crisis-box="${term}" ${showCrisisBox || (spec && spec.physicalMode !== "none") ? "" : "hidden"}>
    ${hasAutoCrisis
      ? `<p class="aging-crisis-alert"><strong>⚠ Aging Crisis triggered!</strong> ${droppedStats.map((k) => k.toUpperCase()).join(", ")} dropped to 0 or below — throw END 6+ to survive; if still alive, restored to 1 and must retire from career.</p>`
      : `<label class="inline-check"><input type="checkbox" data-aging-crisis-toggle="${term}" ${crisisChecked ? "checked" : ""}><span>Record manual Aging Crisis / Medical Debt</span></label>`}
    ${crisisChecked ? `<div class="aging-crisis-grid">
      ${hasAutoCrisis ? `<input type="checkbox" data-aging-crisis-toggle="${term}" checked hidden>` : ""}
      <label class="field"><span>Recovery resolution</span>
        <select data-aging-crisis-resolution="${term}">
          <option value="muster" ${(agingEntry?.crisisResolution || "muster") === "muster" ? "selected" : ""}>Retire from Career (Cepheus Deluxe)</option>
          <option value="paid" ${agingEntry?.crisisResolution === "paid" ? "selected" : ""}>Pay Corrective Care from Cash Benefits</option>
          <option value="debt" ${agingEntry?.crisisResolution === "debt" ? "selected" : ""}>Accept Optional Medical Debt</option>
        </select>
      </label>
      <label class="field"><span>Optional corrective care / medical debt (Cr)</span>
        <input id="aging-medical-bill-${term}" data-aging-medical-bill="${term}" type="number" min="0" max="10000000" step="100" value="${escapeHtml(agingEntry?.medicalBill ?? 0)}" inputmode="numeric">
      </label>
    </div>` : ""}
  </div>`;

  detailsContainer.innerHTML = pickersHtml + crisisHtml;
  const outcomeInput = document.querySelector(`#aging-outcome-${term}`);
  if (outcomeInput) {
    const prevAuto = outcomeInput.dataset.autoOutcome || "";
    if ((!outcomeInput.value.trim() || outcomeInput.value.trim() === prevAuto) && evalResult.autoOutcome) {
      outcomeInput.value = evalResult.autoOutcome;
    } else if (outcomeInput.value.trim() === prevAuto && !evalResult.autoOutcome) {
      outcomeInput.value = "";
    }
    outcomeInput.dataset.autoOutcome = evalResult.autoOutcome || "";
  }
}

function updateAgingPreviews() {
  const terms = Math.min(7, Math.max(0, Number(careerTermsInput.value || 0)));
  const technologyDm = Number(agingTechDmInput.value || 0);
  for (let term = 4; term <= terms; term += 1) {
    const roll = document.querySelector(`#aging-roll-${term}`);
    const preview = document.querySelector(`#aging-preview-${term}`);
    if (!roll || !preview) continue;

    if (!roll.value) {
      preview.textContent = `Modifier: ${technologyDm - term} (term penalty ${-term}, technology DM +${technologyDm}).`;
      continue;
    }

    const total = Number(roll.value) - term + technologyDm;
    const spec = getAgingPenaltySpec(total);
    preview.textContent = `Adjusted result ${total}: ${spec.summary}. Choose affected characteristics below.`;
  }
}

function rollTwoD6() {
  return Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6) + 2;
}

function updateIronManDeathState() {
  const isDead = ironManRuleInput.checked
    && (Array.from(termEventRows.querySelectorAll("[data-event-injury-roll]")).some((input) => isValidManualRoll(input.value, 2, 12))
      || Array.from(termEventRows.querySelectorAll("[data-event-card]")).some((card) => card.dataset.injuryRecorded === "true"));
  document.querySelector("#iron-man-death-alert").hidden = !isDead;
  termEventRows.querySelectorAll("[data-event-roll], [data-life-event-roll], [data-life-event-detail-roll], [data-term-years], [data-roll-sides], [data-event-check-roll], [data-event-check-skill], [data-event-check-dm], [data-event-injury-roll], [data-injury-detail-roll]").forEach((control) => {
    const targetInput = control.matches("[data-roll-sides]")
      ? document.querySelector(`#${control.dataset.rollTarget}`)
      : control;
    control.disabled = isDead || targetInput?.dataset.rollLocked === "true";
  });
  const generation = readGeneration();
  const terms = generation.terms;
  const activeIdx = Math.max(0, terms - 1);
  const maxTermsAllowed = getActiveSpeciesProfile().maxTerms || 7;
  const prisonTriggered = doesEventTriggerPrison(generation.events?.[activeIdx], activeIdx, generation);
  const prisonBtn = document.querySelector("#prison-term-button");
  if (prisonBtn) prisonBtn.hidden = !prisonTriggered || terms >= maxTermsAllowed;
  document.querySelector("#career-progression-actions").querySelectorAll("button").forEach((button) => {
    if (button.id === "muster-out-button") {
      button.disabled = isDead;
    } else if (button.id === "prison-term-button") {
      button.disabled = isDead || terms >= maxTermsAllowed;
    } else {
      button.disabled = isDead || terms >= maxTermsAllowed || prisonTriggered;
    }
  });
  document.querySelector("#career-switch-picker").querySelectorAll("button, select").forEach((control) => {
    control.disabled = isDead;
  });
  form.querySelector('button[type="submit"]').disabled = isDead;
}

function setCareerProgressError(message = "") {
  const error = document.querySelector("#career-progress-error");
  error.textContent = message;
  error.hidden = message === "";
}

function updateCareerAge(previousTerms, nextTerms, musteredOut = false) {
  const ageInput = document.querySelector("#character-age");
  const generation = readGeneration();
  const baseAge = getActiveSpeciesProfile().startAge;
  const completedTerms = musteredOut ? nextTerms : previousTerms;
  const termYears = (term) => generation.rollTermLength
    ? Number(generation.events[term]?.termYears) || 4
    : 4;
  const previousAge = baseAge + generation.events.slice(0, Math.max(0, completedTerms - 1))
    .reduce((total, _event, term) => total + termYears(term), 0);
  const nextAge = previousAge + (completedTerms ? termYears(completedTerms - 1) : 0);
  if (!ageInput.value || Number(ageInput.value) === previousAge || Number(ageInput.value) === nextAge) {
    ageInput.value = String(nextAge);
  }
}

function canCompleteCurrentTerm() {
  const careerName = document.querySelector("#character-career").value.trim();
  const activeEventIndex = Number(careerTermsInput.value) - 1;
  const generation = readGeneration();
  const activeCareerSkill = generation.careerSkills?.[activeEventIndex];
  const isPrison = Boolean(activeCareerSkill?.isPrison);
  if (!isPrison && !getCareerDefinition(careerName)) {
    setCareerProgressError("Choose a listed career before continuing or mustering out.");
    document.querySelector("#character-career").focus();
    return false;
  }
  if (!isPrison && careerTrackingEnabled) {
    const currentTerm = careerSkillRows.querySelector(`[data-career-term="${careerTermsInput.value}"]`);
    const missingChoice = currentTerm && Array.from(currentTerm.querySelectorAll("select[required]")).some((select) => !select.value);
    if (missingChoice) {
      setCareerProgressError("Choose all required skill selections for this term before continuing.");
      currentTerm.querySelector("select:invalid")?.focus();
      return false;
    }
  }
  const firstTermViolations = Number(careerTermsInput.value) === 1
    ? getFirstTermSkillViolations(generation)
    : [];
  if (firstTermViolations.length) {
    setCareerProgressError(`Term 1 skills cannot exceed level 2: ${firstTermViolations.join(", ")}.`);
    return false;
  }
  const eventRoll = termEventRows.querySelector(`[data-event-roll="${activeEventIndex}"]`);
  if (!eventRoll?.value) {
    setCareerProgressError(`Roll this term's ${isPrison ? "Prison" : "career"} event before continuing or mustering out.`);
    eventRoll?.focus();
    return false;
  }
  const eventChoiceSelect = termEventRows.querySelector(`[data-event-choice="${activeEventIndex}"]`);
  if (eventChoiceSelect && eventChoiceSelect.required && !eventChoiceSelect.value) {
    setCareerProgressError("Choose how to resolve this event's decision before continuing or mustering out.");
    eventChoiceSelect.focus();
    return false;
  }
  const missingEventSelection = Array.from(termEventRows.querySelectorAll(
    `[data-event-skill-award="${activeEventIndex}"], [data-life-skill-award="${activeEventIndex}"], [data-life-trait-award="${activeEventIndex}"]`
  )).find((select) => select.required && !select.value);
  if (missingEventSelection) {
    setCareerProgressError("Choose the required skill or trait award for this event before continuing or mustering out.");
    missingEventSelection.focus();
    return false;
  }
  const emptyEventCheck = Array.from(termEventRows.querySelectorAll(`[data-check-event="${activeEventIndex}"] [data-event-check-roll]`))
    .find((input) => !isValidManualRoll(input.value, 2, 12));
  if (emptyEventCheck) {
    setCareerProgressError("Resolve this event's required throw before continuing or mustering out.");
    emptyEventCheck.focus();
    return false;
  }
  const injuryRow = termEventRows.querySelector(`[data-event-injury-roll-row="${activeEventIndex}"]`);
  if (injuryRow && !injuryRow.hidden) {
    const injuryRoll = injuryRow.querySelector("[data-event-injury-roll]");
    if (!isValidManualRoll(injuryRoll.value, 2, 12)) {
      setCareerProgressError("Roll or enter the Injury table throw before continuing or mustering out.");
      injuryRoll.focus();
      return false;
    }
    const detailRoll = injuryRow.querySelector("[data-injury-detail-roll]");
    if (!injuryRow.querySelector("[data-injury-detail-row]").hidden && !isValidManualRoll(detailRoll.value, 1, 6)) {
      setCareerProgressError("Roll or enter the Injury table's 1D6 detail before continuing or mustering out.");
      detailRoll.focus();
      return false;
    }
  }
  if (rollTermLengthInput.checked) {
    const termYears = termEventRows.querySelector(`[data-term-years="${activeEventIndex}"]`);
    if (!isValidManualRoll(termYears?.value, 1, 6)) {
      setCareerProgressError("Roll or enter this term's length before continuing or mustering out.");
      termYears?.focus();
      return false;
    }
  }
  const activeEvent = readGeneration().events[activeEventIndex];
  if (!isPrison && getCareerDefinition(activeEvent?.career || careerName)?.eventNames?.[Number(activeEvent?.roll)] === "Life Event") {
    if (!isValidManualRoll(activeEvent.lifeRoll, 2, 12)) {
      const lifeRoll = termEventRows.querySelector(`[data-life-event-roll="${activeEventIndex}"]`);
      setCareerProgressError("Roll or enter this term's Life Event before continuing or mustering out.");
      lifeRoll?.focus();
      return false;
    }
    if (Number(activeEvent.lifeRoll) === 8 && !activeEvent.lifeSkillAward) {
      const skillAward = termEventRows.querySelector(`[data-life-skill-award="${activeEventIndex}"]`);
      setCareerProgressError("Choose the skill gained from the Life Event before continuing or mustering out.");
      skillAward?.focus();
      return false;
    }
    if (Number(activeEvent.lifeRoll) === 10
      && !(activeEvent.lifeChecks || []).some((check) => isValidManualRoll(check.roll, 2, 12))) {
      const checkRoll = termEventRows.querySelector(`[data-life-event-checks="${activeEventIndex}"] [data-event-check-roll]`);
      setCareerProgressError("Resolve the Life Event's Admin check before continuing or mustering out.");
      checkRoll?.focus();
      return false;
    }
    if (Number(activeEvent.lifeRoll) === 12) {
      if (!isValidManualRoll(activeEvent.lifeDetailRoll, 1, 6)) {
        const detailRoll = termEventRows.querySelector(`[data-life-event-detail-roll="${activeEventIndex}"]`);
        setCareerProgressError("Roll or enter the Unusual Event detail before continuing or mustering out.");
        detailRoll?.focus();
        return false;
      }
      if (Number(activeEvent.lifeDetailRoll) === 3 && !activeEvent.lifeTraitAward) {
        const traitAward = termEventRows.querySelector(`[data-life-trait-award="${activeEventIndex}"]`);
        setCareerProgressError("Choose the Trait gained from the Unusual Event before continuing or mustering out.");
        traitAward?.focus();
        return false;
      }
    }
  }
  setCareerProgressError();
  return true;
}

function ensureCareerTracking(generation, careerName) {
  if (Array.isArray(generation.careerSkills)) return generation;
  generation.careerSkills = Array.from({ length: generation.terms }, (_, index) => ({
    term: index + 1,
    career: careerName,
    service: "",
    picks: []
  }));
  generation.events = generation.events.map((entry) => ({ ...entry, career: careerName }));
  careerTrackingEnabled = true;
  return generation;
}

function startNextCareerTerm(careerName, options = {}) {
  if (!canCompleteCurrentTerm()) return;
  const currentCareerInput = document.querySelector("#character-career").value.trim();
  const generation = ensureCareerTracking(readGeneration(), currentCareerInput);
  const previousTerms = generation.terms;
  const maxTermsAllowed = getActiveSpeciesProfile().maxTerms || 7;
  if (previousTerms >= maxTermsAllowed) {
    setCareerProgressError(`Character generation supports up to ${maxTermsAllowed} career terms for ${getActiveSpeciesProfile().label}.`);
    return;
  }

  const isPrison = Boolean(options.isPrison);
  const previousEntry = generation.careerSkills?.at(-1);
  const previousReturnCareer = previousEntry?.prisonReturnCareer || currentCareerInput || trackedCareerName;

  generation.terms += 1;
  if (isPrison) {
    generation.careerSkills.push({
      term: generation.terms,
      career: "Prison",
      isPrison: true,
      prisonReturnCareer: previousReturnCareer,
      service: "",
      picks: []
    });
    generation.events.push({ roll: "", career: "Prison", outcome: "", injury: false });
  } else {
    generation.careerSkills.push({ term: generation.terms, career: careerName, service: "", picks: [] });
    generation.events.push({
      roll: "",
      career: careerName,
      outcome: "",
      injury: false
    });
    trackedCareerName = careerName;
    document.querySelector("#character-career").value = careerName;
    updateCareerDescription();
  }
  generation.musteredOut = false;
  careerMusteredOut = false;
  careerTermsInput.value = String(generation.terms);
  updateCareerAge(previousTerms, generation.terms);
  renderGenerationRows(generation);
  document.querySelector("#career-switch-picker").hidden = true;
  setCareerProgressError();
}

function renderSheetConnections() {
  if (!characterConnectionsList) return;
  if (!currentSheetConnections.length) {
    characterConnectionsList.innerHTML = `<p class="section-helper">No Contacts or Enemies recorded yet. Add one above as alliances or rivalries emerge during play.</p>`;
    return;
  }
  characterConnectionsList.innerHTML = currentSheetConnections.map((conn, idx) => {
    const isEnemy = conn.kind === "enemy";
    const meta = [conn.source, conn.convertedFrom].filter(Boolean).join(" · ");
    return `<article class="connection-sheet-row" data-sheet-conn-idx="${idx}">
      <div class="connection-outcome-head">
        <div>
          <span class="connection-kind-badge ${isEnemy ? "is-enemy" : "is-contact"}">${isEnemy ? "ENEMY" : "CONTACT"}</span>
          ${meta ? `<small class="field-helper"> ${escapeHtml(meta)}</small>` : ""}
        </div>
        <div class="connection-sheet-actions">
          <button class="text-button" type="button" data-convert-sheet-conn="${idx}">${isEnemy ? "Convert to Contact" : "Convert to Enemy"}</button>
          <button class="text-button" type="button" data-remove-sheet-conn="${idx}">Remove</button>
        </div>
      </div>
      <div class="connection-fields-grid">
        <label class="field"><span>Name</span>
          <input data-sheet-conn-field="name" maxlength="80" value="${escapeHtml(conn.name || "")}" placeholder="${isEnemy ? "Rival or enemy name" : "Contact or patron name"}">
        </label>
        <label class="field"><span>Role / affiliation</span>
          <input data-sheet-conn-field="role" maxlength="80" value="${escapeHtml(conn.role || "")}" placeholder="Organization, rank, or sector">
        </label>
        <label class="field field-wide"><span>Notes</span>
          <input data-sheet-conn-field="notes" maxlength="200" value="${escapeHtml(conn.notes || "")}" placeholder="History, favors owed, or conflict">
        </label>
      </div>
    </article>`;
  }).join("");
}

function syncSheetPsionicsVisibility(character = null) {
  if (!characterPsionicsSection) return;
  const isSheet = Boolean(editingCharacterId);
  const target = character || (isSheet ? characters.find((c) => c.id === editingCharacterId) : null);
  const psiMaxInput = document.querySelector("#character-psi-max");
  const fieldsEl = document.querySelector("#character-psionics-fields");
  const unlockBtn = document.querySelector("#unlock-character-psionics-button");
  const addTalentBtn = document.querySelector("#roll-psi-additional-talent-button");
  const hasPsi = Boolean(
    target?.psionics?.trained
    || Number(target?.psionics?.psi || 0) > 0
    || Number(psiMaxInput?.value || 0) > 0
    || (target?.traits || []).includes("Latent Psion")
    || characterPsionicsSection.dataset.unlocked === "true"
  );
  characterPsionicsSection.hidden = !isSheet;
  if (fieldsEl) fieldsEl.hidden = !hasPsi;
  if (unlockBtn) {
    const powerfulPsions = Boolean(window.CampaignStore?.getActiveCampaign()?.optionalRules?.powerfulPsions);
    unlockBtn.textContent = powerfulPsions ? "Awaken Psionics (Roll 1D+6)" : "Awaken Psionics (Roll 2D6)";
    unlockBtn.hidden = hasPsi;
  }
  if (addTalentBtn) addTalentBtn.hidden = !hasPsi;
}

function setCharacterEditorMode(character) {
  const isSheet = Boolean(character);
  form.classList.toggle("character-sheet-mode", isSheet);
  document.querySelector("#dialog-title").textContent = isSheet ? "Character sheet" : "New character";
  document.querySelector("#character-editor-intro").textContent = isSheet
    ? "Update skills, carried items, and notes as the character plays. Career history and creation results are preserved."
    : "Capture the details you want at the table. You can update this record at any time.";
  document.querySelector("#save-character-button").textContent = isSheet ? "Save character sheet" : "Save character";
  careerGenerationSection.hidden = isSheet;
  characterSheetRecord.hidden = !isSheet;
  if (characterFinancesSection) characterFinancesSection.hidden = !isSheet;
  if (characterConnectionsSection) characterConnectionsSection.hidden = !isSheet;
  syncSheetPsionicsVisibility(character);
  document.querySelector("#iron-man-toggle").hidden = isSheet;
  document.querySelector("#custom-characteristics-toggle").hidden = isSheet;
  const charActions = document.querySelector("#characteristic-actions");
  if (charActions) charActions.hidden = isSheet;
  document.querySelector("#homeworld-type-field").hidden = isSheet;
  document.querySelector("#homeworld-skill-field").hidden = isSheet;
  document.querySelector("#characteristic-helper").textContent = isSheet
    ? "Characteristics are preserved from character creation."
    : "Assign 5, 6, 7, 8, 9, and 10 exactly once—5 is lowest, 10 highest. Click each stat to pick from the remaining options, or randomize.";
  document.querySelector("#skills-title").textContent = isSheet
    ? "Skills are tracked on this sheet. Adjust ranks as they change during play, then click a skill to make a check."
    : "Career and homeworld skills are tracked automatically. Select a skill to set up a check using its rank, a task characteristic, and any applicable trait.";
  document.querySelector("#career-history-helper").textContent = isSheet
    ? "Career history captured during character creation is preserved."
    : "Record careers, terms, and notable turning points.";
  document.querySelector("#character-career").readOnly = isSheet;
  document.querySelector("#character-history").readOnly = isSheet;
  ATTRIBUTE_KEYS.forEach((key) => {
    form.elements.namedItem(key).readOnly = isSheet;
  });
  ironManRuleInput.disabled = isSheet;
  customCharacteristicsInput.disabled = isSheet;
  homeworldTypeInput.disabled = isSheet;
  homeworldSkillInput.disabled = isSheet;
  careerGenerationSection.querySelectorAll("input, select, textarea, button").forEach((control) => {
    control.disabled = isSheet;
  });
  syncCharacteristicControls();
}

function resetForm() {
  form.reset();
  setCharacterFormError();
  document.querySelector("#character-age-helper").textContent = "Normally 18 + 4 years per career term.";
  editingCharacterId = "";
  currentSkillLevels = new Map();
  generationSkillAdjustments = new Map();
  activeSkillCheck = null;
  skillCheckPanel.hidden = true;
  document.querySelector("#character-id").value = "";
  currentInventory = [];
  currentSheetConnections = [];
  const sheetCreditsEl = document.querySelector("#character-sheet-credits");
  const sheetDebtEl = document.querySelector("#character-sheet-medical-debt");
  if (sheetCreditsEl) sheetCreditsEl.value = "0";
  if (sheetDebtEl) sheetDebtEl.value = "0";
  const psiCurrEl = document.querySelector("#character-psi-current");
  const psiMaxEl = document.querySelector("#character-psi-max");
  const psiTalentEl = document.querySelector("#character-psi-talent");
  const psiNotesEl = document.querySelector("#character-psi-notes");
  const psiRollStatusEl = document.querySelector("#character-psi-talent-roll-status");
  if (characterPsionicsSection) delete characterPsionicsSection.dataset.unlocked;
  if (psiCurrEl) psiCurrEl.value = "0";
  if (psiMaxEl) psiMaxEl.value = "0";
  if (psiTalentEl) psiTalentEl.value = "";
  if (psiNotesEl) psiNotesEl.value = "";
  if (psiRollStatusEl) psiRollStatusEl.textContent = "";
  document.querySelectorAll("[data-sheet-psi-talent]").forEach((cb) => { cb.checked = false; });
  renderSheetConnections();
  careerTrackingEnabled = true;
  trackedCareerName = "";
  careerMusteredOut = false;
  classicCareerResults = {};
  ironManRuleInput.checked = false;
  const classicToggle = document.querySelector("#classic-career-rolls-toggle");
  if (classicToggle) {
    classicToggle.checked = Boolean(window.CampaignStore?.getActiveCampaign()?.optionalRules?.classicCareerRolls);
  }
  careerTermsInput.value = "1";
  document.querySelector("#character-age").value = "18";
  document.querySelector("#character-career").value = "";
  updateCareerDescription();
  syncSpeciesUiState();
  ATTRIBUTE_KEYS.forEach((key) => {
    form.elements.namedItem(key).value = "";
  });
  customCharacteristicsInput.checked = false;
  setCharacterEditorMode(null);
  validateCharacteristics(false);
  updateHomeworldSkillOptions();
  renderInventory();
  renderGenerationRows({
    homeworldType: "",
    homeworldSkill: "",
    terms: 1,
    bonusBenefits: 0,
    agingTechDm: 0,
    rollTermLength: false,
    careerSkills: [{ term: 1, career: "", service: "", picks: [] }],
    events: [{ roll: "", career: "", outcome: "", injury: false }],
    aging: [],
    benefits: [{ table: "material", roll: "", outcome: "" }],
    traits: [],
    musteredOut: false
  });
}

function openEditor(character = null) {
  resetForm();
  const charHiddenRow = document.querySelector("#character-hidden-toggle-row");
  const charHiddenInput = document.querySelector("#character-hidden-from-players");
  if (charHiddenRow) charHiddenRow.hidden = Boolean(window.CampaignStore?.isPlayerView());
  if (charHiddenInput) charHiddenInput.checked = false;
  if (character) {
    editingCharacterId = character.id;
    document.querySelector("#character-id").value = character.id;
    document.querySelector("#character-name").value = character.name;
    document.querySelector("#character-species").value = character.species;
    document.querySelector("#character-age").value = character.age;
    document.querySelector("#character-homeworld").value = character.homeworld;
    document.querySelector("#character-career").value = character.career;
    document.querySelector("#character-history").value = character.history;
    document.querySelector("#character-notes").value = character.notes;
    if (charHiddenInput) charHiddenInput.checked = Boolean(character.hiddenFromPlayers);
    currentSkillLevels = getSavedSkillRanks(character);
    currentInventory = (character.inventory || []).map((entry) => ({ ...entry }));
    ATTRIBUTE_KEYS.forEach((key) => {
      form.elements.namedItem(key).value = character.attributes[key];
    });
    customCharacteristicsInput.checked = character.generation?.customCharacteristics === true;
    ironManRuleInput.checked = character.generation?.ironMan === true;
    const generation = character.generation || {
      homeworldType: "",
      homeworldSkill: "",
      terms: 0,
      bonusBenefits: 0,
      agingTechDm: 0,
      careerSkills: [],
      events: [],
      aging: [],
      benefits: [{ table: "material", roll: "", outcome: "" }],
      traits: []
    };
    rollTermLengthInput.checked = generation.rollTermLength === true;
    document.querySelector("#character-age-helper").textContent = rollTermLengthInput.checked
      ? "Optional rule: roll 1D6 years for each term instead of using four years."
      : "Normally 18 + 4 years per career term.";
    generationSkillAdjustments = new Map((generation.skillAdjustments || []).map((entry) => [
      canonicalSkillName(entry.skill).toLocaleLowerCase(),
      { skill: canonicalSkillName(entry.skill), delta: entry.delta }
    ]));
    careerTrackingEnabled = Array.isArray(generation.careerSkills);
    trackedCareerName = generation.trackedCareer || character.career;
    careerMusteredOut = generation.musteredOut ?? generation.terms > 0;
    homeworldTypeInput.value = generation.homeworldType;
    updateHomeworldSkillOptions(generation.homeworldSkill);
    careerTermsInput.value = String(generation.terms);
    if (!character.age) document.querySelector("#character-age").value = String(getActiveSpeciesProfile().startAge + generation.terms * 4);
    bonusBenefitsInput.value = String(generation.bonusBenefits);
    agingTechDmInput.value = String(generation.agingTechDm);
    syncSpeciesUiState();

    if (Array.isArray(character.contacts) || Array.isArray(character.enemies)) {
      currentSheetConnections = [
        ...(character.contacts || []).map((c) => ({ ...c, kind: "contact" })),
        ...(character.enemies || []).map((e) => ({ ...e, kind: "enemy" }))
      ];
    } else {
      const derived = deriveGenerationConnections(generation, character.career, {
        socScore: Number(character.attributes?.soc || 0)
      });
      currentSheetConnections = [
        ...derived.contacts.map((c) => ({ ...c, kind: "contact" })),
        ...derived.enemies.map((e) => ({ ...e, kind: "enemy" }))
      ];
    }
    renderSheetConnections();

    const sheetCreditsEl = document.querySelector("#character-sheet-credits");
    const sheetDebtEl = document.querySelector("#character-sheet-medical-debt");
    if (sheetCreditsEl) sheetCreditsEl.value = String(Math.max(0, Number(character.playState?.credits || 0)));
    if (sheetDebtEl) sheetDebtEl.value = String(Math.max(0, Number(character.playState?.medicalDebt || 0)));

    const hasLatent = (character.traits || []).includes("Latent Psion");
    const normPsi = window.PhaseBRules?.normalizeCharacterPsionics
      ? window.PhaseBRules.normalizeCharacterPsionics(character)
      : null;
    const psiMax = Number(character.psionics?.psi ?? (hasLatent ? 1 : 0));
    const psiCurrent = Number(character.psionics?.psiCurrent ?? psiMax);
    const psiCurrEl = document.querySelector("#character-psi-current");
    const psiMaxEl = document.querySelector("#character-psi-max");
    const psiTalentEl = document.querySelector("#character-psi-talent");
    const psiNotesEl = document.querySelector("#character-psi-notes");
    if (psiCurrEl) psiCurrEl.value = String(psiCurrent);
    if (psiMaxEl) psiMaxEl.value = String(psiMax);
    if (psiTalentEl) psiTalentEl.value = character.psionics?.talent || "";
    if (psiNotesEl) psiNotesEl.value = character.psionics?.notes || (hasLatent && !character.psionics ? "Latent Psion trait (1 PSI point; select 1 minor talent)" : "");
    const learnedTalents = new Set(normPsi?.talents || []);
    document.querySelectorAll("[data-sheet-psi-talent]").forEach((cb) => {
      cb.checked = learnedTalents.has(cb.dataset.sheetPsiTalent);
    });

    renderGenerationRows(generation);
    renderInventory();
    updateDerivedCharacteristics();
    renderCharacterSheetRecord(character);
  }
  setCharacterEditorMode(character);
  dialog.showModal();
  document.querySelector("#character-name").focus();
}

function readForm() {
  const formData = new FormData(form);
  const existingCharacter = editingCharacterId
    ? characters.find((character) => character.id === editingCharacterId)
    : null;
  const age = formData.get("age");
  const attributes = existingCharacter
    ? { ...existingCharacter.attributes }
    : Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, String(getCharacteristicScore(key))]));
  const generation = existingCharacter?.generation || readGeneration();
  if (!existingCharacter) {
    generation.events.forEach((entry, eventIndex) => {
      const careerSkill = generation.careerSkills?.[eventIndex];
      const isPrison = Boolean(careerSkill?.isPrison || String(entry.career || "").toLocaleLowerCase() === "prison");
      const careerName = isPrison ? "Prison" : (entry.career || generation.trackedCareer);
      const eventEffect = entry.effect || getCareerEventEffect(careerName, Number(entry.roll), isPrison);
      const effectiveChecks = getEffectiveCareerEventChecks(eventEffect, entry, careerName, isPrison);
      entry.checks.forEach((check, checkIndex) => {
        const option = effectiveChecks[checkIndex]?.options.find((candidate) => candidate.skill === check.skill);
        check.skillLevel = option?.kind === "skill"
          ? getSkillRankBeforeEventCheck(generation, eventIndex, checkIndex, check.skill)
          : 0;
      });
    });
  }
  const endScore = Number(attributes.end || 0);
  const skillRanksMap = existingCharacter ? currentSkillLevels : getCareerAwards(generation, generation.trackedCareer || String(formData.get("career")).trim());
  const skills = serializeSkillRanks(skillRanksMap);
  const athletics = skillRanksMap.get("athletics")?.level || 0;
  const maxStamina = Math.max(1, endScore + athletics);
  const startingFinances = existingCharacter
    ? { credits: 0, medicalDebt: 0 }
    : getGenerationStartingFinances(generation);
  const defaultPlayState = {
    staminaCurrent: maxStamina,
    lifebloodCurrent: maxStamina * 2,
    credits: startingFinances.credits,
    ...(startingFinances.medicalDebt > 0 ? { medicalDebt: startingFinances.medicalDebt } : {}),
    livingTier: "shipboard",
    fatigued: false
  };
  let savedPlayState = defaultPlayState;
  if (existingCharacter) {
    const sheetCredits = Math.max(0, Math.trunc(Number(document.querySelector("#character-sheet-credits")?.value ?? existingCharacter.playState?.credits ?? 0) || 0));
    const sheetDebt = Math.max(0, Math.trunc(Number(document.querySelector("#character-sheet-medical-debt")?.value ?? existingCharacter.playState?.medicalDebt ?? 0) || 0));
    savedPlayState = {
      ...(existingCharacter.playState || defaultPlayState),
      credits: sheetCredits,
      medicalDebt: sheetDebt
    };
  }
  const autoTraits = existingCharacter ? [] : getExtraAutoTraits(generation);
  const combinedTraits = existingCharacter?.traits || [...new Set([...(generation.traits || []), ...autoTraits])];

  let contacts = existingCharacter?.contacts;
  let enemies = existingCharacter?.enemies;
  let psionics = existingCharacter?.psionics;

  if (!existingCharacter) {
    const careerStr = String(formData.get("career")).trim();
    const derivedConn = deriveGenerationConnections(generation, careerStr, {
      socScore: Number(attributes.soc || 0)
    });
    contacts = derivedConn.contacts;
    enemies = derivedConn.enemies;
    const psiEvent = (generation.events || []).find((ev) => Number(ev.lifeRoll) === 12 && Number(ev.lifeDetailRoll) === 2);
    const hasLatent = combinedTraits.includes("Latent Psion");
    if (psiEvent || hasLatent) {
      const psiVal = psiEvent
        ? (Number(psiEvent.psiScore || 0) || (hasLatent ? 1 : 0))
        : 1;
      const pickedTalent = psiEvent?.psiTalent || "";
      const coreTalents = ["Awareness", "Clairvoyance", "Telekinesis", "Telepathy", "Teleportation"];
      const matchedCore = coreTalents.filter((t) => pickedTalent.toLocaleLowerCase().includes(t.toLocaleLowerCase()));
      psionics = {
        trained: Boolean(psiEvent),
        psi: psiVal,
        psiCurrent: psiVal,
        talent: pickedTalent,
        ...(matchedCore.length ? { talents: matchedCore } : {}),
        notes: psiEvent?.psiNotes || (psiEvent ? "Unusual Event: basic Psionic training" : "Latent Psion trait (1 PSI point; select 1 minor talent)")
      };
    }
  } else {
    contacts = currentSheetConnections
      .filter((conn) => conn.kind !== "enemy")
      .map((conn) => ({
        id: conn.id || crypto.randomUUID(),
        kind: "contact",
        name: String(conn.name || "").trim(),
        role: String(conn.role || "").trim(),
        notes: String(conn.notes || "").trim(),
        source: conn.source || "Sheet",
        ...(conn.convertedFrom ? { convertedFrom: conn.convertedFrom } : {})
      }));
    enemies = currentSheetConnections
      .filter((conn) => conn.kind === "enemy")
      .map((conn) => ({
        id: conn.id || crypto.randomUUID(),
        kind: "enemy",
        name: String(conn.name || "").trim(),
        role: String(conn.role || "").trim(),
        notes: String(conn.notes || "").trim(),
        source: conn.source || "Sheet",
        ...(conn.convertedFrom ? { convertedFrom: conn.convertedFrom } : {})
      }));
    const hasLatent = combinedTraits.includes("Latent Psion");
    const sheetTalents = Array.from(document.querySelectorAll("[data-sheet-psi-talent]:checked"))
      .map((cb) => cb.dataset.sheetPsiTalent)
      .filter(Boolean);
    const psiMaxVal = Math.min(30, Math.max(0, Math.trunc(Number(document.querySelector("#character-psi-max")?.value || 0))));
    const psiCurrVal = Math.min(30, Math.max(0, Math.trunc(Number(document.querySelector("#character-psi-current")?.value || 0))));
    const psiFieldsOpen = Boolean(document.querySelector("#character-psionics-fields") && !document.querySelector("#character-psionics-fields").hidden);
    if (psiFieldsOpen || existingCharacter.psionics || hasLatent || psiMaxVal > 0 || sheetTalents.length > 0) {
      psionics = {
        trained: Boolean(existingCharacter.psionics?.trained || psiMaxVal > 0 || characterPsionicsSection?.dataset.unlocked === "true"),
        psi: psiMaxVal,
        psiCurrent: psiCurrVal,
        dissipateShield: Number(existingCharacter.psionics?.dissipateShield || 0),
        talent: document.querySelector("#character-psi-talent")?.value.trim() || sheetTalents.join(", "),
        talents: sheetTalents,
        notes: document.querySelector("#character-psi-notes")?.value.trim() || ""
      };
    }
  }

  return {
    id: String(formData.get("id") || crypto.randomUUID()),
    campaignId: existingCharacter?.campaignId || window.CampaignStore?.getActiveCampaign().id || "campaign-starter",
    name: String(formData.get("name")).trim(),
    species: String(formData.get("species")).trim(),
    age: age === null ? "" : String(age),
    homeworld: String(formData.get("homeworld")).trim(),
    career: existingCharacter ? existingCharacter.career : String(formData.get("career")).trim(),
    attributes,
    history: existingCharacter ? existingCharacter.history : String(formData.get("history")).trim(),
    skills,
    notes: String(formData.get("notes")).trim(),
    hiddenFromPlayers: Boolean(document.querySelector("#character-hidden-from-players")?.checked),
    generation: existingCharacter
      ? existingCharacter.generation
      : { ...generation, customCharacteristics: customCharacteristicsInput.checked },
    inventory: currentInventory.map((entry) => ({ ...entry })),
    playState: savedPlayState,
    xp: existingCharacter?.xp || { total: 0, spent: 0, log: [] },
    languages: existingCharacter?.languages || [],
    traits: combinedTraits,
    contacts,
    enemies,
    ...(psionics ? { psionics } : {}),
    updatedAt: new Date().toISOString()
  };
}

function handleSave(event) {
  event.preventDefault();
  setCharacterFormError();
  if (!editingCharacterId) {
    const injuryOccurred = Array.from(termEventRows.querySelectorAll("[data-event-injury-roll]")).some((input) => isValidManualRoll(input.value, 2, 12))
      || Array.from(termEventRows.querySelectorAll("[data-event-card]")).some((card) => card.dataset.injuryRecorded === "true");
    if (ironManRuleInput.checked && injuryOccurred) {
      setCharacterFormError("This character died during creation under the Iron Man rule. Start a new character from the beginning.");
      return;
    }
    validateCharacteristics();
    const generation = readGeneration();
    const violations = getFirstTermSkillViolations(generation);
    if (violations.length) {
      setCharacterFormError(`Term 1 skills cannot exceed level 2: ${violations.join(", ")}.`);
      return;
    }
    const ranks = getGenerationSkillRanks(generation, generation.trackedCareer || trackedCareerName);
    const overRanked = [...ranks.values()].filter((skill) => skill.level > (skill.name === "Jack of All Trades" ? 3 : 5));
    if (overRanked.length) {
      setCharacterFormError(`Skill rank limits exceeded: ${overRanked.map((skill) => skill.name).join(", ")}.`);
      return;
    }
    if (careerMusteredOut) {
      const totalRanks = [...ranks.values()].reduce((total, skill) => total + skill.level, 0);
      const skillLimit = getCharacteristicScore("int") + getCharacteristicScore("edu");
      if (totalRanks > skillLimit) {
        setCharacterFormError(`Skill ranks total ${totalRanks}, above the INT + EDU limit of ${skillLimit}. Reduce ranks before saving.`);
        return;
      }
    }
  } else {
    const overRanked = [...currentSkillLevels.values()].filter((skill) => skill.level > (skill.name === "Jack of All Trades" ? 3 : 5));
    if (overRanked.length) {
      setCharacterFormError(`Skill rank limits exceeded: ${overRanked.map((skill) => skill.name).join(", ")}.`);
      return;
    }
  }
  if (!form.reportValidity()) {
    const invalidField = form.querySelector(":invalid");
    const label = invalidField?.labels?.[0]?.textContent.trim() || invalidField?.name || "A required field";
    setCharacterFormError(`${label}: ${invalidField?.validationMessage || "Please correct this field."}`);
    invalidField?.focus();
    return;
  }

  const character = readForm();
  const previous = characters.slice();
  const existingIndex = characters.findIndex((entry) => entry.id === character.id);
  if (existingIndex === -1) {
    characters = [character, ...characters];
  } else {
    characters[existingIndex] = character;
  }

  try {
    saveCharacters();
  } catch (error) {
    characters = previous;
    setCharacterFormError(`Character could not be saved: ${error.message}`);
    return;
  }

  dialog.close();
  render();
  showNotice(existingIndex === -1 ? "Character added to your roster." : "Character record updated.");
}

function handleDelete(id) {
  const character = characters.find((entry) => entry.id === id);
  if (!character || !window.confirm(`Remove ${character.name} from this roster?`)) return;

  const previous = characters;
  characters = characters.filter((entry) => entry.id !== id);
  try {
    saveCharacters();
  } catch (error) {
    characters = previous;
    showNotice(`Character could not be removed: ${error.message}`, true);
    return;
  }
  render();
  showNotice(`${character.name} was removed from your roster.`);
}

function exportData() {
  const payload = window.CampaignStore
    ? window.CampaignStore.buildCampaignPack(
        window.CampaignStore.getActiveCampaign().id,
        characters,
        items,
        ShipManager.getAllSaved()
      )
    : { version: 1, characters, items: allItems(), ships: ShipManager.getSaved() };
  const safeName = (payload.campaign?.name || "wayfarer-campaign")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "wayfarer-campaign";
  const exportFile = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(exportFile);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `${safeName}${payload.playerSafeExport ? "-player" : ""}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
}

function handleImportFile(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file || !window.CampaignStore) return;
  file.text().then((text) => {
    const parsed = JSON.parse(text);
    const result = window.CampaignStore.importCampaignPack(parsed);
    if (result.characters.length) {
      characters = [...result.characters, ...characters];
      saveCharacters();
    }
    if (result.ships.length) {
      ShipManager.addShips(result.ships);
    }
    if (result.items.length) {
      const existingIds = new Set(allItems().map((item) => item.id));
      const newItems = result.items.filter((item) => item && item.id && !existingIds.has(item.id) && !BUILT_IN_ITEM_IDS.has(item.id));
      if (newItems.length) {
        items = [...newItems, ...items];
        window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
      }
    }
    render();
    showNotice(`Imported "${result.campaign.name}" (${result.counts.characters} crew, ${result.counts.ships} ships, ${result.counts.sessions} sessions, ${result.counts.robots} robots).`);
  }).catch((error) => {
    showNotice(`Import failed: ${error.message}`, true);
  });
}

document.querySelector("#new-character-button").addEventListener("click", () => openEditor());
document.querySelector("#empty-create-button").addEventListener("click", () => openEditor());
document.querySelector("#close-dialog-button").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog-button").addEventListener("click", () => dialog.close());
document.querySelector("#export-button").addEventListener("click", exportData);
document.querySelector("#import-button")?.addEventListener("click", () => document.querySelector("#import-file-input")?.click());
document.querySelector("#import-file-input")?.addEventListener("change", handleImportFile);
document.querySelector("#randomize-array-button")?.addEventListener("click", randomizeStandardArray);
document.querySelector("#clear-array-button")?.addEventListener("click", clearStandardArray);
document.querySelector("#roll-gray-stats-button")?.addEventListener("click", () => {
  if (!window.PhaseCRules?.rollGrayCharacteristics) return;
  const rolled = window.PhaseCRules.rollGrayCharacteristics();
  customCharacteristicsInput.checked = true;
  ATTRIBUTE_KEYS.forEach((key) => {
    form.elements.namedItem(key).value = String(rolled[key]);
  });
  syncCharacteristicControls();
  validateCharacteristics(false);
  renderInventory();
  renderGenerationRows(readGeneration());
  updateSkillCheckModifiers();
  window.CampaignStore?.publishRoll({
    actorName: document.querySelector("#character-name")?.value.trim() || "Gray Character",
    source: "chargen",
    formula: "1D STR/END, 3D DEX/INT, 2D EDU/SOC",
    dice: [],
    modifier: 0,
    total: 0,
    outcome: `STR ${rolled.str}, DEX ${rolled.dex}, END ${rolled.end}`,
    summary: `INT ${rolled.int}, EDU ${rolled.edu}, SOC ${rolled.soc}`
  });
});
document.querySelector("#character-species")?.addEventListener("input", () => {
  syncSpeciesUiState({ autoApplyAgeAndCustom: true });
  renderGenerationRows(readGeneration());
});
document.querySelector("#character-species")?.addEventListener("change", () => {
  syncSpeciesUiState({ autoApplyAgeAndCustom: true });
  renderGenerationRows(readGeneration());
});
document.querySelector("#classic-career-rolls-toggle")?.addEventListener("change", () => {
  renderClassicCareerRollsBox(readGeneration());
});
document.querySelector("#classic-career-rolls-box")?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-classic-roll]");
  if (!btn) return;
  const kind = btn.dataset.classicRoll;
  const termIdx = Number(btn.dataset.classicTerm || 0);
  const generation = readGeneration();
  const termCareer = generation?.careerSkills?.[termIdx]?.career || document.querySelector("#character-career")?.value.trim() || "";
  const spec = getClassicCareerSpec(termCareer);
  if (!spec || !spec[kind]) return;
  const statVal = getCharacteristicScore(spec[kind].stat, termIdx + 1, generation);
  let dm = window.CampaignStore?.getCharacteristicDm ? window.CampaignStore.getCharacteristicDm(statVal) : Math.floor((statVal - 6) / 3);
  if (kind === "qual") {
    const priorCareers = new Set((generation?.careerSkills || []).slice(0, termIdx).map((c) => c.career).filter((c) => c && c !== termCareer)).size;
    dm -= priorCareers;
  }
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const total = d1 + d2 + dm;
  const ok = total >= spec[kind].target;
  const labelMap = { qual: "Qualification", surv: "Survival", adv: "Advancement" };
  const resultText = `${labelMap[kind]} [${d1}+${d2}${dm >= 0 ? `+${dm}` : dm}=${total} vs ${spec[kind].target}+]: ${ok ? "SUCCESS" : kind === "surv" ? "FAILED (Muster Out / Mishap)" : "FAILED"}`;
  classicCareerResults[termIdx] = { ...(classicCareerResults[termIdx] || {}), [kind]: resultText };
  window.CampaignStore?.publishRoll({
    actorName: document.querySelector("#character-name")?.value.trim() || "Chargen",
    source: "chargen",
    formula: `${termCareer} ${labelMap[kind]} (${spec[kind].stat.toUpperCase()} ${spec[kind].target}+)`,
    dice: [d1, d2],
    modifier: dm,
    total,
    outcome: ok ? "Success" : "Failed",
    summary: resultText
  });
  renderClassicCareerRollsBox(generation);
});
ATTRIBUTE_KEYS.forEach((key) => {
  const select = form.querySelector(`[data-array-select="${key}"]`);
  if (select) {
    select.addEventListener("change", () => {
      form.elements.namedItem(key).value = select.value;
      syncCharacteristicControls();
      validateCharacteristics(true);
      renderInventory();
      if (key === "edu") renderGenerationRows(readGeneration());
      else updateDerivedCharacteristics();
      updateSkillCheckModifiers();
    });
  }
});
customCharacteristicsInput.addEventListener("change", () => {
  if (!customCharacteristicsInput.checked) {
    const used = new Set();
    ATTRIBUTE_KEYS.forEach((key) => {
      const input = form.elements.namedItem(key);
      const val = input.value;
      if (STANDARD_ARRAY_SCORES.includes(Number(val)) && !used.has(val)) {
        used.add(val);
      } else {
        input.value = "";
      }
    });
  }
  syncCharacteristicControls();
  validateCharacteristics(false);
  renderInventory();
  renderGenerationRows(readGeneration());
  updateSkillCheckModifiers();
});
ATTRIBUTE_KEYS.forEach((key) => form.elements.namedItem(key).addEventListener("input", () => {
  validateCharacteristics();
  renderInventory();
  if (key === "edu") renderGenerationRows(readGeneration());
  else updateDerivedCharacteristics();
  updateSkillCheckModifiers();
}));
searchInput.addEventListener("input", render);
form.addEventListener("submit", handleSave);
document.querySelector("#active-nav-button")?.addEventListener("click", () => showView("active"));
document.querySelector("#campaign-nav-button")?.addEventListener("click", () => showView("campaign"));
document.querySelector("#characters-nav-button").addEventListener("click", () => showView("characters"));
document.querySelector("#items-nav-button").addEventListener("click", () => showView("items"));
document.querySelector("#ships-nav-button").addEventListener("click", () => showView("ships"));
document.querySelector("#gm-nav-button")?.addEventListener("click", () => showView("gm"));
document.querySelector("#themes-nav-button")?.addEventListener("click", () => showView("themes"));
window.addEventListener("wayfarer:ships-changed", render);
window.addEventListener("wayfarer:campaigns-changed", render);
document.querySelector("#add-inventory-item-button").addEventListener("click", addInventoryItem);
inventoryList.addEventListener("change", updateInventoryEntry);
inventoryList.addEventListener("click", removeInventoryItem);
document.querySelector("#new-item-button").addEventListener("click", () => openItemEditor());
document.querySelector("#empty-add-item-button").addEventListener("click", () => openItemEditor());
document.querySelector("#close-item-dialog-button").addEventListener("click", () => itemDialog.close());
document.querySelector("#cancel-item-dialog-button").addEventListener("click", () => itemDialog.close());
itemForm.addEventListener("submit", saveItem);
document.querySelector("#item-category").addEventListener("change", updateCategoryItemFields);
itemSearchInput.addEventListener("input", renderItems);
itemCategoryFilter.addEventListener("change", renderItems);
if (itemSubgroupFilter) itemSubgroupFilter.addEventListener("change", renderItems);
if (itemSourceFilter) itemSourceFilter.addEventListener("change", renderItems);
itemGrid.addEventListener("click", (event) => {
  const rollButton = event.target.closest("[data-roll-item-damage]");
  if (rollButton) {
    const item = allItems().find((entry) => entry.id === rollButton.dataset.rollItemDamage);
    const dmgSpec = item ? parseRollableDamage(item.damage) : null;
    if (item && dmgSpec) {
      const dice = Array.from({ length: dmgSpec.count }, () => Math.floor(Math.random() * 6) + 1);
      const total = dice.reduce((sum, die) => sum + die, 0) + dmgSpec.mod;
      const summary = `${item.name} damage (${item.damage}): [${dice.join("+")}]${dmgSpec.mod ? (dmgSpec.mod > 0 ? `+${dmgSpec.mod}` : dmgSpec.mod) : ""} = ${total}`;
      showNotice(summary, false, false, itemNotice);
      window.CampaignStore?.publishRoll({
        source: "weapon",
        actorName: item.name,
        formula: `${item.damage}${item.aspects ? ` (${item.aspects})` : ""}`,
        dice,
        modifier: dmgSpec.mod,
        total,
        outcome: item.aspects ? `Damage ${total} · ${item.aspects}` : `Damage ${total}`,
        summary
      });
    }
    return;
  }
  const toggleButton = event.target.closest("[data-toggle-item-hidden]");
  if (toggleButton) {
    const id = toggleButton.dataset.toggleItemHidden;
    if (BUILT_IN_ITEM_IDS.has(id)) {
      window.CampaignStore?.toggleHiddenBuiltInItem(id);
      render();
      return;
    }
    const item = items.find((entry) => entry.id === id);
    if (item) {
      items = items.map((entry) => entry.id === id ? { ...entry, hiddenFromPlayers: !entry.hiddenFromPlayers } : entry);
      window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
      render();
    }
    return;
  }
  const editButton = event.target.closest("[data-edit-item]");
  const deleteButton = event.target.closest("[data-delete-item]");
  if (editButton) {
    const item = items.find((entry) => entry.id === editButton.dataset.editItem);
    if (item) openItemEditor(item);
  } else if (deleteButton) {
    deleteItem(deleteButton.dataset.deleteItem);
  }
});
form.addEventListener("change", (event) => {
  if (!document.querySelector("#character-form-error").hidden) setCharacterFormError();
  if (event.target.matches("[data-trait]")) {
    updateTraitDescriptions();
    renderSkillSections();
    refreshGenerationConnectionsSummary();
  }
  if (event.target.matches("[data-event-skill-award], [data-life-skill-award]")) {
    renderSkillSections();
    updateDerivedCharacteristics();
  }
  if (event.target.matches("[data-life-trait-award]")) {
    event.target.parentElement.querySelector(".trait-description").textContent = getTraitDescription(event.target.value);
    renderSkillSections();
  }
  if (event.target.matches("[data-event-risked-benefits], [data-life-connection-target], [data-life-psi-talent], [data-life-outcome-kind], [data-event-crisis-care], [data-event-crisis-resolution], [data-aging-phys], [data-aging-mental], [data-aging-crisis-toggle], [data-aging-crisis-resolution]")) {
    renderGenerationRows(readGeneration());
    return;
  }
  if (event.target.matches("[data-event-medical-bill], [data-aging-medical-bill], [data-life-windfall]")) {
    updateBenefitResults();
    return;
  }
  const modToggle = event.target.closest("[data-benefit-mod-toggle]");
  if (modToggle) {
    const modId = modToggle.dataset.benefitModToggle;
    if (modToggle.checked) {
      benefitRows.querySelectorAll(`[data-benefit-mod-toggle="${modId}"]`).forEach((other) => {
        if (other !== modToggle) other.checked = false;
      });
    }
    syncBenefitModifierUi();
    updateDerivedCharacteristics();
    return;
  }
  const benefitType = event.target.closest("[data-benefit-table]");
  if (benefitType) {
    const bIndex = benefitType.dataset.benefitTable;
    const nextTable = benefitType.value;
    benefitRows.querySelectorAll(`[data-benefit-mod-toggle][data-benefit-index="${bIndex}"]`).forEach((cb) => {
      if (nextTable === "rank" || (cb.dataset.modScope === "cash" && nextTable !== "cash")) {
        cb.checked = false;
      }
    });
    updateBenefitControls(benefitType);
    syncBenefitModifierUi();
    updateDerivedCharacteristics();
  }
});
form.addEventListener("input", (event) => {
  if (!document.querySelector("#character-form-error").hidden) setCharacterFormError();
  if (event.target.matches("[data-aging-roll]")) {
    updateAgingPreviews();
    const term = Number(event.target.dataset.agingRoll);
    const row = event.target.closest(".aging-row");
    const generation = readGeneration();
    const savedEntry = generation.aging.find((record) => record.term === term) || { term, roll: event.target.value, outcome: "" };
    renderAgingDetailsIntoRow(row, savedEntry, generation);
    updateDerivedCharacteristics();
  }
  if (event.target.matches("[data-aging-medical-bill], [data-event-medical-bill], [data-life-windfall]")) {
    updateBenefitResults();
  }
  if (event.target.matches("[data-event-roll]")) {
    if (!lockTermSkillChoices(event.target)) {
      updateEventPreviews(true);
      return;
    }
    updateEventPreviews(true);
    if (isValidManualRoll(event.target.value, 2, 12)) renderGenerationRows(readGeneration());
  }
  if (event.target.matches("[data-life-event-roll], [data-life-event-detail-roll]")) {
    const range = event.target.matches("[data-life-event-roll]") ? [2, 12] : [1, 6];
    lockEventRollResult(event.target, ...range);
    if (isValidManualRoll(event.target.value, ...range)) renderGenerationRows(readGeneration());
  }
  if (event.target.matches("[data-term-years]")) {
    lockEventRollResult(event.target, 1, 6);
    if (isValidManualRoll(event.target.value, 1, 6)) renderGenerationRows(readGeneration());
  }
  if (event.target.matches("[data-event-check-roll]")) {
    if (isValidManualRoll(event.target.value, 2, 12)) {
      lockEventRollResult(event.target, 2, 12);
      renderGenerationRows(readGeneration());
    } else {
      updateCareerEventCheckPreviews();
      updateEventPreviews();
      renderSkillSections();
    }
  }
  if (event.target.matches("[data-event-check-dm]")) {
    updateCareerEventCheckPreviews();
    updateEventPreviews();
    renderSkillSections();
  }
  if (event.target.matches("[data-conn-field], [data-soc-field], [data-benefit-contact-name], [data-benefit-contact-notes], [data-life-missing-days], [data-life-psi-score], [data-life-psi-notes], [data-artifact-name], [data-artifact-tl]")) {
    refreshGenerationConnectionsSummary();
  }
  if (event.target.matches("[data-event-injury-roll], [data-injury-detail-roll]")) {
    const isDetail = event.target.matches("[data-injury-detail-roll]");
    if (isValidManualRoll(event.target.value, isDetail ? 1 : 2, isDetail ? 6 : 12)) {
      lockEventRollResult(event.target, isDetail ? 1 : 2, isDetail ? 6 : 12);
    }
    updateInjuryRollPreviews();
    updateIronManDeathState();
  }
  if (event.target.matches("[data-event-roll]")) renderSkillSections();
  if (event.target.matches("[data-benefit-roll], [data-benefit-manual-dm]")) {
    updateBenefitResults();
    updateDerivedCharacteristics();
  }
});
document.querySelector("#pay-sheet-debt-1k-button")?.addEventListener("click", () => {
  const creditsEl = document.querySelector("#character-sheet-credits");
  const debtEl = document.querySelector("#character-sheet-medical-debt");
  if (!creditsEl || !debtEl) return;
  const credits = Math.max(0, Number(creditsEl.value || 0));
  const debt = Math.max(0, Number(debtEl.value || 0));
  const pay = Math.min(1000, credits, debt);
  if (!pay) {
    showNotice(debt <= 0 ? "No Medical Debt remaining." : "Insufficient Credits to pay Cr 1,000 toward debt.", true);
    return;
  }
  creditsEl.value = String(credits - pay);
  debtEl.value = String(debt - pay);
  showNotice(`Paid Cr ${pay.toLocaleString()} toward Medical Debt.`);
});
document.querySelector("#pay-sheet-debt-all-button")?.addEventListener("click", () => {
  const creditsEl = document.querySelector("#character-sheet-credits");
  const debtEl = document.querySelector("#character-sheet-medical-debt");
  if (!creditsEl || !debtEl) return;
  const credits = Math.max(0, Number(creditsEl.value || 0));
  const debt = Math.max(0, Number(debtEl.value || 0));
  const pay = Math.min(credits, debt);
  if (!pay) {
    showNotice(debt <= 0 ? "No Medical Debt remaining." : "Insufficient Credits to pay Medical Debt.", true);
    return;
  }
  creditsEl.value = String(credits - pay);
  debtEl.value = String(debt - pay);
  showNotice(`Paid Cr ${pay.toLocaleString()} toward Medical Debt.`);
});
document.querySelector("#add-sheet-contact-button")?.addEventListener("click", () => {
  currentSheetConnections.push({
    id: crypto.randomUUID(),
    kind: "contact",
    name: "",
    role: "",
    notes: "",
    source: "Active Play"
  });
  renderSheetConnections();
});
document.querySelector("#add-sheet-enemy-button")?.addEventListener("click", () => {
  currentSheetConnections.push({
    id: crypto.randomUUID(),
    kind: "enemy",
    name: "",
    role: "",
    notes: "",
    source: "Active Play"
  });
  renderSheetConnections();
});
characterConnectionsList?.addEventListener("input", (event) => {
  const row = event.target.closest("[data-sheet-conn-idx]");
  const field = event.target.dataset.sheetConnField;
  if (!row || !field) return;
  const conn = currentSheetConnections[Number(row.dataset.sheetConnIdx)];
  if (conn) conn[field] = event.target.value;
});
characterConnectionsList?.addEventListener("click", (event) => {
  const convertBtn = event.target.closest("[data-convert-sheet-conn]");
  if (convertBtn) {
    const idx = Number(convertBtn.dataset.convertSheetConn);
    const conn = currentSheetConnections[idx];
    if (conn) {
      const nextKind = conn.kind === "enemy" ? "contact" : "enemy";
      conn.convertedFrom = `Converted from ${conn.kind === "enemy" ? "Enemy" : "Contact"}`;
      conn.kind = nextKind;
      renderSheetConnections();
    }
    return;
  }
  const removeBtn = event.target.closest("[data-remove-sheet-conn]");
  if (removeBtn) {
    currentSheetConnections.splice(Number(removeBtn.dataset.removeSheetConn), 1);
    renderSheetConnections();
  }
});
homeworldTypeInput.addEventListener("change", () => updateHomeworldSkillOptions());
bonusBenefitsInput.addEventListener("input", () => renderGenerationRows(readGeneration()));
agingTechDmInput.addEventListener("change", () => {
  updateAgingPreviews();
  const generation = readGeneration();
  agingRows.querySelectorAll("[data-aging-term]").forEach((row) => {
    const termNum = Number(row.dataset.agingTerm);
    const savedEntry = generation.aging.find((record) => record.term === termNum) || { term: termNum, roll: "", outcome: "" };
    renderAgingDetailsIntoRow(row, savedEntry, generation);
  });
  updateDerivedCharacteristics();
});
rollTermLengthInput.addEventListener("change", () => {
  document.querySelector("#character-age-helper").textContent = rollTermLengthInput.checked
    ? "Optional rule: roll 1D6 years for each term instead of using four years."
    : "Normally 18 + 4 years per career term.";
  renderGenerationRows(readGeneration());
});
document.querySelector("#character-career").addEventListener("input", updateCareerDescription);
document.querySelector("#character-career").addEventListener("change", () => {
  const careerInput = document.querySelector("#character-career");
  const nextCareer = careerInput.value.trim();
  const generation = readGeneration();
  const activeIndex = generation.terms - 1;
  const activeEvent = generation.events[activeIndex];
  if (isValidManualRoll(activeEvent?.roll, 2, 12)) {
    careerInput.value = generation.careerSkills?.[activeIndex]?.career
      || activeEvent.career
      || trackedCareerName;
    updateCareerDescription();
    setCareerProgressError("This term's event is locked. Continue or switch careers to begin another term.");
    return;
  }
  updateCareerDescription();
  trackedCareerName = nextCareer;
  setCareerProgressError();
  if (careerTrackingEnabled && generation.terms > 0) {
    generation.careerSkills[activeIndex] ||= {
      term: activeIndex + 1,
      career: nextCareer,
      service: "",
      picks: []
    };
    generation.careerSkills[activeIndex].career = nextCareer;
    generation.events[activeIndex] ||= { roll: "", career: nextCareer, outcome: "", checks: [] };
    generation.events[activeIndex].career = nextCareer;
    generation.trackedCareer = nextCareer;
  }
  renderGenerationRows(generation);
});
ironManRuleInput.addEventListener("change", updateIronManDeathState);
termEventRows.addEventListener("change", (event) => {
  if (event.target.matches("[data-career-service], [data-career-pick]")) {
    setCareerProgressError();
    careerTrackingEnabled = true;
    termEventRows.querySelectorAll("[data-career-service], [data-career-pick]").forEach((select) => {
      select.required = true;
    });
    updateDerivedCharacteristics();
    return;
  }
  if (event.target.matches("[data-career-characteristic], [data-event-choice]")) {
    if (event.target.matches("[data-career-characteristic]")) careerTrackingEnabled = true;
    renderGenerationRows(readGeneration());
    return;
  }
  if (event.target.matches("[data-event-check-skill]")) {
    updateCareerEventCheckPreviews();
    updateEventPreviews();
  }
  if (event.target.matches("[data-event-check-dm], [data-event-check-skill]")) {
    renderGenerationRows(readGeneration());
  }
});
termEventRows.addEventListener("click", (event) => {
  const addArtifactBtn = event.target.closest("[data-add-artifact]");
  if (addArtifactBtn) {
    const idx = addArtifactBtn.dataset.addArtifact;
    const card = addArtifactBtn.closest("[data-event-card]");
    const box = termEventRows.querySelector(`[data-artifact-box="${idx}"]`);
    if (!card || !box) return;
    const name = box.querySelector(`[data-artifact-name="${idx}"]`)?.value.trim() || "Alien Artifact";
    const tl = box.querySelector(`[data-artifact-tl="${idx}"]`)?.value.trim() || "";
    const enc = Math.min(100, Math.max(0, Number(box.querySelector(`[data-artifact-enc="${idx}"]`)?.value ?? 1) || 0));
    const rawVal = box.querySelector(`[data-artifact-value="${idx}"]`)?.value.trim() || "";
    const parsedCost = Number(rawVal.replace(/[^0-9]/g, "")) || 0;
    const notesText = box.querySelector(`[data-artifact-notes="${idx}"]`)?.value.trim() || "";
    const hidden = Boolean(box.querySelector(`[data-artifact-hidden="${idx}"]`)?.checked);
    const fullDescription = [tl ? `TL ${tl}` : "", rawVal && !parsedCost ? `Value: ${rawVal}` : "", notesText].filter(Boolean).join(" · ");
    let itemId = card.dataset.artifactItemId;
    const existingIdx = itemId ? items.findIndex((entry) => entry.id === itemId) : -1;
    if (existingIdx >= 0) {
      items = items.map((entry) => entry.id === itemId ? {
        ...entry,
        name,
        category: "Artifact",
        encumbrance: enc,
        cost: parsedCost,
        description: fullDescription || "Alien Artifact discovered during character generation.",
        hiddenFromPlayers: hidden
      } : entry);
      currentInventory = currentInventory.map((entry) => entry.itemId === itemId ? {
        ...entry,
        name,
        encumbrance: enc,
        category: "Artifact"
      } : entry);
    } else {
      itemId = `custom-artifact-${crypto.randomUUID().slice(0, 8)}`;
      const newItem = {
        id: itemId,
        campaignId: window.CampaignStore?.getActiveCampaign()?.id || "campaign-starter",
        name,
        category: "Artifact",
        cost: parsedCost,
        encumbrance: enc,
        description: fullDescription || "Alien Artifact discovered during character generation.",
        hiddenFromPlayers: hidden
      };
      items = [newItem, ...items];
      card.dataset.artifactItemId = itemId;
      syncInventoryGrantItem(itemId, 1);
    }
    window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
    renderInventory();
    renderItems();
    renderGenerationRows(readGeneration());
    showNotice(`${name} saved to Item Catalog & Carried Items.`);
    return;
  }
  const removeArtifactBtn = event.target.closest("[data-remove-artifact]");
  if (removeArtifactBtn) {
    const idx = removeArtifactBtn.dataset.removeArtifact;
    const card = removeArtifactBtn.closest("[data-event-card]");
    const itemId = card?.dataset.artifactItemId;
    if (itemId) {
      currentInventory = currentInventory.filter((entry) => entry.itemId !== itemId);
      items = items.filter((entry) => entry.id !== itemId);
      window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
      card.dataset.artifactItemId = "";
      renderInventory();
      renderItems();
      renderGenerationRows(readGeneration());
      showNotice("Alien Artifact removed from inventory and catalog.");
    }
    return;
  }
  const assignModBtn = event.target.closest("[data-event-assign-mod]");
  if (assignModBtn && !assignModBtn.disabled) {
    const modId = assignModBtn.dataset.eventAssignMod;
    const targetBenefit = assignModBtn.dataset.targetBenefit;
    const targetCheckbox = benefitRows.querySelector(`[data-benefit-mod-toggle="${modId}"][data-benefit-index="${targetBenefit}"]`);
    if (targetCheckbox && !targetCheckbox.disabled) {
      const nextChecked = !targetCheckbox.checked;
      benefitRows.querySelectorAll(`[data-benefit-mod-toggle="${modId}"]`).forEach((cb) => {
        cb.checked = false;
      });
      targetCheckbox.checked = nextChecked;
      syncBenefitModifierUi();
      updateDerivedCharacteristics();
    }
    return;
  }
  const addCyberBtn = event.target.closest("[data-add-cyber-award]");
  if (addCyberBtn) {
    const idx = addCyberBtn.dataset.addCyberAward;
    const source = addCyberBtn.dataset.cyberSource || "career";
    const select = termEventRows.querySelector(`[data-cyber-select="${idx}"][data-cyber-source="${source}"]`);
    const card = addCyberBtn.closest("[data-event-card]");
    const itemId = select?.value;
    if (!itemId || !card) return;
    const attrKey = source === "life" ? "lifeCyberAwards" : "cyberAwards";
    let list = [];
    try { list = JSON.parse(card.dataset[attrKey] || "[]"); } catch { list = []; }
    const item = getInventoryItem(itemId);
    const generation = readGeneration();
    const ev = generation.events[Number(idx)];
    const careerSkill = generation.careerSkills?.[Number(idx)];
    const isPrison = Boolean(careerSkill?.isPrison);
    const effect = source === "life" ? "" : getCareerEventEffect(ev?.career || trackedCareerName, Number(ev?.roll), isPrison);
    const grant = getEventCyberGrant(effect, source === "life");
    if (!grant || !item || getCyberGrantSpent(list) + Number(item.cost || 0) > grant.budget) return;
    list.push(itemId);
    card.dataset[attrKey] = JSON.stringify(list);
    syncInventoryGrantItem(itemId, 1);
    renderInventory();
    renderGenerationRows(readGeneration());
    return;
  }
  const removeCyberBtn = event.target.closest("[data-remove-cyber-award]");
  if (removeCyberBtn) {
    const idx = removeCyberBtn.dataset.removeCyberAward;
    const source = removeCyberBtn.dataset.cyberSource || "career";
    const awardIndex = Number(removeCyberBtn.dataset.cyberIndex);
    const card = removeCyberBtn.closest("[data-event-card]");
    if (!card) return;
    const attrKey = source === "life" ? "lifeCyberAwards" : "cyberAwards";
    let list = [];
    try { list = JSON.parse(card.dataset[attrKey] || "[]"); } catch { list = []; }
    const [removedId] = list.splice(awardIndex, 1);
    card.dataset[attrKey] = JSON.stringify(list);
    if (removedId) syncInventoryGrantItem(removedId, -1);
    renderInventory();
    renderGenerationRows(readGeneration());
  }
});
document.querySelector("#prison-term-button")?.addEventListener("click", () => {
  startNextCareerTerm("Prison", { isPrison: true });
});
document.querySelector("#continue-career-button").addEventListener("click", () => {
  const generation = readGeneration();
  const activeIdx = Math.max(0, generation.terms - 1);
  const lastSkill = generation.careerSkills?.[activeIdx];
  const lastEvent = generation.events?.[activeIdx];
  if (lastSkill?.isPrison) {
    const targetCareer = Number(lastEvent?.roll) === 3
      ? "Rogue"
      : (lastSkill.prisonReturnCareer || document.querySelector("#character-career").value.trim());
    startNextCareerTerm(targetCareer);
    return;
  }
  startNextCareerTerm(document.querySelector("#character-career").value.trim());
});
document.querySelector("#muster-out-button").addEventListener("click", () => {
  if (!canCompleteCurrentTerm()) return;
  const generation = readGeneration();
  const terms = generation.terms;
  updateCareerAge(terms, terms, true);
  careerMusteredOut = true;
  generation.musteredOut = true;
  renderGenerationRows(generation);
});
document.querySelector("#switch-career-button").addEventListener("click", () => {
  document.querySelector("#career-switch-picker").hidden = false;
  document.querySelector("#next-career-select").focus();
});
document.querySelector("#confirm-career-switch-button").addEventListener("click", () => {
  const nextCareer = document.querySelector("#next-career-select").value;
  if (!nextCareer) {
    setCareerProgressError("Choose a career before starting the next term.");
    document.querySelector("#next-career-select").focus();
    return;
  }
  startNextCareerTerm(nextCareer);
});
document.querySelector("#cancel-career-switch-button").addEventListener("click", () => {
  document.querySelector("#career-switch-picker").hidden = true;
  setCareerProgressError();
});
homeworldSkillInput.addEventListener("change", renderSkillSections);
const skillManagementSection = document.querySelector(".skill-management-section");
skillManagementSection.addEventListener("click", (event) => {
  const skillButton = event.target.closest("[data-open-skill-check]");
  const adjustmentButton = event.target.closest("[data-skill-adjust]");
  if (skillButton) {
    openSkillCheck(skillButton.dataset.openSkillCheck);
    return;
  }
  if (adjustmentButton && !adjustmentButton.disabled) {
    updateSkillAdjustment(adjustmentButton.dataset.skillAdjust, Number(adjustmentButton.dataset.adjustment));
    updateCareerEventCheckPreviews();
  }
});
skillManagementSection.addEventListener("input", (event) => {
  if (event.target.matches("[data-skill-check-characteristic], [data-skill-check-dm], [data-skill-check-advantage], [data-skill-check-assist]")) {
    updateSkillCheckModifiers();
  }
});
skillManagementSection.addEventListener("change", (event) => {
  if (event.target.matches("[data-skill-check-characteristic], [data-skill-check-dm], [data-skill-check-advantage], [data-skill-check-assist]")) {
    updateSkillCheckModifiers();
  }
});
skillManagementSection.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-skill-check]")) {
    activeSkillCheck = null;
    skillCheckPanel.hidden = true;
    return;
  }
  if (event.target.closest("[data-roll-skill-check]")) rollSkillCheck();
});
document.querySelector("#roll-custom-unskilled-button").addEventListener("click", () => {
  const name = document.querySelector("#custom-unskilled-skill").value.trim();
  if (!name) {
    showNotice("Enter a skill or task name before setting up an unskilled check.", true);
    document.querySelector("#custom-unskilled-skill").focus();
    return;
  }
  openSkillCheck(name);
});
document.querySelector("#unlock-character-psionics-button")?.addEventListener("click", () => {
  const powerfulPsions = Boolean(window.CampaignStore?.getActiveCampaign()?.optionalRules?.powerfulPsions);
  const diceCount = powerfulPsions ? 1 : 2;
  const bonus = powerfulPsions ? 6 : 0;
  const rolled = Array.from({ length: diceCount }, () => Math.floor(Math.random() * 6) + 1);
  const psiScore = rolled.reduce((a, b) => a + b, 0) + bonus;
  const psiMaxEl = document.querySelector("#character-psi-max");
  const psiCurrEl = document.querySelector("#character-psi-current");
  const statusEl = document.querySelector("#character-psi-talent-roll-status");
  if (psiMaxEl) psiMaxEl.value = String(psiScore);
  if (psiCurrEl) psiCurrEl.value = String(psiScore);
  if (characterPsionicsSection) characterPsionicsSection.dataset.unlocked = "true";
  syncSheetPsionicsVisibility();
  if (statusEl) statusEl.textContent = `Awakened PSI ${psiScore} (${powerfulPsions ? "1D+6 Powerful Psions" : "2D6"}). Check 1 free starting talent below.`;
  if (window.CampaignStore) {
    const actorName = document.querySelector("#character-name").value.trim() || "Psion";
    window.CampaignStore.publishRoll({
      actorName,
      source: "personal",
      formula: powerfulPsions ? "Awaken PSI (1D+6)" : "Awaken PSI (2D)",
      dice: rolled,
      modifier: bonus,
      total: psiScore,
      outcome: `PSI ${psiScore}`,
      summary: `${actorName} awakened Psionic Potential: PSI ${psiScore}`
    });
  }
});

document.querySelector("#roll-psi-additional-talent-button")?.addEventListener("click", () => {
  const psiVal = Number(document.querySelector("#character-psi-max")?.value || 0);
  const checkedTalents = Array.from(document.querySelectorAll("[data-sheet-psi-talent]:checked"))
    .map((cb) => cb.dataset.sheetPsiTalent)
    .filter(Boolean);
  const statusEl = document.querySelector("#character-psi-talent-roll-status");
  if (!window.PhaseBRules?.rollAdditionalTalentCheck) return;
  const res = window.PhaseBRules.rollAdditionalTalentCheck(psiVal, checkedTalents.length);
  const modStr = res.mod >= 0 ? `+${res.mod}` : `${res.mod}`;
  const summary = `Additional Talent check [${res.dice.join("+")} ${modStr} = ${res.total} vs 8+] -> ${res.success ? "Success! Check one new talent below." : "Failed (cannot learn another talent this attempt)."}`;
  if (statusEl) statusEl.textContent = summary;
  if (window.CampaignStore) {
    const actorName = document.querySelector("#character-name").value.trim() || "Psion";
    window.CampaignStore.publishRoll({
      actorName,
      source: "personal",
      formula: `Additional Psionic Talent (PSI 8+ · DM ${modStr})`,
      dice: res.dice,
      modifier: res.mod,
      total: res.total,
      target: 8,
      outcome: res.success ? "Talent Unlocked" : "Failed",
      summary: `${actorName} ${summary}`
    });
  }
});

form.addEventListener("click", (event) => {
  const rollButton = event.target.closest("[data-roll-sides]");
  if (!rollButton) return;

  const sides = Number(rollButton.dataset.rollSides);
  const multiplier = Number(rollButton.dataset.rollMultiplier || 1);
  const bonus = Number(rollButton.dataset.rollBonus || 0);
  const target = document.querySelector(`#${rollButton.dataset.rollTarget}`);
  if (!target || !Number.isInteger(sides) || sides < 1) return;
  const dice = Math.min(6, Math.max(1, sides));
  const rolled = Array.from({ length: dice }, () => Math.floor(Math.random() * 6) + 1);
  const baseTotal = rolled.reduce((total, die) => total + die, 0);
  const result = baseTotal * (Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1) + (Number.isFinite(bonus) ? bonus : 0);
  target.value = String(result);
  target.dispatchEvent(new Event("input", { bubbles: true }));
  target.dispatchEvent(new Event("change", { bubbles: true }));
  updateAgingPreviews();
  if (window.CampaignStore) {
    const actorName = document.querySelector("#character-name").value.trim() || "Career Gen";
    const formulaLabel = `${dice}D${multiplier > 1 ? ` × ${multiplier.toLocaleString()}` : ""}${bonus ? ` + ${bonus}` : ""}`;
    const formatted = multiplier > 1 ? `Cr ${result.toLocaleString()}` : String(result);
    window.CampaignStore.publishRoll({
      actorName,
      source: "career",
      formula: formulaLabel,
      dice: rolled,
      modifier: bonus,
      total: result,
      outcome: `Rolled ${formatted}`,
      summary: `Creation roll (${formulaLabel}): ${formatted}`
    });
  }
});

grid.addEventListener("click", (event) => {
  const activeButton = event.target.closest("[data-open-active-char]");
  const cdButton = event.target.closest("[data-open-cheating-death]");
  const toggleHiddenBtn = event.target.closest("[data-toggle-char-hidden]");
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (activeButton) {
    showView("active");
    return;
  }
  if (cdButton) {
    window.WayfarerPhaseBUI?.openCheatingDeathDialog(cdButton.dataset.openCheatingDeath);
    return;
  }
  if (toggleHiddenBtn) {
    const id = toggleHiddenBtn.dataset.toggleCharHidden;
    const c = characters.find((entry) => entry.id === id);
    if (c) window.WayfarerCharacters.updateCharacter(id, { hiddenFromPlayers: !c.hiddenFromPlayers });
    return;
  }
  if (editButton) {
    const character = characters.find((entry) => entry.id === editButton.dataset.edit);
    if (character) openEditor(character);
  } else if (deleteButton) {
    handleDelete(deleteButton.dataset.delete);
  }
});

window.WayfarerCharacters = {
  getAll: () => characters,
  getCampaignCharacters,
  getById: (id) => characters.find((c) => c.id === id) || null,
  updateCharacter: (id, patchOrUpdater) => {
    const idx = characters.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const current = characters[idx];
    const nextPatch = typeof patchOrUpdater === "function" ? patchOrUpdater(current) : patchOrUpdater;
    const next = { ...current, ...nextPatch, updatedAt: new Date().toISOString() };
    characters = characters.map((c) => c.id === id ? next : c);
    saveCharacters();
    render();
    return next;
  },
  addCharacters: (incoming) => {
    if (!Array.isArray(incoming) || !incoming.length) return;
    characters = [...incoming, ...characters];
    saveCharacters();
    render();
  }
};

window.WayfarerItems = {
  allItems,
  getById: getInventoryItem,
  addCustomItems: (incoming) => {
    if (!Array.isArray(incoming) || !incoming.length) return;
    const existingIds = new Set(allItems().map((item) => item.id));
    const filtered = incoming.filter((i) => i && i.id && !existingIds.has(i.id));
    if (filtered.length) {
      items = [...filtered, ...items];
      window.localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify(items));
      render();
    }
  }
};

window.WayfarerApp = {
  showView,
  openEditor,
  render,
  showNotice,
  getEncumbrance
};

if (storageError) {
  document.querySelector("#new-character-button").disabled = true;
  document.querySelector("#empty-create-button").disabled = true;
}
if (itemStorageError) {
  document.querySelector("#new-item-button").disabled = true;
  document.querySelector("#empty-add-item-button").disabled = true;
}

renderWeaponAspectReference();
renderTechLevelsReference();
render();
window.addEventListener("wayfarer:worlds-changed", renderItems);
if (storageError) {
  showNotice(`Saved data could not be loaded: ${storageError.message}`, true, true);
}
if (itemStorageError) {
  showNotice(`Saved item data could not be loaded: ${itemStorageError.message}`, true, true, itemNotice);
}
