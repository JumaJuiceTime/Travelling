"use strict";

const JUMP_FUEL_RATIO = 0.1;
const JUMP_PLOT_TARGET = 6;
const JUMP_PLOT_RUSH_TARGET = 10;
const JUMP_ENGAGE_TARGET = 8;
const JUMP_FAILURE_THRESHOLD = 0;

const INTERPLANETARY_TRAVEL_TIMES = {
  "Planetoid Jump Point": ["10m", "7m", "6m", "5m", "5m", "4m"],
  "Ground to Planetary Orbit": ["33m", "23m", "19m", "16m", "14m", "13m"],
  "Ground to Typical Planetary Jump Point": ["5h 30m", "4h", "3h", "3h", "2h 30m", "2h"],
  "Small Gas Giant to Jump Point": ["12h", "8h", "7h", "6h", "5h 30m", "5h"],
  "Large Gas Giant to Jump Point": ["17h", "12h", "10h", "9h", "8h", "7h"],
  "Planet to Close Neighbor": ["1d 13h", "1d 2h", "22h", "19h", "17h", "15h"],
  "Planet to Far Neighbor": ["3d 17h", "2d 15h", "2d 3h", "1d 20h", "1d 16h", "1d 12h"],
  "Mainworld to Close Gas Giant": ["5d 16h", "4d", "3d 7h", "2d 20h", "2d 13h", "2d 8h"],
  "Mainworld to Far Gas Giant": ["6d 23h", "4d 22h", "4d", "3d 11h", "3d 3h", "2d 20h"]
};

const FUEL_PRICES = {
  refined: 500,
  unrefined: 100
};

const CREW_SALARIES = {
  captain: 6000,
  pilot: 6000,
  sensorOp: 3000,
  engineer: 4000,
  medic: 3000,
  purser: 3000,
  gunner: 1000,
  security: 1000,
  steward: 1000
};

const PASSAGE_PRICES = {
  high: 10000,
  middle: 8000,
  steerage: 3000,
  low: 1000
};

const FREIGHT_RATE = 1000;
const MAIL_RATE = 25000;
const CHARTER_INSYSTEM_RATE = 4;
const CHARTER_INTERSTELLAR_CARGO = 3000;
const CHARTER_INTERSTELLAR_STATEROOM = 24000;
const CHARTER_INTERSTELLAR_LOWBERTH = 3000;

const LIFE_SUPPORT_STANDARD = 2000;
const LIFE_SUPPORT_LUXURY = 4000;
const LIFE_SUPPORT_LOW_BERTH = 100;
const LIFE_SUPPORT_BULK_PER_TON = 34000;
const LIFE_SUPPORT_BULK_PERSONS_PER_TON = 20;

const PORT_FEE_BERTH_6_DAYS = 100;
const PORT_FEE_PER_DAY_AFTER = 100;

const MAINTENANCE_RATE = 0.001;

const MORTGAGE_DIVISOR = 320;
const MORTGAGE_MONTHS = 480;

function getTravelTime(destination, accelerationG) {
  const row = INTERPLANETARY_TRAVEL_TIMES[destination];
  if (!row) return null;
  const index = Math.max(1, Math.min(6, accelerationG)) - 1;
  return row[index];
}

function getRequiredFuelTons(hullVolumeTons, parsecs) {
  return hullVolumeTons * JUMP_FUEL_RATIO * parsecs;
}

function getFuelCost(fuelTons, fuelType) {
  const price = FUEL_PRICES[fuelType] || FUEL_PRICES.unrefined;
  return fuelTons * price;
}

function getJumpPlotResult({ roll, pilotingSkill, eduDm, parsecs, rushed }) {
  const target = rushed ? JUMP_PLOT_RUSH_TARGET : JUMP_PLOT_TARGET;
  const total = roll + pilotingSkill + eduDm - parsecs;
  return { total, target, effect: total - target, success: total >= target };
}

function getEngageDriveResult({ roll, engineeringSkill, eduDm }) {
  const total = roll + engineeringSkill + eduDm;
  return { total, target: JUMP_ENGAGE_TARGET, effect: total - JUMP_ENGAGE_TARGET, success: total >= JUMP_ENGAGE_TARGET };
}

