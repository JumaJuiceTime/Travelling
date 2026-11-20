# Jump Operations: Integration Notes for Copilot

Source: Rules/Ships/Starship Operations.md

## What changed since the last version of this file

The ship builder (`ship-builder.js` + `ship-data.js`) is now fully integrated into the app. The Ships nav button is enabled, `showView` handles three views, and `ShipManager` exposes `getSaved()` and `count()`. This update rewrites the jump calculator to integrate with the ship builder rather than being a standalone form.

## Scope of this pass

1. **Interplanetary travel times** — lookup table by destination and maneuver rating (1G–6G).
2. **Jump fuel and cost** — 10% of hull volume per parsec, with refined (Cr500/ton) or unrefined (Cr100/ton) pricing.
3. **Jump procedure** — three steps: plot (Piloting/EDU 6+, or 10+ rushed), engage drive (Engineering/EDU 8+), jump throw (2D + DMs).
4. **Misjump** — result of 0 or less, or a bad plot, triggers a misjump. Includes the 1D x 1D distance roll.
5. **Ship selection** — pull hull volume, jump rating, maneuver rating, max jump, and cost from a saved ship design via `ShipManager.getSaved()` and `calculateShipDesign()`.
6. **Expense and revenue helpers** — functions for mortgage, maintenance, crew salaries, life support, passage, freight, mail, and charters. These are in `jump-rules.js` but not yet wired to a UI.

Not included yet: the Available Freight and Passengers table UI, crew salary calculator UI, or sensor/detection UI. Those functions exist in `jump-rules.js` and can be wired in a later pass.

## Integration steps

### 1. Add two new script files

Create `jump-rules.js` and `jump-view.js` in the project root (next to `ship-builder.js`).

### 2. Load them in index.html

After the existing `ship-builder.js` script tag, add:

```html
<script src="jump-rules.js" defer></script>
<script src="jump-view.js" defer></script>
```

The load order matters: `jump-view.js` calls `rollTwoD6()` from `app.js`, `ShipManager` and `calculateShipDesign` from `ship-builder.js`, and `SHIP_ELECTRONICS` from `ship-builder.js`.

### 3. Add the jump operations section to the Ships view

In `index.html`, inside `<section id="ships-view">`, add this block after the common designs section's closing `</section>` and before the ships-view closing `</section>`:

```html
<section class="roster-section" aria-labelledby="jump-ops-title">
  <div class="section-heading">
    <div>
      <p class="eyebrow">STARSHIP OPERATIONS</p>
      <h2 id="jump-ops-title">Jump calculator</h2>
    </div>
  </div>

  <form class="ship-jump-ops-form" id="jump-ops-form" autocomplete="off">
    <fieldset class="jump-ops-fieldset">
      <legend>Ship selection</legend>
      <div class="form-grid">
        <label class="field field-wide">
          <span>Select a saved ship</span>
          <select id="jump-ship-select">
            <option value="">Manual entry (no saved ship)</option>
          </select>
        </label>
      </div>
    </fieldset>

    <fieldset class="jump-ops-fieldset">
      <legend>Ship and route</legend>
      <div class="form-grid">
        <label class="field"><span>Hull volume (tons)</span><input name="hullVolume" type="number" min="10" max="10000" value="200"></label>
        <label class="field"><span>Jump drive rating</span><input name="jumpRating" type="number" min="0" max="6" value="2"></label>
        <label class="field"><span>Maneuver drive (G)</span><input name="maneuverRating" type="number" min="0" max="6" value="2"></label>
        <label class="field"><span>Max jump (from computer)</span><input name="maxJump" type="number" min="0" max="6" value="2"></label>
        <label class="field"><span>Jump distance (parsecs)</span><input name="parsecs" type="number" min="1" max="6" value="1"></label>
        <label class="field"><span>Ship cost (MCr)</span><input name="shipCostMCr" type="number" min="0" step="0.01" value="0"></label>
        <label class="field"><span>Piloting skill</span><input name="pilotingSkill" type="number" min="0" max="15" value="0"></label>
        <label class="field"><span>Engineering skill</span><input name="engineeringSkill" type="number" min="0" max="15" value="0"></label>
        <label class="field"><span>EDU DM</span><input name="eduDm" type="number" min="-5" max="5" value="0"></label>
        <label class="field"><span>Fuel type</span>
          <select name="fuelType">
            <option value="refined">Refined (Cr500/ton)</option>
            <option value="unrefined">Unrefined (Cr100/ton)</option>
          </select>
        </label>
      </div>
    </fieldset>

    <fieldset class="jump-ops-fieldset">
      <legend>Jump conditions</legend>
      <div class="form-grid">
        <label class="field"><span>Days since jump plot was made</span><input name="plotDaysOld" type="number" min="0" max="30" value="0"></label>
        <label class="field field-check"><input name="rushedPlot" type="checkbox"><span>Rush the jump plot (one combat turn, target 10+)</span></label>
        <label class="field field-check"><input name="driveDamaged" type="checkbox"><span>Jump drive is damaged (DM-2)</span></label>
        <label class="field field-check"><input name="unrefinedFuel" type="checkbox"><span>Using unrefined fuel (DM-2)</span></label>
        <label class="field field-check"><input name="nearWell" type="checkbox"><span>Within 100 diameters of a planet or star (DM-8)</span></label>
      </div>
    </fieldset>

    <fieldset class="jump-ops-fieldset">
      <legend>Jump procedure</legend>
      <div class="jump-ops-step">
        <div class="jump-ops-step-controls">
          <label class="field"><span>1. Plot roll (2D)</span><input name="plotRoll" type="number" min="2" max="12"></label>
          <button class="button" type="button" data-roll-step="plot">Roll</button>
          <button class="button" type="button" data-check-step="plot">Check</button>
        </div>
        <p class="jump-ops-step-result" data-jump-step="plot"></p>
      </div>
      <div class="jump-ops-step">
        <div class="jump-ops-step-controls">
          <label class="field"><span>2. Engage drive roll (2D)</span><input name="engageRoll" type="number" min="2" max="12"></label>
          <button class="button" type="button" data-roll-step="engage">Roll</button>
          <button class="button" type="button" data-check-step="engage">Check</button>
        </div>
        <p class="jump-ops-step-result" data-jump-step="engage"></p>
      </div>
      <div class="jump-ops-step">
        <div class="jump-ops-step-controls">
          <label class="field"><span>3. Jump roll (2D)</span><input name="jumpRoll" type="number" min="2" max="12"></label>
          <button class="button" type="button" data-roll-step="jump">Roll</button>
          <button class="button" type="button" data-check-step="jump">Check</button>
        </div>
        <p class="jump-ops-step-result" data-jump-step="jump"></p>
        <div hidden data-misjump-roll>
          <button class="button" type="button" data-roll-misjump>Roll misjump distance</button>
          <p data-misjump-result></p>
        </div>
      </div>
    </fieldset>
  </form>

  <div id="jump-ops-results" class="jump-ops-results">
    <div class="jump-ops-summary" data-jump-summary></div>
    <div data-travel-times></div>
  </div>
</section>
```

