"use strict";

const SHIP_STORAGE_KEY = "wayfarer.ships.v1";
const SHIP_ELECTRONICS = [
  { tons: 0, cost: 0, maxJump: 0, techLevel: 0, sensorDm: -4 },
  { tons: 1, cost: 1, maxJump: 1, techLevel: 7, sensorDm: -2 },
  { tons: 2, cost: 3, maxJump: 2, techLevel: 9, sensorDm: 0 },
  { tons: 3, cost: 5, maxJump: 3, techLevel: 11, sensorDm: 1 },
  { tons: 5, cost: 10, maxJump: 4, techLevel: 12, sensorDm: 2 },
  { tons: 6, cost: 20, maxJump: 5, techLevel: 13, sensorDm: 2 },
  { tons: 8, cost: 40, maxJump: 6, techLevel: 14, sensorDm: 3 },
  { tons: 10, cost: 50, maxJump: 6, techLevel: 15, sensorDm: 2 },
  { tons: 12, cost: 100, maxJump: 6, techLevel: 15, sensorDm: 5 }
];
const SHIP_DRIVES = {
  small: {
    powerPlant: [null, 4.5, 7.8, 11.4, 15.0, 18.9, 23.1],
    maneuver: [1.5, 2.7, 4.5, 6.6, 9.0, 11.7, 14.7],
    jump: []
  },
  standard: {
    powerPlant: [null, 1.5, 2.6, 3.8, 5.0, 6.3, 7.7],
    maneuver: [0.5, 0.9, 1.5, 2.2, 3.0, 3.9, 4.9],
    jump: [null, 3.0, 4.5, 6.5, 9.0, 12.0, 15.5]
  }
};
const SHIP_TL_MODIFIERS = {
  powerPlant: [null, null, null, null, null, null, null, null, 1.9, 1.7, 1.6, 1.5, 1.0, 0.9, 0.8, 0.7, 0.6],
  maneuver: [null, null, null, null, null, null, null, null, 1.5, 1.3, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7, 0.6],
  jump: [null, null, null, null, null, null, null, null, null, 2.0, 1.4, 1.2, 1.0, 0.9, 0.8, 0.7, 0.6]
};
const SHIP_JUMP_TECH_LEVEL = [0, 9, 11, 12, 13, 14, 15];
const SHIP_ARMOR = {
  titanium: { name: "Titanium Steel", techLevel: 7, lightTons: 0.125, lightCost: 0.125, heavyTons: 0.25, heavyCost: 0.25 },
  composite: { name: "Composite Alloy", techLevel: 8, lightTons: 0.1, lightCost: 0.2, heavyTons: 0.2, heavyCost: 0.4 },
  crystaliron: { name: "Crystaliron", techLevel: 10, lightTons: 0.065, lightCost: 0.25, heavyTons: 0.125, heavyCost: 0.5 },
  superdense: { name: "Superdense", techLevel: 12, lightTons: 0.05, lightCost: 0.3, heavyTons: 0.1, heavyCost: 0.6 },
  bonded: { name: "Bonded Superdense", techLevel: 14, lightTons: 0.04, lightCost: 0.4, heavyTons: 0.085, heavyCost: 0.6 },
  collapsed: { name: "Collapsed Superdense", techLevel: 16, lightTons: 0.035, lightCost: 0.5, heavyTons: 0.07, heavyCost: 1.0 }
};
const SHIP_CONTROL_OPTIONS = {
  cockpit1: { label: "1-person cockpit", tons: 1.5 },
  cockpit2: { label: "2-person cockpit", tons: 3 },
  cabin1: { label: "1-person control cabin", tons: 3 },
  cabin2: { label: "2-person control cabin", tons: 6 }
};
const DEFAULT_SHIP_COMPONENTS = {
  airlocks: 0,
  armoryUnits: 0,
  breachingTubes: 0,
  fuelProcessors: 0,
  fuelScoops: false,
  medlabs: 0,
  laboratories: 0,
  escapePods: 0,
  miningEquipment: 0,
  probeDronePacks: 0,
  repairDrones: false,
  magazineTons: 0,
  sparePartsTons: 0
};
const DEFAULT_SHIP_SHIELDS = {
  meson: 0,
  damper: 0,
  gravitic: 0,
  force: 0
};

let savedShips = [];
let shipStorageError = null;
let editorTurrets = [];
let editorBays = [];
let editorMainGuns = [];
let editorCarriedCraft = [];

const shipGrid = document.querySelector("#saved-ship-grid");
const commonShipGrid = document.querySelector("#common-ship-grid");
const shipDialog = document.querySelector("#ship-dialog");
const shipForm = document.querySelector("#ship-form");
const shipNotice = document.querySelector("#ship-notice");

function normalizeTurretItem(raw) {
  const mount = Object.hasOwn(SHIP_TURRET_MOUNTS, raw?.mount) ? raw.mount : "single";
  const slots = SHIP_TURRET_MOUNTS[mount].slots;
  const largeWeapon = mount === "triple" && raw?.largeWeapon && Object.hasOwn(SHIP_LARGE_WEAPONS, raw.largeWeapon)
    ? raw.largeWeapon
    : "";
  const incomingWeapons = Array.isArray(raw?.weapons) ? raw.weapons : [];
  const weapons = Array.from({ length: slots }, (_, index) => {
    const key = incomingWeapons[index];
    return Object.hasOwn(SHIP_TURRET_WEAPONS, key) ? key : "none";
  });
  return {
    mount,
    popup: Boolean(raw?.popup),
    fixed: Boolean(raw?.fixed),
    automated: Boolean(raw?.automated),
    largeWeapon,
    weapons
  };
}

function normalizeShipDesign(raw = {}) {
  const components = {
    ...DEFAULT_SHIP_COMPONENTS,
    ...(raw.components && typeof raw.components === "object" ? raw.components : {})
  };
  const shields = {
    ...DEFAULT_SHIP_SHIELDS,
    ...(raw.shields && typeof raw.shields === "object" ? raw.shields : {})
  };
  return {
    name: typeof raw.name === "string" ? raw.name : "",
    techLevel: Number.isInteger(raw.techLevel) ? raw.techLevel : Number(raw.techLevel ?? 12),
    tonnage: Number.isFinite(raw.tonnage) ? raw.tonnage : Number(raw.tonnage ?? 200),
    configuration: ["standard", "streamlined", "distributed"].includes(raw.configuration) ? raw.configuration : "standard",
    armor: ["none", "light", "heavy"].includes(raw.armor) ? raw.armor : "none",
    armorMaterial: Object.hasOwn(SHIP_ARMOR, raw.armorMaterial) ? raw.armorMaterial : "titanium",
    maneuver: Number.isInteger(raw.maneuver) ? raw.maneuver : Number(raw.maneuver ?? 0),
    jump: Number.isInteger(raw.jump) ? raw.jump : Number(raw.jump ?? 0),
    powerPlant: Number.isInteger(raw.powerPlant) ? raw.powerPlant : Number(raw.powerPlant ?? 1),
    electronics: Number.isInteger(raw.electronics) ? raw.electronics : Number(raw.electronics ?? 0),
    advancedElectronics: Boolean(raw.advancedElectronics),
    controls: Object.hasOwn(SHIP_CONTROL_OPTIONS, raw.controls) ? raw.controls : "cockpit1",
    crew: Number.isInteger(raw.crew) ? raw.crew : Number(raw.crew ?? 1),
    staterooms: Number.isInteger(raw.staterooms) ? raw.staterooms : Number(raw.staterooms ?? 0),
    lowBerths: Number.isInteger(raw.lowBerths) ? raw.lowBerths : Number(raw.lowBerths ?? 0),
    emergencyCryotubes: Number.isInteger(raw.emergencyCryotubes) ? raw.emergencyCryotubes : Number(raw.emergencyCryotubes ?? 0),
    couches: Number.isInteger(raw.couches) ? raw.couches : Number(raw.couches ?? 0),
    turrets: Array.isArray(raw.turrets) ? raw.turrets.map(normalizeTurretItem) : [],
    bays: Array.isArray(raw.bays)
      ? raw.bays.filter((b) => b && Object.hasOwn(SHIP_BAY_WEAPONS, b.weapon)).map((b) => ({ weapon: b.weapon, count: Math.max(1, Number(b.count) || 1) }))
      : [],
    mainGuns: Array.isArray(raw.mainGuns)
      ? raw.mainGuns.filter((g) => g && Object.hasOwn(SHIP_MAIN_GUNS, g.weapon)).map((g) => ({ weapon: g.weapon, count: Math.max(1, Number(g.count) || 1) }))
      : [],
    shields: {
      meson: Math.max(0, Number(shields.meson) || 0),
      damper: Math.max(0, Number(shields.damper) || 0),
      gravitic: Math.max(0, Number(shields.gravitic) || 0),
      force: Math.max(0, Number(shields.force) || 0)
    },
    components: {
      airlocks: Math.max(0, Number(components.airlocks) || 0),
      armoryUnits: Math.max(0, Number(components.armoryUnits) || 0),
      breachingTubes: Math.max(0, Number(components.breachingTubes) || 0),
      fuelProcessors: Math.max(0, Number(components.fuelProcessors) || 0),
      fuelScoops: Boolean(components.fuelScoops),
      medlabs: Math.max(0, Number(components.medlabs) || 0),
      laboratories: Math.max(0, Number(components.laboratories) || 0),
      escapePods: Math.max(0, Number(components.escapePods) || 0),
      miningEquipment: Math.max(0, Number(components.miningEquipment) || 0),
      probeDronePacks: Math.max(0, Number(components.probeDronePacks) || 0),
      repairDrones: Boolean(components.repairDrones),
      magazineTons: Math.max(0, Number(components.magazineTons) || 0),
      sparePartsTons: Math.max(0, Number(components.sparePartsTons) || 0)
    },
    carriedCraft: Array.isArray(raw.carriedCraft)
      ? raw.carriedCraft.filter((c) => c && typeof c.name === "string").map((c) => ({
          id: typeof c.id === "string" ? c.id : "custom",
          name: c.name,
          tons: Math.max(0, Number(c.tons) || 0),
          cost: Math.max(0, Number(c.cost) || 0),
          qty: Math.max(1, Number(c.qty) || 1),
          isCustom: Boolean(c.isCustom || c.id === "custom")
        }))
      : [],
    extraTonnage: Number.isFinite(raw.extraTonnage) ? raw.extraTonnage : Number(raw.extraTonnage ?? 0),
    extraCost: Number.isFinite(raw.extraCost) ? raw.extraCost : Number(raw.extraCost ?? 0),
    stealth: Boolean(raw.stealth),
    massProduced: Boolean(raw.massProduced),
    notes: typeof raw.notes === "string" ? raw.notes : ""
  };
}

function loadSavedShips() {
  const saved = window.localStorage.getItem(SHIP_STORAGE_KEY);
  if (saved === null) return [];
  const parsed = JSON.parse(saved);
  const isValidDesign = (design) => design
    && typeof design.name === "string"
    && Number.isInteger(design.techLevel)
    && Number.isFinite(design.tonnage)
    && ["standard", "streamlined", "distributed"].includes(design.configuration)
    && ["none", "light", "heavy"].includes(design.armor)
    && Object.hasOwn(SHIP_ARMOR, design.armorMaterial)
    && Number.isInteger(design.maneuver)
    && Number.isInteger(design.jump)
    && Number.isInteger(design.powerPlant)
    && Number.isInteger(design.electronics)
    && typeof design.advancedElectronics === "boolean"
    && Object.hasOwn(SHIP_CONTROL_OPTIONS, design.controls)
    && Number.isInteger(design.crew)
    && Number.isInteger(design.staterooms)
    && Number.isInteger(design.lowBerths)
    && (design.emergencyCryotubes === undefined || Number.isInteger(design.emergencyCryotubes))
    && Number.isInteger(design.couches)
    && (design.turrets === undefined || Array.isArray(design.turrets))
    && (design.bays === undefined || Array.isArray(design.bays))
    && (design.mainGuns === undefined || Array.isArray(design.mainGuns))
    && (design.shields === undefined || (design.shields && typeof design.shields === "object"))
    && (design.components === undefined || (design.components && typeof design.components === "object"))
    && (design.carriedCraft === undefined || Array.isArray(design.carriedCraft))
    && Number.isFinite(design.extraTonnage)
    && Number.isFinite(design.extraCost)
    && typeof design.stealth === "boolean"
    && typeof design.massProduced === "boolean"
    && typeof design.notes === "string";
  const valid = Array.isArray(parsed) && parsed.every((ship) => ship
    && typeof ship.id === "string"
    && typeof ship.name === "string"
    && isValidDesign(ship.design)
    && (ship.characterId === null || typeof ship.characterId === "string")
    && typeof ship.updatedAt === "string");
  if (!valid) throw new Error("Saved ship data has an unexpected format. It was left unchanged.");
  return parsed;
}

