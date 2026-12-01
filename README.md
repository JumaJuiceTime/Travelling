# Wayfarer

Wayfarer is a responsive, local-first campaign workspace and character desk for Cepheus Deluxe. It supports multi-campaign organization, live play tracking, starship operations, referee tools, and customizable themes. See [CAMPAIGN_PLAN.md](CAMPAIGN_PLAN.md) for the full architecture and rules coverage plan.

## Running Locally

Wayfarer runs completely locally with zero backend required:
- **Direct Open (No Build Needed)**: Download or clone the repository and open `index.html` directly in your browser (`file://`), or serve the repository root with any static server (e.g., `python3 -m http.server 8000`).
- **Vite Dev Server**: Run `npm install` then `npm run dev` (serves on port `3000`), or `npm run build` to generate a portable `dist/` bundle.

## Key Capabilities

### Campaign Workspace, Perspective Switch & Session Journal
- **GM View vs. Player View**: Instant perspective switch in the sidebar (`GM View` / `Player View`). Player View hides the **GM Tools** workbench and filters out all referee-hidden items, calendar events, clocks, mission beats, characters/NPCs, ships, robots, encounter combatants, and secret GM session notes.
- **Campaign Switcher**: Create, edit, switch, and delete isolated campaign workspaces with active subsector location, in-game calendar, campaign premise, and optional Campaign Skill Packages (`Exploration`, `Military`, `Naval`, `Trading`, `Criminal`).
- **Campaign Clocks & Upcoming Schedule**: Track 4-, 6-, and 8-segment faction, threat, and patron progress clocks alongside public calendar milestones surfaced in **Campaign & Log**.
- **Session Journal**: Record numbered session logs with in-game date, system/world, XP awards (with one-click distribution to all campaign crew), public recap, referee-only `gmNotes`, and roll-feed log insertion.
- **Campaign Pack Export & Import**: Export active campaign packs (`wayfarer-campaign-pack` v2) or import v2 Campaign Packs and legacy v1 backups with collision-safe UUID remapping across characters, ships, crew assignments, robots, and journals. Exporting while in **Player View** strips all hidden records and `gmNotes` into a spoiler-free player pack.

- **Active Mission Desk & Live Play** (under **Active Desk**):
  - **Live Vitals & Rest**: Track real-time Stamina (`END + Athletics`, `+5` with `Hardy`) and Lifeblood (`2 × Stamina`, `+5` with `Hard to Kill`) with `-1`/`+1` steppers, 10-minute Breather recovery, and 8-hour Full Rest healing (`END` Lifeblood/day + Fatigue reset).
  - **Equipment & Cybernetic Automation**: Mark any Armor (`Worn`, with `Energy shield` stacking) or Weapon (`Equipped`) directly from character sheets or Active Desk crew cards. Automatically computes Armor Rating (`worn armor + Subdermal / Heavy Subdermal / Vacuum Adaptation`), `Powered Armor` (`STR/DEX DM+2`, `+4` melee damage), cybernetic stat multipliers (`Hercules`, `Bastet`, `Minerva`) and combat implants (`Internal Blade`, `Advanced Cyberarms`), Cybernetic Points (`CP > 6` Cyber-Dissociation `DM-2`), `Hacking Module` / `Neural Cyberspace` (`DM+1` Computer), and `Advanced Cyberlegs` (`+4 STR` carry capacity).
  - **Credits, Cost of Living & Fatigue**: Track personal Credits, medical debt payoff, monthly Cost of Living tiers (`Shipboard` through `Elite`), Fatigue (`DM-2`), and SOC 10+ squalor penalties.
  - **XP Advancement Dialog**: Spend earned XP directly using Cepheus Deluxe advancement costs (`2 / 10 / 20 / 20 / 30 / 40` for skills up to the `INT + EDU` rank limit, `8 XP` languages, `30 XP` traits, and `3 × new value` characteristics up to 15).
  - **Mission Beats & Inventory-Synced Personal Combat**: Manage scene/objective checklists (`Planned`, `Active`, `Done`), quick journal notes, and full round-by-round Personal Combat with live-synced crew, saved robots, and custom threats—including Initiative rolling (`Combat Readiness` Advantage), equipped/carried Weapon & Range/Aimed/Scope/Laser Sight/Double Tap/Burst/Auto selectors, magazine Reload tracking, **Energy Shield** hit negation & `4–6` recharge, `AR` soak, `EMP`/`Stun`/`Fire` effects, Stamina-first damage overflowing to Lifeblood (synced back to sheets/robots), and per-unit **Hide from players** controls.

### Global Roll Feed Drawer
- **Shared Campaign Dice Log**: Slide-over drawer accessible from every view with quick `1D6`, `2D6`, and `D66` + DM throws, source filtering (`Skill`, `Personal combat`, `Jump Ops`, `Ship & Trade`, `Space Combat`, `Weapon Damage`, `Creation`, `Quick`), and one-click logging into the latest session journal.
- **Automatic Roll Publishing**: Character skill checks (with Trait Advantage, Collaboration `+1`, Fatigue `DM-2`, Cyber-Dissociation `DM-2`, and Hacking bonuses), Personal Combat attacks & Initiative, weapon damage throws from the Items catalog, jump procedures, ship cargo/maintenance checks, and space combat rolls publish automatically.

