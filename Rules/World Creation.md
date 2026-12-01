# World Creation

## Starmapping

These rules greatly abstract astrography by using two-dimensional star maps to represent three-dimensional space. The standard map is a **subsector**, **8 hexagons wide and 10 hexagons long**. Each hexagon represents a **parsec** (3.26 light years), which is roughly the size of one solar system. **2 by 2 subsectors** form a **quadrant** of 16×20 hexagons, and **4 by 4 subsectors** (2 by 2 quadrants) are a **sector** of 32×40 hexagons. Blank subsector, quadrant, and sector maps are readily available online, and a blank subsector map is included at the back of *Cepheus Deluxe*.

When randomly generating a subsector, a world is normally present in each subsector hexagon on a throw of **4+ on 1D**. If a world is present, it has a **gas giant** in its system on a throw of **5+ on 2D**. Gas giants are important for exploration as they allow accessible frontier refueling. The Referee is free to increase or decrease the target number to represent denser or sparser regions of space, but remember: ships must have a star at each end of their jump, so a very sparse region of space might represent an impassable boundary for lower-tech interstellar civilizations.

---

## World Creation Procedure

The process of creating worlds in *Cepheus Deluxe* involves making a series of **2D** rolls and applying modifiers based on the planetary characteristic being generated. It is important to retain the rolled value, after all modifiers, for use with other characteristics. For example, the Size roll is used as a modifier for both the Atmosphere and Hydrographics rolls for the world.

Details of the **mainworld** in a system are determined using the following procedure:

1. Roll **World Size**.
2. Roll **Atmosphere**, using the Size rating as a modifier.
3. Roll **Hydrographics**, using the Size rating as a modifier.
4. Roll **Population**.
5. Roll **Government**, using the Population rating as a modifier.
6. Roll **Law Level**, using the Government rating as a modifier.
7. Roll **Starport**, using the Population rating as a modifier.
8. Roll **Tech Level**, using all the above characteristics as modifiers.
9. Determine **Trade Codes**, using all the above characteristics as modifiers.
10. Determine **Bases**, using the Starport rating as a modifier.
11. Apply any **Allegiances**, trade lines, etc., based on the setting.
12. **Develop** the world using everything above and your imagination.

Using random rolls to develop a world can create some very unusual, or even impossible, characteristic combinations. Most commonly, the world size might not support the other physical characteristics, or the population doesn’t match the habitability of the planet. The Referee should feel free to change any of these as needed, or try to figure out an interesting reason for the unusual conditions to exist.

Referees (and others) can use these world-building rules to create the main world, or most inhabited world, in each star system. These rules are not intended to create every planetary body in a given solar system. If the Referee wishes to further detail a star system, they can select characteristics that make sense or use an online random system generator.

This process is designed to produce an interesting mix of worlds as might be found in a frontier subsector. Referees should adjust these rolls — especially the social characteristics of Population, Government, Starport, and even Tech Level — to fit the setting they are creating.

---

## World Size

Throw **2D-2** and consult the following table to determine the world’s **Size** rating. Surface gravity is an approximation using Earth standard gravity ($9.8\text{ m/s}^2$) as one “g”.

| Roll | Diameter | Surface Gravity |
| :---: | :--- | :---: |
| **0** | Asteroid belt | Negligible |
| **1** | 1600 km | 0.05g |
| **2** | 3200 km | 0.15g |
| **3** | 4800 km | 0.25g |
| **4** | 6400 km | 0.35g |
| **5** | 8000 km | 0.45g |
| **6** | 9600 km | 0.7g |
| **7** | 11200 km | 0.9g |
| **8** | 12800 km | 1.0g |
| **9** | 14400 km | 1.25g |
| **10** | 16000 km | 1.4g |

---

## Atmosphere

Throw **2D-7** and add the world’s **Size** rating to determine the world’s **Atmosphere** rating. If a world’s Size rating is **0**, the Atmosphere rating is also **0**. The Atmosphere rating cannot be lower than **0** or higher than **15**.