try {
  savedShips = loadSavedShips();
} catch (error) {
  shipStorageError = error;
}

function shipFormValue(id) {
  const el = document.querySelector(`#${id}`);
  return el ? el.value : "";
}

function shipFormInt(id) {
  return Number(shipFormValue(id) || 0);
}

function readShipDesign() {
  return normalizeShipDesign({
    name: shipFormValue("ship-name").trim(),
    techLevel: Number(shipFormValue("ship-tech-level")),
    tonnage: Number(shipFormValue("ship-tonnage")),
    configuration: shipFormValue("ship-configuration"),
    armor: shipFormValue("ship-armor"),
    armorMaterial: shipFormValue("ship-armor-material"),
    maneuver: Number(shipFormValue("ship-maneuver")),
    jump: Number(shipFormValue("ship-jump")),
    powerPlant: Number(shipFormValue("ship-power-plant")),
    electronics: Number(shipFormValue("ship-electronics")),
    advancedElectronics: Boolean(document.querySelector("#ship-electronics-advanced")?.checked),
    controls: shipFormValue("ship-controls"),
    crew: Number(shipFormValue("ship-crew")),
    staterooms: Number(shipFormValue("ship-staterooms")),
    lowBerths: Number(shipFormValue("ship-low-berths")),
    emergencyCryotubes: shipFormInt("ship-emergency-cryotubes"),
    couches: Number(shipFormValue("ship-couches")),
    turrets: editorTurrets.map((t) => normalizeTurretItem(t)),
    bays: editorBays.map((b) => ({ ...b })),
    mainGuns: editorMainGuns.map((g) => ({ ...g })),
    shields: {
      meson: shipFormInt("ship-shield-meson"),
      damper: shipFormInt("ship-shield-damper"),
      gravitic: shipFormInt("ship-shield-gravitic"),
      force: shipFormInt("ship-shield-force")
    },
    components: {
      escapePods: shipFormInt("ship-comp-escape-pods"),
      fuelProcessors: shipFormInt("ship-comp-fuel-processors"),
      magazineTons: shipFormInt("ship-comp-magazine"),
      armoryUnits: shipFormInt("ship-comp-armory"),
      airlocks: shipFormInt("ship-comp-airlocks"),
      breachingTubes: shipFormInt("ship-comp-breaching"),
      medlabs: shipFormInt("ship-comp-medlabs"),
      laboratories: shipFormInt("ship-comp-laboratories"),
      miningEquipment: shipFormInt("ship-comp-mining"),
      probeDronePacks: shipFormInt("ship-comp-probes"),
      sparePartsTons: Number(shipFormValue("ship-comp-spares") || 0),
      fuelScoops: Boolean(document.querySelector("#ship-comp-fuel-scoops")?.checked),
      repairDrones: Boolean(document.querySelector("#ship-comp-repair-drones")?.checked)
    },
    carriedCraft: editorCarriedCraft.map((c) => ({ ...c })),
    extraTonnage: Number(shipFormValue("ship-extra-tonnage") || 0),
    extraCost: Number(shipFormValue("ship-extra-cost") || 0),
    stealth: Boolean(document.querySelector("#ship-stealth")?.checked),
    massProduced: Boolean(document.querySelector("#ship-mass-produced")?.checked),
    notes: shipFormValue("ship-notes").trim()
  });
}

