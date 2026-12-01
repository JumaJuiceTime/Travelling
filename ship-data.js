"use strict";

const COMMON_SHIP_DESIGNS = [
  {
    id: "dropship-50", name: "50-ton Dropship", techLevel: 11, tonnage: 50, hull: "streamlined",
    armor: "light Crystaliron", maneuver: 4, jump: 0, powerPlant: 4, electronics: "Model/2, DM+0",
    armament: "Double turret: sandcaster and pulse laser",
    fittings: "42 acceleration couches, 0.5 tons cargo, airlock",
    crew: "2 — pilot and gunner in a 2-person cockpit", cost: 47.8, weeks: 26
  },
  {
    id: "fighter-10", name: "10-ton Fighter", techLevel: 13, tonnage: 10, hull: "streamlined",
    armor: "None", maneuver: 6, jump: 0, powerPlant: 6, electronics: "Model/1, DM-2",
    armament: "Triple turret: Large Laser Gun", fittings: "0.1 tons cargo",
    crew: "Pilot in a 1-person cockpit", cost: 15.0, weeks: 26
  },
  {
    id: "gig-10", name: "10-ton Gig", techLevel: 10, tonnage: 10, hull: "streamlined",
    armor: "None", maneuver: 2, jump: 0, powerPlant: 2, electronics: "Baseline, DM-4",
    armament: "None", fittings: "6.7 tons cargo",
    crew: "Pilot in a 1-person cockpit", cost: 5.1, weeks: 26
  },
  {
    id: "launch-20", name: "20-ton Launch", techLevel: 9, tonnage: 20, hull: "streamlined",
    armor: "None", maneuver: 1, jump: 0, powerPlant: 1, electronics: "Baseline, DM-4",
    armament: "None", fittings: "14.8 tons cargo; other fittings usually added as required",
    crew: "Pilot in a 1-person cabin", cost: 7.1, weeks: 26
  },
  {
    id: "pinnace-40", name: "40-ton Pinnace", techLevel: 12, tonnage: 40, hull: "streamlined",
    armor: "None", maneuver: 5, jump: 0, powerPlant: 5, electronics: "Model/1, DM-2",
    armament: "One hardpoint reserved for weapons systems", fittings: "23.8 tons cargo, airlock",
    crew: "Pilot in a 1-person cabin", cost: 32.6, weeks: 26
  },
  {
    id: "cutter-50", name: "50-ton Cutter", techLevel: 12, tonnage: 50, hull: "streamlined",
    armor: "None", maneuver: 4, jump: 0, powerPlant: 4, electronics: "Model/1, DM-2",
    armament: "One hardpoint reserved for weapons systems",
    fittings: "1 × 30-ton cutter module, airlock; modules available for cargo, commuter, fuel, laboratory, low berth, luxury, or vehicle transport",
    crew: "Pilot in a 1-person cabin", cost: 33.3, weeks: 26
  },
  {
    id: "ships-boat-30", name: "30-ton Ship's Boat", techLevel: 9, tonnage: 30, hull: "streamlined",
    armor: "None", maneuver: 6, jump: 0, powerPlant: 6, electronics: "Model/1, DM-2",
    armament: "One hardpoint reserved for weapons systems", fittings: "10.0 tons cargo",
    crew: "Pilot in a 1-person cockpit", cost: 43.4, weeks: 26
  },
  {
    id: "shuttle-95", name: "95-ton Shuttle", techLevel: 9, tonnage: 95, hull: "streamlined",
    armor: "None", maneuver: 3, jump: 0, powerPlant: 3, electronics: "Baseline, DM-4",
    armament: "None", fittings: "61.4 tons cargo; some cargo may be traded for acceleration couches or a 30-ton module",
    crew: "Pilot in a 2-person control cabin", cost: 69.8, weeks: 26
  },
  {
    id: "sdb-200", name: "200-ton System Defense Boat", techLevel: 12, tonnage: 200, hull: "streamlined",
    armor: "Heavy Crystaliron", maneuver: 6, jump: 0, powerPlant: 6, electronics: "Model/4, DM+2",
    armament: "2 × triple turrets: large plasma gun and pulse lasers",
    fittings: "Stealth; 17 staterooms; repair drones; 2 × 10-ton fighters; ship's boat; 17 escape pods; armory for 10 marines",
    crew: "17: CO, 3 pilots, 3 sensors, engineer, 2 gunners, medic, 4 marines, 2 flight crew",
    cost: 141.2, weeks: 52
  },
  {
    id: "assault-800", name: "800-ton Assault Ship", techLevel: 12, tonnage: 800, hull: "standard",
    armor: "Heavy Crystaliron", maneuver: 3, jump: 3, powerPlant: 3, electronics: "Model/3, DM+1",
    armament: "8 × triple turrets: 3 pulse lasers, 2 particle beams, 2 missile racks, 1 sandcaster",
    fittings: "240 tons jump fuel; dropship; 61 escape pods; armory for 50 marines; fuel scoops and 60t/day processor; 31 staterooms; 16 emergency low berths; 72-missile magazine; 64.5 tons cargo",
    crew: "61: CO, 3 sensors, 3 pilots, 3 engineers, medic, 8 gunners, 42 marines; double occupancy except captain",
    cost: 395.5, weeks: 78
  },
  {
    id: "corsair-300", name: "300-ton Corsair", techLevel: 12, tonnage: 300, hull: "streamlined",
    armor: "Light Crystaliron", maneuver: 4, jump: 3, powerPlant: 4, electronics: "Model/3, DM+1",
    armament: "3 × triple turrets: 1 missile, 2 pulse lasers",
    fittings: "90 tons jump fuel; 20 escape pods; armory for 10 marines; 30t/day processor; 10 staterooms; 10 cryoberths; 12-missile magazine; 5 emergency low berths; 54 tons cargo",
    crew: "19: CO, pilot, sensor operator, medic, 2 engineers, 3 gunners, 10 ship's troops; double occupancy except captain",
    cost: 157.9, weeks: 52
  },
  {
    id: "cruiser-1000", name: "1000-ton Cruiser", techLevel: 13, tonnage: 1000, hull: "standard",
    armor: "Massive Superdense", maneuver: 4, jump: 4, powerPlant: 4, electronics: "Model/4, DM+2",
    armament: "Meson bay; 5 × triple turrets: 2 large fusion, 3 pulse lasers",
    fittings: "400 tons jump fuel; ship's boat; 40 escape pods; armory for 20 marines; fuel scoops and 40t/day processor; 40 staterooms; 16 emergency low berths; 16 tons cargo",
    crew: "39: CO, 3 sensors, 3 pilots, 5 engineers, medic, 7 gunners, 16 marines, 2 flight crew",
    cost: 708.5, weeks: 78
  },
  {
    id: "explorer-400", name: "400-ton Explorer", techLevel: 12, tonnage: 400, hull: "streamlined",
    armor: "None", maneuver: 3, jump: 3, powerPlant: 3, electronics: "Model/3, DM+1",
    armament: "None; 4 hardpoints reserved for weapon systems",
    fittings: "120 tons jump fuel; 6 escape pods; laboratory; 20 probe drones; 10 tons mining drones; aircar; 40t/day processor; 6 staterooms; 10 low berths; 44.1 tons cargo",
    crew: "6: CO/pilot, sensor operator, 2 engineers, medic, science officer", cost: 173.0, weeks: 52
  },
  {
    id: "freighter-600", name: "600-ton Freighter", techLevel: 11, tonnage: 600, hull: "distributed",
    armor: "None", maneuver: 1, jump: 2, powerPlant: 2, electronics: "Model/1Adv, DM-2",
    armament: "None; 4 hardpoints reserved for weapon systems",
    fittings: "120 tons jump fuel; gig; 4 escape pods; 4 staterooms; 374.3 tons cargo",
    crew: "4: pilot, sensor operator, 2 engineers", cost: 196.4, weeks: 78
  },
  {
    id: "frigate-400", name: "400-ton Frigate", techLevel: 12, tonnage: 400, hull: "standard",
    armor: "Light Superdense", maneuver: 4, jump: 3, powerPlant: 4, electronics: "Model/3, DM+1",
    armament: "4 × triple turrets: 2 large particle beams, 1 pulse laser, 1 sandcaster",
    fittings: "120 tons jump fuel; ship's boat; 26 escape pods; armory for 10 marines; fuel scoops and 120t/day processor; 13 staterooms; 10 emergency low berths; repair drones; 48-canister magazine; 17 tons cargo",
    crew: "24: CO, 3 pilots, 3 sensors, medic, 2 engineers, 4 gunners, 8 marines, 2 flight crew",
    cost: 234.0, weeks: 52
  },
  {
    id: "prospector-100", name: "100-ton Prospector", techLevel: 11, tonnage: 100, hull: "standard",
    armor: "None", maneuver: 2, jump: 2, powerPlant: 2, electronics: "Model/2, DM+0",
    armament: "Single turret: beam laser",
    fittings: "20 tons jump fuel; gig; 2 escape pods; 10 tons mining equipment; 5 probe drones; fuel scoops and 10t/day processor; 2 staterooms; 22 tons cargo",
    crew: "2: pilot/sensors and gunner/engineer", cost: 42.5, weeks: 52
  },
  {
    id: "research-200", name: "200-ton Research Vessel", techLevel: 12, tonnage: 200, hull: "standard",
    armor: "None", maneuver: 2, jump: 2, powerPlant: 2, electronics: "Model/2, DM+0",
    armament: "2 tons reserved for weapon systems",
    fittings: "40 tons jump fuel; gig; 12 escape pods; 8 laboratories; 12 staterooms; 12 low berths; 23.8 tons cargo",
    crew: "12: pilot, sensor operator, engineer, medic, 8 scientists", cost: 98.9, weeks: 52
  },
  {
    id: "subsidized-merchant-400", name: "400-ton Subsidized Merchant", techLevel: 11, tonnage: 400, hull: "streamlined",
    armor: "None", maneuver: 1, jump: 2, powerPlant: 2, electronics: "Model/1Adv, DM-2",
    armament: "None; 2 hardpoints reserved for weapon systems",
    fittings: "80 tons jump fuel; 16 escape pods; 16 staterooms; 10 low berths; 186.8 tons cargo",
    crew: "6: pilot, sensor operator, 2 engineers, medic, steward", cost: 146.7, weeks: 52
  },
  {
    id: "trader-200", name: "200-ton Trader", techLevel: 11, tonnage: 200, hull: "standard",
    armor: "None", maneuver: 1, jump: 2, powerPlant: 2, electronics: "Model/1Adv, DM-2",
    armament: "2 hardpoints reserved for weapon systems",
    fittings: "40 tons jump fuel; 10 escape pods; 10 staterooms; 20 low berths; 10t/day fuel processor; 69.4 tons cargo",
    crew: "5: pilot, sensor operator, engineer, medic, steward", cost: 74.8, weeks: 52
  },
  {
    id: "yacht-100", name: "100-ton Yacht", techLevel: 11, tonnage: 100, hull: "streamlined",
    armor: "None", maneuver: 2, jump: 2, powerPlant: 2, electronics: "Model/2, DM+0",
    armament: "One hardpoint reserved for weapon systems",
    fittings: "20 tons jump fuel; 10 escape pods; fuel scoops; 10 staterooms (2 joined as a suite); 4 emergency low berths; 10t/day processor; 8 tons cargo",
    crew: "5: pilot, sensor operator, engineer, medic, steward", cost: 43.8, weeks: 52
  },
  {
    id: "scout-100", name: "100-ton Scout Ship", techLevel: 11, tonnage: 100, hull: "streamlined",
    armor: "None", maneuver: 2, jump: 2, powerPlant: 2, electronics: "Model/2, DM+0",
    armament: "Double turret; weapons purchased separately",
    fittings: "20 tons jump fuel; 4 escape pods; 20 probe drones; aircar; fuel scoops; 10t/day processor; 4 staterooms; 4 emergency low berths; 24 tons cargo",
    crew: "1 pilot; optional sensor operator, engineer, and gunner", cost: 42.6, weeks: 52
  }
];