| Roll | Atmosphere | Survival Gear Required |
| :---: | :--- | :--- |
| **0** | Vacuum | Spacesuit |
| **1** | Trace | Spacesuit |
| **2** | Very Thin – Tainted | Breather |
| **3** | Very Thin | Breather |
| **4** | Thin – Tainted | Breather |
| **5** | Thin | — |
| **6** | Standard | — |
| **7** | Standard – Tainted | Breather |
| **8** | Dense | — |
| **9** | Dense – Tainted | Breather |
| **10** | Exotic | Breather with air supply |
| **11** | Corrosive | Spacesuit |
| **12** | Insidious | Spacesuit, Hostile Environment |
| **13** | Dense – High | Spacesuit in low altitudes |
| **14** | Thin – Low | Breather with air supplies at high altitudes; no protective equipment necessary at low altitudes |
| **15+** | Unusual | Varies |

### Atmosphere Notes

* **Vacuum:** There is no atmosphere. Organic beings require a space suit to survive.
* **Trace:** There is extremely low atmospheric pressure. Operating on the surface requires a spacesuit.
* **Tainted:** An otherwise breathable atmosphere, except that it contains some elements harmful to humans. Breathing this atmosphere without a breather-mask causes **1D damage every 10 minutes**.
* **Very Thin:** Low air pressure; humans require a Breather to condense the atmosphere to a breathable pressure. A Very Thin – Tainted atmosphere uses both the breather’s condenser function and filtration function.
* **Thin:** Low-pressure breathable atmosphere. Requires no protection gear, but will be unpleasant for humans who are unused to the thin air.
* **Standard:** Terra-like atmospheric pressure and composition. Best environment for humans.
* **Dense:** High-pressure breathable atmosphere. Requires no protection gear, but will be unpleasant for humans unused to the atmosphere.
* **Exotic:** Unbreathable by humans, but otherwise harmless to them. Humans require an air supply to survive in Exotic atmospheres.
* **Corrosive:** This atmosphere causes **1D damage per round** to unprotected characters. Will breach a space suit in **2D hours**.
* **Insidious:** As Corrosive, but powerful enough to breach a space suit within **1D×10 minutes**. A Hostile Environment Space Suit provides protection against Insidious atmospheres for **2D hours**.
* **Dense – High:** Thick $\text{N}_2/\text{O}_2$ atmosphere with deadly pressure at ground level; atmosphere is breathable and habitable at high altitude, such as on tall mountains. At lower altitudes, the pressure causes **1D damage per round** to unprotected characters.
* **Thin – Low:** A thin atmosphere that is only breathable at low altitudes, where higher atmospheric pressure can support unprotected human life. At higher altitudes, treat as a Very Thin atmosphere.
* **Unusual:** Left to the Referee’s discretion.

---

## Hydrographics

Throw **2D-7** and add the world’s **Size** roll to determine the world’s **Hydrographic** rating. The following DMs apply. A planet’s Hydrographic rating cannot be below **0** or exceed **10**. Multiply the rolled value by **10** to determine the percentage of the world’s surface covered by water. For example, a planet with a Hydrographics rating of 2 would have 20% of its surface covered by water.

| Condition | DM |
| :--- | :--- |
| **Size 0 or 1** | Hydrographics must be 0 |
| **Atmosphere 0, 1, A (10), B (11), or C (12)** | DM-4 |
| **Atmosphere E (14)** | DM-2 |

---

## Population

Throw **2D-2** to determine the world’s **Population** rating. This represents the order of magnitude of the world’s population. For example, Population 3 is thousands of inhabitants, Population 7 is tens of millions, and Population 9 is billions of inhabitants. The maximum Population is **10** (tens of billions of inhabitants) per world, except for extreme cases at the Referee’s discretion.

Apply the following DMs:

| Condition | DM |
| :--- | :---: |
| **Unbreathable Atmosphere** | DM-2 |
| **Standard Atmosphere** | DM+3 |
| **Standard, Tainted Atmosphere** | DM+1 |
| **Thin or Dense Atmosphere** | DM+1 |
| **Hydrographics 0 and Very Thin or lesser Atmosphere** | DM-1 |

---

## Government

Throw **2D-7** and add the world’s **Population** rating to determine its **Government** type, as described below. Worlds with a Population rating of **0** have no Government (**0**).

| Roll | Government |
| :---: | :--- |
| **0** | None |
| **1** | Corporation |
| **2** | Participatory Democracy |
| **3** | Self-Perpetuating Oligarchy |
| **4** | Representative Democracy |
| **5** | Technocracy |
| **6** | Captive Government |
| **7** | Balkanized |
| **8** | Civil Service Bureaucracy |
| **9** | Impersonal Bureaucracy |
| **10** | Charismatic Dictator |
| **11** | Non-Charismatic Dictator |
| **12** | Charismatic Oligarchy |
| **13** | Religious Dictatorship |
| **14** | Religious Autocracy |
| **15+** | Totalitarian Oligarchy |

* **None:** No government. Small family or loose clan structure if there is any population at all.
* **Corporation:** Rule by a corporation or other commercial enterprise.
* **Participatory Democracy:** Direct democratic rule by the entire population.
* **Self-Perpetuating Oligarchy:** A small, self-contained group of people are in control.
* **Representative Democracy:** Republican rule by elected officials.
* **Technocracy:** Rule by unelected experts and professionals.
* **Captive Government:** The government on the world answers to an external authority.
* **Balkanized:** Several governments and cultures exist on the same world. 21st-century Terra is an example.
* **Civil Service Bureaucracy:** Government by agents selected for their relative competence.
* **Impersonal Bureaucracy:** Government by complex agencies insulated from the population.
* **Charismatic Dictatorship:** Governed by a single leader who enjoys popular support.
* **Non-Charismatic Dictatorship:** Governed by a single ruler who lacks popular support.
* **Charismatic Oligarchy:** Rule by a select group or organization enjoying popular support.
* **Religious Dictatorship:** Governed by a religious organization.
* **Religious Autocracy:** Rule by a single religious leader.
* **Totalitarian Oligarchy:** Governed by a clique controlling every facet of the population’s lives.

---

## Law Level

Throw **2D-7** plus the **Government** rating to determine the world’s **Law Level**, as described below. This represents how strict the world’s laws are and how stringently and widely they are enforced. If the world’s Government rating is **0**, then its Law Level is also **0**. The Law Level should never be less than **0** or greater than **10**. Note that worlds that lack a population also lack a Law Level.

| Roll | Commonly Forbidden Weapons |
| :---: | :--- |
| **0** | Lawless. All weapons allowed. Candidate for Amber Zone status. |
| **1** | Poison gas, explosives, undetectable weapons, weapons of mass destruction |
| **2** | Portable energy weapons (unless mounted on ships) |
| **3** | Heavy Weapons |
| **4** | All automatic weapons |
| **5** | Personal concealed weapons |
| **6** | All firearms except for shotguns and stunners. Carrying weapons is discouraged. |
| **7** | Shotguns |
| **8** | All bladed weapons, stunners |
| **9** | Any weapons outside one’s residence. Candidate for Amber Zone status. |
| **10+** | Highly restrictive government. All weapons forbidden. Candidate for Amber Zone status. |

---

## Starport

Most inhabited worlds have starports which greatly facilitate travel and interstellar commerce. Many worlds will have more than one starport, but only the best starport is usually listed. Throw **2D-7** plus the world’s **Population** rating to determine the **Starport Class**, as detailed below. Worlds without a population will lack a starport unless the Referee chooses to place one as part of the setting.

