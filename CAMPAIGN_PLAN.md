# Wayfarer — Campaign Management & GM/Player Workspace Plan

Wayfarer is a local-first Cepheus Deluxe campaign desk uniting **Stargazer**-style campaign workspaces & session journals, **Forge Steel**-style live play tracking & shared roll feeds, and **COMP/CON**-style Prep vs. Active Mission separation alongside Cepheus Deluxe rules automation.

---

## 1. Repository Rules Coverage

### Rules Source-of-Truth Policy
- **In-Repo Cepheus Deluxe Sources Only**: All game rules, career tables, skill checks, equipment stats, robotics, starship engineering, operations, and space combat mechanics in Wayfarer **must come strictly from the Cepheus Deluxe files inside this repository** (`/Cepheus Deluxe.pdf`, `/Cepheus Deluxe - Character Creation and Talents.pdf`, `/Cepheus Deluxe - Items Section.pdf`, `/Character Creation/`, `/Rules/`).
- **No Unrequested External Rule Imports**: Rules from classic Traveller or non-Deluxe Cepheus editions (such as Qualification, Survival, and Advancement rolls or `1D6 × Cr 10,000` Aging Crisis bills) must **not** be added by default and may only be introduced if explicitly scoped as opt-in optional features.

### Local App Execution Guideline
- **Direct Local Opening & Zero-Build Portability**: Wayfarer **must always run locally out of the box** when opening `/index.html` directly from disk (`file://`) or from a plain static HTTP server at the repository root (e.g., `python3 -m http.server`, Live Server), as well as under Vite (`npm run dev` / `npm run build` -> `dist/`).
- **Root-Relative Asset Placement**: Keep runtime stylesheets (`styles.css`, `themes.css`) and classic `<script defer>` files in the repository root alongside `index.html` using relative `./` references — **never** rely solely on Vite's `public/` root-stripping behavior, leading `/...` absolute URLs, or `<script type="module">` (which browsers block on `file://` due to CORS). Any new runtime scripts must also be added to `WAYFARER_RUNTIME_SCRIPTS` in `vite.config.ts` so `npm run build` bundles/copies them into `dist/`.
- **Offline & Non-Secure Context Resilience**: All gameplay state must remain local-first in `localStorage`, external font/CDN requests must degrade cleanly offline, and browser APIs gated behind secure contexts (such as `crypto.randomUUID()`) must retain safe fallbacks so local HTTP/LAN and `file://` sessions never fail.