function summarizeArmament(design) {
  const parts = [];
  if (design.turrets.length) {
    const counts = { single: 0, double: 0, triple: 0 };
    const weapons = new Map();
    design.turrets.forEach((t) => {
      counts[t.mount] = (counts[t.mount] || 0) + 1;
      if (t.largeWeapon && SHIP_LARGE_WEAPONS[t.largeWeapon]) {
        const lbl = SHIP_LARGE_WEAPONS[t.largeWeapon].label;
        weapons.set(lbl, (weapons.get(lbl) || 0) + 1);
      } else {
        t.weapons.forEach((w) => {
          if (w && w !== "none" && SHIP_TURRET_WEAPONS[w]) {
            const lbl = SHIP_TURRET_WEAPONS[w].label;
            weapons.set(lbl, (weapons.get(lbl) || 0) + 1);
          }
        });
      }
    });
    const mountSummary = Object.entries(counts)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${n}x ${k[0].toUpperCase()}${k.slice(1)} Turret`)
      .join(", ");
    const weaponSummary = Array.from(weapons.entries()).map(([k, n]) => `${n}x ${k}`).join(", ");
    parts.push(weaponSummary ? `${mountSummary} (${weaponSummary})` : `${mountSummary} (Unarmed)`);
  }
  design.bays.forEach((b) => {
    const spec = SHIP_BAY_WEAPONS[b.weapon];
    if (spec) parts.push(`${b.count}x ${spec.label}`);
  });
  design.mainGuns.forEach((g) => {
    const spec = SHIP_MAIN_GUNS[g.weapon];
    if (spec) parts.push(`${g.count}x ${spec.label}`);
  });
  return parts.length ? parts.join(" · ") : "Unarmed";
}

function summarizeShields(shields) {
  const parts = [];
  if (shields.meson > 0) parts.push(`${shields.meson}x Meson Shield`);
  if (shields.damper > 0) parts.push(`${shields.damper}x Nuclear Damper`);
  if (shields.gravitic > 0) parts.push(`${shields.gravitic}x Gravitic Field`);
  if (shields.force > 0) parts.push(`${shields.force}x Force Field`);
  return parts.length ? parts.join(" · ") : "None";
}

function calculateShipDesign(rawDesign) {
  const design = normalizeShipDesign(rawDesign);
  const errors = [];
  const warnings = [];
  const { tonnage, techLevel, maneuver, jump, powerPlant, electronics } = design;

  if (!Number.isFinite(tonnage) || tonnage < 10 || tonnage > 10000) errors.push("Hull tonnage must be between 10 and 10,000 tons.");
  if (!Number.isInteger(techLevel) || techLevel < 9 || techLevel > 16) errors.push("Tech level must be between 9 and 16.");
  if (!Number.isInteger(maneuver) || maneuver < 0 || maneuver > 6) errors.push("Maneuver rating must be between 0 and 6.");
  if (!Number.isInteger(jump) || jump < 0 || jump > 6) errors.push("Jump rating must be between 0 and 6.");
  if (!Number.isInteger(powerPlant) || powerPlant < 1 || powerPlant > 6) errors.push("Power plant rating must be between 1 and 6.");
  if (!Number.isInteger(electronics) || electronics < 0 || electronics > 8) errors.push("Electronics model must be Baseline or Model/1 through Model/8.");
  if (tonnage < 100 && jump > 0) errors.push("Small craft under 100 tons cannot mount jump drives.");
  if (jump > 0 && jump < 7 && techLevel < SHIP_JUMP_TECH_LEVEL[jump]) errors.push(`Jump ${jump} requires TL${SHIP_JUMP_TECH_LEVEL[jump]} or higher.`);
  if (maneuver > 0 && techLevel < 9) errors.push("Maneuver drives require TL9 or higher.");
  if (powerPlant < Math.max(maneuver, jump)) errors.push("Power plant rating must equal or exceed the maneuver and jump drive ratings.");
  if (!Number.isFinite(design.crew) || design.crew < 0 || !Number.isInteger(design.crew)) errors.push("Crew must be a non-negative whole number.");
  ["staterooms", "lowBerths", "emergencyCryotubes", "couches"].forEach((key) => {
    const labels = {
      staterooms: "Staterooms",
      lowBerths: "Low berths",
      emergencyCryotubes: "Emergency cryotubes",
      couches: "Acceleration couches"
    };
    if (!Number.isInteger(design[key]) || design[key] < 0) errors.push(`${labels[key]} must be a non-negative whole number.`);
  });
  if (!Number.isFinite(design.extraTonnage) || design.extraTonnage < 0) errors.push("Other fitting tonnage must be zero or more.");
  if (!Number.isFinite(design.extraCost) || design.extraCost < 0) errors.push("Other fitting cost must be zero or more.");
  if (!["standard", "streamlined", "distributed"].includes(design.configuration)) errors.push("Choose a valid hull configuration.");
  if (!["none", "light", "heavy"].includes(design.armor) || !Object.hasOwn(SHIP_ARMOR, design.armorMaterial)) errors.push("Choose a valid armor configuration.");

  const isSmallCraft = tonnage < 100;
  const hullMultiplier = { standard: 1, streamlined: 1.1, distributed: 0.9 }[design.configuration] || 1;
  const hullCost = tonnage * 0.1 * hullMultiplier;
  const hullBaseCost = hullCost;
  const effectiveArmorSteps = (design.armor === "none" ? 0 : design.armor === "light" ? 1 : 2) + (tonnage >= 1000 ? 1 : 0);
  const effectiveArmor = ["None", "Light", "Heavy", "Massive"][effectiveArmorSteps];
  const armorSpec = SHIP_ARMOR[design.armorMaterial];
  let armorTonnage = 0;
  let armorCost = 0;
  if (design.armor !== "none") {
    if (armorSpec.techLevel > techLevel) errors.push(`${armorSpec.name} armor requires TL${armorSpec.techLevel}.`);
    const heavy = design.armor === "heavy" || (design.armor === "light" && tonnage >= 1000);
    armorTonnage = tonnage * (heavy ? armorSpec.heavyTons : armorSpec.lightTons);
    armorCost = hullBaseCost * (heavy ? armorSpec.heavyCost : armorSpec.lightCost);
  }

  const driveClass = tonnage < 100 ? SHIP_DRIVES.small : SHIP_DRIVES.standard;
  const drivePartTonnage = (kind, rating) => {
    if (rating === 0 && kind !== "maneuver") return 0;
    const percentage = driveClass[kind][rating];
    if (!Number.isFinite(percentage)) return 0;
    const modifier = SHIP_TL_MODIFIERS[kind][techLevel];
    if (!Number.isFinite(modifier)) {
      errors.push(`${kind === "powerPlant" ? "Power plant" : kind === "maneuver" ? "Maneuver drive" : "Jump drive"} performance is not available at TL${techLevel}.`);
      return 0;
    }
    return tonnage * percentage / 100 * modifier;
  };
  const maneuverTonnage = drivePartTonnage("maneuver", maneuver);
  const powerPlantTonnage = drivePartTonnage("powerPlant", powerPlant);
  const jumpTonnage = jump ? drivePartTonnage("jump", jump) : 0;
  const driveTonnage = maneuverTonnage + powerPlantTonnage + jumpTonnage;
  const driveCost = driveTonnage * 2.5;

  const fuelTonnage = jump ? tonnage * 0.1 * jump : 0;
  const bridgeTonnage = isSmallCraft ? 0 : Math.max(tonnage * 0.02, jump ? 10 : 5);
  const bridgeCost = isSmallCraft ? 0 : tonnage * 0.005;
  const controls = SHIP_CONTROL_OPTIONS[design.controls] || SHIP_CONTROL_OPTIONS.cockpit1;
  const controlsTonnage = isSmallCraft ? controls.tons : 0;
  const controlsCost = isSmallCraft ? tonnage / 20 * 0.1 : 0;
  const electronicsSpec = SHIP_ELECTRONICS[electronics] || SHIP_ELECTRONICS[0];
  const electronicsTonnage = electronicsSpec.tons;
  const electronicsCost = electronicsSpec.cost * (design.advancedElectronics ? 1.5 : 1);
  const maxJump = Math.min(6, electronicsSpec.maxJump + (design.advancedElectronics && electronicsSpec.maxJump ? 1 : 0));
  if (!isSmallCraft && jump > 0 && electronicsSpec.maxJump === 0) errors.push("Starships need at least Model/1 electronics for jump calculations.");
  if (jump > maxJump) errors.push(`${electronicsSpec.maxJump ? `Model/${design.electronics}${design.advancedElectronics ? " advanced" : ""}` : "Baseline"} electronics support a maximum Jump ${maxJump}.`);
  if (electronicsSpec.techLevel > techLevel) errors.push(`Model/${design.electronics} electronics require TL${electronicsSpec.techLevel}.`);

  const stateroomTonnage = design.staterooms * 4;
  const stateroomCost = design.staterooms * 0.5;
  const lowBerthTonnage = design.lowBerths * 0.5;
  const lowBerthCost = design.lowBerths * 0.05;
  const emergencyCryoTonnage = design.emergencyCryotubes * 1;
  const emergencyCryoCost = design.emergencyCryotubes * 0.1;
  const couchTonnage = design.couches * 0.5;
  const couchCost = design.couches * 0.025;

  // Armament: Turrets, Bays, Main Guns
  const hardpoints = Math.max(1, Math.floor(tonnage / 100));
  const maxAutomatedTurrets = electronics >= 2 ? 1 + Math.max(0, electronicsSpec.sensorDm) : 0;
  let turretTonnage = 0;
  let turretCost = 0;
  let turretHardpoints = 0;
  let automatedTurretsCount = 0;

  design.turrets.forEach((turret, idx) => {
    const mountSpec = SHIP_TURRET_MOUNTS[turret.mount];
    if (!mountSpec) return;
    if (mountSpec.techLevel > techLevel) errors.push(`Turret #${idx + 1} (${mountSpec.label}) requires TL${mountSpec.techLevel}.`);
    if (turret.popup && techLevel < 10) errors.push(`Turret #${idx + 1}: Pop-Up turret requires TL10.`);
    const tons = mountSpec.tons * (turret.popup ? 2 : 1);
    const mountCost = mountSpec.cost * (turret.popup ? 2 : 1) * (turret.fixed ? 0.5 : 1);
    let weaponsCost = 0;
    if (turret.largeWeapon) {
      if (turret.mount !== "triple") {
        errors.push(`Turret #${idx + 1}: Large weapons require a Triple Turret.`);
      } else {
        const lwSpec = SHIP_LARGE_WEAPONS[turret.largeWeapon];
        if (lwSpec) {
          if (lwSpec.techLevel > techLevel) errors.push(`Turret #${idx + 1} (${lwSpec.label}) requires TL${lwSpec.techLevel}.`);
          weaponsCost += lwSpec.cost;
        }
      }
    } else {
      turret.weapons.forEach((weaponKey) => {
        const wSpec = SHIP_TURRET_WEAPONS[weaponKey];
        if (wSpec && weaponKey !== "none") {
          if (wSpec.techLevel > techLevel) errors.push(`Turret #${idx + 1} (${wSpec.label}) requires TL${wSpec.techLevel}.`);
          weaponsCost += wSpec.cost;
        }
      });
    }
    if (turret.automated) automatedTurretsCount += 1;
    turretTonnage += tons;
    turretCost += mountCost + weaponsCost;
    turretHardpoints += mountSpec.hardpoints;
  });

  if (automatedTurretsCount > maxAutomatedTurrets) {
    errors.push(`Electronics support at most ${maxAutomatedTurrets} automated turret(s), but ${automatedTurretsCount} are marked automated.`);
  }

  let bayTonnage = 0;
  let bayCost = 0;
  let bayHardpoints = 0;
  let bayCount = 0;
  design.bays.forEach((bay) => {
    const spec = SHIP_BAY_WEAPONS[bay.weapon];
    if (!spec) return;
    const qty = Math.max(1, Number(bay.count) || 1);
    if (spec.techLevel > techLevel) errors.push(`${spec.label} requires TL${spec.techLevel}.`);
    bayTonnage += spec.tons * qty;
    bayCost += spec.cost * qty;
    bayHardpoints += spec.hardpoints * qty;
    bayCount += qty;
  });

  let mainGunTonnage = 0;
  let mainGunCost = 0;
  let mainGunHardpoints = 0;
  let mainGunCount = 0;
  design.mainGuns.forEach((gun) => {
    const spec = SHIP_MAIN_GUNS[gun.weapon];
    if (!spec) return;
    const qty = Math.max(1, Number(gun.count) || 1);
    if (spec.techLevel > techLevel) errors.push(`${spec.label} requires TL${spec.techLevel}.`);
    mainGunTonnage += spec.tons * qty;
    mainGunCost += spec.cost * qty;
    mainGunHardpoints += spec.hardpoints * qty;
    mainGunCount += qty;
  });

  const hardpointsUsed = turretHardpoints + bayHardpoints + mainGunHardpoints;
  if (hardpointsUsed > hardpoints) {
    errors.push(`Mounted weapons require ${hardpointsUsed} hardpoints, exceeding the ${hardpoints} hardpoints on a ${tonnage}-ton hull.`);
  }
  if (isSmallCraft && (bayCount > 0 || mainGunCount > 0)) {
    errors.push("Small craft under 100 tons cannot mount weapon bays or main guns.");
  }

  // Shields
  let shieldTonnage = 0;
  let shieldCost = 0;
  let shieldCount = 0;
  Object.entries(design.shields).forEach(([key, countRaw]) => {
    const qty = Math.max(0, Number(countRaw) || 0);
    if (!qty) return;
    const spec = SHIP_SHIELDS[key];
    if (!spec) return;
    if (spec.techLevel > techLevel) errors.push(`${spec.label} requires TL${spec.techLevel}.`);
    shieldTonnage += spec.tons * qty;
    shieldCost += spec.cost * qty;
    shieldCount += qty;
  });
  if (design.shields.gravitic > 0 && techLevel === 13) {
    warnings.push("Gravitic Field at TL13 imposes DM-1 on outgoing weapon attacks (penalty disappears at TL14+).");
  }

  // Additional components
  const c = design.components;
  if (design.configuration === "distributed" && c.fuelScoops) {
    errors.push("Distributed hulls cannot mount fuel scoops or skim gas giants.");
  }
  const hasFuelScoops = design.configuration === "streamlined" || (design.configuration === "standard" && c.fuelScoops);
  const fuelScoopsCost = design.configuration === "standard" && c.fuelScoops ? 1 : 0;
  const fuelProcessorTonnage = c.fuelProcessors * 1;
  const fuelProcessorCost = c.fuelProcessors * 0.1;
  const fuelProcessorTonsPerDay = c.fuelProcessors * 5;
  const escapePodTonnage = c.escapePods * 0.5;
  const escapePodCost = c.escapePods * 0.1;
  const armoryTonnage = c.armoryUnits * 2;
  const armoryCost = c.armoryUnits * 0.5;
  const airlockTonnage = c.airlocks * 1;
  const airlockCost = c.airlocks * 0.2;
  const breachingTonnage = c.breachingTubes * 3;
  const breachingCost = c.breachingTubes * 3;
  const medlabTonnage = c.medlabs * 8;
  const medlabCost = c.medlabs * 2;
  const laboratoryTonnage = c.laboratories * 4;
  const laboratoryCost = c.laboratories * 4;
  const miningTonnage = c.miningEquipment * 10;
  const miningCost = c.miningEquipment * 2;
  const probeTonnage = c.probeDronePacks * 1;
  const probeCost = c.probeDronePacks * 0.2;
  const repairDroneTonnage = c.repairDrones ? tonnage * 0.01 : 0;
  const repairDroneCost = repairDroneTonnage * 0.5;
  const magazineTonnage = c.magazineTons * 1;
  const sparePartsTonnage = c.sparePartsTons * 1;
  const sparePartsCost = c.sparePartsTons * 0.1;

  const additionalComponentsTonnage = fuelProcessorTonnage + escapePodTonnage + armoryTonnage
    + airlockTonnage + breachingTonnage + medlabTonnage + laboratoryTonnage + miningTonnage
    + probeTonnage + repairDroneTonnage + magazineTonnage + sparePartsTonnage;
  const additionalComponentsCost = fuelScoopsCost + fuelProcessorCost + escapePodCost + armoryCost
    + airlockCost + breachingCost + medlabCost + laboratoryCost + miningCost + probeCost
    + repairDroneCost + sparePartsCost;

  // Carried craft
  let carriedCraftTonnage = 0;
  let carriedCraftCost = 0;
  let carriedSubcraftCount = 0;
  design.carriedCraft.forEach((item) => {
    const qty = Math.max(1, Number(item.qty) || 1);
    carriedCraftTonnage += (Number(item.tons) || 0) * qty;
    carriedCraftCost += (Number(item.cost) || 0) * qty;
    if ((Number(item.tons) || 0) >= 10 && /fighter|gig|launch|boat|pinnace|cutter|dropship|shuttle/i.test(item.name)) {
      carriedSubcraftCount += qty;
    }
  });

  const armamentTonnage = turretTonnage + bayTonnage + mainGunTonnage + shieldTonnage;
  const armamentCost = turretCost + bayCost + mainGunCost + shieldCost;
  const stealthCost = design.stealth ? tonnage * 0.1 : 0;

  const componentTonnage = armorTonnage + driveTonnage + fuelTonnage + bridgeTonnage
    + controlsTonnage + electronicsTonnage + stateroomTonnage + lowBerthTonnage
    + emergencyCryoTonnage + couchTonnage + armamentTonnage + additionalComponentsTonnage
    + carriedCraftTonnage + design.extraTonnage;
  const usedTonnage = componentTonnage;
  const cargoTonnage = tonnage - usedTonnage;
  if (cargoTonnage < -0.0001) errors.push(`Components use ${usedTonnage.toFixed(1)} tons, exceeding the ${tonnage}-ton hull.`);

  const constructionWeeks = tonnage < 100 ? 26
    : tonnage <= 500 ? 52
      : tonnage <= 1000 ? 78
        : tonnage <= 2000 ? 120
          : tonnage <= 3000 ? 150
            : tonnage <= 4000 ? 180
              : tonnage <= 5000 ? 210 : 300;
  const beforeDiscount = hullCost + armorCost + driveCost + bridgeCost + controlsCost
    + electronicsCost + stateroomCost + lowBerthCost + emergencyCryoCost + couchCost
    + armamentCost + additionalComponentsCost + carriedCraftCost + stealthCost + design.extraCost;
  const totalCost = beforeDiscount * (design.massProduced ? 0.9 : 1);

  // Crew & Berths breakdown per Cepheus Deluxe Ship Crew section
  const manualTurrets = design.turrets.filter((t) => !t.automated).length;
  const engineersRequired = (isSmallCraft || driveTonnage < 35) ? 0 : Math.ceil(driveTonnage / 35);
  const gunnersRequired = (isSmallCraft ? Math.max(0, manualTurrets - 1) : manualTurrets)
    + bayCount * 2
    + mainGunCount * 10
    + shieldCount;
  const medicsRequired = (!isSmallCraft && (tonnage >= 200 || design.crew >= 10))
    ? Math.max(1, Math.ceil((design.crew + design.staterooms) / 50)) + c.medlabs
    : c.medlabs;
  const recommendedCrew = {
    pilots: 1,
    sensorOps: isSmallCraft ? 0 : 1,
    engineers: engineersRequired,
    gunners: gunnersRequired,
    medics: medicsRequired,
    marinesCapacity: c.armoryUnits * 10,
    flightCrewRecommended: carriedSubcraftCount * 2,
    totalMinimum: 1 + (isSmallCraft ? 0 : 1) + engineersRequired + gunnersRequired + medicsRequired
  };

  return {
    errors,
    warnings,
    isSmallCraft,
    shipType: isSmallCraft ? "Small craft" : jump ? "Starship" : "System ship",
    effectiveArmor,
    hullCost,
    armorTonnage,
    armorCost,
    maneuverTonnage,
    jumpTonnage,
    powerPlantTonnage,
    driveTonnage,
    driveCost,
    fuelTonnage,
    bridgeTonnage,
    bridgeCost,
    controlsTonnage,
    controlsCost,
    electronicsTonnage,
    electronicsCost,
    electronicsCostBonus: design.advancedElectronics ? electronicsCost - electronicsSpec.cost : 0,
    maxJump,
    sensorDm: electronicsSpec.sensorDm,
    stateroomTonnage,
    stateroomCost,
    lowBerthTonnage,
    lowBerthCost,
    emergencyCryoTonnage,
    emergencyCryoCost,
    couchTonnage,
    couchCost,
    turretTonnage,
    turretCost,
    bayTonnage,
    bayCost,
    mainGunTonnage,
    mainGunCost,
    shieldTonnage,
    shieldCost,
    armamentTonnage,
    armamentCost,
    additionalComponentsTonnage,
    additionalComponentsCost,
    fuelProcessorTonsPerDay,
    hasFuelScoops,
    fuelScoopsCost,
    repairDroneTonnage,
    repairDroneCost,
    carriedCraftTonnage,
    carriedCraftCost,
    extraTonnage: design.extraTonnage,
    extraCost: design.extraCost,
    stealthCost,
    usedTonnage,
    cargoTonnage: Math.max(0, cargoTonnage),
    hardpoints,
    hardpointsUsed,
    automatedTurretsCount,
    maxAutomatedTurrets,
    recommendedCrew,
    armamentSummary: summarizeArmament(design),
    shieldsSummary: summarizeShields(design.shields),
    constructionWeeks,
    beforeDiscount,
    totalCost
  };
}