const SHIP_TURRET_MOUNTS = {
  single: { id: "single", label: "Single Turret", techLevel: 7, tons: 2, cost: 2, slots: 1, hardpoints: 1 },
  double: { id: "double", label: "Double Turret", techLevel: 8, tons: 3, cost: 3, slots: 2, hardpoints: 1 },
  triple: { id: "triple", label: "Triple Turret", techLevel: 9, tons: 4, cost: 4, slots: 3, hardpoints: 1 }
};

const SHIP_TURRET_WEAPONS = {
  none: { id: "none", label: "Empty mount slot", techLevel: 0, type: "—", hits: "—", cost: 0, notes: "No weapon installed" },
  missile_rack: { id: "missile_rack", label: "Missile Rack", techLevel: 6, type: "Light", hits: "1D / missile", cost: 0.75, notes: "Holds 3 missiles; Nuclear: Intermediate 2D + 1 Rad" },
  pulse_laser: { id: "pulse_laser", label: "Pulse Laser", techLevel: 7, type: "Light", hits: "2", cost: 0.5, notes: "DM-2 to hit; superior point defense" },
  sandcaster: { id: "sandcaster", label: "Sandcaster", techLevel: 7, type: "Special", hits: "Special", cost: 0.25, notes: "Holds 6 canisters; anti-laser defense" },
  particle_beam: { id: "particle_beam", label: "Particle Beam", techLevel: 8, type: "Light", hits: "1 + 1 Rad", cost: 2, notes: "Light military beam weapon" },
  mining_laser: { id: "mining_laser", label: "Mining Laser", techLevel: 8, type: "Light", hits: "1", cost: 0.15, notes: "DM-3 weapon attack penalty" },
  beam_laser: { id: "beam_laser", label: "Beam Laser", techLevel: 9, type: "Light", hits: "1", cost: 1, notes: "Accurate continuous laser" },
  plasma_beam: { id: "plasma_beam", label: "Plasma Beam", techLevel: 12, type: "Light", hits: "3", cost: 3, notes: "Ionized plasma beam" },
  fusion_beam: { id: "fusion_beam", label: "Fusion Beam", techLevel: 14, type: "Intermediate", hits: "3 + 1 Rad", cost: 4, notes: "Fusion reaction beam" },
  gravitic_lance: { id: "gravitic_lance", label: "Gravitic Lance", techLevel: 16, type: "Intermediate", hits: "4", cost: 5, notes: "Streamlined targets DM-2; Distributed DM+2" }
};

