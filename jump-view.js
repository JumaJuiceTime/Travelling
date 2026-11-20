"use strict";

const jumpOpsForm = document.querySelector("#jump-ops-form");
const jumpOpsResults = document.querySelector("#jump-ops-results");
const jumpOpsShipSelect = document.querySelector("#jump-ship-select");

function populateShipSelect() {
  if (!jumpOpsShipSelect) return;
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

function getAssignedCrewMemberSkillDm(ship, roleName, skillName) {
  if (!ship || !Array.isArray(ship.crewAssignments) || !window.WayfarerCharacters) return null;
  const assignment = ship.crewAssignments.find((a) => a.role === roleName && a.characterId);
  if (!assignment) return null;
  const char = window.WayfarerCharacters.getById(assignment.characterId);
  if (!char || !window.CampaignStore) return null;
  const skillMap = window.CampaignStore.parseSkillMap(char);
  const { effective } = window.CampaignStore.getEffectiveCharacteristics(char, window.WayfarerItems?.getById);
  return {
    name: char.name,
    skillLevel: skillMap.get(skillName.toLocaleLowerCase())?.level ?? 0,
    eduDm: window.CampaignStore.getCharacteristicDm(effective.edu)
  };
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

  const pilotInfo = getAssignedCrewMemberSkillDm(ship, "pilot", "Piloting");
  const engInfo = getAssignedCrewMemberSkillDm(ship, "engineer", "Engineering");
  if (pilotInfo) {
    jumpOpsForm.elements.namedItem("pilotingSkill").value = pilotInfo.skillLevel;
    jumpOpsForm.elements.namedItem("eduDm").value = pilotInfo.eduDm;
  }
  if (engInfo) {
    jumpOpsForm.elements.namedItem("engineeringSkill").value = engInfo.skillLevel;
    if (!pilotInfo) jumpOpsForm.elements.namedItem("eduDm").value = engInfo.eduDm;
  }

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
  container.innerHTML = `<table class="jump-ops-table"><thead><tr><th>Destination</th><th>Travel time (${Math.min(6, Math.max(1, g))}G)</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderJumpOpsSummary() {
  const hull = readOpsNumber("hullVolume");
  const jump = readOpsNumber("jumpRating");
  const parsecs = readOpsNumber("parsecs");
  const maxJump = readOpsNumber("maxJump");
  const maxAllowed = Math.min(jump, maxJump);
  const container = jumpOpsResults.querySelector("[data-jump-summary]");
  const parts = [];
  if (jump < 1) {
    parts.push("This ship has no jump drive.");
  } else if (parsecs < 1) {
    parts.push("Enter the number of parsecs to jump.");
  } else if (parsecs > maxAllowed) {
    parts.push(`This jump is ${parsecs} parsecs but the ship can jump at most ${maxAllowed}.`);
  } else {
    const fuel = getRequiredFuelTons(hull, parsecs);
    const fuelType = jumpOpsForm.elements.namedItem("fuelType").value;
    const fuelCost = getFuelCost(fuel, fuelType);
    parts.push(`Fuel needed: ${fuel.toFixed(1)} tons of ${fuelType} hydrogen (Cr ${fuelCost.toLocaleString()}). Jump time: 1 week.`);
  }
  container.textContent = parts.join(" ");
}

function setOpsStepOutcome(step, text, success) {
  const el = jumpOpsForm.querySelector(`[data-jump-step="${step}"]`);
  if (!el) return;
  el.textContent = text;
  el.dataset.outcome = success ? "success" : "failure";
}

function rollOpsStep(step) {
  const input = jumpOpsForm.elements.namedItem(`${step}Roll`);
  if (input) input.value = rollTwoD6();
}

function getActiveJumpActorName() {
  const shipId = jumpOpsShipSelect?.value;
  const ship = shipId ? ShipManager.getSaved().find((s) => s.id === shipId) : null;
  return ship ? ship.name : "Ship Ops";
}

function calculateOpsPlot(fromRoll = false) {
  const rollValue = Number(jumpOpsForm.elements.namedItem("plotRoll").value);
  if (!rollValue) {
    setOpsStepOutcome("plot", "Enter a 2D roll (2–12) or click Roll.", false);
    jumpOpsForm.dataset.plotReady = "false";
    return null;
  }
  const result = getJumpPlotResult({
    roll: rollValue,
    pilotingSkill: readOpsNumber("pilotingSkill"),
    eduDm: readOpsNumber("eduDm"),
    parsecs: readOpsNumber("parsecs"),
    rushed: readOpsFlag("rushedPlot")
  });
  setOpsStepOutcome("plot",
    `${result.success ? "Plot ready" : "Plot failed; try again"}: total ${result.total} against ${result.target}+.`,
    result.success);
  jumpOpsForm.dataset.plotReady = String(result.success);
  if (fromRoll && window.CampaignStore) {
    window.CampaignStore.publishRoll({
      actorName: getActiveJumpActorName(),
      source: "jump",
      formula: "2D (Jump Plot)",
      dice: [rollValue],
      modifier: result.total - rollValue,
      total: result.total,
      target: result.target,
      outcome: result.success ? "Success" : "Failure",
      effect: result.total - result.target,
      summary: `Jump Plot ${result.total} vs ${result.target}+ (${result.success ? "Ready" : "Failed"})`
    });
  }
  return result;
}

function calculateOpsEngage(fromRoll = false) {
  const rollValue = Number(jumpOpsForm.elements.namedItem("engageRoll").value);
  if (!rollValue) {
    setOpsStepOutcome("engage", "Enter a 2D roll (2–12) or click Roll.", false);
    jumpOpsForm.dataset.engageEffect = "0";
    return null;
  }
  const result = getEngageDriveResult({
    roll: rollValue,
    engineeringSkill: readOpsNumber("engineeringSkill"),
    eduDm: readOpsNumber("eduDm")
  });
  jumpOpsForm.dataset.engageEffect = String(result.effect);
  setOpsStepOutcome("engage",
    `${result.success ? "Drive engaged" : "Drive failed to engage"}: total ${result.total} against ${result.target}+, effect ${result.effect >= 0 ? "+" : ""}${result.effect}.`,
    result.success);
  if (fromRoll && window.CampaignStore) {
    window.CampaignStore.publishRoll({
      actorName: getActiveJumpActorName(),
      source: "jump",
      formula: "2D (Engage Jump Drive)",
      dice: [rollValue],
      modifier: result.total - rollValue,
      total: result.total,
      target: result.target,
      outcome: result.success ? "Success" : "Failure",
      effect: result.effect,
      summary: `Engage Drive ${result.total} vs ${result.target}+ (Effect ${result.effect >= 0 ? "+" : ""}${result.effect})`
    });
  }
  return result;
}

function calculateOpsJump(fromRoll = false) {
  const engageEffect = Number(jumpOpsForm.dataset.engageEffect || 0);
  const plotValid = jumpOpsForm.dataset.plotReady === "true";
  const rollValue = Number(jumpOpsForm.elements.namedItem("jumpRoll").value) || 0;
  const misjumpBox = jumpOpsForm.querySelector("[data-misjump-roll]");
  const misjumpResult = jumpOpsForm.querySelector("[data-misjump-result]");
  if (plotValid && !rollValue) {
    setOpsStepOutcome("jump", "Enter a 2D roll (2–12) or click Roll.", false);
    if (misjumpBox) misjumpBox.hidden = true;
    return null;
  }
  const result = getJumpThrowResult({
    roll: rollValue,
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
    if (misjumpBox) misjumpBox.hidden = false;
  } else {
    setOpsStepOutcome("jump",
      `Jump successful: total ${result.total} with DM ${result.dm >= 0 ? "+" : ""}${result.dm}.`,
      true);
    if (misjumpBox) misjumpBox.hidden = true;
    if (misjumpResult) misjumpResult.textContent = "";
  }
  if (fromRoll && window.CampaignStore) {
    window.CampaignStore.publishRoll({
      actorName: getActiveJumpActorName(),
      source: "jump",
      formula: "2D (Jump Throw)",
      dice: [rollValue],
      modifier: result.dm,
      total: result.total ?? 0,
      target: 1,
      outcome: result.misjump ? "Misjump!" : "Success",
      summary: result.misjump
        ? `Misjump (${result.reason})`
        : `Jump ${readOpsNumber("parsecs")} psc succeeded (Total ${result.total}, DM ${result.dm >= 0 ? "+" : ""}${result.dm})`
    });
  }
  return result;
}

function rollMisjumpDistance() {
  const dieA = rollSingleDie();
  const dieB = rollSingleDie();
  const distance = getMisjumpDistance(dieA, dieB);
  const misjumpResult = jumpOpsForm.querySelector("[data-misjump-result]");
  if (misjumpResult) {
    misjumpResult.textContent = `1D x 1D = ${dieA} x ${dieB} = ${distance} parsecs in a random direction.`;
  }
  if (window.CampaignStore) {
    window.CampaignStore.publishRoll({
      actorName: getActiveJumpActorName(),
      source: "jump",
      formula: "1D × 1D (Misjump Distance)",
      dice: [dieA, dieB],
      modifier: 0,
      total: distance,
      outcome: "Misjump",
      summary: `Misjump drift: ${dieA} × ${dieB} = ${distance} parsecs`
    });
  }
}

function evaluateOpsStep(step, fromRoll = false) {
  if (step === "plot") calculateOpsPlot(fromRoll);
  else if (step === "engage") calculateOpsEngage(fromRoll);
  else if (step === "jump") calculateOpsJump(fromRoll);
}

if (jumpOpsForm && jumpOpsResults && jumpOpsShipSelect) {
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
      evaluateOpsStep(rollButton.dataset.rollStep, true);
      return;
    }
    const checkButton = event.target.closest("[data-check-step]");
    if (checkButton) {
      evaluateOpsStep(checkButton.dataset.checkStep, true);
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

  window.syncShipCrewToJump = (shipId) => {
    if (!jumpOpsShipSelect) return;
    populateShipSelect();
    jumpOpsShipSelect.value = shipId || "";
    applySelectedShip();
  };

  populateShipSelect();
  renderTravelTimes();
  renderJumpOpsSummary();
}
