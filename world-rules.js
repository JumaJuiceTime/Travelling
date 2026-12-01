"use strict";

(() => {
  const UWP_HEX_CHARS = "0123456789ABCDEFG";

  function toUwpHex(value) {
    if (value === null || value === undefined || value === "") return "0";
    const num = Math.max(0, Math.min(16, Math.round(Number(value) || 0)));
    return UWP_HEX_CHARS[num] || "0";
  }

  function fromUwpHex(charOrNum) {
    if (typeof charOrNum === "number" && Number.isFinite(charOrNum)) {
      return Math.max(0, Math.min(16, Math.round(charOrNum)));
    }
    const ch = String(charOrNum ?? "0").trim().toUpperCase();
    const idx = UWP_HEX_CHARS.indexOf(ch);
    if (idx >= 0) return idx;
    const parsed = Number(ch);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(16, Math.round(parsed))) : 0;
  }

  function rollDice(count = 1) {
    const dice = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function rollD66() {
    const tens = Math.floor(Math.random() * 6) + 1;
    const ones = Math.floor(Math.random() * 6) + 1;
    return { tens, ones, code: `${tens}${ones}` };
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  // Tech Levels.md
  const TECH_LEVELS = [
    { tl: 0, characteristics: "No technology, equivalent to the Stone Age. Fire, agriculture, and stone tools.", historical: "Agricultural revolution, Stonehenge" },
    { tl: 1, characteristics: "Roughly on a par with Bronze or Iron Age technology. Writing and mathematics.", historical: "Ancient Egypt, Classical Greece, Rome, and China" },
    { tl: 2, characteristics: "Late Medieval technology. Simple black-powder firearms, ocean-going vessels.", historical: "Renaissance Europe, early colonial America" },
    { tl: 3, characteristics: "Mass production allows for product standardization, heralding the beginnings of industrial revolution and steam power.", historical: "Great Britain circa 1770" },
    { tl: 4, characteristics: "The transition to industrialization is complete, bringing plastics, radio, and other such inventions.", historical: "Western Europe circa 1900" },
    { tl: 5, characteristics: "Widespread electrification, telecommunications, and internal combustion engines.", historical: "The First and Second World Wars" },
    { tl: 6, characteristics: "Development of fission power and more advanced computing.", historical: "Early Cold War" },
    { tl: 7, characteristics: "Can reach orbit reliably and has telecommunications satellites.", historical: "We are here" },
    { tl: 8, characteristics: "Possible to reach other worlds in the same system, although terraforming or full colonization is not within the culture's capacity.", historical: "—" },
    { tl: 9, characteristics: "Development of crude gravity manipulation and controlled nuclear fusion, which makes space travel vastly safer and faster; first steps into Jump Drive technology. The advent of a wide range of cybernetics.", historical: "—" },
    { tl: 10, characteristics: "Development of gravitic vehicles revolutionizes transportation and warfare.", historical: "—" },
    { tl: 11, characteristics: "The first primitive (non-creative) artificial intelligences become possible in the form of 'low autonomous' interfaces, as computers begin to model synaptic networks.", historical: "—" },
    { tl: 12, characteristics: "Weather control revolutionizes terraforming and agriculture.", historical: "—" },
    { tl: 13, characteristics: "Powered Armor appears on the battlefield in response to new weapons. 'High autonomous' interfaces allow computers to become self-actuating and self-teaching. Gravitics become capable of small-scale manipulation of matter.", historical: "—" },
    { tl: 14, characteristics: "Fusion tools and weapons become man-portable.", historical: "—" },
    { tl: 15, characteristics: "The development of longevity treatments means that the human lifespan is now vastly increased.", historical: "—" },
    { tl: 16, characteristics: "Handheld plasma weapons and energy shields revolutionize warfare.", historical: "—" }
  ];

  // World Creation.md tables
  const WORLD_SIZES = [
    { rating: 0, diameter: "Asteroid belt", diameterKm: 0, gravity: "Negligible", gravityG: 0 },
    { rating: 1, diameter: "1,600 km", diameterKm: 1600, gravity: "0.05g", gravityG: 0.05 },
    { rating: 2, diameter: "3,200 km", diameterKm: 3200, gravity: "0.15g", gravityG: 0.15 },
    { rating: 3, diameter: "4,800 km", diameterKm: 4800, gravity: "0.25g", gravityG: 0.25 },
    { rating: 4, diameter: "6,400 km", diameterKm: 6400, gravity: "0.35g", gravityG: 0.35 },
    { rating: 5, diameter: "8,000 km", diameterKm: 8000, gravity: "0.45g", gravityG: 0.45 },
    { rating: 6, diameter: "9,600 km", diameterKm: 9600, gravity: "0.7g", gravityG: 0.7 },
    { rating: 7, diameter: "11,200 km", diameterKm: 11200, gravity: "0.9g", gravityG: 0.9 },
    { rating: 8, diameter: "12,800 km", diameterKm: 12800, gravity: "1.0g", gravityG: 1.0 },
    { rating: 9, diameter: "14,400 km", diameterKm: 14400, gravity: "1.25g", gravityG: 1.25 },
    { rating: 10, diameter: "16,000 km", diameterKm: 16000, gravity: "1.4g", gravityG: 1.4 }
  ];

  const WORLD_ATMOSPHERES = [
    { rating: 0, label: "Vacuum", survivalGear: "Spacesuit", note: "No atmosphere. Organic beings require a space suit to survive.", breathable: false, tainted: false },
    { rating: 1, label: "Trace", survivalGear: "Spacesuit", note: "Extremely low atmospheric pressure. Operating on the surface requires a spacesuit.", breathable: false, tainted: false },
    { rating: 2, label: "Very Thin - Tainted", survivalGear: "Breather", note: "Low air pressure + contaminants; requires condenser & filter breather (1D/10 min unprotected).", breathable: false, tainted: true },
    { rating: 3, label: "Very Thin", survivalGear: "Breather", note: "Low air pressure; requires a breather to condense atmosphere.", breathable: false, tainted: false },
    { rating: 4, label: "Thin - Tainted", survivalGear: "Breather", note: "Breathable pressure with contaminants; requires filter breather (1D/10 min unprotected).", breathable: true, tainted: true },
    { rating: 5, label: "Thin", survivalGear: "None", note: "Low-pressure breathable atmosphere; unpleasant if unaccustomed.", breathable: true, tainted: false },
    { rating: 6, label: "Standard", survivalGear: "None", note: "Terra-like atmospheric pressure and composition.", breathable: true, tainted: false },
    { rating: 7, label: "Standard - Tainted", survivalGear: "Breather", note: "Standard pressure with harmful elements (1D/10 min unprotected without breather).", breathable: true, tainted: true },
    { rating: 8, label: "Dense", survivalGear: "None", note: "High-pressure breathable atmosphere.", breathable: true, tainted: false },
    { rating: 9, label: "Dense - Tainted", survivalGear: "Breather", note: "Dense atmosphere with harmful elements (1D/10 min unprotected without breather).", breathable: true, tainted: true },
    { rating: 10, label: "Exotic", survivalGear: "Breather with air supply", note: "Unbreathable by humans, otherwise harmless.", breathable: false, tainted: false },
    { rating: 11, label: "Corrosive", survivalGear: "Spacesuit", note: "1D damage/round unprotected; breaches standard spacesuit in 2D hours.", breathable: false, tainted: false },
    { rating: 12, label: "Insidious", survivalGear: "Spacesuit, Hostile Environment", note: "1D/rd unprotected; breaches spacesuit in 1Dx10 min, Hostile Env suit in 2D hours.", breathable: false, tainted: false },
    { rating: 13, label: "Dense - High", survivalGear: "Spacesuit in low altitudes", note: "Deadly pressure at ground level (1D/rd); breathable at high altitude.", breathable: true, tainted: false },
    { rating: 14, label: "Thin - Low", survivalGear: "Breather w/ air supply at high altitudes", note: "Breathable at low altitudes; treat high altitudes as Very Thin.", breathable: true, tainted: false },
    { rating: 15, label: "Unusual", survivalGear: "Varies", note: "Left to Referee's discretion.", breathable: false, tainted: false }
  ];

  const WORLD_GOVERNMENTS = [
    { rating: 0, label: "None", note: "No government. Small family or loose clan structure." },
    { rating: 1, label: "Corporation", note: "Rule by a corporation or commercial enterprise." },
    { rating: 2, label: "Participatory Democracy", note: "Direct democratic rule by the entire population." },
    { rating: 3, label: "Self-Perpetuating Oligarchy", note: "A small, self-contained group is in control." },
    { rating: 4, label: "Representative Democracy", note: "Republican rule by elected officials." },
    { rating: 5, label: "Technocracy", note: "Rule by unelected experts and professionals." },
    { rating: 6, label: "Captive Government", note: "Government answers to an external authority." },
    { rating: 7, label: "Balkanized", note: "Several governments and cultures exist on the same world." },
    { rating: 8, label: "Civil Service Bureaucracy", note: "Government by agents selected for relative competence." },
    { rating: 9, label: "Impersonal Bureaucracy", note: "Government by complex agencies insulated from the population." },
    { rating: 10, label: "Charismatic Dictator", note: "Governed by a single leader who enjoys popular support." },
    { rating: 11, label: "Non-Charismatic Dictator", note: "Governed by a single ruler who lacks popular support." },
    { rating: 12, label: "Charismatic Oligarchy", note: "Rule by a select group enjoying popular support." },
    { rating: 13, label: "Religious Dictatorship", note: "Governed by a religious organization." },
    { rating: 14, label: "Religious Autocracy", note: "Rule by a single religious leader." },
    { rating: 15, label: "Totalitarian Oligarchy", note: "Governed by a clique controlling every facet of citizens' lives." }
  ];

  const WORLD_LAW_LEVELS = [
    { rating: 0, forbidden: "Lawless. All weapons allowed. Candidate for Amber Zone status." },
    { rating: 1, forbidden: "Poison gas, explosives, undetectable weapons, weapons of mass destruction" },
    { rating: 2, forbidden: "Portable energy weapons (unless mounted on ships)" },
    { rating: 3, forbidden: "Heavy Weapons" },
    { rating: 4, forbidden: "All automatic weapons" },
    { rating: 5, forbidden: "Personal concealed weapons" },
    { rating: 6, forbidden: "All firearms except shotguns and stunners. Carrying weapons is discouraged." },
    { rating: 7, forbidden: "Shotguns" },
    { rating: 8, forbidden: "All bladed weapons, stunners" },
    { rating: 9, forbidden: "Any weapons outside one's residence. Candidate for Amber Zone status." },
    { rating: 10, forbidden: "Highly restrictive government. All weapons forbidden. Candidate for Amber Zone status." }
  ];

  const WORLD_STARPORTS = {
    A: { code: "A", label: "Class A — Excellent", description: "Excellent", bestFuel: "Refined", annualMaint: true, possibleBases: ["N", "S", "R"], trafficRating: "High", purchaseDm: 2, saleDm: -3, findSupplierDm: 6, maxBrokerDm: 4 },
    B: { code: "B", label: "Class B — Good", description: "Good", bestFuel: "Refined", annualMaint: true, possibleBases: ["N", "S", "R", "P"], trafficRating: "High-Medium", purchaseDm: 1, saleDm: -2, findSupplierDm: 4, maxBrokerDm: 3 },
    C: { code: "C", label: "Class C — Routine", description: "Routine", bestFuel: "Unrefined", annualMaint: false, possibleBases: ["S", "R", "P"], trafficRating: "Medium", purchaseDm: 0, saleDm: -1, findSupplierDm: 2, maxBrokerDm: 2 },
    D: { code: "D", label: "Class D — Poor", description: "Poor", bestFuel: "Unrefined", annualMaint: false, possibleBases: ["S", "P"], trafficRating: "Low-Medium", purchaseDm: -1, saleDm: 0, findSupplierDm: -1, maxBrokerDm: 1 },
    E: { code: "E", label: "Class E — Frontier", description: "Frontier", bestFuel: "None", annualMaint: false, possibleBases: ["P"], trafficRating: "Low", purchaseDm: -2, saleDm: 0, findSupplierDm: -2, maxBrokerDm: 1 },
    X: { code: "X", label: "Class X — No Starport", description: "No Starport", bestFuel: "None", annualMaint: false, possibleBases: [], trafficRating: "Minimal", purchaseDm: -2, saleDm: 1, findSupplierDm: -4, maxBrokerDm: 0 }
  };

  const WORLD_BASES = {
    N: { code: "N", label: "Naval Base" },
    S: { code: "S", label: "Scout Base" },
    R: { code: "R", label: "Research Base" },
    P: { code: "P", label: "Pirate Base" }
  };

  const TRADE_CODE_DEFS = {
    Ag: { code: "Ag", label: "Agricultural", check: (w) => w.atmosphere >= 4 && w.atmosphere <= 9 && w.hydrographics >= 4 && w.hydrographics <= 8 && w.population >= 5 && w.population <= 7 },
    As: { code: "As", label: "Asteroid", check: (w) => w.size === 0 && w.atmosphere === 0 && w.hydrographics === 0 },
    Ba: { code: "Ba", label: "Barren", check: (w) => w.population === 0 },
    De: { code: "De", label: "Desert", check: (w) => w.atmosphere >= 2 && w.hydrographics === 0 },
    Fl: { code: "Fl", label: "Fluid Oceans", check: (w) => w.atmosphere >= 10 && w.hydrographics >= 1 },
    Ga: { code: "Ga", label: "Garden", check: (w) => [5, 6, 8].includes(w.atmosphere) && w.hydrographics >= 4 && w.hydrographics <= 9 && w.population >= 4 && w.population <= 8 },
    Hi: { code: "Hi", label: "High Population", check: (w) => w.population >= 9 },
    Ht: { code: "Ht", label: "High Technology", check: (w) => w.techLevel !== null && w.techLevel >= 12 },
    Ic: { code: "Ic", label: "Ice-Capped", check: (w) => w.atmosphere <= 1 && w.hydrographics >= 1 },
    In: { code: "In", label: "Industrial", check: (w) => [0, 1, 2, 4, 7, 9].includes(w.atmosphere) && w.population >= 9 },
    Lo: { code: "Lo", label: "Low Population", check: (w) => w.population >= 1 && w.population <= 3 },
    Lt: { code: "Lt", label: "Low Technology", check: (w) => w.techLevel !== null && w.techLevel <= 5 },
    Na: { code: "Na", label: "Non-Agricultural", check: (w) => w.atmosphere <= 3 && w.hydrographics <= 3 && w.population >= 6 },
    Ni: { code: "Ni", label: "Non-Industrial", check: (w) => w.population >= 4 && w.population <= 6 },
    Po: { code: "Po", label: "Poor", check: (w) => w.atmosphere >= 2 && w.atmosphere <= 5 && w.hydrographics <= 3 },
    Ri: { code: "Ri", label: "Rich", check: (w) => [6, 8].includes(w.atmosphere) && w.population >= 6 && w.population <= 8 },
    Wa: { code: "Wa", label: "Water World", check: (w) => w.hydrographics === 10 },
    Va: { code: "Va", label: "Vacuum", check: (w) => w.atmosphere === 0 }
  };

  function computeTradeCodes(world) {
    return Object.values(TRADE_CODE_DEFS)
      .filter((def) => def.check(world))
      .map((def) => def.code);
  }

  function getMinimumTechLevel(world) {
    let minTl = 0;
    if ((world.hydrographics === 0 || world.hydrographics === 10) && world.population >= 6) minTl = Math.max(minTl, 4);
    if ([4, 7, 9].includes(world.atmosphere)) minTl = Math.max(minTl, 5);
    if (world.atmosphere <= 3 || (world.atmosphere >= 10 && world.atmosphere <= 12)) minTl = Math.max(minTl, 7);
    if ([13, 14].includes(world.atmosphere) && world.hydrographics === 10) minTl = Math.max(minTl, 7);
    return minTl;
  }

  function getTechLevelDms(world) {
    let dm = 0;
    if (world.starport === "A") dm += 6;
    else if (world.starport === "B") dm += 4;
    else if (world.starport === "C") dm += 2;
    else if (world.starport === "X") dm -= 4;

    if (world.size <= 1) dm += 2;
    else if (world.size <= 4) dm += 1;

    if (world.atmosphere <= 3 || world.atmosphere >= 10) dm += 1;

    if (world.hydrographics === 0 || world.hydrographics === 9) dm += 1;
    else if (world.hydrographics === 10) dm += 2;

    if (world.population >= 1 && world.population <= 5) dm += 1;
    else if (world.population === 9) dm += 2;
    else if (world.population >= 10) dm += 4;

    if (world.government === 0 || world.government === 5) dm += 1;
    else if (world.government === 7) dm += 2;
    else if (world.government === 13 || world.government === 14) dm -= 2;

    return dm;
  }

  function suggestTravelZone(world) {
    if (world.atmosphere >= 11) return "Amber";
    if (world.population > 0 && ([0, 7].includes(world.government) || world.government >= 10)) return "Amber";
    if (world.population > 0 && (world.lawLevel === 0 || world.lawLevel >= 9)) return "Amber";
    return "Normal";
  }

  function formatPopulationMagnitude(popRating) {
    const map = [
      "no",
      "tens of",
      "hundreds of",
      "thousands of",
      "tens of thousands of",
      "hundreds of thousands of",
      "millions of",
      "tens of millions of",
      "hundreds of millions of",
      "billions of",
      "tens of billions of"
    ];
    return map[clamp(Number(popRating) || 0, 0, 10)] || "no";
  }

  function formatUwp(world) {
    if (!world) return "X000000-0";
    const sp = String(world.starport || "X").toUpperCase();
    const s = toUwpHex(world.size);
    const a = toUwpHex(world.atmosphere);
    const h = toUwpHex(world.hydrographics);
    const p = toUwpHex(world.population);
    const g = toUwpHex(world.government);
    const l = toUwpHex(world.lawLevel);
    const tl = world.techLevel === null || world.techLevel === undefined || world.techLevel === ""
      ? (world.population === 0 ? "0" : toUwpHex(world.techLevel))
      : toUwpHex(world.techLevel);
    return `${sp}${s}${a}${h}${p}${g}${l}-${tl}`;
  }

  function parseUwpString(rawUwp) {
    const cleaned = String(rawUwp || "").trim().toUpperCase().replace(/\s+/g, "");
    const match = cleaned.match(/^([ABCDEX])([0-9A])([0-9A-F])([0-9A])([0-9A])([0-9A-F])([0-9A])-?([0-9A-G])?$/);
    if (!match) return null;
    return {
      starport: match[1],
      size: fromUwpHex(match[2]),
      atmosphere: fromUwpHex(match[3]),
      hydrographics: fromUwpHex(match[4]),
      population: fromUwpHex(match[5]),
      government: fromUwpHex(match[6]),
      lawLevel: fromUwpHex(match[7]),
      techLevel: match[8] ? fromUwpHex(match[8]) : 0
    };
  }

  function formatWorldPresentation(world, subsectorName = "Frontier Subsector") {
    if (!world) return "";
    const sizeSpec = WORLD_SIZES[clamp(world.size, 0, 10)] || WORLD_SIZES[0];
    const atmoSpec = WORLD_ATMOSPHERES[clamp(world.atmosphere, 0, 15)] || WORLD_ATMOSPHERES[0];
    const govSpec = WORLD_GOVERNMENTS[clamp(world.government, 0, 15)] || WORLD_GOVERNMENTS[0];
    const lawSpec = WORLD_LAW_LEVELS[clamp(world.lawLevel, 0, 10)] || WORLD_LAW_LEVELS[0];
    const hydroPct = clamp(world.hydrographics, 0, 10) * 10;
    const liquidWord = world.atmosphere >= 10 && world.hydrographics > 0 ? "fluid" : "water";
    const popPhrase = formatPopulationMagnitude(world.population);
    const tlText = world.techLevel === null || world.techLevel === undefined ? "none (uninhabited)" : String(world.techLevel);
    const codes = Array.isArray(world.tradeCodes) && world.tradeCodes.length ? world.tradeCodes : computeTradeCodes(world);
    const codeLabels = codes.length
      ? codes.map((c) => `${TRADE_CODE_DEFS[c]?.label || c} (${c})`).join(", ")
      : "None";
    const baseLabels = Array.isArray(world.bases) && world.bases.length
      ? world.bases.map((b) => WORLD_BASES[b]?.label || b).join(", ")
      : "no";

    return `${world.name}, located in hex ${world.hex} of the ${subsectorName} subsector, has a diameter of ${sizeSpec.diameter} and a surface gravity of ${sizeSpec.gravity}. The atmosphere is ${atmoSpec.label}. The surface is covered with ${hydroPct}% ${liquidWord}. The world has ${popPhrase} citizens governed by ${govSpec.label === "None" ? "no formal government" : `a ${govSpec.label}`}. The government imposes a Law Level of ${world.lawLevel}, restricting: ${lawSpec.forbidden}. The average technology is TL ${tlText}. Trade is supported with a Class ${world.starport} starport and ${baseLabels} bases. Trade codes: ${codeLabels}.`;
  }

  const WORLD_NAME_POOL = [
    "Frostfang", "Alsace", "Neerja", "Tarkine", "Vespera", "Cinder", "Kestrel", "Oakhaven",
    "Brimstone", "New Antioch", "Solitude", "Meridian", "Hesperia", "Goliath", "Corvus",
    "Thule", "Lazarus", "Valkyrie", "Draconis", "Acheron", "Caldera", "Ptolemy", "Icarus",
    "Tantalus", "Hyperion", "Almagest", "Borealis", "Caelum", "Dione", "Erebus", "Fornax",
    "Galatea", "Helios", "Indra", "Janus", "Kepler", "Lyra", "Mimir", "Nautilus", "Oberon",
    "Perseus", "Quasar", "Rigel", "Siren", "Titan", "Umbra", "Vega", "Waystation", "Xanadu",
    "Ymir", "Zephyr", "Arcturus", "Bellatrix", "Castor", "Deneb", "Eridani", "Fomalhaut",
    "Gorgon", "Hydra", "Ilium", "Juno", "Krypton", "Loki", "Medusa", "Nemesis", "Orion"
  ];

  function generateRandomWorld(options = {}) {
    const hex = String(options.hex || "0101");
    const name = String(options.name || WORLD_NAME_POOL[Math.floor(Math.random() * WORLD_NAME_POOL.length)]).trim();
    const gasGiant = options.gasGiant !== undefined ? Boolean(options.gasGiant) : rollDice(2).total >= 5;

    const size = clamp(rollDice(2).total - 2, 0, 10);
    const atmosphere = size === 0 ? 0 : clamp(rollDice(2).total - 7 + size, 0, 15);

    let hydroDm = 0;
    if ([0, 1, 10, 11, 12].includes(atmosphere)) hydroDm = -4;
    else if (atmosphere === 14) hydroDm = -2;
    const hydrographics = size <= 1 ? 0 : clamp(rollDice(2).total - 7 + size + hydroDm, 0, 10);

    let popDm = 0;
    if ([0, 1, 10, 11, 12, 15].includes(atmosphere)) popDm -= 2;
    else if (atmosphere === 6) popDm += 3;
    else if (atmosphere === 7 || atmosphere === 5 || atmosphere === 8) popDm += 1;
    if (hydrographics === 0 && atmosphere <= 3) popDm -= 1;
    const population = clamp(rollDice(2).total - 2 + popDm, 0, 10);

    const government = population === 0 ? 0 : clamp(rollDice(2).total - 7 + population, 0, 15);
    const lawLevel = (government === 0 || population === 0) ? 0 : clamp(rollDice(2).total - 7 + government, 0, 10);

    let starport = "X";
    if (options.starportOverride) {
      starport = options.starportOverride;
    } else if (population > 0) {
      const spRoll = rollDice(2).total - 7 + population;
      if (spRoll <= 2) starport = "X";
      else if (spRoll <= 4) starport = "E";
      else if (spRoll <= 6) starport = "D";
      else if (spRoll <= 8) starport = "C";
      else if (spRoll <= 10) starport = "B";
      else starport = "A";
    }

    const baseObj = {
      id: options.id || crypto.randomUUID(),
      hex,
      name,
      starport,
      size,
      atmosphere,
      hydrographics,
      population,
      government,
      lawLevel,
      techLevel: null,
      gasGiant,
      allegiance: String(options.allegiance || "Independent"),
      travelZone: "Normal",
      bases: [],
      tradeCodes: [],
      hiddenFromPlayers: Boolean(options.hiddenFromPlayers),
      notes: String(options.notes || "")
    };

    if (population > 0) {
      const tlRoll = rollDice(1).total + getTechLevelDms(baseObj);
      const minTl = getMinimumTechLevel(baseObj);
      baseObj.techLevel = clamp(Math.max(minTl, tlRoll), 0, 15);
    }

    baseObj.tradeCodes = computeTradeCodes(baseObj);

    const bases = [];
    if (["A", "B"].includes(starport) && rollDice(2).total >= 8) bases.push("N");
    if (["A", "B", "C"].includes(starport)) {
      const rRoll = rollDice(2).total + (starport === "A" ? -2 : 0);
      if (rRoll >= 10) bases.push("R");
    }
    if (["A", "B", "C", "D"].includes(starport)) {
      const sDm = starport === "A" ? -3 : starport === "B" ? -2 : starport === "C" ? -1 : 0;
      if (rollDice(2).total + sDm >= 7) bases.push("S");
    }
    if (starport !== "X" && starport !== "A" && !bases.includes("N")) {
      if (rollDice(2).total >= 12) bases.push("P");
    }
    baseObj.bases = bases;
    baseObj.travelZone = suggestTravelZone(baseObj);

    return baseObj;
  }

  // Standard 0101-0810 subsector offset hex math (even columns shifted down 1/2 hex)
  function parseHexCoords(hex) {
    const clean = String(hex || "0101").padStart(4, "0");
    const col = clamp(Number(clean.slice(0, 2)) || 1, 1, 8);
    const row = clamp(Number(clean.slice(2, 4)) || 1, 1, 10);
    return { col, row };
  }

  function hexDistance(hexA, hexB) {
    const a = parseHexCoords(hexA);
    const b = parseHexCoords(hexB);
    const ax = a.col - 1;
    const ay = a.row - 1;
    const bx = b.col - 1;
    const by = b.row - 1;
    // Even-q vertical layout (col 2,4,6,8 shifted down)
    const aq = ax;
    const ar = ay - Math.floor(ax / 2);
    const bq = bx;
    const br = by - Math.floor(bx / 2);
    const dq = aq - bq;
    const dr = ar - br;
    return Math.round((Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2);
  }

  function computeSubsectorRoutes(worlds) {
    const routes = [];
    const seenPairs = new Set();
    const visibleWorlds = (worlds || []).filter(Boolean);

    const addRoute = (a, b, type) => {
      const pairKey = [a.id, b.id, type].sort().join(":");
      if (seenPairs.has(pairKey)) return;
      seenPairs.add(pairKey);
      routes.push({
        id: crypto.randomUUID(),
        fromWorldId: a.id,
        toWorldId: b.id,
        fromHex: a.hex,
        toHex: b.hex,
        type, // "comm" | "trade"
        hiddenFromPlayers: Boolean(a.hiddenFromPlayers || b.hiddenFromPlayers)
      });
    };

    // Communication Lines: Class A, Class B, and Naval Bases within max jump of highest-TL comm node (up to 4 parsecs)
    const commNodes = visibleWorlds.filter((w) => ["A", "B"].includes(w.starport) || (w.bases || []).includes("N"));
    const maxCommTl = commNodes.reduce((m, w) => Math.max(m, Number(w.techLevel || 0)), 9);
    const maxJump = maxCommTl >= 15 ? 4 : maxCommTl >= 13 ? 3 : maxCommTl >= 11 ? 2 : 1;

    if (commNodes.length > 1) {
      // Prim-like nearest neighbor spanning links plus close redundancies
      const connected = new Set([commNodes[0].id]);
      let guard = 0;
      while (connected.size < commNodes.length && guard++ < 100) {
        let bestEdge = null;
        for (const a of commNodes) {
          if (!connected.has(a.id)) continue;
          for (const b of commNodes) {
            if (connected.has(b.id)) continue;
            const d = hexDistance(a.hex, b.hex);
            if (d <= maxJump && (!bestEdge || d < bestEdge.dist)) {
              bestEdge = { a, b, dist: d };
            }
          }
        }
        if (!bestEdge) {
          const next = commNodes.find((w) => !connected.has(w.id));
          if (!next) break;
          connected.add(next.id);
        } else {
          addRoute(bestEdge.a, bestEdge.b, "comm");
          connected.add(bestEdge.b.id);
        }
      }
    }

    // Trade Routes: paired Trade Codes within 4 hexes reachable via Jump-2 steps
    const pairsRow1A = ["Ht", "In"];
    const pairsRow1B = ["As", "De", "Ic", "Ni"];
    const pairsRow2A = ["Hi", "Ri"];
    const pairsRow2B = ["Ag", "Ga", "Wa"];

    const matchesTradePair = (a, b) => {
      const ca = a.tradeCodes || [];
      const cb = b.tradeCodes || [];
      const row1 = (ca.some((t) => pairsRow1A.includes(t)) && cb.some((t) => pairsRow1B.includes(t)))
        || (cb.some((t) => pairsRow1A.includes(t)) && ca.some((t) => pairsRow1B.includes(t)));
      const row2 = (ca.some((t) => pairsRow2A.includes(t)) && cb.some((t) => pairsRow2B.includes(t)))
        || (cb.some((t) => pairsRow2A.includes(t)) && ca.some((t) => pairsRow2B.includes(t)));
      return row1 || row2;
    };

    const hasJump2Path = (start, end) => {
      if (hexDistance(start.hex, end.hex) <= 2) return true;
      const visited = new Set([start.id]);
      const queue = [{ world: start, totalDist: 0 }];
      while (queue.length) {
        const cur = queue.shift();
        for (const next of visibleWorlds) {
          if (visited.has(next.id)) continue;
          const step = hexDistance(cur.world.hex, next.hex);
          if (step <= 2) {
            if (next.id === end.id) return true;
            if (hexDistance(start.hex, next.hex) <= 4) {
              visited.add(next.id);
              queue.push({ world: next, totalDist: cur.totalDist + step });
            }
          }
        }
      }
      return false;
    };

    for (let i = 0; i < visibleWorlds.length; i += 1) {
      for (let j = i + 1; j < visibleWorlds.length; j += 1) {
        const a = visibleWorlds[i];
        const b = visibleWorlds[j];
        if (hexDistance(a.hex, b.hex) <= 4 && matchesTradePair(a, b) && hasJump2Path(a, b)) {
          addRoute(a, b, "trade");
        }
      }
    }

    return routes;
  }

  function generateSubsector(options = {}) {
    const name = String(options.name || "Frontier Subsector").trim() || "Frontier Subsector";
    const presenceTarget = clamp(Number(options.presenceTarget || 4), 2, 6);
    const gasGiantTarget = clamp(Number(options.gasGiantTarget || 5), 2, 12);
    const usedNames = new Set();
    const worlds = [];

    for (let col = 1; col <= 8; col += 1) {
      for (let row = 1; row <= 10; row += 1) {
        if (rollDice(1).total < presenceTarget) continue;
        const hex = `${String(col).padStart(2, "0")}${String(row).padStart(2, "0")}`;
        let candidate = WORLD_NAME_POOL.find((n) => !usedNames.has(n));
        if (!candidate) {
          candidate = `System ${hex}`;
        } else {
          // Pick randomly from unused names for variety
          const available = WORLD_NAME_POOL.filter((n) => !usedNames.has(n));
          candidate = available[Math.floor(Math.random() * available.length)] || `System ${hex}`;
        }
        usedNames.add(candidate);
        worlds.push(generateRandomWorld({
          hex,
          name: candidate,
          gasGiant: rollDice(2).total >= gasGiantTarget
        }));
      }
    }

    return {
      subsectorName: name,
      worlds,
      routes: computeSubsectorRoutes(worlds)
    };
  }

  // ---------------------------------------------------------------------------
  // SPECULATIVE TRADE & SMUGGLING DATA & HELPERS (Rules/Trade and Smuggling.md)
  // ---------------------------------------------------------------------------
  const COMMON_GOODS = [
    { id: "cg-consumables", name: "Basic Consumable Goods", basePrice: 1000, tonsFormula: "2D*5", purchaseDms: { Ag: 3, Ga: 2 }, saleDms: { Hi: 1, Ri: 2 }, kind: "common", illegal: false },
    { id: "cg-electronics", name: "Basic Electronics", basePrice: 25000, tonsFormula: "2D*5", purchaseDms: { Ht: 2, In: 4 }, saleDms: { Ni: 2, Po: 1 }, kind: "common", illegal: false },
    { id: "cg-parts", name: "Basic Machine Parts", basePrice: 1000, tonsFormula: "2D*5", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Na: 1, Ni: 2 }, kind: "common", illegal: false },
    { id: "cg-manufactured", name: "Basic Manufactured Goods", basePrice: 20000, tonsFormula: "2D*5", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Ag: 1, Ni: 2 }, kind: "common", illegal: false },
    { id: "cg-raw", name: "Basic Raw Materials", basePrice: 5000, tonsFormula: "2D*5", purchaseDms: { As: 3, Ni: 1 }, saleDms: { In: 2, Ri: 2 }, kind: "common", illegal: false },
    { id: "cg-ore", name: "Common Unrefined Ore", basePrice: 2000, tonsFormula: "2D*5", purchaseDms: { As: 2, Va: 1 }, saleDms: { In: 2, Na: 1 }, kind: "common", illegal: false }
  ];

  const TRADE_GOODS = {
    "11": { d66: "11", name: "Advanced Electronics", basePrice: 100000, tonsFormula: "1D*5", purchaseDms: { Ht: 2, In: 4 }, saleDms: { Ni: 2, Po: 1 }, illegal: false },
    "12": { d66: "12", name: "Advanced Manufactured Goods", basePrice: 200000, tonsFormula: "1D*5", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Lo: 1, Ni: 2 }, illegal: false },
    "13": { d66: "13", name: "Agricultural Equipment", basePrice: 150000, tonsFormula: "1D", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Ag: 2, Ga: 1 }, illegal: false },
    "14": { d66: "14", name: "Animal Products", basePrice: 1500, tonsFormula: "4D*5", purchaseDms: { Ag: 2, Ga: 3 }, saleDms: { Hi: 2, Ri: 1 }, illegal: false },
    "15": { d66: "15", name: "Collectibles", basePrice: 50000, tonsFormula: "1D", purchaseDms: { In: 2, Hi: 3 }, saleDms: { Hi: 2, Ni: 1 }, illegal: false },
    "16": { d66: "16", name: "Computers", basePrice: 150000, tonsFormula: "2D", purchaseDms: { Ht: 3, In: 2 }, saleDms: { Na: 1, Ni: 2 }, illegal: false },
    "21": { d66: "21", name: "Crystals and Gems", basePrice: 20000, tonsFormula: "1D*5", purchaseDms: { Ni: 3, Ic: 2 }, saleDms: { In: 1, Ri: 2 }, illegal: false },
    "22": { d66: "22", name: "Cybernetic Parts", basePrice: 250000, tonsFormula: "1D*5", purchaseDms: { Ht: 3, Bt: 3, Ri: 2 }, saleDms: { Na: 1, Ni: 2 }, illegal: false },
    "23": { d66: "23", name: "Foodservice Equipment", basePrice: 4000, tonsFormula: "2D", purchaseDms: { In: 3, Na: 2 }, saleDms: { Ag: 1, Ni: 2 }, illegal: false },
    "24": { d66: "24", name: "Furniture", basePrice: 5000, tonsFormula: "4D", purchaseDms: { Ag: 2, Ga: 3 }, saleDms: { Hu: 1, Hi: 1, Ri: 2 }, illegal: false },
    "25": { d66: "25", name: "Gambling Devices & Equipment", basePrice: 4000, tonsFormula: "1D", purchaseDms: { Hi: 2, Ri: 3 }, saleDms: { Na: 2, Ni: 1 }, illegal: false },
    "26": { d66: "26", name: "Grav Vehicles", basePrice: 160000, tonsFormula: "1D", purchaseDms: { Ht: 3, Ri: 2 }, saleDms: { Ni: 2, Po: 1 }, illegal: false },
    "31": { d66: "31", name: "Grocery Products", basePrice: 6000, tonsFormula: "1D*5", purchaseDms: { Ag: 3, Ga: 2 }, saleDms: { Lo: 1, Ri: 2 }, illegal: false },
    "32": { d66: "32", name: "Household Appliances", basePrice: 12000, tonsFormula: "4D", purchaseDms: { Hi: 2, In: 3 }, saleDms: { Na: 1, Ni: 2 }, illegal: false },
    "33": { d66: "33", name: "Industrial Supplies", basePrice: 75000, tonsFormula: "2D", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Na: 1, Ni: 2 }, illegal: false },
    "34": { d66: "34", name: "Liquor", basePrice: 15000, tonsFormula: "1D*5", purchaseDms: { Ag: 3, Ga: 2 }, saleDms: { In: 1, Ri: 2 }, illegal: false },
    "35": { d66: "35", name: "Luxury Foodstuffs and Fabrics", basePrice: 150000, tonsFormula: "1D", purchaseDms: { Ag: 2, Ga: 3 }, saleDms: { In: 1, Ri: 2 }, illegal: false },
    "36": { d66: "36", name: "Manufacturing Equipment", basePrice: 750000, tonsFormula: "1D*5", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Na: 1, Ni: 2 }, illegal: false },
    "41": { d66: "41", name: "Medical Equipment", basePrice: 50000, tonsFormula: "1D*5", purchaseDms: { Ht: 2, Ri: 3 }, saleDms: { Hi: 1, In: 2 }, illegal: false },
    "42": { d66: "42", name: "Petrochemicals", basePrice: 10000, tonsFormula: "2D*5", purchaseDms: { Na: 2, Fl: 3 }, saleDms: { Ag: 1, In: 2 }, illegal: false },
    "43": { d66: "43", name: "Pharmaceuticals", basePrice: 100000, tonsFormula: "1D", purchaseDms: { Ht: 3, Wa: 2 }, saleDms: { Lo: 1, Ri: 1 }, illegal: false },
    "44": { d66: "44", name: "Complex Chemical Compounds", basePrice: 7000, tonsFormula: "4D*5", purchaseDms: { In: 2, Ri: 3 }, saleDms: { Ni: 2, Va: 1 }, illegal: false },
    "45": { d66: "45", name: "Precious Metals", basePrice: 50000, tonsFormula: "1D", purchaseDms: { As: 3, Ic: 2 }, saleDms: { In: 1, Ri: 2 }, illegal: false },
    "46": { d66: "46", name: "Radioactives", basePrice: 1000000, tonsFormula: "1D", purchaseDms: { As: 2, Ni: 3 }, saleDms: { In: 2, Ht: 1 }, illegal: false },
    "51": { d66: "51", name: "Robots and Drones", basePrice: 500000, tonsFormula: "1D*5", purchaseDms: { Ht: 3, Ri: 2 }, saleDms: { Ni: 1, Ri: 2 }, illegal: false },
    "52": { d66: "52", name: "Scientific Equipment", basePrice: 50000, tonsFormula: "1D*5", purchaseDms: { Ht: 3, Ri: 2 }, saleDms: { Hi: 2, Ni: 1 }, illegal: false },
    "53": { d66: "53", name: "Survival Gear", basePrice: 4000, tonsFormula: "2D", purchaseDms: { Ga: 1, Ri: 2 }, saleDms: { Fl: 2, Va: 1 }, illegal: false },
    "54": { d66: "54", name: "Textiles", basePrice: 3000, tonsFormula: "3D*5", purchaseDms: { Ag: 3, Ni: 2 }, saleDms: { Na: 1, Ri: 2 }, illegal: false },
    "55": { d66: "55", name: "Uncommon Raw Materials", basePrice: 50000, tonsFormula: "2D*5", purchaseDms: { Ag: 3, Ni: 2 }, saleDms: { In: 2, Na: 1 }, illegal: false },
    "56": { d66: "56", name: "Uncommon Unrefined Ores", basePrice: 20000, tonsFormula: "2D*5", purchaseDms: { As: 2, Va: 1 }, saleDms: { In: 2, Na: 1 }, illegal: false },
    "61": { d66: "61", name: "Illicit Luxury Goods", basePrice: 150000, tonsFormula: "1D", purchaseDms: { Ag: 2, Ga: 3 }, saleDms: { In: 4, Ri: 6 }, illegal: true },
    "62": { d66: "62", name: "Illicit Pharmaceuticals", basePrice: 100000, tonsFormula: "1D", purchaseDms: { Ht: 3, Wa: 2 }, saleDms: { In: 6, Ri: 4 }, illegal: true },
    "63": { d66: "63", name: "Medical Research Material", basePrice: 50000, tonsFormula: "1D*5", purchaseDms: { Ht: 2, Ri: 3 }, saleDms: { In: 6, Na: 4 }, illegal: true },
    "64": { d66: "64", name: "Illegal Military Equipment", basePrice: 150000, tonsFormula: "2D", purchaseDms: { Ht: 3, In: 2 }, saleDms: { Hi: 6, Ni: 4 }, illegal: true },
    "65": { d66: "65", name: "Illegal Weapons and Armor", basePrice: 30000, tonsFormula: "2D", purchaseDms: { In: 3, Ri: 2 }, saleDms: { Ni: 6, Po: 4 }, illegal: true },
    "66": { d66: "66", name: "Highly Unusual Cargo", basePrice: 100000, tonsFormula: "1D", purchaseDms: {}, saleDms: {}, illegal: false, unusual: true }
  };

  const MODIFIED_PRICE_TABLE = {
    2: { purchase: 200, sale: 40 },
    3: { purchase: 180, sale: 50 },
    4: { purchase: 160, sale: 60 },
    5: { purchase: 140, sale: 70 },
    6: { purchase: 120, sale: 80 },
    7: { purchase: 110, sale: 90 },
    8: { purchase: 100, sale: 100 },
    9: { purchase: 90, sale: 110 },
    10: { purchase: 80, sale: 120 },
    11: { purchase: 70, sale: 130 },
    12: { purchase: 60, sale: 140 },
    13: { purchase: 50, sale: 150 },
    14: { purchase: 40, sale: 160 },
    15: { purchase: 30, sale: 180 },
    16: { purchase: 20, sale: 200 }
  };

  const LOCAL_BROKERS = [
    { dm: 0, commission: 0, minStarport: "X", label: "No Broker (0%)" },
    { dm: 1, commission: 0.05, minStarport: "E", label: "Broker DM+1 (5%, Starport E+)" },
    { dm: 2, commission: 0.10, minStarport: "C", label: "Broker DM+2 (10%, Starport C+)" },
    { dm: 3, commission: 0.15, minStarport: "B", label: "Broker DM+3 (15%, Starport B+)" },
    { dm: 4, commission: 0.20, minStarport: "A", label: "Broker DM+4 (20%, Starport A)" }
  ];

  const ZONE_TRADE_MODIFIERS = {
    Normal: { zone: "Normal", safety: "Secure", purchaseDm: 0, saleDm: 0 },
    Amber: { zone: "Amber", safety: "Independent", purchaseDm: 1, saleDm: 0 },
    Red: { zone: "Red", safety: "Dangerous", purchaseDm: 3, saleDm: 2 }
  };

  const PROBLEM_DEAL_TABLES = {
    why: {
      low: [
        "The cargo already belongs to someone else.",
        "Trading in this good is strictly regulated.",
        "The local rulers seize the cargo.",
        "The cargo is intentionally damaged.",
        "All ships are grounded until further notice.",
        "Violence erupts at the starport!"
      ],
      high: [
        "The market is flooded / emptied of goods.",
        "The payment is less than what was promised.",
        "The cargo must be collected from an inaccessible location.",
        "The cargo is much more valuable than originally thought!",
        "The local criminal element is interested in the cargo.",
        "The PCs break a cultural taboo."
      ]
    },
    antagonist: {
      low: [
        "Organized crime boss",
        "Customs official",
        "Palace courtier",
        "Corrupt dockworkers",
        "Military officer",
        "Environmental activists"
      ],
      high: [
        "Terrorist cell",
        "Shrewd commodities merchant",
        "Corrupt Broker",
        "Bandits",
        "Relic Hunters",
        "Concerned religious leaders"
      ]
    },
    complication: {
      low: [
        "Another Antagonist gets involved and considers the PCs an enemy.",
        "A natural disaster strikes.",
        "Critical equipment fails.",
        "The PCs are implicated as Antagonists themselves.",
        "The PCs' allies betray them.",
        "A Contact requires urgent assistance."
      ],
      high: [
        "The Antagonist's cause is just.",
        "The cargo is contaminated with a virulent plague.",
        "The PCs discover that they are on the wrong side of a trade war.",
        "Inclement weather makes cargo loading and flying dangerous.",
        "Local law enforcement takes an unhealthy interest in the PCs' vessel, cargo, or activities.",
        "The cargo is dangerous, illegal, and powerful."
      ]
    }
  };

  const CARGO_TAGS = {
    "11": "Exceptionally valuable in the neighboring starport because the regular shipment was lost, and now everyone is desperate for it.",
    "12": "Produced by a corporation that has a bad reputation for swindling the local star cluster's inhabitants. Selling this to nearby planets might cause significant problems.",
    "13": "Contaminated with a hallucinogenic mould or fungus. Not lethal, but anyone exposed will be a hilarious liability for an entire watch.",
    "14": "Of notoriously low quality or workmanship. Refined metals have impurities, foodstuffs are off-color, and computer parts are unreliable.",
    "15": "Comprised of grey market goods that need offloading discreetly and quickly. Criminals, law enforcement, and the manufacturer are all looking for these pallets.",
    "16": "Labelled incorrectly. Upon close examination, the PCs discover that the cargo is entirely something else.",
    "21": "The key piece of evidence in an investigation. Law enforcement is very interested in recovering this cargo without compensating anyone.",
    "22": "Sought after by a local broker who is aggressively cornering the market to drive up prices.",
    "23": "Religiously significant to a militant order of clergy who take offense when the PCs handle the cargo improperly.",
    "24": "Infested with a parasitic alien life form inside a badly sealed cargo container.",
    "25": "Owned by a powerful third party. The PCs are unwittingly stealing from a corporation, crime syndicate, or mercenary outfit!",
    "26": "Part of a long-term sting operation. Discreet tracking devices are embedded in the cargo so law enforcement can monitor criminal migration patterns.",
    "31": "Equipped with hidden cameras for a reality TV show about the lives of space pirates, criminals, and ne'er-do-wells.",
    "32": "Coated in a unique preservative. It stinks, it stains, and it is mildly toxic.",
    "33": "Infected with a disease. Exposure will result in terrible symptoms for 1D days.",
    "34": "Politically valuable: a faction on a nearby world wants this cargo to show it can deliver what people want.",
    "35": "Exceptionally badly packed. Any violent or sudden movement (combat, atmospheric re-entry) spills cargo everywhere.",
    "36": "Utterly mundane, but markings indicate it comes from a legendary ship once thought lost.",
    "41": "A dry run for a terror attack. A hidden recorder gathers intelligence for future bombers.",
    "42": "Fraudulently labelled. Filled with illegal goods — drugs, weapons, or sapient beings in unsafe medically induced comas.",
    "43": "Illegal to transport to any system under interstellar peace treaty.",
    "44": "Very perishable foodstuffs that must be stored at exact temperatures or it will spoil.",
    "45": "A front for stolen cultural relics from a museum. Both the museum and the culture are looking to reclaim them.",
    "46": "Accompanied by a message to the ship's crew: someone from their past is gunning for them.",
    "51": "Too fragile for regular cargo bay storage. Must be kept in a very inconvenient and obvious location on the ship.",
    "52": "Packed in dangerous materials that react badly with a particulate in the destination world's atmosphere.",
    "53": "Coated in an allergen that will cause a medical emergency among the natives of the next world visited.",
    "54": "Object of interest to a starport cargomaster or administrator; red tape holds up loading until appeased.",
    "55": "Infested with mold. 1D6 x 10% of the goods are ruined.",
    "56": "Subjected to a newly instituted tariff that erodes legal profit margins.",
    "61": "A religious taboo on this world. If a native sees it loaded, the crew is shunned until undergoing a brutal purification ritual.",
    "62": "Never bought or sold outside the purview of a local corporate cartel.",
    "63": "Annoying a local oligarch, who lets the crew know they will be by soon to collect it.",
    "64": "Stolen out of the crates from the starport before it can be loaded onto the ship!",
    "65": "Of higher quality than normal, attracting undue attention from criminals, corporate agents, and port grafters.",
    "66": "Totally normal and innocuous. Nothing is wrong. You can breathe easy."
  };

  function rollTonsFormula(formula) {
    const match = String(formula || "1D").trim().match(/^(\d+)D(?:\*(\d+))?$/i);
    if (!match) return 5;
    const diceCount = Number(match[1]) || 1;
    const mult = Number(match[2] || 1);
    return rollDice(diceCount).total * mult;
  }

  function getHighestTradeCodeDm(worldTradeCodes, dmMap) {
    if (!dmMap || typeof dmMap !== "object") return { dm: 0, matchedCode: "" };
    const codes = Array.isArray(worldTradeCodes) ? worldTradeCodes : [];
    let bestDm = 0;
    let matchedCode = "";
    codes.forEach((code) => {
      const val = Number(dmMap[code] || 0);
      if (val > bestDm) {
        bestDm = val;
        matchedCode = code;
      }
    });
    return { dm: bestDm, matchedCode };
  }

  function getModifiedPricePercent(totalRoll, mode = "purchase") {
    const clamped = clamp(Math.round(Number(totalRoll) || 8), 2, 16);
    const row = MODIFIED_PRICE_TABLE[clamped] || MODIFIED_PRICE_TABLE[8];
    return mode === "sale" ? row.sale : row.purchase;
  }

  function generateSupplierMarket(starportClass = "C", includeIllegal = false) {
    const sp = String(starportClass || "C").toUpperCase();
    const portDm = sp === "A" ? 4 : sp === "B" ? 2 : sp === "C" ? 1 : sp === "E" ? -2 : 0;
    const numTradeGoods = Math.max(1, rollDice(1).total + portDm);

    const commonLots = COMMON_GOODS.map((g) => ({
      id: crypto.randomUUID(),
      sourceId: g.id,
      name: g.name,
      kind: "common",
      basePrice: g.basePrice,
      tonsAvailable: rollTonsFormula(g.tonsFormula),
      purchaseDms: g.purchaseDms,
      saleDms: g.saleDms,
      illegal: false,
      unusual: false
    }));

    const tradeLots = [];
    let safety = 0;
    while (tradeLots.length < numTradeGoods && safety++ < 40) {
      const { code } = rollD66();
      const entry = TRADE_GOODS[code];
      if (!entry) continue;
      if (entry.illegal && !includeIllegal) continue;
      tradeLots.push({
        id: crypto.randomUUID(),
        d66: code,
        name: entry.name,
        kind: "spec",
        basePrice: entry.basePrice,
        tonsAvailable: rollTonsFormula(entry.tonsFormula),
        purchaseDms: entry.purchaseDms,
        saleDms: entry.saleDms,
        illegal: Boolean(entry.illegal),
        unusual: Boolean(entry.unusual)
      });
    }

    return {
      starportClass: sp,
      includeIllegal: Boolean(includeIllegal),
      commonLots,
      tradeLots
    };
  }

  function rollProblemWithDeal() {
    const pick = (tbl) => {
      const bracketRoll = rollDice(1).total;
      const itemRoll = rollDice(1).total;
      const list = bracketRoll <= 3 ? tbl.low : tbl.high;
      return {
        bracketRoll,
        itemRoll,
        text: list[itemRoll - 1]
      };
    };
    const why = pick(PROBLEM_DEAL_TABLES.why);
    const antagonist = pick(PROBLEM_DEAL_TABLES.antagonist);
    const complication = pick(PROBLEM_DEAL_TABLES.complication);
    return {
      why,
      antagonist,
      complication,
      summary: `${why.text} Antagonist: ${antagonist.text}. Complication: ${complication.text}`
    };
  }

  function rollCargoTag() {
    const { code } = rollD66();
    return { d66: code, text: CARGO_TAGS[code] || CARGO_TAGS["66"] };
  }

  window.WorldRules = {
    toUwpHex,
    fromUwpHex,
    formatUwp,
    parseUwpString,
    TECH_LEVELS,
    WORLD_SIZES,
    WORLD_ATMOSPHERES,
    WORLD_GOVERNMENTS,
    WORLD_LAW_LEVELS,
    WORLD_STARPORTS,
    WORLD_BASES,
    TRADE_CODE_DEFS,
    computeTradeCodes,
    getMinimumTechLevel,
    getTechLevelDms,
    suggestTravelZone,
    formatWorldPresentation,
    generateRandomWorld,
    generateSubsector,
    computeSubsectorRoutes,
    hexDistance,
    COMMON_GOODS,
    TRADE_GOODS,
    MODIFIED_PRICE_TABLE,
    LOCAL_BROKERS,
    ZONE_TRADE_MODIFIERS,
    PROBLEM_DEAL_TABLES,
    CARGO_TAGS,
    rollTonsFormula,
    getHighestTradeCodeDm,
    getModifiedPricePercent,
    generateSupplierMarket,
    rollProblemWithDeal,
    rollCargoTag
  };
})();