const SHIP_LARGE_WEAPONS = {
  laser_cannon: { id: "laser_cannon", label: "Laser Cannon", techLevel: 10, type: "Intermediate", hits: "2", cost: 5, notes: "Occupies entire Triple Turret" },
  torpedo_launcher: { id: "torpedo_launcher", label: "Torpedo Launcher", techLevel: 10, type: "Intermediate", hits: "3D", cost: 4, notes: "Launches a single torpedo; occupies Triple Turret" },
  particle_cannon: { id: "particle_cannon", label: "Particle Cannon", techLevel: 11, type: "Intermediate", hits: "2 + 1 Rad", cost: 10, notes: "Occupies entire Triple Turret" },
  plasma_cannon: { id: "plasma_cannon", label: "Plasma Cannon", techLevel: 12, type: "Intermediate", hits: "3 + 1 Rad", cost: 15, notes: "Occupies entire Triple Turret" },
  fusion_cannon: { id: "fusion_cannon", label: "Fusion Cannon", techLevel: 13, type: "Intermediate", hits: "4 + 1 Rad", cost: 20, notes: "Occupies entire Triple Turret" },
  large_gravitic_lance: { id: "large_gravitic_lance", label: "Large Gravitic Lance", techLevel: 16, type: "Heavy", hits: "5", cost: 25, notes: "Occupies entire Triple Turret" }
};