function shipNumber(value, digits = 1) {
  return Number(value.toFixed(digits)).toLocaleString(undefined, { maximumFractionDigits: digits });
}

function renderTurretList() {
  const container = document.querySelector("#ship-turrets-list");
  if (!container) return;
  if (!editorTurrets.length) {
    container.innerHTML = `<p class="ship-empty-inline">No turrets or fixed mounts fitted yet.</p>`;
    return;
  }
  const weaponOptions = (selectedKey) => Object.values(SHIP_TURRET_WEAPONS).map((w) =>
    `<option value="${escapeShipHtml(w.id)}" ${w.id === selectedKey ? "selected" : ""}>${escapeShipHtml(w.label)}${w.cost ? ` (TL${w.techLevel}, MCr ${w.cost})` : ""}</option>`
  ).join("");
  const largeOptions = (selectedKey) => `<option value="" ${!selectedKey ? "selected" : ""}>Standard weapon slots (3)</option>`
    + Object.values(SHIP_LARGE_WEAPONS).map((w) =>
      `<option value="${escapeShipHtml(w.id)}" ${w.id === selectedKey ? "selected" : ""}>Large: ${escapeShipHtml(w.label)} (TL${w.techLevel}, MCr ${w.cost})</option>`
    ).join("");

  container.innerHTML = editorTurrets.map((t, index) => {
    const mountSpec = SHIP_TURRET_MOUNTS[t.mount];
    const tons = mountSpec.tons * (t.popup ? 2 : 1);
    const baseMountCost = mountSpec.cost * (t.popup ? 2 : 1) * (t.fixed ? 0.5 : 1);
    return `<div class="ship-turret-card" data-turret-index="${index}">
      <div class="ship-turret-top">
        <div class="ship-inline-add">
          <select data-turret-field="mount" aria-label="Turret #${index + 1} mount">
            ${Object.values(SHIP_TURRET_MOUNTS).map((m) => `<option value="${escapeShipHtml(m.id)}" ${m.id === t.mount ? "selected" : ""}>#${index + 1}: ${escapeShipHtml(m.label)}</option>`).join("")}
          </select>
          <span class="item-reference">${tons}t · Mount MCr ${shipNumber(baseMountCost, 2)}</span>
        </div>
        <div class="ship-turret-flags">
          <label title="Concealed until deployed (TL10, 2x tonnage &amp; cost)"><input type="checkbox" data-turret-flag="popup" ${t.popup ? "checked" : ""}><span>Pop-Up</span></label>
          <label title="Fixed arc (0.5x turret cost)"><input type="checkbox" data-turret-flag="fixed" ${t.fixed ? "checked" : ""}><span>Fixed</span></label>
          <label title="Automated by Model/2+ computer (no gunner needed)"><input type="checkbox" data-turret-flag="automated" ${t.automated ? "checked" : ""}><span>Automated</span></label>
          <button class="text-button" type="button" data-remove-turret="${index}">Remove</button>
        </div>
      </div>
      ${t.mount === "triple" ? `<div class="ship-turret-weapons">
        <select data-turret-field="largeWeapon" aria-label="Large weapon override">${largeOptions(t.largeWeapon)}</select>
      </div>` : ""}
      ${!t.largeWeapon ? `<div class="ship-turret-weapons">
        ${t.weapons.map((w, slotIdx) => `<select data-turret-slot="${slotIdx}" aria-label="Turret #${index + 1} slot ${slotIdx + 1}">${weaponOptions(w)}</select>`).join("")}
      </div>` : ""}
    </div>`;
  }).join("");
}

function renderBayList() {
  const container = document.querySelector("#ship-bays-list");
  if (!container) return;
  if (!editorBays.length) {
    container.innerHTML = "";
    return;
  }
  const bayOptions = (selected) => Object.values(SHIP_BAY_WEAPONS)
    .map((w) => `<option value="${escapeShipHtml(w.id)}" ${w.id === selected ? "selected" : ""}>${escapeShipHtml(w.label)} (TL${w.techLevel}, MCr ${w.cost})</option>`)
    .join("");
  container.innerHTML = editorBays.map((b, idx) => {
    const spec = SHIP_BAY_WEAPONS[b.weapon];
    if (!spec) return "";
    return `<div class="ship-fitting-row" data-bay-index="${idx}">
      <div class="inventory-item-name">
        <select data-bay-weapon="${idx}" aria-label="Weapon bay #${idx + 1} type">${bayOptions(b.weapon)}</select>
        <small>TL${spec.techLevel} · ${spec.tons * b.count}t · ${spec.hardpoints * b.count} HP · MCr ${shipNumber(spec.cost * b.count, 2)}</small>
      </div>
      <input type="number" min="1" max="50" value="${b.count}" data-bay-qty="${idx}" aria-label="Bay quantity">
      <button class="text-button" type="button" data-remove-bay="${idx}">Remove</button>
    </div>`;
  }).join("");
}

function renderMainGunList() {
  const container = document.querySelector("#ship-main-guns-list");
  if (!container) return;
  if (!editorMainGuns.length) {
    container.innerHTML = "";
    return;
  }
  const mainOptions = (selected) => Object.values(SHIP_MAIN_GUNS)
    .map((w) => `<option value="${escapeShipHtml(w.id)}" ${w.id === selected ? "selected" : ""}>${escapeShipHtml(w.label)} (TL${w.techLevel}, MCr ${w.cost})</option>`)
    .join("");
  container.innerHTML = editorMainGuns.map((g, idx) => {
    const spec = SHIP_MAIN_GUNS[g.weapon];
    if (!spec) return "";
    return `<div class="ship-fitting-row" data-main-gun-index="${idx}">
      <div class="inventory-item-name">
        <select data-main-gun-weapon="${idx}" aria-label="Main gun #${idx + 1} type">${mainOptions(g.weapon)}</select>
        <small>TL${spec.techLevel} · ${shipNumber(spec.tons * g.count, 0)}t · ${spec.hardpoints * g.count} HP · MCr ${shipNumber(spec.cost * g.count, 2)}</small>
      </div>
      <input type="number" min="1" max="20" value="${g.count}" data-main-gun-qty="${idx}" aria-label="Main gun quantity">
      <button class="text-button" type="button" data-remove-main-gun="${idx}">Remove</button>
    </div>`;
  }).join("");
}

function buildCraftSelectOptions(selectedId, isCustom, hullTonnage) {
  const groups = new Map();
  SHIP_CARRIED_CRAFT.forEach((c) => {
    if (!groups.has(c.category)) groups.set(c.category, []);
    groups.get(c.category).push(c);
  });
  const groupedHtml = Array.from(groups.entries()).map(([cat, items]) =>
    `<optgroup label="${escapeShipHtml(cat)}">${items.map((item) => {
      const tooBig = hullTonnage > 0 && item.tons >= hullTonnage && (!selectedId || item.id !== selectedId);
      return `<option value="${escapeShipHtml(item.id)}" ${!isCustom && item.id === selectedId ? "selected" : ""} ${tooBig ? "disabled" : ""}>${escapeShipHtml(item.name)} (${item.tons}t, MCr ${item.cost})${tooBig ? " — exceeds hull" : ""}</option>`;
    }).join("")}</optgroup>`
  ).join("");
  return `${groupedHtml}<optgroup label="Custom"><option value="custom" ${isCustom ? "selected" : ""}>Custom vehicle / small craft…</option></optgroup>`;
}

function renderCarriedCraftList() {
  const container = document.querySelector("#ship-carried-craft-list");
  if (!container) return;
  if (!editorCarriedCraft.length) {
    container.innerHTML = `<p class="ship-empty-inline">No carried vehicles or small craft fitted.</p>`;
    return;
  }
  const hullTonnage = Number(shipFormValue("ship-tonnage") || 200);
  container.innerHTML = editorCarriedCraft.map((item, idx) => `<div class="ship-fitting-row" data-craft-index="${idx}">
    <div class="inventory-item-name">
      <select data-craft-select="${idx}" aria-label="Carried vehicle or small craft #${idx + 1}">
        ${buildCraftSelectOptions(item.id, item.isCustom, hullTonnage)}
      </select>
      <small>${shipNumber(item.tons * item.qty)}t total · MCr ${shipNumber(item.cost * item.qty, 3)} total</small>
      ${item.isCustom ? `<div class="ship-fitting-custom-inputs">
        <input type="text" maxlength="60" value="${escapeShipHtml(item.name)}" data-craft-custom="name" placeholder="Craft name" aria-label="Custom craft name">
        <input type="number" min="0" max="5000" step="0.1" value="${item.tons}" data-craft-custom="tons" placeholder="Tons" aria-label="Custom craft tonnage">
        <input type="number" min="0" max="10000" step="0.01" value="${item.cost}" data-craft-custom="cost" placeholder="MCr" aria-label="Custom craft cost">
      </div>` : ""}
    </div>
    <input type="number" min="1" max="200" value="${item.qty}" data-craft-qty="${idx}" aria-label="Carried craft quantity">
    <button class="text-button" type="button" data-remove-craft="${idx}">Remove</button>
  </div>`).join("");
}

function updateArmamentAndCraftAvailability(design, result) {
  const freeHardpoints = Math.max(0, result.hardpoints - result.hardpointsUsed);

  const addTurretBtn = document.querySelector("#ship-add-turret-btn");
  const turretAvail = document.querySelector("#ship-turret-availability");
  const canAddTurret = freeHardpoints >= 1;
  if (addTurretBtn) {
    addTurretBtn.disabled = !canAddTurret;
    addTurretBtn.title = canAddTurret
      ? "Mount a turret or fixed weapon on an available hardpoint"
      : "All hardpoints on this hull are in use";
  }
  if (turretAvail) {
    turretAvail.textContent = canAddTurret
      ? `${freeHardpoints} of ${result.hardpoints} hardpoint${result.hardpoints === 1 ? "" : "s"} available`
      : `All ${result.hardpoints} hardpoint${result.hardpoints === 1 ? "" : "s"} assigned`;
  }

  const addBayBtn = document.querySelector("#ship-add-bay-btn");
  const bayAvail = document.querySelector("#ship-bay-availability");
  const hullSupportsBays = !result.isSmallCraft && result.hardpoints >= 5;
  const canAddBay = hullSupportsBays && freeHardpoints >= 5;
  if (addBayBtn) {
    addBayBtn.hidden = !hullSupportsBays && editorBays.length === 0;
    addBayBtn.disabled = !canAddBay;
  }
  if (bayAvail) {
    if (result.isSmallCraft) bayAvail.textContent = "Small craft (<100t) cannot mount weapon bays";
    else if (result.hardpoints < 5) bayAvail.textContent = `Requires 500t+ hull (5 HP; ship has ${result.hardpoints})`;
    else if (freeHardpoints < 5) bayAvail.textContent = `Needs 5 free hardpoints (${freeHardpoints} free)`;
    else {
      const baySlots = Math.floor(freeHardpoints / 5);
      bayAvail.textContent = `${baySlots} bay slot${baySlots === 1 ? "" : "s"} available (${freeHardpoints} HP free)`;
    }
  }

  const addMainBtn = document.querySelector("#ship-add-main-gun-btn");
  const mainAvail = document.querySelector("#ship-main-gun-availability");
  const hullSupportsMainGuns = !result.isSmallCraft && design.tonnage > 1000 && result.hardpoints >= 10;
  const canAddMainGun = hullSupportsMainGuns && freeHardpoints >= 10;
  if (addMainBtn) {
    addMainBtn.hidden = !hullSupportsMainGuns && editorMainGuns.length === 0;
    addMainBtn.disabled = !canAddMainGun;
  }
  if (mainAvail) {
    if (design.tonnage <= 1000 || result.hardpoints < 10) {
      mainAvail.textContent = `Requires >1,000t hull & 10 hardpoints (ship has ${result.hardpoints})`;
    } else if (freeHardpoints < 10) {
      mainAvail.textContent = `Needs 10 free hardpoints (${freeHardpoints} free)`;
    } else {
      const mainSlots = Math.floor(freeHardpoints / 10);
      mainAvail.textContent = `${mainSlots} main gun slot${mainSlots === 1 ? "" : "s"} available (${freeHardpoints} HP free)`;
    }
  }

  const addCraftBtn = document.querySelector("#ship-add-craft-btn");
  const craftAvail = document.querySelector("#ship-craft-availability");
  if (addCraftBtn) addCraftBtn.disabled = design.tonnage < 10;
  if (craftAvail) craftAvail.textContent = `${shipNumber(result.cargoTonnage)}t hull space remaining`;
}

function renderShipCalculation() {
  const design = readShipDesign();
  const result = calculateShipDesign(design);
  const electronicsLabel = design.electronics === 0 ? "Baseline" : `Model/${design.electronics}${design.advancedElectronics ? " advanced" : ""}`;
  const error = document.querySelector("#ship-form-error");
  const output = document.querySelector("#ship-calculation");
  const messages = [...result.errors, ...result.warnings];
  error.textContent = messages.join(" ");
  error.hidden = messages.length === 0;

  const hpBadge = document.querySelector("#ship-hardpoint-status");
  if (hpBadge) {
    hpBadge.textContent = `Hardpoints: ${result.hardpointsUsed} / ${result.hardpoints} · Auto turrets: ${result.automatedTurretsCount} / ${result.maxAutomatedTurrets}`;
    hpBadge.classList.toggle("is-over", result.hardpointsUsed > result.hardpoints || result.automatedTurretsCount > result.maxAutomatedTurrets);
  }
  updateArmamentAndCraftAvailability(design, result);
  const compBadge = document.querySelector("#ship-components-badge");
  if (compBadge) {
    const fittedTons = result.additionalComponentsTonnage + result.carriedCraftTonnage;
    compBadge.textContent = `${shipNumber(fittedTons)} tons fitted`;
  }

  const breakdown = [
    ["Hull", design.tonnage, result.hullCost],
    ["Armor", result.armorTonnage, result.armorCost],
    ["Drives and power plant", result.driveTonnage, result.driveCost],
    ["Jump fuel", result.fuelTonnage, 0],
    ["Bridge", result.bridgeTonnage, result.bridgeCost],
    [result.isSmallCraft ? SHIP_CONTROL_OPTIONS[design.controls].label : "Small-craft controls", result.controlsTonnage, result.controlsCost],
    ["Electronics", result.electronicsTonnage, result.electronicsCost],
    ["Staterooms", result.stateroomTonnage, result.stateroomCost],
    ["Low berths", result.lowBerthTonnage, result.lowBerthCost],
    ...(result.emergencyCryoTonnage > 0 ? [["Emergency cryotubes", result.emergencyCryoTonnage, result.emergencyCryoCost]] : []),
    ...(result.couchTonnage > 0 ? [["Acceleration couches", result.couchTonnage, result.couchCost]] : []),
    ...(result.armamentTonnage > 0 || result.armamentCost > 0 ? [["Weapons & shields", result.armamentTonnage, result.armamentCost]] : []),
    ...(result.additionalComponentsTonnage > 0 || result.additionalComponentsCost > 0 ? [["Additional components & spares", result.additionalComponentsTonnage, result.additionalComponentsCost]] : []),
    ...(result.carriedCraftTonnage > 0 || result.carriedCraftCost > 0 ? [["Carried vehicles & sub-craft", result.carriedCraftTonnage, result.carriedCraftCost]] : []),
    ...(design.extraTonnage > 0 || design.extraCost > 0 ? [["Other fittings", design.extraTonnage, design.extraCost]] : []),
    ...(design.stealth ? [["Stealth", 0, result.stealthCost]] : [])
  ];

  const rc = result.recommendedCrew;
  const crewBreakdownText = `Recommended crew ${rc.totalMinimum}: Pilot ${rc.pilots}${rc.sensorOps ? `, Sensor ${rc.sensorOps}` : ""}${rc.engineers ? `, Eng ${rc.engineers}` : ""}${rc.gunners ? `, Gunner ${rc.gunners}` : ""}${rc.medics ? `, Medic ${rc.medics}` : ""}${rc.flightCrewRecommended ? ` (+${rc.flightCrewRecommended} flight crew)` : ""}${rc.marinesCapacity ? ` · Armory ${rc.marinesCapacity} marines` : ""}`;

  output.innerHTML = `<div class="ship-summary-top">
      <strong>${escapeShipHtml(result.shipType)} · ${shipNumber(design.tonnage, 0)} tons</strong>
      <span>${result.effectiveArmor === "None" ? "Unarmored" : `${escapeShipHtml(result.effectiveArmor)} armor`}${design.jump ? ` · Jump ${design.jump}` : ""}${design.maneuver ? ` · ${design.maneuver} G` : ""}</span>
    </div>
    <div class="ship-summary-stats">
      <span>Cargo <strong>${shipNumber(result.cargoTonnage)} tons</strong></span>
      <span>Jump fuel <strong>${shipNumber(result.fuelTonnage)} tons</strong></span>
      <span>Hardpoints <strong>${result.hardpointsUsed} / ${result.hardpoints}</strong></span>
      <span>Refining <strong>${result.fuelProcessorTonsPerDay ? `${result.fuelProcessorTonsPerDay}t/day` : "None"}${result.hasFuelScoops ? " · Scoops" : ""}</strong></span>
      <span>Electronics <strong>${escapeShipHtml(electronicsLabel)}</strong></span>
      <span>Sensor DM <strong>${result.sensorDm >= 0 ? "+" : ""}${result.sensorDm}</strong></span>
      <span>Construction <strong>${result.constructionWeeks} weeks</strong></span>
      <span>Estimated cost <strong>MCr ${shipNumber(result.totalCost, 2)}</strong></span>
    </div>
    <p class="ship-advanced-effect"><strong>Armament:</strong> ${escapeShipHtml(result.armamentSummary)}${result.shieldsSummary !== "None" ? ` · <strong>Shields:</strong> ${escapeShipHtml(result.shieldsSummary)}` : ""}</p>
    <p class="ship-advanced-effect">${escapeShipHtml(crewBreakdownText)}</p>
    ${design.advancedElectronics
      ? `<p class="ship-advanced-effect">Advanced electronics add MCr ${shipNumber(result.electronicsCostBonus, 2)}${result.maxJump > SHIP_ELECTRONICS[design.electronics].maxJump
        ? ` and increase maximum Jump rating from ${SHIP_ELECTRONICS[design.electronics].maxJump} to ${result.maxJump}`
        : `; maximum Jump rating remains ${result.maxJump} (Jump 6 limit)`}.</p>`
      : ""}
    <details class="ship-cost-details">
      <summary>Component tonnage and cost breakdown</summary>
      <ul>${breakdown.map(([label, tons, cost]) => `<li><span>${escapeShipHtml(label)}</span><span>${shipNumber(tons)} t · MCr ${shipNumber(cost, 2)}</span></li>`).join("")}</ul>
      ${design.massProduced ? `<small>Includes 10% mass-production discount (MCr ${shipNumber(result.beforeDiscount - result.totalCost, 2)}).</small>` : ""}
    </details>`;
  return { design, result };
}

function escapeShipHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

function setShipForm(rawDesign = {}) {
  shipForm.reset();
  document.querySelector("#ship-id").value = "";
  document.querySelector("#ship-dialog-title").textContent = "Design a ship";
  const values = normalizeShipDesign({
    techLevel: 12,
    tonnage: 200,
    configuration: "standard",
    armor: "none",
    armorMaterial: "titanium",
    maneuver: 0,
    jump: 0,
    powerPlant: 1,
    electronics: 0,
    controls: "cockpit1",
    crew: 1,
    ...rawDesign
  });
  editorTurrets = values.turrets.map(normalizeTurretItem);
  editorBays = values.bays.map((b) => ({ ...b }));
  editorMainGuns = values.mainGuns.map((g) => ({ ...g }));
  editorCarriedCraft = values.carriedCraft.map((c) => ({ ...c }));

  document.querySelector("#ship-name").value = values.name;
  document.querySelector("#ship-tech-level").value = values.techLevel;
  document.querySelector("#ship-tonnage").value = values.tonnage;
  document.querySelector("#ship-configuration").value = values.configuration;
  document.querySelector("#ship-armor").value = values.armor;
  document.querySelector("#ship-armor-material").value = values.armorMaterial;
  document.querySelector("#ship-maneuver").value = values.maneuver;
  document.querySelector("#ship-jump").value = values.jump;
  document.querySelector("#ship-power-plant").value = values.powerPlant;
  document.querySelector("#ship-electronics").value = values.electronics;
  document.querySelector("#ship-electronics-advanced").checked = values.advancedElectronics;
  document.querySelector("#ship-controls").value = values.controls;
  document.querySelector("#ship-crew").value = values.crew;
  document.querySelector("#ship-staterooms").value = values.staterooms;
  document.querySelector("#ship-low-berths").value = values.lowBerths;
  document.querySelector("#ship-emergency-cryotubes").value = values.emergencyCryotubes;
  document.querySelector("#ship-couches").value = values.couches;

  document.querySelector("#ship-shield-meson").value = values.shields.meson;
  document.querySelector("#ship-shield-damper").value = values.shields.damper;
  document.querySelector("#ship-shield-gravitic").value = values.shields.gravitic;
  document.querySelector("#ship-shield-force").value = values.shields.force;

  document.querySelector("#ship-comp-escape-pods").value = values.components.escapePods;
  document.querySelector("#ship-comp-fuel-processors").value = values.components.fuelProcessors;
  document.querySelector("#ship-comp-magazine").value = values.components.magazineTons;
  document.querySelector("#ship-comp-armory").value = values.components.armoryUnits;
  document.querySelector("#ship-comp-airlocks").value = values.components.airlocks;
  document.querySelector("#ship-comp-breaching").value = values.components.breachingTubes;
  document.querySelector("#ship-comp-medlabs").value = values.components.medlabs;
  document.querySelector("#ship-comp-laboratories").value = values.components.laboratories;
  document.querySelector("#ship-comp-mining").value = values.components.miningEquipment;
  document.querySelector("#ship-comp-probes").value = values.components.probeDronePacks;
  document.querySelector("#ship-comp-spares").value = values.components.sparePartsTons;
  document.querySelector("#ship-comp-fuel-scoops").checked = values.components.fuelScoops;
  document.querySelector("#ship-comp-repair-drones").checked = values.components.repairDrones;

  document.querySelector("#ship-extra-tonnage").value = values.extraTonnage;
  document.querySelector("#ship-extra-cost").value = values.extraCost;
  document.querySelector("#ship-stealth").checked = values.stealth;
  document.querySelector("#ship-mass-produced").checked = values.massProduced;
  document.querySelector("#ship-notes").value = values.notes;

  renderTurretList();
  renderBayList();
  renderMainGunList();
  renderCarriedCraftList();
  updateShipFormVisibility();
  updateShipSelectHelp();
  renderShipCalculation();
}

function updateShipFormVisibility() {
  const isSmallCraft = Number(shipFormValue("ship-tonnage")) < 100;
  document.querySelectorAll(".ship-small-craft-field").forEach((field) => {
    field.hidden = !isSmallCraft;
  });
}

function updateShipSelectHelp() {
  [
    ["ship-configuration", "ship-configuration-help"],
    ["ship-armor", "ship-armor-help"],
    ["ship-armor-material", "ship-armor-material-help"],
    ["ship-maneuver", "ship-maneuver-help"],
    ["ship-jump", "ship-jump-help"],
    ["ship-power-plant", "ship-power-plant-help"],
    ["ship-electronics", "ship-electronics-help"],
    ["ship-controls", "ship-controls-help"]
  ].forEach(([selectId, helpId]) => {
    const select = document.querySelector(`#${selectId}`);
    const selectedOption = select.selectedOptions[0];
    select.title = selectedOption.title;
    document.querySelector(`#${helpId}`).textContent = selectedOption.title;
  });
  const advancedInput = document.querySelector("#ship-electronics-advanced");
  const advancedHelp = document.querySelector("#ship-advanced-electronics-help");
  const electronics = SHIP_ELECTRONICS[Number(shipFormValue("ship-electronics"))];
  advancedInput.disabled = electronics.maxJump === 0;
  if (advancedInput.disabled) advancedInput.checked = false;
  advancedHelp.textContent = advancedInput.disabled
    ? "Choose a Model computer to enable advanced electronics."
    : `Adds 50% to the Model/${shipFormValue("ship-electronics")} cost${electronics.maxJump < 6
      ? ` and raises its maximum supported Jump rating from ${electronics.maxJump} to ${electronics.maxJump + 1}`
      : " without raising its maximum Jump rating, which is already 6"}. The live stats show the added cost and maximum rating.`;

  const config = shipFormValue("ship-configuration");
  const scoopsInput = document.querySelector("#ship-comp-fuel-scoops");
  const scoopsHelp = document.querySelector("#ship-fuel-scoops-help");
  if (scoopsInput && scoopsHelp) {
    if (config === "streamlined") {
      scoopsInput.checked = true;
      scoopsInput.disabled = true;
      scoopsHelp.textContent = "Included at no cost with a Streamlined hull.";
    } else if (config === "distributed") {
      scoopsInput.checked = false;
      scoopsInput.disabled = true;
      scoopsHelp.textContent = "Distributed hulls are non-aerodynamic and cannot skim gas giants.";
    } else {
      scoopsInput.disabled = false;
      scoopsHelp.textContent = "0 tons, MCr 1 on Standard hulls (enables gas giant skimming).";
    }
  }
}