### 4. Add CSS to styles.css

Append this block at the end of `styles.css`:

```css
.ship-jump-ops-form { display: grid; gap: 24px; }
.jump-ops-fieldset { display: grid; gap: 16px; margin: 0; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }
.jump-ops-fieldset legend { padding: 0 8px; color: var(--muted); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
.jump-ops-results { display: grid; gap: 20px; margin-top: 8px; }
.jump-ops-summary { color: var(--muted); font-size: 14px; line-height: 1.5; }
.jump-ops-hint { color: var(--subtle); font-size: 13px; }
.jump-ops-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.jump-ops-table th { text-align: left; padding: 8px 12px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
.jump-ops-table td { padding: 8px 12px; border-bottom: 1px solid var(--line-soft); }
.jump-ops-table td:last-child { color: var(--green); font-weight: 500; }
.jump-ops-step { display: grid; gap: 8px; padding-top: 8px; }
.jump-ops-step-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; }
.jump-ops-step-result { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
.jump-ops-step-result[data-outcome="success"] { color: var(--green); }
.jump-ops-step-result[data-outcome="failure"] { color: var(--danger); }

@media (max-width: 720px) {
  .jump-ops-fieldset { padding: 16px; }
}
```

Note: `.field-check` styles may already exist from the ship builder. If not, add:

```css
.field-check { display: flex; align-items: center; gap: 10px; }
.field-check input { width: auto; min-height: 0; accent-color: var(--green-strong); }
```

### 5. No changes needed to app.js

The Ships nav button and `showView` already handle the ships view. The jump calculator is purely additive within the existing ships-view section.

## jump-rules.js (new file)

```javascript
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
```

## jump-view.js (new file)