const SHIP_BAY_WEAPONS = {
  mass_driver: { id: "mass_driver", label: "Mass Driver Bay", techLevel: 8, type: "Intermediate", hits: "2", tons: 50, hardpoints: 5, cost: 10, notes: "50t, 5 HP, 2 gunners" },
  laser_cluster: { id: "laser_cluster", label: "Laser Cluster Bay", techLevel: 8, type: "Intermediate", hits: "2", tons: 50, hardpoints: 5, cost: 20, notes: "50t, 5 HP, 2 gunners" },
  torpedo_bay: { id: "torpedo_bay", label: "Torpedo Bay", techLevel: 6, type: "Intermediate", hits: "3D / torpedo", tons: 50, hardpoints: 5, cost: 20, notes: "Fires 5 torpedoes; 50t, 5 HP, 2 gunners" },
  particle_gun: { id: "particle_gun", label: "Particle Gun Bay", techLevel: 9, type: "Heavy", hits: "3 + 1 Rad", tons: 50, hardpoints: 5, cost: 50, notes: "50t, 5 HP, 2 gunners" },
  meson_gun: { id: "meson_gun", label: "Meson Gun Bay", techLevel: 11, type: "Heavy", hits: "4 + 1 Rad", tons: 50, hardpoints: 5, cost: 150, notes: "Armor treated 1 step lower; 50t, 5 HP, 2 gunners" },
  fusion_gun: { id: "fusion_gun", label: "Fusion Gun Bay", techLevel: 12, type: "Heavy", hits: "4 + 1 Rad", tons: 50, hardpoints: 5, cost: 100, notes: "50t, 5 HP, 2 gunners" },
  bay_gravitic_lance: { id: "bay_gravitic_lance", label: "Gravitic Lance Bay", techLevel: 15, type: "Heavy", hits: "5", tons: 50, hardpoints: 5, cost: 125, notes: "50t, 5 HP, 2 gunners" },
  cherenkov_cannon: { id: "cherenkov_cannon", label: "Cherenkov Cannon Bay", techLevel: 16, type: "Main Gun", hits: "5", tons: 50, hardpoints: 5, cost: 300, notes: "Reduces armor category by 1; 50t, 5 HP, 2 gunners" }
};