* **Class A:** Comprises the finest and most extensive interstellar infrastructure there is. These ports have the best of everything: vast construction yards capable of manufacturing and repairing all types of starships, docking facilities for nearly any size of vessel, and amenities for travelers, traders, and crew alike. Class A ports always have extensive orbital facilities. Naval bases and occasionally Research and Scout bases may also be present.
* **Class B:** Good quality ports with construction facilities capable of manufacturing system ships. Additionally, these facilities can perform annual maintenance on starships. Class-B starports almost always have an orbital facility associated with them. They are well-equipped for handling interstellar trade and shipping. Naval, Research, and Scout bases may be present.
* **Class C:** The “standard” starport. They have reasonably good ground facilities and may have an orbital port depending on the volume of trade present. Class-C ports can perform most repairs on starships, but they do not have significant construction capability. Scout or Research bases may be present.
* **Class D:** Minimal landing facilities, and no orbital facilities. There are usually a few buildings, but no significant structures supporting visiting ships. Scout bases may be present.
* **Class E:** Very primitive: little more than a designated clear area and a marker beacon. If the tech level supports it, there may be landing lights.
* **Class X:** Not starports. There are no facilities, and no designated landing spots. Any visitors to the world must determine their own safe landing area.

**A note on orbital facilities:** Class A, B, and sometimes C starports include both ground and orbital facilities, with regular shuttle service between them. This allows ships with Standard or Distributed hull configurations to use the starport. Class D and E starports lack orbital facilities. Class X starports are not actually facilities.

### Starport Table

| Roll | Class | Description | Best Fuel | Annual Maint. | Possible Bases |
| :---: | :---: | :--- | :--- | :---: | :--- |
| **2-** | **X** | No Starport | None | No | None |
| **3–4** | **E** | Frontier | None | No | Pirate |
| **5–6** | **D** | Poor | Unrefined | No | Scout, Pirate |
| **7–8** | **C** | Routine | Unrefined | No | Scout, Research, Pirate |
| **9–10** | **B** | Good | Refined | Yes | Naval, Scout, Research, Pirate |
| **11+** | **A** | Excellent | Refined | Yes | Naval, Scout, Research |

---

## Tech Level

Throw **1D**, modified by all applicable DMs, to determine the world’s **Tech Level**, as discussed in the Tech Levels / Equipment rules. A world’s Tech Level cannot be below **0**. On a world that enjoys significant interstellar trade, the Tech Level denotes local manufacturing capacity, but higher TL gear should be available at double cost. On isolated worlds, the lack of interstellar trade means that nearly all technology present on the world will conform to the world’s Tech Level. The DMs below can end up generating some high Tech Levels; it is strongly recommended that the Referee limit the maximum TL possible, usually **TL 15**.

**Note that worlds with no Population also lack a Tech Level.**

### Tech Level DMs Table

| Rating | Starport | Size | Atmosphere | Hydrographics | Population | Government |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0** | | +2 | +1 | +1 | | +1 |
| **1** | | +2 | +1 | | +1 | |
| **2** | | +1 | +1 | | +1 | |
| **3** | | +1 | +1 | | +1 | |
| **4** | | +1 | | | +1 | |
| **5** | | | | | +1 | +1 |
| **6** | | | | | | |
| **7** | | | | | | +2 |
| **8** | | | | | | |
| **9** | | | | +1 | +2 | |
| **10 (A)** | A: +6 | | +1 | +2 | +4 | |
| **11 (B)** | B: +4 | | +1 | | | |
| **12 (C)** | C: +2 | | +1 | | | |
| **13 (D)** | | | +1 | | | -2 |
| **14 (E)** | | | +1 | | | -2 |
| **15 (F)** | | | +1 | | | |
| **-** | X: -4 | | | | | |

Humans and human-like aliens require a minimal technological level to live on certain worlds. If a world’s Tech Level is below the minimum required for survival on that world, increase it to the minimum value.

### Minimum Tech Levels

| Conditions | Minimum TL |
| :--- | :---: |
| **Hydrographics 0 or A (10) and Population 6 or more** | 4 |
| **Atmosphere 4, 7, or 9** | 5 |
| **Atmosphere 3 or less, or A (10) to C (12)** | 7 |
| **Atmosphere D (13) or E (14) and Hydrographics A (10)** | 7 |