function openShipEditor(ship = null) {
  if (shipStorageError) {
    showShipNotice(`Saved ship designs are unavailable: ${shipStorageError.message}`, true, true);
    return;
  }
  setShipForm(ship ? { ...ship.design, name: ship.name } : {});
  const shipHiddenRow = document.querySelector("#ship-hidden-toggle-row");
  const shipHiddenInput = document.querySelector("#ship-hidden-from-players");
  if (shipHiddenRow) shipHiddenRow.hidden = Boolean(window.CampaignStore?.isPlayerView());
  if (shipHiddenInput) shipHiddenInput.checked = Boolean(ship?.hiddenFromPlayers);
  if (ship?.id) {
    document.querySelector("#ship-id").value = ship.id;
    document.querySelector("#ship-dialog-title").textContent = "Edit ship design";
  }
  shipDialog.showModal();
  document.querySelector("#ship-name").focus();
}

function findCarriedPreset(id) {
  const entry = SHIP_CARRIED_CRAFT.find((c) => c.id === id);
  return entry ? { id: entry.id, name: entry.name, tons: entry.tons, cost: entry.cost, qty: 1, isCustom: false } : null;
}

function buildCommonArmamentAndFittings(commonShip) {
  const turrets = [];
  const bays = [];
  const carriedCraft = [];
  const components = {
    ...DEFAULT_SHIP_COMPONENTS,
    fuelScoops: commonShip.hull === "streamlined" || /fuel scoops/i.test(commonShip.fittings),
    repairDrones: /repair drones/i.test(commonShip.fittings),
    escapePods: Number(commonShip.fittings.match(/(\d+)\s+escape pods?/i)?.[1] || 0),
    airlocks: commonShip.id === "dropship-50" ? 1 : Number(commonShip.fittings.match(/(\d+)\s+additional\s+airlocks?/i)?.[1] || 0),
    laboratories: Number(commonShip.fittings.match(/(\d+)\s+laborator(?:y|ies)/i)?.[1] || (/laboratory\b(?!,?\s+low\s+berth)/i.test(commonShip.fittings) ? 1 : 0)),
    miningEquipment: Number(commonShip.fittings.match(/(\d+)\s+tons?\s+(?:of\s+)?mining/i)?.[1] || 0) / 10,
    probeDronePacks: Math.ceil(Number(commonShip.fittings.match(/(\d+)\s+probe drones?/i)?.[1] || 0) / 5),
    armoryUnits: Math.ceil(Number(commonShip.fittings.match(/armory for (\d+)\s+marines/i)?.[1] || 0) / 10),
    fuelProcessors: Math.ceil(Number(commonShip.fittings.match(/(\d+)t\/day/i)?.[1] || 0) / 5)
  };
  const missileMag = Number(commonShip.fittings.match(/(\d+)-missile magazine/i)?.[1] || 0);
  const canisterMag = Number(commonShip.fittings.match(/(\d+)-canister magazine/i)?.[1] || 0);
  components.magazineTons = Math.ceil(missileMag / 12) + Math.ceil(canisterMag / 24);

  switch (commonShip.id) {
    case "dropship-50":
      turrets.push(normalizeTurretItem({ mount: "double", weapons: ["sandcaster", "pulse_laser"] }));
      break;
    case "fighter-10":
      turrets.push(normalizeTurretItem({ mount: "triple", largeWeapon: "laser_cannon" }));
      break;
    case "sdb-200":
      turrets.push(normalizeTurretItem({ mount: "triple", largeWeapon: "plasma_cannon" }));
      turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["pulse_laser", "pulse_laser", "pulse_laser"] }));
      carriedCraft.push({ ...findCarriedPreset("craft-fighter-10"), qty: 2 });
      carriedCraft.push(findCarriedPreset("craft-ships-boat-30"));
      break;
    case "assault-800":
      for (let i = 0; i < 3; i++) turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["pulse_laser", "pulse_laser", "pulse_laser"] }));
      for (let i = 0; i < 2; i++) turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["particle_beam", "particle_beam", "particle_beam"] }));
      for (let i = 0; i < 2; i++) turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["missile_rack", "missile_rack", "missile_rack"] }));
      turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["sandcaster", "sandcaster", "sandcaster"] }));
      carriedCraft.push(findCarriedPreset("craft-dropship-50"));
      break;
    case "corsair-300":
      turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["missile_rack", "missile_rack", "missile_rack"] }));
      for (let i = 0; i < 2; i++) turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["pulse_laser", "pulse_laser", "pulse_laser"] }));
      break;
    case "cruiser-1000":
      bays.push({ weapon: "meson_gun", count: 1 });
      for (let i = 0; i < 2; i++) turrets.push(normalizeTurretItem({ mount: "triple", largeWeapon: "fusion_cannon" }));
      for (let i = 0; i < 3; i++) turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["pulse_laser", "pulse_laser", "pulse_laser"] }));
      carriedCraft.push(findCarriedPreset("craft-ships-boat-30"));
      break;
    case "explorer-400":
      carriedCraft.push(findCarriedPreset("veh-aircar"));
      break;
    case "freighter-600":
      carriedCraft.push(findCarriedPreset("craft-gig-10"));
      break;
    case "frigate-400":
      for (let i = 0; i < 2; i++) turrets.push(normalizeTurretItem({ mount: "triple", largeWeapon: "particle_cannon" }));
      turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["pulse_laser", "pulse_laser", "pulse_laser"] }));
      turrets.push(normalizeTurretItem({ mount: "triple", weapons: ["sandcaster", "sandcaster", "sandcaster"] }));
      carriedCraft.push(findCarriedPreset("craft-ships-boat-30"));
      break;
    case "prospector-100":
      turrets.push(normalizeTurretItem({ mount: "single", weapons: ["beam_laser"] }));
      carriedCraft.push(findCarriedPreset("craft-gig-10"));
      break;
    case "research-200":
      carriedCraft.push(findCarriedPreset("craft-gig-10"));
      break;
    case "scout-100":
      turrets.push(normalizeTurretItem({ mount: "double", weapons: ["none", "none"] }));
      carriedCraft.push(findCarriedPreset("veh-aircar"));
      break;
    default:
      break;
  }

  return { turrets, bays, carriedCraft, components };
}

