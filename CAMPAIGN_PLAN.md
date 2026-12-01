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

## 3. Planned Next Steps (Roadmap) — Completed

### Phase A — World Creation, Subsectors & Speculative Trade *(Completed)*
1. **[Completed] Subsector Map, World Creation & UWP Engine (`/Rules/World Creation.md`, `/Rules/Appendices.md` Appendix B, `/Rules/Tech Levels.md`)**:
   - Implemented **Worlds & Subsector** workbench inside **GM Tools** (with Player-View public world cards and `hiddenFromPlayers` GM world/route flags) storing campaign systems under `wayfarer.worlds.v1` (`/world-rules.js`, `/world-trade-ui.js`).
   - Implemented an **8×10 Subsector Hex Generator** (`4+` world presence on `1D`, `5+` Gas Giant presence on `2D`, configurable density) and full **12-step World Creation** (`Size 2D-2`, `Atmosphere 2D-7+Size`, `Hydrographics 2D-7+Size` with Size/Atmo DMs, `Population 2D-2` with Atmo/Hydro DMs, `Government 2D-7+Pop`, `Law Level 2D-7+Gov`, `Starport 2D-7+Pop`, `Tech Level 1D+DMs` with Minimum Survival TL floor, automatic **Trade Codes** calculation across all 18 tags, **Bases** `N/P/S/R` rolls, and **Travel Zones** `Normal/Amber/Red`).
   - Parses and displays **Universal World Profiles (UWP)** (`Starport-Size-Atmo-Hydro-Pop-Gov-Law-TL` with pseudo-hex `A–G` support), auto-links **Communication Lines** (Class A/B + Naval) & **Trade Routes** (`Jump-1/2` paths within 4 hexes matching paired Trade Codes), and generates the formatted **World Presentation** summary.
   - Auto-syncs the active campaign world's **Starport Class**, **Trade Codes**, **Law Level**, **Tech Level**, **Gas Giant** availability, and **Travel Zone** into Ship Operations, Jump Calculator, Items TL pricing warnings (`2×` off-world high-TL markup note + TL 0–16 reference drawer), and daily Legal Encounter checks.

2. **[Completed] Speculative Trade & Smuggling Workbench (`/Rules/Trade and Smuggling.md`)**:
   - Upgraded **Ships -> Cargo & Pax** with a full **Speculative Trade** workflow synced to the origin and destination worlds' Starport, Trade Codes, Law Level, and Travel Zone (`Normal/Amber/Red` Traffic & Safety DMs).
   - Added **Find Supplier / Buyer** rolls (`Liaison/SOC 8+` Corporate, `Streetwise/INT 8+` Black-Market, `Carousing/SOC 8+` Private) with Starport `A–E` modifiers and cumulative `DM-1` retry tracking per week.
   - Generates **Available Goods** (all 6 Common Goods + `1D + Starport DM` `D66` Trade Goods, gating results `61–65` to black-market dealers), calculates **Modified Price Table (`20%–200%`)** percentages with `INT`/`SOC DM + Liaison`, highest matching Trade Code DM, **Local Broker** commissions (`DM+1..+4` at `5%–20%` by Starport), and **Smuggling** checks (`2D >= Law Level` + `Slightly/Highly Illegal` `+1/+2` Sale DM).
   - Added one-click **`D6, D6` Trade Complication** (*There Is A Problem With The Deal!*) and **`D66` Cargo Tag** generators attached to cargo lots (with `hiddenFromPlayers` toggle) and logged to the Roll Feed and Session Journal.