### Implemented Core Systems
- **Character Generation & Stat Array**:
  - Blank-start **5–10 Standard Characteristic Array** picker (click-to-assign from remaining values), **Randomize Array** shuffler, and **Use Custom Array** toggle for manual numeric entry.
  - Homeworld skills, all 12 careers, term progression & optional rolled term lengths, **EDU 8+ Advanced Education**, Rank automatic skills and **Rank Attribute Bonuses** (`Army Rank 6 -> +1 SOC`, `Belter Rank 5 -> +1 EDU`, `Navy Rank 6 -> +1 SOC`), plus Injury tables, Aging tables, and Iron Man rule.
  - **Event Cybernetics Grant Pickers**: Career and Life events granting Cr 5,000 / Cr 10,000 cybernetic budgets let players select built-in cybernetics inline during character creation.
  - **Mustering Out & Benefit DM Bubbles**: Benefit DM modifiers from career events (toggleable bonus pills applied per roll), `Merchant:5` Risky Business (`riskedBenefits` staked and gained/lost on Admin/Streetwise check), Material characteristic boosts (`+1 INT/EDU/SOC`), `Explorer's Society` auto-trait, and post-save edit mode handling.
  - **Career, Life & Unusual Event Outcomes**:
    - **Structured Contacts & Enemies**: Career/Prison event grants (`Rogue`, `Elite`, `Pirate`, `Scholar`, `Colonist`, `Marine`, `Navy`, `Scout`, `Agent`), `Life Event 12 -> Unusual 4/5` Underworld & Government/VIP contacts, Mustering-Out `Contact` benefits, and `SOC DM` free contacts (`1+` contacts when SOC DM > 0).
    - **Chronological Conversions (`Life 5` & `Life 6`)**: `Ending of Relationship (5)` converts an existing Contact into an Enemy (or creates a new estranged Enemy), and `Special Relationship (6)` reconciles an existing Enemy into a Contact, summarized live in `#generation-connections-summary` and editable on the character sheet.
    - **Psionics & Missing Time (`Life 12 -> Unusual 1/2`)**: Inline `3D6` Missing Time day counter (`Unusual 1`), and `2D6` PSI Strength + Psionic Talent + notes (`Unusual 2`) syncing into a dedicated **Psionics** character sheet section (also activated by `Latent Psion`) and crew card / Active Desk telemetry (`PSI X/Y` & `Xc / Ye`).
    - **Event Check & Skill Picker Fixes**: Fixed `Merchant:9` (`EDU 8+` unlocking `Admin/Engineering/Computer/Piloting/Zero-G`), `Colonist:4` (`Gun Combat 8+` or `Science 8+`), `Navy:10` (`Gun Combat` or `Melee Combat`), `Marine:4` / `Navy:6` owned-skill rank selector, `Colonist:9` rebel weapon/demolitions selector, `Elite:8` Discredit (`-1 SOC` on failure), and `Elite:9` title-prefix parsing fix.
    - **Aging Pickers, Aging Crisis & Medical Debt Tracking**: Structured physical/mental aging penalty pickers (`computeAgingAdjustments`), automatic Aging Crisis detection when aging drops any characteristic `<= 0` (`END 6+` to survive, restoring the characteristic to `1` and marking forced retirement per `Character Creation.md`), optional Corrective Cybernetics & Medical Debt tracking on Injuries and Aging (`Character Creation.md` medical cybernetics debt when corrective costs exceed starting funds), live `Starting Credits` & `Medical Debt` settlement summary, Character Sheet Finances & Debt editor (`#character-finances-section`), Roster card `DEBT Cr X` telemetry, and Active Desk debt payoff steppers.
    - **Heirloom, Study, Travel & Alien Artifact Outcomes**: `Life 3` Birth/Death/Heirloom selector & windfall credits flowing into starting Credits, live `+1 EDU` confirmation on `Life 9 (Study)`, optional story notes (`Life 4/8/9`), and `Life 12 -> Unusual 6` Alien Artifact builder (`Name`, `TL`, `Encumbrance`, `Value`, `Notes`, GM `Hide from players` flag, and one-click sync into `wayfarer.items.v1` + Character Inventory).
  - **Play Sheet Mechanics**: Collapsible 2-section skill lists, full skill checks (`2D + skill + char DM + unskilled -3 + JOAT + Advantage + Collaboration +1`), and full backwards compatibility with legacy `wayfarer.characters.v1` saves.