const SHIP_MAIN_GUNS = {
  main_particle: { id: "main_particle", label: "Particle Cannon (Main)", techLevel: 12, type: "Main Gun", hits: "5 + 1 Rad", tons: 1000, hardpoints: 10, cost: 500, notes: "Fixed; 1,000t, 10 HP, 10 gunners" },
  main_adv_particle: { id: "main_adv_particle", label: "Adv. Particle Cannon", techLevel: 14, type: "Main Gun", hits: "5 + 2 Rad", tons: 1000, hardpoints: 10, cost: 1000, notes: "Fixed; 1,000t, 10 HP, 10 gunners" },
  main_meson: { id: "main_meson", label: "Meson Cannon (Main)", techLevel: 12, type: "Main Gun", hits: "4 + 1 Rad", tons: 1000, hardpoints: 10, cost: 1500, notes: "Ignores armor; DM-2 to hit; 1,000t, 10 HP, 10 gunners" },
  main_adv_meson: { id: "main_adv_meson", label: "Adv. Meson Cannon", techLevel: 14, type: "Main Gun", hits: "5 + 1 Rad", tons: 1000, hardpoints: 10, cost: 3000, notes: "Ignores armor; 1,000t, 10 HP, 10 gunners" },
  main_gravitic: { id: "main_gravitic", label: "Gravitic Disruptor", techLevel: 15, type: "Main Gun", hits: "6", tons: 1000, hardpoints: 10, cost: 1250, notes: "Ignores armor; 1,000t, 10 HP, 10 gunners" },
  main_cherenkov: { id: "main_cherenkov", label: "Cherenkov Projector", techLevel: 16, type: "Main Gun", hits: "8", tons: 1000, hardpoints: 10, cost: 3000, notes: "Fixed; 1,000t, 10 HP, 10 gunners" }
};

const SHIP_SHIELDS = {
  meson: { id: "meson", label: "Meson Shield", techLevel: 12, tons: 50, cost: 60, notes: "Halves Meson hits, cancels meson armor-piercing and radiation" },
  damper: { id: "damper", label: "Nuclear Damper", techLevel: 12, tons: 50, cost: 50, notes: "Halves fusion gun & nuclear missile hits, blocks radiation hit" },
  gravitic: { id: "gravitic", label: "Gravitic Field", techLevel: 13, tons: 100, cost: 100, notes: "Halves all weapon hits; DM-1 outgoing at TL13 (no penalty at TL14+)" },
  force: { id: "force", label: "Force Field", techLevel: 16, tons: 200, cost: 300, notes: "Negates one full attack, regenerates on 4-6 on 1D each round" }
};