### Phase B — Psionics, Vehicles, Environmental Hazards & Cheating Death *(Completed)*
3. **[Completed] Full Psionics System & Equipment (`/Rules/Psionics.md`)**:
   - Expanded character `psionics` into full talent progression in `/phase-b-rules.js` & `/phase-b-ui.js`: roll **`2D`** (or opt-in **Powerful Psions `1D+6`** campaign toggle) for **PSI**, grant **1 automatic talent**, and roll **`PSI 8+`** (`DM-1` per existing talent) to unlock **Awareness**, **Clairvoyance**, **Telekinesis**, **Telepathy**, and **Teleportation** across all 33 Cepheus Deluxe powers.
   - Added **Active Desk Psionics Drawer** with live **PSI** point steppers, power filters (minimum PSI, cost, range), one-click **Power Activation & Overdraft** (excess PSI cost spilling automatically into **Stamina -> Lifeblood**), **8-Hour Rest** full PSI recovery, **Telepathic Combat** opposed current-PSI shield throws, and **Choke / Lift 1 kg / Lift 100 kg / Assault** resolution buttons in Personal Combat.
   - Added **Psionic Booster (TL9)**, **Psionic Inhibitor (TL9)**, **Psionic Shield Helmet (TL8)**, and **Psionic Shield (TL13)** to `built-in-items.js` with active telepathic block/PSI-lock effects when equipped.

4. **[Completed] Vehicles Catalog & Vehicle Combat Runner (`/Rules/Vehicles.md`, `/Rules/Personal and Vehicle Combat.md`)**:
   - Added all **31 Cepheus Deluxe vehicles** across **Groundcraft**, **Watercraft**, **Aircraft**, and **Grav Vehicles** to `built-in-items.js` (`Vehicles` category) and synced `CARRIED_CRAFT_TEMPLATES` in `ship-data.js`, plus a **CE: SRD Armor Rating Converter** helper.
   - Added a **Vehicle Combat** lane inside **Active Desk -> Personal Combat** implementing the **Position Ladder** (`1D + Driving/Watercraft/Aircraft/Grav Vehicle + Agility`, `4-` / `5–9` / `10+`), pursuit/ramming checks, **Unarmored / Light / Heavy** armor penetration & **1D Vehicle Hit Table**, **Active Countermeasures (`2D 7+`)**, and **Vehicle-to-Personnel (`3×` damage)** / **Personnel-to-Vehicle** attack resolution.

5. **[Completed] Environmental Hazards & Cheating Death! Recovery (`/Rules/Environmental Hazards.md`, `/Rules/Appendices.md` Appendix C)**:
   - Added an **Environmental Hazards** resolver in **Active Desk** for **Extreme Cold/Heat**, **Vacuum/Suffocation**, **Corrosive/Insidious Atmospheres** (suit breach timers), **Poison & Disease** (`END` throws + medical antidote/treatment DMs), **Gravity Acclimatization** (`STR/DEX` checks on unfamiliar `g`), and **Radiation Exposure** tracking.
   - Added a **Cheating Death!** modal on dead/0-Lifeblood characters offering **Cyborg Conversion (TL9+, MCr 6, `Medicine/INT 10+`)** and **Bio Reconstruction (TL16, MCr 60, `Medicine/EDU 10+`)** with cumulative retry, time-since-death, and cryo-preservation DMs, automatic **Side Effect** application, and **75% price** cybernetic bundle installation during conversion.