function getJumpThrowResult({ roll, engageEffect, plotDaysOld, driveDamaged, unrefinedFuel, nearWell, plotValid }) {
  if (!plotValid) {
    return { total: null, dm: 0, misjump: true, reason: "bad jump plot" };
  }
  let dm = engageEffect;
  dm += plotDaysOld * -1;
  if (driveDamaged) dm += -2;
  if (unrefinedFuel) dm += -2;
  if (nearWell) dm += -8;
  const total = roll + dm;
  return { total, dm, misjump: total <= JUMP_FAILURE_THRESHOLD, reason: total <= JUMP_FAILURE_THRESHOLD ? "throw failed" : null };
}

function getMisjumpDistance(dieA, dieB) {
  return dieA * dieB;
}

function getMonthlyMortgage(shipCostMCr) {
  return (shipCostMCr * 1000000) / MORTGAGE_DIVISOR;
}

function getAnnualMaintenance(shipCostMCr) {
  return shipCostMCr * 1000000 * MAINTENANCE_RATE;
}

function getMonthlyLifeSupport(crewAndPassengers, lowBerthOccupants, luxury) {
  const standard = crewAndPassengers * (luxury ? LIFE_SUPPORT_LUXURY : LIFE_SUPPORT_STANDARD);
  return standard + lowBerthOccupants * LIFE_SUPPORT_LOW_BERTH;
}

function getMonthlyCrewSalaries(crewCounts) {
  let total = 0;
  for (const [role, count] of Object.entries(crewCounts)) {
    if (CREW_SALARIES[role]) total += CREW_SALARIES[role] * count;
  }
  return total;
}

function getPassengerRevenue({ parsecs, high, middle, steerage, low }) {
  return (high || 0) * PASSAGE_PRICES.high * parsecs
    + (middle || 0) * PASSAGE_PRICES.middle * parsecs
    + (steerage || 0) * PASSAGE_PRICES.steerage * parsecs
    + (low || 0) * PASSAGE_PRICES.low * parsecs;
}

function getFreightRevenue(parsecs, tons) {
  return tons * FREIGHT_RATE * parsecs;
}

function getMailRevenue(parsecs, tons) {
  return tons * MAIL_RATE * parsecs;
}

function getInSystemCharterRevenue(shipTons, hours) {
  return CHARTER_INSYSTEM_RATE * shipTons * Math.max(12, hours);
}

function getInterstellarCharterRevenue({ cargoTons, staterooms, lowBerths }) {
  return cargoTons * CHARTER_INTERSTELLAR_CARGO
    + staterooms * CHARTER_INTERSTELLAR_STATEROOM
    + lowBerths * CHARTER_INTERSTELLAR_LOWBERTH;
}

const FREIGHT_PASSENGER_TABLE = {
  A: { freightDice: [3, 10], highDice: [3], middleDice: [3], steerageDice: [4], lowDice: [3, 3] },
  B: { freightDice: [3, 5], highDice: [2], middleDice: [3], steerageDice: [4], lowDice: [3, 3] },
  C: { freightDice: [3, 2], highDice: [1], middleDice: [2], steerageDice: [3], lowDice: [3] },
  D: { freightDice: [3], highDice: [], middleDice: [1], steerageDice: [2], lowDice: [2] },
  E: { freightDice: [1], highDice: [], middleDice: [1], steerageDice: [1], lowDice: [1] },
  X: { freightDice: [], highDice: [], middleDice: [], steerageDice: [], lowDice: [] }
};

function rollDicePool(dice) {
  return dice.reduce((sum, [count, multiplier]) => {
    let roll = 0;
    for (let i = 0; i < count; i++) roll += Math.floor(Math.random() * 6) + 1;
    return sum + roll * (multiplier || 1);
  }, 0);
}

function rollSingleDie() {
  return Math.floor(Math.random() * 6) + 1;
}

function getAvailableFreightPassengers(starportClass) {
  const entry = FREIGHT_PASSENGER_TABLE[starportClass];
  if (!entry) return { freight: 0, high: 0, middle: 0, steerage: 0, low: 0 };
  const toDice = (arr) => arr.length ? [arr] : [];
  return {
    freight: rollDicePool(toDice(entry.freightDice)),
    high: rollDicePool(toDice(entry.highDice)),
    middle: rollDicePool(toDice(entry.middleDice)),
    steerage: rollDicePool(toDice(entry.steerageDice)),
    low: rollDicePool(toDice(entry.lowDice))
  };
}