function designFromCommonShip(commonShip) {
  const armorMatch = commonShip.armor.match(/^(Light|Heavy|Massive)\s+(.+)$/i);
  const armor = armorMatch
    ? (armorMatch[1].toLowerCase() === "massive" ? "heavy" : armorMatch[1].toLowerCase())
    : "none";
  const armorMaterial = armorMatch ? Object.keys(SHIP_ARMOR).find((key) => SHIP_ARMOR[key].name.toLowerCase() === armorMatch[2].toLowerCase()) : "titanium";
  const modelMatch = commonShip.electronics.match(/Model\/(\d+)/i);
  const staterooms = Number(commonShip.fittings.match(/(\d+)\s+staterooms?/i)?.[1] || 0);
  const emergencyCryotubes = Number(commonShip.fittings.match(/(\d+)\s+emergency\s+low\s+berths?/i)?.[1] || 0);
  const lowBerths = Number(commonShip.fittings.match(/(\d+)\s+(?!emergency)(?:low berths?|cryoberths?)/i)?.[1] || 0);
  const couches = Number(commonShip.fittings.match(/(\d+)\s+acceleration couches/i)?.[1] || 0);
  const crewMatch = commonShip.crew.match(/^(\d+)/);
  const structured = buildCommonArmamentAndFittings(commonShip);
  const details = [
    `Common design from Cepheus Deluxe.`,
    `Published price: MCr ${commonShip.cost.toFixed(1)} (includes the 10% mass-production discount).`,
    `Published construction time: ${commonShip.weeks} weeks.`,
    `Published armament: ${commonShip.armament}.`,
    `Published fittings: ${commonShip.fittings}.`,
    `Published crew: ${commonShip.crew}.`
  ].join("\n");
  const design = normalizeShipDesign({
    name: commonShip.name,
    techLevel: commonShip.techLevel,
    tonnage: commonShip.tonnage,
    configuration: commonShip.hull,
    armor,
    armorMaterial: armorMaterial || "titanium",
    maneuver: commonShip.maneuver,
    jump: commonShip.jump,
    powerPlant: commonShip.powerPlant,
    electronics: modelMatch ? Number(modelMatch[1]) : 0,
    advancedElectronics: /adv/i.test(commonShip.electronics),
    controls: /2-person cockpit/i.test(commonShip.crew) ? "cockpit2"
      : /2-person control cabin/i.test(commonShip.crew) ? "cabin2"
        : /1-person cabin/i.test(commonShip.crew) ? "cabin1" : "cockpit1",
    crew: Number(crewMatch?.[1] || 1),
    staterooms,
    lowBerths,
    emergencyCryotubes,
    couches,
    turrets: structured.turrets,
    bays: structured.bays,
    carriedCraft: structured.carriedCraft,
    components: structured.components,
    extraTonnage: 0,
    extraCost: 0,
    stealth: /stealth/i.test(commonShip.fittings),
    massProduced: true,
    notes: details
  });
  const cargoMatch = commonShip.fittings.match(/(\d+(?:\.\d+)?)\s+tons?(?:\s+of)?\s+cargo\b/i);
  if (commonShip.id === "cutter-50") {
    design.extraTonnage = 30;
  } else if (commonShip.id === "research-200") {
    design.extraTonnage = 2;
  } else if (cargoMatch) {
    const targetCargo = Number(cargoMatch[1]);
    design.extraTonnage = Math.max(0, Number((design.tonnage - targetCargo - calculateShipDesign(design).usedTonnage).toFixed(2)));
  }
  const modeledCost = calculateShipDesign(design).beforeDiscount;
  design.extraCost = Math.max(0, Number((commonShip.cost / 0.9 - modeledCost).toFixed(3)));
  return design;
}