### Phase C — GM Encounter Generators, Bestiary, Prep Tools & Optional Rules *(Completed)*
6. **[Completed] Starship, Social & Xenofauna Encounter Generators (`/Rules/Ships/Starship Encounters.md`, `/Rules/Social Encounters.md`, `/Rules/Xenofauna Encounters.md`)**:
   - Added **GM Tools -> Encounters & Bestiary** (`/phase-c-rules.js`, `/phase-c-ui.js`) with `hiddenFromPlayers`, Roll Feed logging, and Session Journal insertion:
     - **Starship Encounters**: Select **System Type** (*Middle of Nowhere* through *Core System*), check traffic encounter occurrence (`3+`–`6+`), roll **`2D` + Safety DM (`-1` to `+3`)** on the Ship Encounter Table, compute **Frequency & Range**, roll **Reaction**, and deploy straight into **Space Combat Runner**.
     - **Social, Patron & Business Contact Generators**: Daily **Legal (`Law Level+`)** & **Random (`5+`)** checks, **NPC Reaction Roll (`2D`)**, all 6 **`D66` Encounter Tables** (*Starport, Bazaar, High Society, Common People, Criminal, Patron*), **Detailing NPCs** (Problem, Motivation, Build, Notable Characteristic), **Patron Tables**, and **Business Contact Tables**, plus one-click deployment of all **20 Sample NPCs** into Personal Combat.
     - **Xenofauna Generator & Bestiary (`wayfarer.xenofauna.v1`)**: Full 4-step creature builder (**14 Terrain/Ecosystems** + `1D` movement `A/F/S/W` & Size DM -> **Animal Niche** & `2D` **15 Subtypes** with pack counts -> **Size `1-` to `20+`** weight/Stamina/Lifeblood/Damage Modifier -> **Natural Weapons** `2D+Niche DM`, **Natural Armor**, **Speed Multiplier**, and **Attack/Flee Reactions**), saved to a campaign bestiary and 1-click deployable into Personal Combat Encounters.

7. **[Completed] Playable Alien Species & GM Prep Drawer (`/Rules/Appendices.md` Appendix D, `/Rules/Referee Advice.md`, `/Rules/Adventure Seeds.md`)**:
   - **Appendix D Aliens in Character Creation**: Added opt-in **Species Selector** (`Human`, `Gray`, `Reptiloid (Male)`, `Reptiloid (Female)`, `Insectoid`) applying exact Cepheus Deluxe alien chargen rules (`Grays`: `1D` STR/END, `3D` DEX/INT, low-G immunity, `<TL10` med `-2`; `Reptiloids`: low-light `2×`, wall-clinging `Athletics/STR 8+`, heat resistance `50°C`, `+1 STR / -2 INT` or `+1 EDU / -2 STR`; `Insectoids`: start age `10` / age after term 3 at `22` / max `5` terms, `+2` natural chitin non-cumulative above Leather Jacket AR 2, `-2 EDU`, `+2` poison/disease, `10m` jump `6+`).
   - **GM Prep & Seeds Drawer**: Browse **Adventure Seeds 1–6** with one-click **`1D` Complication** rolls pushed into Mission Beats/Journal, plus quick reference cards for **Careers in the Setting**, **Sample Factions (14)**, **High Level Play**, **Contacts**, and the **Super-Science Checklist** (hidden cleanly when Player View is active).

8. **[Completed] Optional Feature: Classic Cepheus / Traveller Career Rolls Toggle**:
   - Added opt-in campaign/chargen toggle (off by default to preserve strict Cepheus Deluxe rules) for Qualification, Survival, and Advancement rolls across all 12 careers during character progression.

---

## 4. Local-First Storage Keys
- `wayfarer.campaigns.v1` & `wayfarer.activeCampaignId.v1` — Campaign metadata, calendar date, skill package, clocks, active world ID, optional rules toggles (`powerfulPsions`, `classicCareerRolls`), and hidden built-in item IDs.
- `wayfarer.viewMode.v1` — Workspace perspective (`"gm"` or `"player"`).
- `wayfarer.journal.v1` — Session journal entries (with `gmNotes` & `hiddenFromPlayers`), mission beats, personal encounters, and campaign calendar events.
- `wayfarer.characters.v1`, `wayfarer.items.v1`, `wayfarer.ships.v1`, `wayfarer.robots.v1`, `wayfarer.rollFeed.v1` — Scoped campaign records with optional `hiddenFromPlayers` visibility flags (including 31 Vehicles and 4 Psionic built-in items).
- `wayfarer.worlds.v1` & `wayfarer.xenofauna.v1` — Campaign subsector worlds/routes/UWP records and generated xenofauna bestiary entries (included in Collision-Safe Campaign Pack export/import with Player-View `hiddenFromPlayers` filtering).