---

## Trade Codes

Use the following table to determine the world’s **Trade Codes** from the world’s characteristics. Trade Codes are important for generating Purchase and Sale prices as used in the Trade and Smuggling rules. If a planet satisfies all the characteristics listed in a row below, it gains the Trade Code for that row. Apply **all** Trade Codes for which the world qualifies. For example, a planet with Atmosphere 5, Hydrographics 7, and Population 4 would not gain the Agricultural Trade Code (it needs a population between 5 and 7), but would gain the Garden and Non-Industrial Trade Codes.

### Trade Codes Table

| Classification | Code | Size | Atmo. | Hydro. | Pop. | TL |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Agricultural** | Ag | | 4–9 | 4–8 | 5–7 | |
| **Asteroid** | As | 0 | 0 | 0 | | |
| **Barren** | Ba | | | | 0 | |
| **Desert** | De | | 2+ | 0 | | |
| **Non-Water Fluid Oceans** | Fl | | A+ | 1+ | | |
| **Garden** | Ga | | 5, 6, 8 | 4–9 | 4–8 | |
| **High Population** | Hi | | | | 9+ | |
| **High Technology** | Ht | | | | | C+ |
| **Ice-Capped** | Ic | | 0–1 | 1+ | | |
| **Industrial** | In | | 0–2, 4, 7, 9 | | 9+ | |
| **Low Population** | Lo | | | | 1–3 | |
| **Low Technology** | Lt | | | | | 5- |
| **Non-Agricultural** | Na | | 0–3 | 0–3 | 6+ | |
| **Non-Industrial** | Ni | | | | 4–6 | |
| **Poor** | Po | | 2–5 | 0–3 | | |
| **Rich** | Ri | | 6, 8 | | 6–8 | |
| **Water World** | Wa | | | A | | |
| **Vacuum** | Va | | 0 | | | |

### Trade Code Descriptions

* **Agricultural (Ag):** A world with an environment fit for large-scale agricultural production. Requires Thin, Standard, or Dense Atmospheres (Tainted or not), Hydrographics of 40% to 80%, and populations between hundreds of thousands and tens of millions.
* **Asteroid (As):** An asteroid belt devoid of life but rich in minerals. Requires Size of 0.
* **Barren (Ba):** An uninhabited world with Population 0.
* **Desert (De):** A world with a significant atmosphere but no surface water. Atmosphere of Very Thin or denser (including Tainted versions) and Hydrographics of 0%.
* **Fluid Oceans (Fl):** A world with seas of liquids other than water, such as methane or more complex hydrocarbons. Atmosphere of Exotic or worse, and Hydrographics of 10% or higher.
* **Garden (Ga):** A perfect world for Terran (or similar) life — populated enough for agricultural production, yet small enough to avoid significant ecological disruption. Breathable Thin, Standard, or Dense Atmospheres, 40% to 90% Hydrographics, and Populations ranging from tens of thousands to hundreds of millions.
* **High Population (Hi):** A world with a Population of billions (or more) of residents.
* **High Technology (Ht):** An advanced world capable of interstellar-era technology, with a Tech Level of 12 or higher.
* **Ice-Capped (Ic):** A world where surface water exists as ice deposits, usually near the poles. Atmosphere of Trace or None and Hydrographics of 10% or more.
* **Industrial (In):** A world dedicated to massive-scale industrial production, often at the expense of the environment. Atmosphere of None, Trace, or Tainted and Populations of billions or more residents.
* **Low Population (Lo):** An outpost or other sparsely populated world with a Population of a thousand or fewer people.
* **Low Technology (Lt):** A primitive world with pre-industrial technology, with a Tech Level of 3 or less.
* **Non-Agricultural (Na):** A world incapable of feeding its population by regular agriculture (relying heavily on synthetic food, hydroponics, or agricultural imports). Atmosphere of Very Thin or less, Hydrographics of 30% or less, and a Population of millions or more.
* **Non-Industrial (Ni):** A world lacking a significant industrial base, with a Population between ten thousand and a million people.
* **Poor (Po):** A marginally habitable world with an Atmosphere between Very Thin and Thin (including Tainted versions) and Hydrographics of 30% or less.
* **Rich (Ri):** A comfortable world with a breathable atmosphere and no overcrowding. Atmosphere of Standard or Dense (never Tainted) and a population between one million and one hundred million people.
* **Water World (Wa):** A world completely or almost completely covered by water, with Hydrographics of 100%.
* **Vacuum (Va):** A world with no atmosphere. Larger than 1600 km and has no Atmosphere.