function showShipNotice(message, isError = false, persistent = false) {
  shipNotice.textContent = message;
  shipNotice.classList.toggle("error", isError);
  shipNotice.hidden = false;
  window.clearTimeout(shipNotice.noticeTimeoutId);
  if (!persistent) {
    shipNotice.noticeTimeoutId = window.setTimeout(() => {
      shipNotice.hidden = true;
    }, 4500);
  }
}

function getCampaignSavedShips() {
  if (!window.CampaignStore) return savedShips;
  const isPlayer = window.CampaignStore.isPlayerView();
  return savedShips.filter((ship) => window.CampaignStore.belongsToActiveCampaign(ship) && (!isPlayer || !ship.hiddenFromPlayers));
}

function renderSavedShips() {
  const activeShips = getCampaignSavedShips();
  const isPlayer = window.CampaignStore?.isPlayerView();
  document.querySelector("#ship-count").textContent = String(activeShips.length);
  document.querySelector("#nav-ship-count").textContent = String(activeShips.length);
  document.querySelector("#ship-empty-state").hidden = activeShips.length > 0;
  shipGrid.hidden = activeShips.length === 0;
  shipGrid.innerHTML = activeShips.map((ship) => {
    const result = calculateShipDesign(ship.design);
    const isInvalid = result.errors.length > 0;
    const crewCount = Array.isArray(ship.crewAssignments) ? ship.crewAssignments.length : 0;
    const cargoUsed = Array.isArray(ship.cargoManifest)
      ? ship.cargoManifest.filter((c) => c.status !== "sold").reduce((sum, c) => sum + (Number(c.tons) || 0), 0)
      : 0;
    const treasury = Number(ship.treasuryCredits || 0);
    const specLine = `<p class="ship-common-line"><strong>Armament</strong> ${escapeShipHtml(result.armamentSummary)}${result.shieldsSummary !== "None" ? ` · <strong>Shields</strong> ${escapeShipHtml(result.shieldsSummary)}` : ""}</p>`;
    const opsMeta = `<p class="item-reference">Crew ${crewCount} assigned · Hold ${cargoUsed.toFixed(1)} / ${Math.max(0, result.cargoTonnage).toFixed(1)}t · Treasury Cr ${treasury.toLocaleString()}</p>`;
    return `<article class="character-card ship-card ${!isPlayer && ship.hiddenFromPlayers ? "is-gm-hidden-card" : ""}">
      <div class="item-card-content">
        <div class="card-top">
          <span class="avatar ship-avatar" aria-hidden="true">⌁</span>
          <span class="item-title-group">
            <span class="card-label">${escapeShipHtml(result.shipType.toUpperCase())} · ${ship.design.techLevel ? `TL${ship.design.techLevel}` : "DESIGN"}${!isPlayer && ship.hiddenFromPlayers ? ` · <span class="gm-hidden-label">HIDDEN FROM PLAYERS</span>` : ""}</span>
            <strong class="character-name">${escapeShipHtml(ship.name)}</strong>
          </span>
        </div>
        <div class="item-meta"><span>${shipNumber(ship.design.tonnage, 0)} tons</span><span>${isInvalid ? "Needs revision" : `MCr ${shipNumber(result.totalCost, 2)}`}</span><span>${result.constructionWeeks} weeks</span></div>
        ${specLine}
        ${opsMeta}
        ${ship.design.notes ? `<p class="item-description">${escapeShipHtml(ship.design.notes)}</p>` : ""}
      </div>
      <div class="card-actions">
        <button class="text-button ship-ops-button" type="button" data-ops-ship="${escapeShipHtml(ship.id)}">Operations</button>
        ${!isPlayer ? `<button class="text-button" type="button" data-toggle-ship-hidden="${escapeShipHtml(ship.id)}">${ship.hiddenFromPlayers ? "Show to players" : "Hide from players"}</button>` : ""}
        <button class="text-button ship-edit-button" type="button" data-edit-ship="${escapeShipHtml(ship.id)}">Edit</button>
        <button class="text-button" type="button" data-delete-ship="${escapeShipHtml(ship.id)}">Remove ship</button>
      </div>
    </article>`;
  }).join("");
}

function renderCommonShips() {
  const query = document.querySelector("#common-ship-search").value.trim().toLocaleLowerCase();
  const filtered = COMMON_SHIP_DESIGNS.filter((ship) => [
    ship.name, ship.hull, ship.armor, ship.armament, ship.fittings, ship.crew
  ].join(" ").toLocaleLowerCase().includes(query));
  commonShipGrid.hidden = filtered.length === 0;
  document.querySelector("#common-ship-no-results").hidden = filtered.length > 0;
  commonShipGrid.innerHTML = filtered.map((ship) => `<article class="character-card ship-card common-ship-card">
    <div class="item-card-content">
      <div class="card-top">
        <span class="avatar ship-avatar" aria-hidden="true">⌁</span>
        <span class="item-title-group">
          <span class="card-label">COMMON DESIGN · TL${ship.techLevel}</span>
          <strong class="character-name">${escapeShipHtml(ship.name)}</strong>
        </span>
      </div>
      <div class="item-meta"><span>${ship.tonnage.toLocaleString()} tons</span><span>${escapeShipHtml(ship.hull)} hull</span><span>${ship.weeks} weeks</span><span>MCr ${ship.cost.toFixed(1)}</span></div>
      <p class="ship-common-line"><strong>Drives</strong> ${ship.maneuver} G${ship.jump ? ` · Jump ${ship.jump}` : ""} · P${ship.powerPlant} · ${escapeShipHtml(ship.electronics)}</p>
      <p class="ship-common-line"><strong>Armor</strong> ${escapeShipHtml(ship.armor)} · <strong>Armament</strong> ${escapeShipHtml(ship.armament)}</p>
      <p class="item-description">${escapeShipHtml(ship.fittings)}</p>
      <p class="item-reference">Crew: ${escapeShipHtml(ship.crew)}</p>
    </div>
    <div class="card-actions"><span class="item-built-in-note">Published price includes 10% mass-production discount</span>
      <button class="text-button" type="button" data-use-common-ship="${escapeShipHtml(ship.id)}">Use as a starting design</button>
    </div>
  </article>`).join("");
}

function renderShipManager() {
  renderSavedShips();
  renderCommonShips();
  if (shipStorageError) showShipNotice(`Saved ship designs could not be loaded: ${shipStorageError.message}`, true, true);
}

function saveShip(event) {
  event.preventDefault();
  const { design, result } = renderShipCalculation();
  if (!shipForm.reportValidity()) return;
  if (result.errors.length) {
    document.querySelector("#ship-form-error").scrollIntoView({ block: "center", behavior: "smooth" });
    return;
  }
  if (!design.name) {
    document.querySelector("#ship-name").setCustomValidity("Enter a name for this ship.");
    document.querySelector("#ship-name").reportValidity();
    document.querySelector("#ship-name").setCustomValidity("");
    return;
  }
  const id = document.querySelector("#ship-id").value || crypto.randomUUID();
  const existingIndex = savedShips.findIndex((ship) => ship.id === id);
  const existing = existingIndex >= 0 ? savedShips[existingIndex] : null;
  const previous = savedShips;
  const activeCampaignId = window.CampaignStore ? window.CampaignStore.getActiveCampaign().id : undefined;
  const ship = {
    ...(existing || {}),
    id,
    name: design.name,
    design,
    hiddenFromPlayers: Boolean(document.querySelector("#ship-hidden-from-players")?.checked),
    campaignId: existing?.campaignId || activeCampaignId,
    characterId: existing?.characterId ?? null,
    crewAssignments: existing?.crewAssignments || [],
    treasuryCredits: existing?.treasuryCredits ?? 0,
    financed: existing?.financed ?? false,
    monthsPaid: existing?.monthsPaid ?? 0,
    monthsSinceMaintenance: existing?.monthsSinceMaintenance ?? 0,
    fuelTons: existing?.fuelTons || { refined: result.fuelTonnage || 0, unrefined: 0 },
    cargoManifest: existing?.cargoManifest || [],
    passengerManifest: existing?.passengerManifest || { high: 0, middle: 0, steerage: 0, low: 0 },
    ledger: existing?.ledger || [],
    updatedAt: new Date().toISOString()
  };
  savedShips = existingIndex < 0
    ? [ship, ...savedShips]
    : savedShips.map((entry) => entry.id === id ? ship : entry);
  try {
    window.localStorage.setItem(SHIP_STORAGE_KEY, JSON.stringify(savedShips));
  } catch (error) {
    savedShips = previous;
    showShipNotice(`Ship design could not be saved: ${error.message}`, true);
    return;
  }
  shipDialog.close();
  renderShipManager();
  window.dispatchEvent(new Event("wayfarer:ships-changed"));
  showShipNotice(existingIndex < 0 ? "Ship design saved." : "Ship design updated.");
}

function removeSavedShip(id) {
  const ship = savedShips.find((entry) => entry.id === id);
  if (!ship || !window.confirm(`Remove ${ship.name} from your saved ships?`)) return;
  const previous = savedShips;
  savedShips = savedShips.filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(SHIP_STORAGE_KEY, JSON.stringify(savedShips));
  } catch (error) {
    savedShips = previous;
    showShipNotice(`Ship design could not be removed: ${error.message}`, true);
    return;
  }
  renderShipManager();
  window.dispatchEvent(new Event("wayfarer:ships-changed"));
  showShipNotice(`${ship.name} was removed from your saved ships.`);
}

function editSavedShip(id) {
  const ship = savedShips.find((entry) => entry.id === id);
  if (ship) openShipEditor(ship);
}

function useCommonShip(id) {
  const commonShip = COMMON_SHIP_DESIGNS.find((ship) => ship.id === id);
  if (commonShip) {
    const design = designFromCommonShip(commonShip);
    openShipEditor({ id: "", name: design.name, design });
  }
}