```javascript
"use strict";

const jumpOpsForm = document.querySelector("#jump-ops-form");
const jumpOpsResults = document.querySelector("#jump-ops-results");
const jumpOpsShipSelect = document.querySelector("#jump-ship-select");

function populateShipSelect() {
  const ships = ShipManager.getSaved();
  const current = jumpOpsShipSelect.value;
  jumpOpsShipSelect.replaceChildren();
  const manual = document.createElement("option");
  manual.value = "";
  manual.textContent = "Manual entry (no saved ship)";
  jumpOpsShipSelect.append(manual);
  ships.forEach((ship) => {
    const option = document.createElement("option");
    option.value = ship.id;
    option.textContent = `${ship.name} (${ship.design.tonnage}t, Jump ${ship.design.jump})`;
    jumpOpsShipSelect.append(option);
  });
  jumpOpsShipSelect.value = ships.some((s) => s.id === current) ? current : "";
}

function applySelectedShip() {
  const shipId = jumpOpsShipSelect.value;
  if (!shipId) return;
  const ship = ShipManager.getSaved().find((s) => s.id === shipId);
  if (!ship) return;
  const d = ship.design;
  const result = calculateShipDesign(d);
  jumpOpsForm.elements.namedItem("hullVolume").value = d.tonnage;
  jumpOpsForm.elements.namedItem("jumpRating").value = d.jump;
  jumpOpsForm.elements.namedItem("maneuverRating").value = d.maneuver;
  const electronics = SHIP_ELECTRONICS[d.electronics] || SHIP_ELECTRONICS[0];
  const maxJump = Math.min(6, electronics.maxJump + (d.advancedElectronics && electronics.maxJump ? 1 : 0));
  jumpOpsForm.elements.namedItem("maxJump").value = maxJump;
  jumpOpsForm.elements.namedItem("shipCostMCr").value = result.totalCost.toFixed(2);
  renderJumpOpsSummary();
  renderTravelTimes();
}

function readOpsNumber(name) {
  return Number(jumpOpsForm.elements.namedItem(name).value) || 0;
}

function readOpsFlag(name) {
  const el = jumpOpsForm.elements.namedItem(name);
  return el ? el.checked : false;
}

function renderTravelTimes() {
  const g = readOpsNumber("maneuverRating");
  const container = jumpOpsResults.querySelector("[data-travel-times]");
  if (g < 1) {
    container.innerHTML = "<p class=\"jump-ops-hint\">Set a maneuver rating to see interplanetary travel times.</p>";
    return;
  }
  const rows = Object.keys(INTERPLANETARY_TRAVEL_TIMES).map((dest) => {
    const time = getTravelTime(dest, g);
    return `<tr><td>${dest}</td><td>${time}</td></tr>`;
  }).join("");
  container.innerHTML = `<table class="jump-ops-table"><thead><tr><th>Destination</th><th>Travel time</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderJumpOpsSummary() {
  const hull = readOpsNumber("hullVolume");
  const jump = readOpsNumber("jumpRating");
  const parsecs = readOpsNumber("parsecs");
  const maxJump = readOpsNumber("maxJump");
  const container = jumpOpsResults.querySelector("[data-jump-summary]");
  const parts = [];
  if (jump < 1) {
    parts.push("This ship has no jump drive.");
  } else if (parsecs < 1) {
    parts.push("Enter the number of parsecs to jump.");
  } else if (parsecs > maxJump) {
    parts.push(`This jump is ${parsecs} parsecs but the ship can jump at most ${maxJump}.`);
  } else {
    const fuel = getRequiredFuelTons(hull, parsecs);
    const fuelType = jumpOpsForm.elements.namedItem("fuelType").value;
    const fuelCost = getFuelCost(fuel, fuelType);
    parts.push(`Fuel needed: ${fuel.toFixed(1)} tons of ${fuelType} hydrogen (Cr ${fuelCost.toLocaleString()}). Jump time: 1 week.`);
  }
  container.textContent = parts.join(" ");
}

function setOpsStepOutcome(step, text, success) {
  const el = jumpOpsResults.querySelector(`[data-jump-step="${step}"]`);
  el.textContent = text;
  el.dataset.outcome = success ? "success" : "failure";
}

function rollOpsStep(step) {
  const input = jumpOpsForm.elements.namedItem(`${step}Roll`);
  if (input) input.value = rollTwoD6();
}

function calculateOpsPlot() {
  const result = getJumpPlotResult({
    roll: Number(jumpOpsForm.elements.namedItem("plotRoll").value) || 0,
    pilotingSkill: readOpsNumber("pilotingSkill"),
    eduDm: readOpsNumber("eduDm"),
    parsecs: readOpsNumber("parsecs"),
    rushed: readOpsFlag("rushedPlot")
  });
  setOpsStepOutcome("plot",
    `${result.success ? "Plot ready" : "Plot failed; try again"}: total ${result.total} against ${result.target}+.`,
    result.success);
  jumpOpsForm.dataset.plotReady = String(result.success);
  return result;
}

function calculateOpsEngage() {
  const result = getEngageDriveResult({
    roll: Number(jumpOpsForm.elements.namedItem("engageRoll").value) || 0,
    engineeringSkill: readOpsNumber("engineeringSkill"),
    eduDm: readOpsNumber("eduDm")
  });
  jumpOpsForm.dataset.engageEffect = String(result.effect);
  setOpsStepOutcome("engage",
    `${result.success ? "Drive engaged" : "Drive failed to engage"}: total ${result.total} against ${result.target}+, effect ${result.effect}.`,
    result.success);
  return result;
}