const SHIP_CARRIED_CRAFT = [
  { id: "craft-fighter-10", category: "Small Craft", name: "10-ton Fighter", tons: 10, cost: 15.0 },
  { id: "craft-gig-10", category: "Small Craft", name: "10-ton Gig", tons: 10, cost: 5.1 },
  { id: "craft-launch-20", category: "Small Craft", name: "20-ton Launch", tons: 20, cost: 7.1 },
  { id: "craft-ships-boat-30", category: "Small Craft", name: "30-ton Ship's Boat", tons: 30, cost: 43.4 },
  { id: "craft-pinnace-40", category: "Small Craft", name: "40-ton Pinnace", tons: 40, cost: 32.6 },
  { id: "craft-cutter-50", category: "Small Craft", name: "50-ton Cutter", tons: 50, cost: 33.3 },
  { id: "craft-dropship-50", category: "Small Craft", name: "50-ton Dropship", tons: 50, cost: 47.8 },
  { id: "craft-shuttle-95", category: "Small Craft", name: "95-ton Shuttle", tons: 95, cost: 69.8 },
  { id: "veh-grav-orb", category: "Grav & Air", name: "Grav Orb", tons: 2, cost: 0.02 },
  { id: "veh-aircar", category: "Grav & Air", name: "Aircar", tons: 4, cost: 0.15 },
  { id: "veh-grav-skiff", category: "Grav & Air", name: "Grav Skiff", tons: 4, cost: 0.1 },
  { id: "veh-grav-disc", category: "Grav & Air", name: "Grav Disc", tons: 6, cost: 0.11 },
  { id: "veh-speeder", category: "Grav & Air", name: "Speeder", tons: 8, cost: 0.9 },
  { id: "veh-grav-carrier", category: "Grav & Air", name: "Grav Carrier", tons: 10, cost: 1.0 },
  { id: "veh-grav-barge", category: "Grav & Air", name: "Grav Barge", tons: 16, cost: 0.5 },
  { id: "veh-grav-gunship", category: "Grav & Air", name: "Grav Gunship", tons: 16, cost: 2.0 },
  { id: "veh-grav-liner", category: "Grav & Air", name: "Grav Liner", tons: 80, cost: 2.0 },
  { id: "veh-biplane", category: "Grav & Air", name: "Biplane", tons: 8, cost: 0.02 },
  { id: "veh-helicopter", category: "Grav & Air", name: "Helicopter", tons: 8, cost: 0.25 },
  { id: "veh-fighter-jet", category: "Grav & Air", name: "Fighter, Jet", tons: 10, cost: 10.0 },
  { id: "veh-fighter-prop", category: "Grav & Air", name: "Fighter, Propeller", tons: 12, cost: 0.5 },
  { id: "veh-jump-jet", category: "Grav & Air", name: "VTOL Craft / Jump Jet", tons: 20, cost: 0.5 },
  { id: "veh-bomber", category: "Grav & Air", name: "Bomber", tons: 30, cost: 1.0 },
  { id: "veh-jet-liner", category: "Grav & Air", name: "Jet Liner", tons: 60, cost: 5.0 },
  { id: "veh-ground-car", category: "Ground & Sea", name: "Ground Car", tons: 3, cost: 0.006 },
  { id: "veh-4x4", category: "Ground & Sea", name: "4x4 Utility Vehicle", tons: 4, cost: 0.04 },
  { id: "veh-pickup", category: "Ground & Sea", name: "Pick-Up Truck", tons: 6, cost: 0.01 },
  { id: "veh-apc", category: "Ground & Sea", name: "Armored Personnel Carrier", tons: 8, cost: 0.06 },
  { id: "veh-walker", category: "Ground & Sea", name: "Walker", tons: 8, cost: 0.5 },
  { id: "veh-bus", category: "Ground & Sea", name: "Bus", tons: 12, cost: 0.035 },
  { id: "veh-exploration", category: "Ground & Sea", name: "Exploration Vehicle", tons: 16, cost: 0.5 },
  { id: "veh-tank", category: "Ground & Sea", name: "Tank", tons: 20, cost: 0.3 },
  { id: "veh-truck", category: "Ground & Sea", name: "Truck", tons: 20, cost: 0.05 },
  { id: "veh-tripod", category: "Ground & Sea", name: "Tripod (Folded)", tons: 24, cost: 3.0 },
  { id: "veh-motorboat", category: "Ground & Sea", name: "Motorboat", tons: 6, cost: 0.02 },
  { id: "veh-patrol-boat", category: "Ground & Sea", name: "Patrol Boat", tons: 30, cost: 0.1 },
  { id: "veh-steamship", category: "Ground & Sea", name: "Steamship", tons: 50, cost: 0.72 },
  { id: "veh-submersible", category: "Ground & Sea", name: "Submersible", tons: 100, cost: 1.7 }
];