---

## Bases

Some systems have naval or scout bases; others are pirate havens. Bases help establish the subsector’s politics (for example, naval bases along borders or core worlds, scout bases near borders or open frontiers). While the method below generates random bases, the Referee may also place bases according to their vision of the setting.

* **Naval Base:** A military base or depot serving an interstellar navy, where naval craft can refuel and resupply (or indicating significant local naval might on an independent world). Exists on worlds with **Class A or Class B** starports on a throw of **8+**.
* **Research Base:** A facility dedicated to expanding the boundaries of known science, often placed on out-of-the-way worlds to avoid prying eyes or contain accidents. Present in systems with **Class A, B, or C** starports on a **2D roll of 10+** (**DM-2** for Class A starports).
* **Scout Base:** An exploration and communications outpost operated by a scout service (or local exploration service). Exists on worlds with starport **Class D or better** on a throw of **7+** (**DM-1** for Class C, **DM-2** for Class B, **DM-3** for Class A). Player characters with detached-duty Scout Ships can obtain fuel and repairs for free at scout bases.
* **Pirate Base:** Harbors raiders, corsairs, and other criminals (either a small hideout or covertly tolerated by governments). Exists in a system with a starport **better than Class X**, **without** a naval base or Class-A starport, on a throw of **12+**.

### Base Codes

| Bases | Code |
| :--- | :---: |
| **Naval Base** | N |
| **Pirate Base** | P |
| **Scout Base** | S |
| **Research Base** | R |

---

## Travel Zones

Most worlds are nominally civilized, though dangers can lurk anywhere. Interstellar organizations such as the Navy, Scout Service, and Explorers’ Society issue travel warnings in the form of travel zones:

* **Amber Zone:** Unsafe for off-worlders due to a hostile environment, dangerous government, instability/strife, criminal control, or dangerous xenofauna. Mark worlds as Amber Zones if they have dangerous atmospheres (**Corrosive or worse**), unstable governments (**0, 7, or 10+**), or a law level of **0 or 9+** (or for other Referee reasons).
* **Red Zone:** Deemed so dangerous it is forbidden for non-military vessels to visit; the navy interdicts such worlds to prevent unauthorized landings. Left entirely to the Referee’s discretion and usually used sparingly.

---

## Allegiances

Depending on the setting, worlds may be independent, belong to a larger interstellar polity (from loose confederations to mighty empires), or vacillate in their allegiances. The Referee should mark the borders of such polities on the map and note any sub-divisions (districts, provinces, duchies, etc.) within the borders.

---

## Communication and Trade Routes

Interstellar governments establish lines of regular communication between member worlds, and commercial activity creates regular trade routes connecting viable trading worlds in a subsector. Such connections should encompass only some of the worlds in the subsector, leaving unconnected, less-frequently visited worlds for exploration. Mark Communication and Trade routes on the subsector map.

### Communication Lines
Communication Lines should connect any two worlds with **Class A Starports**, as well as **Class B Starports**, with any **Naval Bases**, using the shortest possible routes. These represent the main arteries of interstellar administration and naval activity, enjoying frequent military and civilian courier and passenger services. Distances should not exceed the **Jump capability of the highest-TL world** in the communication network.