- **Equipment, Weapons, Encumbrance & Cybernetics**: Built-in Cepheus Deluxe weapons (75 entries across Melee, Projectile, Energy, Small Arm Accessories, Heavy Weapons, Grenades & Explosives, and Gunnery Weapons), armor, gear, pharmaceuticals, and cybernetics (Grade A–R CP tracking), subtype & built-in/custom catalog filters, collapsible Weapon Aspects & Combat Reference drawer, custom weapon editor fields, one-click Roll Damage actions publishing to the Roll Feed, crew card/inventory weapon summaries, `7 + STR DM` Light/Heavy load tracking, `Advanced Cyberlegs` carry bonus (`+4 STR`), `Hacking Module` / `Neural Cyberspace` (`DM+1` Computer), `Hercules` / `Bastet` / `Minerva` stat multipliers, `Subdermal Armor` / `Vacuum Adaptation` armor summation, `Berserker Module` status awareness, and `CP > 6` Cyber-Dissociation flagging (`DM-2` social checks).
- **Active Mission Desk & Personal Combat**: Live Stamina (`END + Athletics`, `+5 Hardy`) and Lifeblood (`2 × Stamina`, `+5 Hard to Kill`) steppers, 10-minute Breather and 8-hour Full Rest recovery, Credits, Medical Debt payoff controls, Cost of Living tiers (`Shipboard` through `Elite` + SOC 10+ squalor penalty), Fatigue (`DM-2`), XP Advancement (`2/10/20/20/30/40` skills within `INT+EDU` cap, `8 XP` languages, `30 XP` traits, `3×new value` stats), PSI & Contact/Enemy crew card telemetry, direct **Loadout & Sync** armor/shield/weapon equip controls on crew cards, Mission Beats, and **Inventory-Synced Personal Combat** (2D + Tactics/INT Initiative with `Combat Readiness` Advantage, Weapon/Range/Aimed/Scope/Laser Sight/Double Tap/Burst/Auto fire modes, magazine tracking & Reload, **Energy Shield** negation & `4–6` round-start recharge, `Powered Armor` `STR/DEX DM+2` & `+4` melee, `Melee Shield -1` / `Holo-Camo -2` hit penalties, `Armor Breaker`/`Defeat Armor`, `EMP`/`Stun`/`Fire` aspects, Stamina-first -> Lifeblood overflow damage synced live back to character sheets and robots, and `Personal Combat` Roll Feed publishing).
- **Starship Engineering, Operations & Jump Calculator**:
  - Full ship builder with Common Cepheus Deluxe templates and **Hardpoint & Tonnage-Gated Weapons / Carried Craft UX** (turret & mount controls hidden/disabled until hardpoints exist; carried vehicle/small craft allocation dynamically added and gated by remaining bay tonnage).
  - Crew billet assignments (`1 Engineer / 35t` drives check, Jump Calculator skill auto-sync), Starport Class A–E Freight/Passenger availability rolls (with `Luxury Life Support +1D` High Passenger bonus at A–C), Cargo/Passenger manifests, `6+` Low Berth revival checks, Fuel purchasing/skimming, and **One-Click Monthly Settlement Loop (+30 Days)** (settling Freight/Mail & Passage revenue, deducting Mortgage `1/320th` up to `480 mo`, Crew Salaries with optional PC sheet credit, Standard/Luxury Life Support, and personal Crew Cost of Living tiers; running `Engineering/INT 8+` overdue maintenance checks when `12+ mo` skipped; advancing the campaign calendar `+30 Days`; and auto-logging the itemized financial report to the Ship Ledger, Roll Feed, and Session Journal).
- **GM Workbench**:
  - **5-Step Robot & Drone Builder**: 9 chassis, 7 CPUs distinguishing operator Drones from autonomous Smart Drones/AI, 10 types, BP mods, 6 presets, and encounter deployment.
  - **Cepheus Deluxe Space Combat Runner**: Persistent per-campaign engagements supporting saved ships (auto-syncing assigned Captain/Pilot/Sensors/Gunner/Engineer skill+stat DMs), all 21 `COMMON_SHIP_DESIGNS` templates, and custom contacts; Ace Pilot & Space Station Position rolls (`1D`/`2Dkh1`), Position Attack DM enforcement (`Fixed/Main` blocked when inferior unless `Attack Vector` unlocked), all 5 station actions (**Captain** `Lead Crew`/`Outmaneuver`; **Pilot** `Attack Vector`/`Evasive Maneuvers`/`Disengage`/`Plot Jump`/`Emergency Jump`; **Sensor Operator** `Sensor Lock`/`Break Lock`/`Spoof Missiles`/`Jam Sensors`/`Scan`/`Target Systems`; **Gunners** Energy Fire, `Launch Missiles/Torpedoes` landing at end of `Round + 1` with Nuclear/Smart options, `Point Defense` 10+, `Launch Sand` 6+; **Engineer** `Damage Control`/`Repair Drones`/`Overcharge Weapon`/`Redline Engines`), `Effect 6+` Stunning Hits, Shields (`Meson Shield`, `Nuclear Damper`, `Gravitic Field` TL13 `DM-1`, `Force Field` 4–6 regen), Radiation armor DMs & same-round penalties, full `Surface -> Internal -> Critical` cascades, and interactive System/Weapon damage tracking.