function bindShipEditorEvents() {
  document.querySelector("#ship-add-turret-btn")?.addEventListener("click", () => {
    const design = readShipDesign();
    const res = calculateShipDesign(design);
    if (res.hardpoints - res.hardpointsUsed < 1) return;
    const mount = design.techLevel >= 9 ? "triple" : design.techLevel === 8 ? "double" : "single";
    editorTurrets.push(normalizeTurretItem({ mount }));
    renderTurretList();
    renderShipCalculation();
  });

  document.querySelector("#ship-turrets-list")?.addEventListener("click", (event) => {
    const removeBtn = event.target.closest("[data-remove-turret]");
    if (removeBtn) {
      editorTurrets.splice(Number(removeBtn.dataset.removeTurret), 1);
      renderTurretList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-turrets-list")?.addEventListener("change", (event) => {
    const card = event.target.closest("[data-turret-index]");
    if (!card) return;
    const idx = Number(card.dataset.turretIndex);
    const turret = editorTurrets[idx];
    if (!turret) return;
    let shouldRerenderList = false;

    if (event.target.dataset.turretField === "mount") {
      turret.mount = event.target.value;
      editorTurrets[idx] = normalizeTurretItem(turret);
      shouldRerenderList = true;
    } else if (event.target.dataset.turretField === "largeWeapon") {
      turret.largeWeapon = event.target.value;
      shouldRerenderList = true;
    } else if (event.target.dataset.turretFlag) {
      turret[event.target.dataset.turretFlag] = event.target.checked;
      shouldRerenderList = true;
    } else if (event.target.dataset.turretSlot !== undefined) {
      turret.weapons[Number(event.target.dataset.turretSlot)] = event.target.value;
    }
    if (shouldRerenderList) renderTurretList();
    renderShipCalculation();
  });

  document.querySelector("#ship-add-bay-btn")?.addEventListener("click", () => {
    const design = readShipDesign();
    const res = calculateShipDesign(design);
    if (res.isSmallCraft || res.hardpoints - res.hardpointsUsed < 5) return;
    const defaultBay = Object.values(SHIP_BAY_WEAPONS).find((w) => w.techLevel <= design.techLevel)?.id || "mass_driver";
    editorBays.push({ weapon: defaultBay, count: 1 });
    renderBayList();
    renderShipCalculation();
  });

  document.querySelector("#ship-bays-list")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-bay]");
    if (btn) {
      editorBays.splice(Number(btn.dataset.removeBay), 1);
      renderBayList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-bays-list")?.addEventListener("change", (event) => {
    const weaponSelect = event.target.closest("[data-bay-weapon]");
    if (!weaponSelect) return;
    const idx = Number(weaponSelect.dataset.bayWeapon);
    if (editorBays[idx] && Object.hasOwn(SHIP_BAY_WEAPONS, weaponSelect.value)) {
      editorBays[idx].weapon = weaponSelect.value;
      renderBayList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-bays-list")?.addEventListener("input", (event) => {
    const qtyInput = event.target.closest("[data-bay-qty]");
    if (!qtyInput) return;
    const idx = Number(qtyInput.dataset.bayQty);
    if (editorBays[idx]) {
      editorBays[idx].count = Math.max(1, Number(qtyInput.value) || 1);
      const spec = SHIP_BAY_WEAPONS[editorBays[idx].weapon];
      const meta = qtyInput.closest("[data-bay-index]")?.querySelector(".inventory-item-name small");
      if (spec && meta) {
        meta.textContent = `TL${spec.techLevel} · ${spec.tons * editorBays[idx].count}t · ${spec.hardpoints * editorBays[idx].count} HP · MCr ${shipNumber(spec.cost * editorBays[idx].count, 2)}`;
      }
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-add-main-gun-btn")?.addEventListener("click", () => {
    const design = readShipDesign();
    const res = calculateShipDesign(design);
    if (res.isSmallCraft || design.tonnage <= 1000 || res.hardpoints - res.hardpointsUsed < 10) return;
    const defaultGun = Object.values(SHIP_MAIN_GUNS).find((w) => w.techLevel <= design.techLevel)?.id || "main_particle";
    editorMainGuns.push({ weapon: defaultGun, count: 1 });
    renderMainGunList();
    renderShipCalculation();
  });

  document.querySelector("#ship-main-guns-list")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-main-gun]");
    if (btn) {
      editorMainGuns.splice(Number(btn.dataset.removeMainGun), 1);
      renderMainGunList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-main-guns-list")?.addEventListener("change", (event) => {
    const weaponSelect = event.target.closest("[data-main-gun-weapon]");
    if (!weaponSelect) return;
    const idx = Number(weaponSelect.dataset.mainGunWeapon);
    if (editorMainGuns[idx] && Object.hasOwn(SHIP_MAIN_GUNS, weaponSelect.value)) {
      editorMainGuns[idx].weapon = weaponSelect.value;
      renderMainGunList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-main-guns-list")?.addEventListener("input", (event) => {
    const qtyInput = event.target.closest("[data-main-gun-qty]");
    if (!qtyInput) return;
    const idx = Number(qtyInput.dataset.mainGunQty);
    if (editorMainGuns[idx]) {
      editorMainGuns[idx].count = Math.max(1, Number(qtyInput.value) || 1);
      const spec = SHIP_MAIN_GUNS[editorMainGuns[idx].weapon];
      const meta = qtyInput.closest("[data-main-gun-index]")?.querySelector(".inventory-item-name small");
      if (spec && meta) {
        meta.textContent = `TL${spec.techLevel} · ${shipNumber(spec.tons * editorMainGuns[idx].count, 0)}t · ${spec.hardpoints * editorMainGuns[idx].count} HP · MCr ${shipNumber(spec.cost * editorMainGuns[idx].count, 2)}`;
      }
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-add-craft-btn")?.addEventListener("click", () => {
    const design = readShipDesign();
    if (design.tonnage < 10) return;
    const fittingPreset = SHIP_CARRIED_CRAFT.find((c) => c.tons < design.tonnage && c.id === (design.tonnage >= 50 ? "veh-aircar" : "veh-grav-orb"))
      || SHIP_CARRIED_CRAFT.find((c) => c.tons < design.tonnage);
    if (fittingPreset) {
      editorCarriedCraft.push({ id: fittingPreset.id, name: fittingPreset.name, tons: fittingPreset.tons, cost: fittingPreset.cost, qty: 1, isCustom: false });
    } else {
      editorCarriedCraft.push({ id: `custom-${crypto.randomUUID().slice(0, 8)}`, name: "Custom Sub-Craft", tons: 1, cost: 0.1, qty: 1, isCustom: true });
    }
    renderCarriedCraftList();
    renderShipCalculation();
  });

  document.querySelector("#ship-carried-craft-list")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-craft]");
    if (btn) {
      editorCarriedCraft.splice(Number(btn.dataset.removeCraft), 1);
      renderCarriedCraftList();
      renderShipCalculation();
    }
  });

  document.querySelector("#ship-carried-craft-list")?.addEventListener("change", (event) => {
    const craftSelect = event.target.closest("[data-craft-select]");
    if (!craftSelect) return;
    const idx = Number(craftSelect.dataset.craftSelect);
    const current = editorCarriedCraft[idx];
    if (!current) return;
    const nextId = craftSelect.value;
    if (nextId === "custom") {
      editorCarriedCraft[idx] = {
        id: current.isCustom ? current.id : `custom-${crypto.randomUUID().slice(0, 8)}`,
        name: current.isCustom ? current.name : "Custom Sub-Craft",
        tons: current.tons || 4,
        cost: current.cost || 0.2,
        qty: current.qty || 1,
        isCustom: true
      };
    } else {
      const preset = findCarriedPreset(nextId);
      if (preset) editorCarriedCraft[idx] = { ...preset, qty: current.qty || 1 };
    }
    renderCarriedCraftList();
    renderShipCalculation();
  });

  document.querySelector("#ship-carried-craft-list")?.addEventListener("input", (event) => {
    const row = event.target.closest("[data-craft-index]");
    if (!row) return;
    const idx = Number(row.dataset.craftIndex);
    const item = editorCarriedCraft[idx];
    if (!item) return;
    if (event.target.dataset.craftQty !== undefined) {
      item.qty = Math.max(1, Number(event.target.value) || 1);
    } else if (event.target.dataset.craftCustom) {
      const key = event.target.dataset.craftCustom;
      item[key] = key === "name" ? event.target.value : Math.max(0, Number(event.target.value) || 0);
    }
    const meta = row.querySelector(".inventory-item-name small");
    if (meta) meta.textContent = `${shipNumber(item.tons * item.qty)}t total · MCr ${shipNumber(item.cost * item.qty, 3)} total`;
    renderShipCalculation();
  });
}

document.querySelector("#new-ship-button").addEventListener("click", () => openShipEditor());
document.querySelector("#empty-new-ship-button").addEventListener("click", () => openShipEditor());
document.querySelector("#close-ship-dialog-button").addEventListener("click", () => shipDialog.close());
document.querySelector("#cancel-ship-dialog-button").addEventListener("click", () => shipDialog.close());
shipForm.addEventListener("submit", saveShip);
shipForm.addEventListener("input", (event) => {
  document.querySelector("#ship-name").setCustomValidity("");
  if (event.target.id === "ship-tonnage") renderCarriedCraftList();
  updateShipFormVisibility();
  updateShipSelectHelp();
  renderShipCalculation();
});
shipForm.addEventListener("change", (event) => {
  if (event.target.id === "ship-tonnage") renderCarriedCraftList();
  updateShipFormVisibility();
  updateShipSelectHelp();
  renderShipCalculation();
});
document.querySelector("#common-ship-search").addEventListener("input", renderCommonShips);
shipGrid.addEventListener("click", (event) => {
  const opsButton = event.target.closest("[data-ops-ship]");
  const toggleHiddenBtn = event.target.closest("[data-toggle-ship-hidden]");
  const editButton = event.target.closest("[data-edit-ship]");
  const deleteButton = event.target.closest("[data-delete-ship]");
  if (opsButton) {
    window.dispatchEvent(new CustomEvent("wayfarer:open-ship-ops", { detail: { shipId: opsButton.dataset.opsShip } }));
  } else if (toggleHiddenBtn) {
    const ship = savedShips.find((s) => s.id === toggleHiddenBtn.dataset.toggleShipHidden);
    if (ship) updateShipOps(ship.id, { hiddenFromPlayers: !ship.hiddenFromPlayers });
  } else if (editButton) editSavedShip(editButton.dataset.editShip);
  else if (deleteButton) removeSavedShip(deleteButton.dataset.deleteShip);
});
commonShipGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-use-common-ship]");
  if (button) useCommonShip(button.dataset.useCommonShip);
});

window.addEventListener("wayfarer:campaigns-changed", () => {
  renderShipManager();
  window.dispatchEvent(new Event("wayfarer:ships-changed"));
});

function updateShipOps(id, patch) {
  const idx = savedShips.findIndex((s) => s.id === id);
  if (idx < 0) return null;
  const current = savedShips[idx];
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  if (Array.isArray(next.crewAssignments)) {
    const captain = next.crewAssignments.find((a) => a.role === "captain" && a.characterId);
    const firstChar = next.crewAssignments.find((a) => a.characterId);
    next.characterId = captain?.characterId || firstChar?.characterId || null;
  }
  savedShips = savedShips.map((s) => s.id === id ? next : s);
  window.localStorage.setItem(SHIP_STORAGE_KEY, JSON.stringify(savedShips));
  renderShipManager();
  window.dispatchEvent(new Event("wayfarer:ships-changed"));
  return next;
}

function addImportedShips(incomingShips) {
  if (!Array.isArray(incomingShips) || !incomingShips.length) return;
  savedShips = [...incomingShips, ...savedShips];
  window.localStorage.setItem(SHIP_STORAGE_KEY, JSON.stringify(savedShips));
  renderShipManager();
  window.dispatchEvent(new Event("wayfarer:ships-changed"));
}

const ShipManager = {
  count: () => getCampaignSavedShips().length,
  getSaved: () => getCampaignSavedShips(),
  getAllSaved: () => savedShips,
  updateShip: updateShipOps,
  addShips: addImportedShips,
  calculateDesign: calculateShipDesign,
  normalizeDesign: normalizeShipDesign,
  designFromCommon: designFromCommonShip,
  render: renderShipManager
};

window.ShipManager = ShipManager;

bindShipEditorEvents();
renderShipManager();