function calculateOpsJump() {
  const engageEffect = Number(jumpOpsForm.dataset.engageEffect || 0);
  const plotValid = jumpOpsForm.dataset.plotReady === "true";
  const result = getJumpThrowResult({
    roll: Number(jumpOpsForm.elements.namedItem("jumpRoll").value) || 0,
    engageEffect,
    plotDaysOld: readOpsNumber("plotDaysOld"),
    driveDamaged: readOpsFlag("driveDamaged"),
    unrefinedFuel: readOpsFlag("unrefinedFuel"),
    nearWell: readOpsFlag("nearWell"),
    plotValid
  });
  if (result.misjump) {
    setOpsStepOutcome("jump",
      `Misjump (${result.reason}). The ship takes a critical hit and travels 1D x 1D parsecs in a random direction.`,
      false);
    jumpOpsResults.querySelector("[data-misjump-roll]").hidden = false;
  } else {
    setOpsStepOutcome("jump",
      `Jump successful: total ${result.total} with DM ${result.dm >= 0 ? "+" : ""}${result.dm}.`,
      true);
    jumpOpsResults.querySelector("[data-misjump-roll]").hidden = true;
  }
  return result;
}

function rollMisjumpDistance() {
  const dieA = rollSingleDie();
  const dieB = rollSingleDie();
  const distance = getMisjumpDistance(dieA, dieB);
  jumpOpsResults.querySelector("[data-misjump-result]").textContent =
    `1D x 1D = ${dieA} x ${dieB} = ${distance} parsecs in a random direction.`;
}

function evaluateOpsStep(step) {
  if (step === "plot") calculateOpsPlot();
  else if (step === "engage") calculateOpsEngage();
  else if (step === "jump") calculateOpsJump();
}

jumpOpsShipSelect.addEventListener("change", () => {
  applySelectedShip();
});

jumpOpsForm.addEventListener("input", () => {
  renderJumpOpsSummary();
  renderTravelTimes();
});

jumpOpsForm.addEventListener("click", (event) => {
  const rollButton = event.target.closest("[data-roll-step]");
  if (rollButton) {
    rollOpsStep(rollButton.dataset.rollStep);
    evaluateOpsStep(rollButton.dataset.rollStep);
    return;
  }
  const checkButton = event.target.closest("[data-check-step]");
  if (checkButton) {
    evaluateOpsStep(checkButton.dataset.checkStep);
    return;
  }
  const misjumpButton = event.target.closest("[data-roll-misjump]");
  if (misjumpButton) {
    rollMisjumpDistance();
  }
});

jumpOpsForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

window.addEventListener("wayfarer:ships-changed", () => {
  populateShipSelect();
});

populateShipSelect();
renderTravelTimes();
renderJumpOpsSummary();
```

## Dependencies on existing code

`jump-view.js` references these globals from the existing app:

- `rollTwoD6()` — from `app.js`, rolls 2d6 and returns the sum.
- `ShipManager.getSaved()` — from `ship-builder.js`, returns the array of saved ship objects.
- `calculateShipDesign(design)` — from `ship-builder.js`, returns the design calculation result including `totalCost`.
- `SHIP_ELECTRONICS` — from `ship-builder.js`, the array of electronics specs indexed by model number.

`jump-rules.js` has no dependencies on other files.

## Verification checklist

1. The page loads with no console errors.
2. Characters and Items views still work.
3. Ships view shows the jump calculator section below the common designs.
4. Selecting a saved ship fills in hull volume, jump rating, maneuver rating, max jump, and ship cost.
5. Interplanetary travel times appear when maneuver rating is 1 or higher.
6. Hull 200 tons, Jump 2, 2 parsecs shows 40.0 tons of fuel.
7. A 3-parsec jump on a Jump-2 ship shows the "can jump at most 2" warning.
8. Plot roll 8 with Piloting 0 and 1 parsec gives total 7, ready against 6+.
9. A jump with no plot or a failed plot reports a misjump.
10. The misjump distance button rolls 1D x 1D and shows the result.
11. Fuel type dropdown changes the cost display (refined vs unrefined).

## README update

Add this line under "Current milestone" in the README:

> Plan jumps with a step-by-step calculator: select a saved ship for fuel and travel-time estimates, then work through jump plot, drive engagement, and the jump throw with misjump results.

## Future passes (not in this branch)

- Crew salary and monthly expense calculator UI (functions exist in `jump-rules.js`).
- Available Freight and Passengers table roller UI (function exists in `jump-rules.js`).
- Sensor and detection check UI.
- Low berth revival throw UI.
- Block the jump throw when parsecs exceed maxJump (currently only warns).
- Space combat tracker (Position rolls, captain/pilot/sensor/gunner/engineer actions, damage tables).