---

## 2. GM Campaign Calendar, Player View & Hidden Items Architecture

### A. GM Campaign Calendar (`GM Tools -> Campaign Calendar`)
- **Date Model**: Cepheus-compatible campaign date (`calendarYear`, `calendarMonth` 1–12, `calendarDay` 1–30; formatted as `YYY-DDD` Day-of-Year alongside `Month / Day`).
- **Time Progression**: One-click time steppers (`-1 Day`, `+1 Day`, `+7 Days / Jump Week`, `+30 Days / 1 Month`) updating the campaign clock and highlighting today's or overdue events.
- **Interactive 30-Day Grid & Agenda**:
  - 6×5 month calendar grid showing current day marker, event indicators, and GM-secret markers.
  - Event creator with `Title`, `Year`, `Month`, `Day`, `Category` (`Mission`, `Upkeep / Jump`, `Faction / Patron`, `World / Hazard`, `GM Secret`), `Notes`, and **`Hide from players`** toggle, plus quick-schedule helpers (`+7d Jump Arrival`, `+30d Ship Upkeep`).
  - Public (non-hidden) calendar events surface in **Campaign & Log** as an **Upcoming Campaign Schedule** so players see shared deadlines and jump arrival dates without seeing GM-only threats or secrets.

### B. Player View vs. GM View (`wayfarer.viewMode.v1`)
- **Sidebar Perspective Switch**: Instant toggle between **GM View** and **Player View** right below the Active Campaign selector.
- **Player View Behavior**:
  - Hides the **GM Tools** navigation tab and redirects to Active Desk if triggered while inside GM Tools.
  - Excludes all records marked `hiddenFromPlayers` across:
    - **Items** (custom items with `hiddenFromPlayers: true` and built-in items listed in `campaign.hiddenBuiltInItemIds`, filtered from both the Items catalog and character inventory item picker)
    - **Campaign Calendar Events**, **Campaign Clocks**, and **Mission Beats**
    - **Session Journal Drafts & `gmNotes`** (hidden sessions omitted; visible sessions strip `gmNotes`)
    - **Characters / NPCs, Saved Ships, Robots, and Encounter Combatants**
  - **Player-Safe Campaign Pack Export**: When exporting a Campaign Pack while in **Player View**, all hidden records and `gmNotes` are stripped from the downloaded JSON so GMs can hand off a spoiler-free campaign file to players.

---

## 3. Planned Next Steps (Roadmap)
1. **Optional Feature (Future): Classic Cepheus / Traveller Career Rolls Toggle**:
   - Opt-in campaign/chargen toggle (off by default to preserve strict Cepheus Deluxe rules) for Qualification, Survival, and Advancement rolls during multi-career progression.

---

## 4. Local-First Storage Keys
- `wayfarer.campaigns.v1` & `wayfarer.activeCampaignId.v1` — Campaign metadata, calendar date, skill package, clocks, and hidden built-in item IDs.
- `wayfarer.viewMode.v1` — Workspace perspective (`"gm"` or `"player"`).
- `wayfarer.journal.v1` — Session journal entries (with `gmNotes` & `hiddenFromPlayers`), mission beats, personal encounters, and campaign calendar events.
- `wayfarer.characters.v1`, `wayfarer.items.v1`, `wayfarer.ships.v1`, `wayfarer.robots.v1`, `wayfarer.rollFeed.v1` — Scoped campaign records with optional `hiddenFromPlayers` visibility flags.