### Characters, Equipment & Ships
- **Characters**: Full Cepheus Deluxe career-term character generation (homeworld skills, Iron Man toggle, career terms, events, Life Events, Injury tables, mustering-out cash & benefits), editable play sheets, and per-character **Hide from players** controls for secret NPCs.
- **Items**: Built-in Cepheus Deluxe weapons catalog (75 entries covering Melee, Projectile, Energy, Small Arm Accessories, Heavy Weapons, Grenades & Explosives, and Gunnery Weapons), armor, exploration gear, pharmaceuticals, and cybernetics (by grade `A`/`B`/`C`/`R`) plus custom catalog entries with subtype & source filters, a collapsible Weapon Aspects & Combat Reference drawer, custom weapon fields, inventory weapon summaries, and one-click damage rolling. GMs can mark any custom or built-in item as **Hidden from players** per campaign to omit it from Player View catalogs and inventory pickers.
- **Shipyard & Ship Operations Console**: Design small craft, system ships, and starships with live tonnage/cost/construction calculations, copy common Cepheus Deluxe hulls, hide secret vessels from players, and manage operations:
  - **Crew Billets**: Link campaign characters or autonomous robots to ship roles (`Captain`, `Pilot`, `Sensor Operator`, `Engineer`, `Medic`, `Purser`, `Gunner`, `Security`, `Steward`), validate Engineering tonnage requirements (`1 per 35t`), and sync Pilot/Engineer/EDU specs directly into the Jump Calculator.
  - **Cargo, Passengers & Starports**: Roll Class A–E starport freight and passenger availability (with `Luxury Life Support` granting `+1D` High Passengers at Class A–C), load Freight (`Cr 1,000/t/psc`), Mail (`Cr 25,000/t/psc`), or Speculative cargo, manage High/Middle/Steerage/Low Berth manifests, collect fares, and roll `6+` Low Berth revival checks.
  - **Treasury, Refueling & Monthly Settlement Loop**: Maintain the ship treasury ledger, refuel Refined (`Cr 500/t`), Unrefined (`Cr 100/t`), or Gas Giant skimmed fuel, toggle Standard vs. Luxury Life Support, and run **Settle Month (+30 Days)** (reachable from both **Treasury & Fuel** and **Active Desk**) to settle Freight/Mail & Passage payouts, charge Salaries + Mortgage (`1/320th cost` up to `480 mo`) + Life Support + personal Crew Cost of Living, run `Engineering/INT 8+` overdue maintenance checks at `12+ mo`, advance the Campaign Calendar `+30 Days`, and auto-log the report to the Session Journal and Roll Feed.

### GM Tools & Themes
- **GM Campaign Calendar**: Interactive 12×30 Cepheus calendar (`Year-DayOfYear`) with `-1d / +1d / +7d Jump / +30d Month` time steppers, quick `+7d Jump` and `+30d Upkeep` presets, category filters (`Mission`, `Upkeep / Jump`, `Faction / Patron`, `World / Hazard`, `GM Secret`), completion toggles, and **Hide from players** flags.
- **5-Step Robot & Drone Builder**: Construct operator-controlled Drones and autonomous Smart Drones / Robots / Androids across 9 chassis sizes (`5 kg`–`1000+ kg`), 7 CPU tiers (`Drone` through `True AI`), 10 robot types, Build Point modifications, and 6 presets (`Cargo Bot`, `Android`, `Autodoc`, `Security Bot`, `Warbot`, `Recon Drone`), with direct deployment into Active Desk encounters.
- **Space Combat Runner**: Track ship round positions (`1D + Piloting + DEX DM + Thrust`) and resolve Weapon vs. Armor penetration (`Undamaged`, `Surface`, `Internal`, `Critical`, `Destroyed`) plus Surface, Internal, Radiation, and Critical hit tables for Starships and Small Craft.
- **Themes & Theme Studio**: 7 built-in themes (including `Frontier Olive` and `Cerberus`) plus full Theme Studio customization.

## Data Storage

All records are persisted locally in the browser's `localStorage`:
- `wayfarer.campaigns.v1` & `wayfarer.activeCampaignId.v1` — Campaign workspaces, metadata, calendar date, hidden built-in item IDs, and clocks.
- `wayfarer.viewMode.v1` — Active workspace perspective (`"gm"` or `"player"`).
- `wayfarer.characters.v1` — Character sheets, active vitals, XP ledgers, visibility flags, and inventories.
- `wayfarer.items.v1` — Custom catalog items and visibility flags.
- `wayfarer.ships.v1` — Saved starship designs, crew assignments, cargo/passenger manifests, fuel, ledgers, and visibility flags.
- `wayfarer.journal.v1` — Session journal logs (including `gmNotes`), mission beats, personal encounters, and campaign calendar events.
- `wayfarer.rollFeed.v1` — Shared campaign dice roll history.
- `wayfarer.robots.v1` — Saved campaign robots and drones.
- `wayfarer.theme.v1` & `wayfarer.customThemes.v1` — Active theme and custom Theme Studio presets.

Use **Export pack** (or **Export player pack** in Player View) in the top bar to save a portable JSON backup of the active campaign and linked records. Clearing browser site data removes local records.