### Trade Routes
Trade Routes represent strong and profitable commercial ties. Two worlds meet the criteria to establish a Trade Route between them if:
1. The pair of worlds have at least one Trade Tag in the same row of the **Trade Routes** table below;
2. The two worlds are within **4 hexes** of each other; and
3. It is possible to connect the two worlds by a series of **Jump-1 or Jump-2** routes.

The specific effects of a communication or trade route are left to the Referee, though systems connected by trade routes are usually **high-traffic systems** for speculative trade.

| First End Point | Second End Point |
| :--- | :--- |
| **High Tech or Industrial** | Asteroid, Desert, Ice-Capped, Non-Industrial |
| **High Population or Rich** | Agricultural, Garden, Water World |

---

## World Presentation

Once a world’s characteristics have been developed, the following template can be used (see **Appendices: Appendix B** for the *Universal World Profile* shorthand format):

> *(World)*, located in hex *(hex number)* of the *(name)* subsector, has a diameter of *(diameter)* km and a surface gravity of *(gravity)* g. The atmosphere is *(atmosphere type)*. The surface is covered with *(hydrographics)*% water/fluid *(select one)*. The world has *(population)* citizens governed by a *(government type)*. The government imposes a Law Level of *(law level)* restricting *(law level restrictions)* weapons. The average technology is *(tech level)*. Trade is supported with a Class *(starport class)* starport and *(bases)* bases. The world has the following trade codes: *(trade codes)*. *(Add details, history, or other setting-specific information.)*

---

## Example of World Creation

The Referee has rolled up the Valhalla subsector and is ready to create the world located in **Hex 0305**:

1. **World Size:** Rolling `2D-2`: $(8) - 2 = 6$; the world is **9600 km** in diameter with a surface gravity of **0.7g**.
2. **Atmosphere:** Rolling `2D-7 + Size`: $(2) - 7 + 6 = 1$; the world has a **Trace** atmosphere.
3. **Hydrographics** *(DM-4 due to Trace atmosphere)*: Rolling `2D-7 + 6 (Size) - 4 (Trace)`: $(12) - 7 + 6 - 4 = 7$; **70%** water covering the surface.
4. **Population:** Rolling `2D-2`: $(5) - 2 = 3$; population of **a few thousand**.
5. **Government:** Rolling `2D-7 + Population`: $(4) - 7 + 3 = 1$; governed by a **Corporation**.
6. **Law Level:** Rolling `2D-7 + Government`: $(7) - 7 + 1 = 1$; **Law Level 1**, minimal law enforcement.
7. **Starport:** Rolling `2D-7 + Population`: $(7) - 7 + 3 = 3$; **Class-E** starport.
8. **Tech Level:** Rolling `1D` + applicable DMs: $6 + 1 \text{ (Atmosphere)} + 1 \text{ (Population)} = 8$. With a Trace atmosphere (minimum TL 7), the Referee verifies the world meets the minimum required Tech Level (it does).
9. **Trade Codes:** The world qualifies for **Ice-Capped** and **Low Population**.
10. **Determine Bases:** With a Class-E starport, the world may have a Pirate Base (`12+` on 2D): rolling `2D` gives $8$ — no pirate bases.
11. **Allegiances, Trade Routes, Communication Lines:** Determined once the remaining worlds in the Valhalla subsector are rolled up.
12. **Develop the World:** The Referee names the world **Frostfang**.

> **Frostfang**, located in hex 0305 of the Valhalla subsector, has a diameter of 9600 km and a surface gravity of 0.7g. The atmosphere is Trace. The surface is covered with 70% ice water. The world has a population of a few thousand citizens governed by a corporation. The government imposes a law level of 1, restricting weapons of mass destruction and not much else. The average technology is 8. Trade is supported by a Class-E starport and no bases. The world has the following trade codes: Ice Capped and Low Population.
>
> Frostfang is a small mining outpost operated by the Odinforge company. The company leaves the miners alone if they deliver their quota of Common and Uncommon Ores and the occasional crystals or gems.
