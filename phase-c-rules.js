"use strict";

(() => {
  // ---------------------------------------------------------------------------
  // 1. STARSHIP ENCOUNTERS (Rules/Ships/Starship Encounters.md)
  // ---------------------------------------------------------------------------
  const STARSHIP_SYSTEM_TYPES = [
    { id: "middle_nowhere", label: "Middle of Nowhere", description: "Too far off the space lanes, or too poor, to attract much attention." },
    { id: "bandit_territory", label: "Bandit Territory", description: "Backwater home to pirate raiders and criminals, too minor for regular patrols." },
    { id: "going_concern", label: "Going Concern", description: "Prosperous system happy to engage in legal trade, with regular naval patrols." },
    { id: "railhead", label: "Railhead System", description: "Freeport or frontier hub with plentiful trade and plentiful crime." },
    { id: "wild_west", label: "Wild West System", description: "Little law and order, but enough valuable trade to reward the bold or desperate." },
    { id: "capital", label: "Capital", description: "Heavily patrolled, busy, prosperous seat of sector government and high taxation." },
    { id: "bazaar", label: "Bazaar", description: "Traders' paradise with just enough law so pirates cannot operate openly." },
    { id: "hive_scum", label: "Hive of Scum & Villainy", description: "Free-for-all of corruption, iniquity, crime, and opportunity." }
  ];

  const SHIP_ENCOUNTER_TABLE = {
    2: { middle_nowhere: "-", bandit_territory: "-", going_concern: "-", railhead: "-", wild_west: "-", capital: "-", bazaar: "-", hive_scum: "-" },
    3: { middle_nowhere: "-", bandit_territory: "-", going_concern: "-", railhead: "-", wild_west: "-", capital: "Research", bazaar: "Scout", hive_scum: "Salvage" },
    4: { middle_nowhere: "-", bandit_territory: "-", going_concern: "-", railhead: "-", wild_west: "-", capital: "Yacht", bazaar: "Yacht", hive_scum: "Salvage (P)" },
    5: { middle_nowhere: "-", bandit_territory: "-", going_concern: "-", railhead: "Scout", wild_west: "Trader (P)", capital: "Trader", bazaar: "Salvage (P)", hive_scum: "Trader" },
    6: { middle_nowhere: "-", bandit_territory: "-", going_concern: "Trader", railhead: "Trader", wild_west: "Trader", capital: "Trader", bazaar: "Trader (P)", hive_scum: "Trader (P)" },
    7: { middle_nowhere: "-", bandit_territory: "Salvage (P)", going_concern: "Liner", railhead: "Liner", wild_west: "Liner", capital: "Liner", bazaar: "Trader", hive_scum: "Trader (P)" },
    8: { middle_nowhere: "Trader (P)", bandit_territory: "Trader (P)", going_concern: "Yacht", railhead: "Trader (P)", wild_west: "Salvage (P)", capital: "Salvage", bazaar: "Liner", hive_scum: "Liner" },
    9: { middle_nowhere: "Salvage", bandit_territory: "Scout (P)", going_concern: "Scout", railhead: "Scout (P)", wild_west: "Research", capital: "Patrol", bazaar: "Patrol", hive_scum: "Pirate" },
    10: { middle_nowhere: "Patrol", bandit_territory: "Pirate", going_concern: "Patrol", railhead: "Patrol", wild_west: "Scout", capital: "Warship", bazaar: "Pirate", hive_scum: "Research" },
    11: { middle_nowhere: "Scout (P)", bandit_territory: "Scout", going_concern: "Salvage", railhead: "Salvage", wild_west: "Pirate", capital: "Yacht", bazaar: "Research", hive_scum: "Yacht (P)" },
    12: { middle_nowhere: "Trader", bandit_territory: "Patrol", going_concern: "Patrol", railhead: "Research", wild_west: "Patrol", capital: "Scout", bazaar: "Scout", hive_scum: "Scout" }
  };

  const SHIP_ENCOUNTER_DESCRIPTIONS = {
    Scout: {
      description: "Small ubiquitous ships transporting information or something more tangible.",
      commonShipIds: ["scout", "seeker"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 2, armor: "unarmored", weaponPreset: "pulse_laser" }
    },
    Salvage: {
      description: "Common system ships that locate raw or recyclable materials and extract them. Grimy and unglamorous.",
      commonShipIds: ["miner", "prospecting", "free-trader"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 1, armor: "unarmored", weaponPreset: "pulse_laser" }
    },
    Research: {
      description: "Advanced ships with high-tech toys, staffed with bored crew and science nerds.",
      commonShipIds: ["research", "scout"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 2, armor: "unarmored", weaponPreset: "pulse_laser" }
    },
    Yacht: {
      description: "A plaything for the very wealthy. Usually unarmed and filled with luxuries. Some are very advanced.",
      commonShipIds: ["yacht"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 2, armor: "unarmored", weaponPreset: "unarmed" }
    },
    Liner: {
      description: "Large ships designed to haul large numbers of passengers, from glorified long-haul buses to opulent cruise ships.",
      commonShipIds: ["liner", "subsidized-liner"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 1, armor: "unarmored", weaponPreset: "unarmed" }
    },
    Trader: {
      description: "Merchant vessels encompassing free traders hopping system to system and corporate freighters hauling bulk cargoes.",
      commonShipIds: ["free-trader", "freighter"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 1, armor: "unarmored", weaponPreset: "pulse_laser" }
    },
    Patrol: {
      description: "Smaller military or police vessels that keep the peace and discourage piracy.",
      commonShipIds: ["patrol", "corvette", "sdb"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 4, armor: "light", weaponPreset: "particle" }
    },
    Warship: {
      description: "Dedicated combat vessels, including small battle groups.",
      commonShipIds: ["frigate", "corvette", "destroyer"],
      defaultSide: "neutral",
      fallbackSpec: { hullClass: "starship", thrust: 4, armor: "heavy", weaponPreset: "particle" }
    },
    Pirate: {
      description: "A full-blown pirate or privateering warship: a corsair or other heavy gunboat dedicated to piracy.",
      commonShipIds: ["corsair", "raider"],
      defaultSide: "hostile",
      fallbackSpec: { hullClass: "starship", thrust: 3, armor: "light", weaponPreset: "missile" }
    }
  };

  function d6() {
    return Math.floor(Math.random() * 6) + 1;
  }

  function rollNd6(n = 2) {
    const dice = Array.from({ length: n }, () => d6());
    return { dice, total: dice.reduce((a, b) => a + b, 0) };
  }

  function rollD66() {
    const tens = d6();
    const ones = d6();
    return { tens, ones, code: `${tens}${ones}` };
  }

  function pickTwoD6Table(rows, firstRoll, secondRoll) {
    const firstHigh = firstRoll >= 4;
    const match = rows.find((r) => r.high === firstHigh && r.second === secondRoll);
    return match ? match.text : "";
  }

  // ---------------------------------------------------------------------------
  // 2. SOCIAL ENCOUNTERS & 20 SAMPLE NPCs (Rules/Social Encounters.md)
  // ---------------------------------------------------------------------------
  const NPC_REACTION_TABLE = [
    { min: 2, max: 2, result: "Hostile", attitude: "The NPC will immediately attack, or actively spoil whatever plans the PCs have.", actions: "Attack, interfere, escape, flee. If the PCs are obviously more powerful, the NPC will leave." },
    { min: 3, max: 5, result: "Unfriendly", attitude: "The NPC will do anything short of outright hostile action. Unhelpful and untrustworthy.", actions: "Avoid, insult, lie, misdirect, mislead, waste time. Unwilling to resort to direct action." },
    { min: 6, max: 8, result: "Indifferent", attitude: "The NPC is uninterested in helping or hindering the PCs.", actions: "Any socially acceptable neutral action. Acts in a socially predictable or wary manner." },
    { min: 9, max: 11, result: "Friendly", attitude: "The NPC is cooperative and friendly.", actions: "Chat, offer limited help, give information. Will not act against the PCs." },
    { min: 12, max: 12, result: "Helpful", attitude: "The NPC is interested in helping or cooperating with the PCs fully.", actions: "Aid, support. Will join the PCs' cause with very little convincing." }
  ];

  function getNpcReaction(rollTotal) {
    const val = Math.min(12, Math.max(2, Number(rollTotal) || 7));
    return NPC_REACTION_TABLE.find((row) => val >= row.min && val <= row.max) || NPC_REACTION_TABLE[2];
  }

  const SOCIAL_D66_TABLES = {
    starport: {
      label: "Starport Encounters",
      entries: {
        "11": "Ship Arrives or Departs", "12": "Patrolling Law Enforcement", "13": "Maintenance Robot",
        "14": "Pilgrims", "15": "Technicians", "16": "Courier",
        "21": "Belters", "22": "Alien Starship Crew", "23": "Fugitives",
        "24": "Government Official", "25": "Cleaning Crew", "26": "Local Performers",
        "31": "Local Merchants", "32": "Military Personnel on Leave", "33": "Noble with Retinue",
        "34": "Political Dissident", "35": "Potential Patron", "36": "Public Demonstration",
        "41": "Reporter", "42": "Researcher", "43": "Street Vendor",
        "44": "Pirate Shorewatcher", "45": "Thugs", "46": "Tourists",
        "51": "Interstellar Traders", "52": "Pickpocket", "53": "Mendicant Preacher",
        "54": "Ship Crew on Shore Leave", "55": "Passengers Looking for Ship", "56": "Street Food Vendor",
        "61": "Drunk Crew", "62": "Taxi Driver", "63": "Cargo Loaders",
        "64": "Starport Official", "65": "Refugees", "66": "Broker"
      }
    },
    bazaar: {
      label: "Bazaar Encounters",
      entries: {
        "11": "Space Salvage Merchant", "12": "Spice Trader", "13": "Ship Crew",
        "14": "Caravan Leader", "15": "Local Law Enforcement", "16": "Food Truck/Stand",
        "21": "Unsupervised Children", "22": "Researcher", "23": "Urchin",
        "24": "Attorney", "25": "Mercenary", "26": "Arms Dealer",
        "31": "Street Performers", "32": "Unusual Alien", "33": "Rowdy Youth",
        "34": "Street Preacher Looking for Converts", "35": "Bored Food Stand Worker", "36": "Pirated Music Merchant",
        "41": "Used Vehicle Salesperson", "42": "Noble with Retinue", "43": "Dissident on Soapbox",
        "44": "Reporter", "45": "Potential Patron (roll on Patron table)", "46": "Sandwich Board Person",
        "51": "Farmer", "52": "Doctor", "53": "Technician",
        "54": "Criminal (roll on Criminal table)", "55": "Government Inspector", "56": "Tax Collector",
        "61": "Snake Oil Merchant", "62": "Grocer", "63": "Drunk Stumbling to or from Saloon",
        "64": "Corporate Rep", "65": "Diplomat", "66": "Freelance Broker"
      }
    },
    highSociety: {
      label: "High Society",
      entries: {
        "11": "Diplomat", "12": "Judge", "13": "Noble",
        "14": "Government Minister", "15": "Civil Service Operator", "16": "Political Leadership",
        "21": "Senior Military Officer", "22": "Middle/Junior Rank Military Officer", "23": "Intelligence Agency Administrator",
        "24": "Defense Industry Magnate", "25": "Police Chief or Commissar", "26": "Military Scientist",
        "31": "Local Business Magnate", "32": "Corporate Financier", "33": "Shipping Magnate",
        "34": "Important Trade Broker", "35": "Senior Law Firm Partner", "36": "Industrial Researcher",
        "41": "Celebrity Entertainer or Artist", "42": "Senior Entertainment Agent", "43": "Entertainment Critic",
        "44": "Venue Owner", "45": "Film Producer or other Patron of the Arts", "46": "Notorious Mistress",
        "51": "University Administrator", "52": "Senior Faculty", "53": "Visiting Foreign Academic",
        "54": "Revered Academic Genius", "55": "Grant and Funding Administrator", "56": "Famous Journalist",
        "61": "Rakish Dilettante", "62": "Spymaster", "63": "Exiled Noble / Pretender to a Throne",
        "64": "Psychic Academy Headmaster", "65": "High Priest or Other Religious Leader", "66": "Head of State"
      }
    },
    commonPeople: {
      label: "Common People",
      entries: {
        "11": "Disgraced Noble Drifter", "12": "Shop Clerk", "13": "Poor Immigrant",
        "14": "Orphaned Street Urchin", "15": "Actress", "16": "Struggling Actor",
        "21": "Common Spacer", "22": "Toothless Beggar", "23": "Line Cook",
        "24": "Manual Laborer", "25": "Factory Worker", "26": "Loan Shark",
        "31": "Delivery Driver", "32": "Off-Duty Soldier", "33": "Homemaker",
        "34": "Servant on Errands", "35": "Apprentice Technician", "36": "Threadbare Professor",
        "41": "Retired Sergeant", "42": "Local Priest", "43": "Itinerant Peddler",
        "44": "Minor Local Government Official", "45": "Exhausted Nurse", "46": "Neighborhood Doctor",
        "51": "Nosey Matchmaker", "52": "Ambitious Merchant", "53": "Ambitious Merchant",
        "54": "Tourist", "55": "Journeyman Technician", "56": "Underground Artist",
        "61": "Offworld Missionary", "62": "Criminal Goon", "63": "Union Organizer",
        "64": "Local Beat Cop", "65": "Office Drone", "66": "Petty Thief"
      }
    },
    criminal: {
      label: "Criminal Encounters",
      entries: {
        "11": "Drug Dealer", "12": "Gang Lookout", "13": "Gang Members",
        "14": "Prostitute (if prostitution is illegal)", "15": "Pimp or Madame", "16": "Thug",
        "21": "Operator", "22": "Fence", "23": "Hitman",
        "24": "Scout", "25": "Courier", "26": "Slave Merchant",
        "31": "Human Trafficker", "32": "Smuggler", "33": "Black Market Merchant",
        "34": "Pirate Crew", "35": "Shakedown / Extortion Crew", "36": "Drifter",
        "41": "Corrupt Cop", "42": "Bounty Hunter", "43": "Crime Syndicate Rep",
        "44": "Petty Thief", "45": "Terrorist Operative", "46": "Organ Harvester",
        "51": "Black Market Broker", "52": "Syndicate Accountant", "53": "Drug Trafficker",
        "54": "Drug Manufacturer", "55": "Con Artist", "56": "Burglar",
        "61": "Hacker", "62": "Forger", "63": "Unscrupulous Defense Attorney",
        "64": "White Collar Criminal", "65": "Rogue Spy", "66": "Serial Killer"
      }
    },
    patron: {
      label: "Patron Encounters",
      entries: {
        "11": "Government Official", "12": "Financier", "13": "Well-Connected Broker",
        "14": "Planetary Bureaucrat", "15": "Off-world Diplomat", "16": "Corporate Executive",
        "21": "Eccentric Researcher", "22": "Starship Engineer", "23": "Corporate R&D Specialist",
        "24": "Investigative Journalist", "25": "Medical Doctor", "26": "University Professor",
        "31": "Tough Belter", "32": "Free Trader Captain", "33": "Explorer / Surveyor",
        "34": "Frontier Colonist", "35": "Naval Officer", "36": "Mercenary Captain",
        "41": "Antiquities Collector", "42": "Art Thief", "43": "Con Artist",
        "44": "Smuggler", "45": "Rich Noble", "46": "Disgraced Archaeologist",
        "51": "Espionage Agent", "52": "Information Broker", "53": "Black Marketeer",
        "54": "Crime Syndicate Boss", "55": "Crusading Moralist", "56": "Religious Leader",
        "61": "Scout / Courier", "62": "Insurance Assessor", "63": "Disgraced Noble",
        "64": "Conspiracy Member", "65": "Bored Dilettante", "66": "Alien Diplomat"
      }
    }
  };

  const NPC_PROBLEM_ROWS = [
    { high: false, second: 1, text: "Has enemies at work" },
    { high: false, second: 2, text: "Is being blackmailed" },
    { high: false, second: 3, text: "Drug or alcohol addiction" },
    { high: false, second: 4, text: "Adheres to the wrong religion, or is a heretic" },
    { high: false, second: 5, text: "Is afflicted with a chronic illness" },
    { high: false, second: 6, text: "Hounded by debt collectors" },
    { high: true, second: 1, text: "Has a horrible secret" },
    { high: true, second: 2, text: "Romantic overtures have failed" },
    { high: true, second: 3, text: "Overly ambitious beyond their capabilities" },
    { high: true, second: 4, text: "Their job or position is being threatened" },
    { high: true, second: 5, text: "Their spouse is being unfaithful" },
    { high: true, second: 6, text: "Utterly incompetent in their given field and knows it" }
  ];

  const NPC_MOTIVATION_ROWS = [
    { high: false, second: 1, text: "Lust or Desire" },
    { high: false, second: 2, text: "Unspeakably evil appetites" },
    { high: false, second: 3, text: "Idealism" },
    { high: false, second: 4, text: "Wishes to please others" },
    { high: false, second: 5, text: "Religious obligations" },
    { high: false, second: 6, text: "They need money" },
    { high: true, second: 1, text: "Fame and glory" },
    { high: true, second: 2, text: "Desire to lead others" },
    { high: true, second: 3, text: "Murderous Hatred" },
    { high: true, second: 4, text: "Well-defined burning revenge" },
    { high: true, second: 5, text: "Help their friends" },
    { high: true, second: 6, text: "They want answers" }
  ];

  const NPC_BUILD_ROWS = {
    1: "Short, slender, or frail",
    2: "Stocky, compact, or small",
    3: "Average height and weight",
    4: "Out of shape, soft, or voluptuous",
    5: "Built, bulky, or large",
    6: "Tall, lanky, or boney"
  };

  const NPC_CHARACTERISTIC_D66 = {
    "11": "Cannot sit still",
    "12": "Waxes nihilistic about existence at the drop of a hat",
    "13": "Terrible taste in clothing",
    "14": "Missing limb or physical deformity",
    "15": "Stutters",
    "16": "Unusual accent",
    "21": "Very neat and well-kept",
    "22": "Slovenly dressed",
    "23": "Aggressive demeanor",
    "24": "Mumbles asides to themselves",
    "25": "Carries many religious symbols",
    "26": "Wears thick glasses",
    "31": "Easily confused or forgetful",
    "32": "Perpetually distracted by datapads",
    "33": "Chronic and deep cough",
    "34": "Conspiracy monger",
    "35": "Carries themselves very stiffly",
    "36": "Very old or young for their position",
    "41": "Drunkard or drug addict",
    "42": "Profoundly ugly",
    "43": "Exceptionally quiet and soft-spoken",
    "44": "Brave: a good person to have by your side in a fight",
    "45": "Suffers from a chronic illness",
    "46": "Visible scarring",
    "51": "Refers to themselves in the third person",
    "52": "Incredibly attractive",
    "53": "Missing an eye",
    "54": "Ill-mannered and brusque",
    "55": "Has a very quick temper",
    "56": "Extremely polite",
    "61": "Openly racist and bigoted against a minority group on the world",
    "62": "Madly in love with someone who does not reciprocate those feelings",
    "63": "A craven coward",
    "64": "Even greedier than the average businessman",
    "65": "Devoted to a noble, if doomed, cause",
    "66": "Ends all statements in the form of a question?"
  };

  const PATRON_TRUST_ROWS = {
    1: "They intend to completely screw over the PCs.",
    2: "They intend to pay but will deduct unforeseen expenses and any shortcomings from the PCs.",
    3: "They'll hold up their end of the deal, but only if forced to.",
    4: "They'll pay without any problems.",
    5: "They'll pay more than was originally bargained for.",
    6: "They'll pay generously and will give bonuses for good performances."
  };

  const PATRON_HIRE_ROWS = {
    1: "They needed an outside third party to avoid local political complications.",
    2: "The PCs' reputation preceded them.",
    3: "The patron has an unsavory reputation and no one else will work for them.",
    4: "The patron is pressed for time and the PCs were available.",
    5: "The patron needed anyone — the job is a diversion.",
    6: "The patron has a particular interest in this group..."
  };

  const PATRON_ASSET_ROWS = [
    { high: false, second: 1, text: "Contacts: The patron is well-connected and can put the PCs in touch with others." },
    { high: false, second: 2, text: "Extended Family or Clan: Blood ties are usually trustworthy..." },
    { high: false, second: 3, text: "Profession: The patron's career or occupation provides tools and skills." },
    { high: false, second: 4, text: "Money: Financial resources that can make any problem less demanding." },
    { high: false, second: 5, text: "Information: Leverage, intelligence, blackmail — knowledge is power for this patron." },
    { high: false, second: 6, text: "Force: A personal army, heavy weapons, or just the will to use extreme force." },
    { high: true, second: 1, text: "Society: The patron's position in society grants them power." },
    { high: true, second: 2, text: "Starships: The patron can put one or more ships at the PCs' disposal." },
    { high: true, second: 3, text: "Moral Leverage: The patron has sympathetic allies." },
    { high: true, second: 4, text: "Influential: This patron has social influence over many people." },
    { high: true, second: 5, text: "Debt: The patron has many people in their financial or moral debt." },
    { high: true, second: 6, text: "Unique: Artifacts, psychic powers, or other strange, rare abilities give the patron power." }
  ];

  const PATRON_ANTAGONIST_ROWS = [
    { high: false, second: 1, text: "Unscrupulous business owner" },
    { high: false, second: 2, text: "Offworld intelligence agents" },
    { high: false, second: 3, text: "Amoral terrorist group" },
    { high: false, second: 4, text: "A local government official" },
    { high: false, second: 5, text: "Well-connected political operator" },
    { high: false, second: 6, text: "Elite military unit" },
    { high: true, second: 1, text: "Organized crime organization" },
    { high: true, second: 2, text: "Mad eugenics cult" },
    { high: true, second: 3, text: "Anti-government rebels" },
    { high: true, second: 4, text: "Cutthroat corporation" },
    { high: true, second: 5, text: "Secretive cell of aliens" },
    { high: true, second: 6, text: "All-seeing artificial intelligence" }
  ];

  const PATRON_GOAL_ROWS = [
    { high: false, second: 1, text: "Assassinate a target" },
    { high: false, second: 2, text: "Steal from a target" },
    { high: false, second: 3, text: "Retrieve data from a secure location" },
    { high: false, second: 4, text: "Discredit a target" },
    { high: false, second: 5, text: "Retrieve plunder" },
    { high: false, second: 6, text: "Establish a base of operations" },
    { high: true, second: 1, text: "Sabotage a target" },
    { high: true, second: 2, text: "Transport goods or a person: quickly, secretly, or securely, pick two." },
    { high: true, second: 3, text: "Depose a local authority" },
    { high: true, second: 4, text: "Investigate a crime" },
    { high: true, second: 5, text: "Investigate a target" },
    { high: true, second: 6, text: "Explore a location" }
  ];

  const BUSINESS_TRUST_ROWS = {
    1: "They intend to completely screw over the PCs.",
    2: "They intend to pay but will deduct unforeseen expenses and any damages from the PCs.",
    3: "They'll hold up their end of the deal but will cause endless aggravation with lawyers.",
    4: "They'll pay without any problems.",
    5: "They'll pay more than was originally bargained for, for future favors.",
    6: "They'll pay generously and will give bonuses and information for free."
  };

  const BUSINESS_REASON_ROWS = {
    1: "They need cash to pay off debts / they need the goods immediately",
    2: "They want to corner the market on the good",
    3: "They have an inside scoop on supply or demand for the good",
    4: "Their creditors insist that they make the transaction",
    5: "They are under pressure from the government",
    6: "They have a line on another deal, and need to make some cash"
  };

  const BUSINESS_ALLY_ROWS = [
    { high: false, second: 1, text: "An old war veteran buddy" },
    { high: false, second: 2, text: "Local law enforcement agent" },
    { high: false, second: 3, text: "A government bureaucrat who has been thoroughly bribed" },
    { high: false, second: 4, text: "The local shakedown gang" },
    { high: false, second: 5, text: "The Planetary Chamber of Commerce" },
    { high: false, second: 6, text: "A priest known for humility and charity" },
    { high: true, second: 1, text: "A starport customs inspector" },
    { high: true, second: 2, text: "A crime boss" },
    { high: true, second: 3, text: "A union local leader with a large and muscular membership" },
    { high: true, second: 4, text: "A hungry journalist for the local news media outlet" },
    { high: true, second: 5, text: "Their lawyer who is on retainer" },
    { high: true, second: 6, text: "The business they purchase most of their stock from" }
  ];

  const BUSINESS_ENEMY_ROWS = [
    { high: false, second: 1, text: "A business rival with deep pockets and many friends" },
    { high: false, second: 2, text: "A local gang running a protection racket" },
    { high: false, second: 3, text: "A crime boss who has a stake in the business!" },
    { high: false, second: 4, text: "A corrupt — or incorruptible — starport master" },
    { high: false, second: 5, text: "The starport dockworker or technician union" },
    { high: false, second: 6, text: "The manufacturer of the good the merchant is trying to sell" },
    { high: true, second: 1, text: "A local police officer looking into illegal trade networks" },
    { high: true, second: 2, text: "A government agent investigating tax evasion or other white-collar crime" },
    { high: true, second: 3, text: "An aggressive creditor who has few reservations about getting their money back" },
    { high: true, second: 4, text: "A jilted lover who knows all about their secret, shady deals" },
    { high: true, second: 5, text: "A crusading investigative reporter exposing corruption" },
    { high: true, second: 6, text: "A vocal and forthright politician trying to make a name for themselves" }
  ];

  const BUSINESS_RUMOR_ROWS = [
    { high: false, second: 1, text: "They are utterly unable to pay their debts" },
    { high: false, second: 2, text: "They have ties to the secret police" },
    { high: false, second: 3, text: "Their business is a front for a larger criminal organization" },
    { high: false, second: 4, text: "The trader is a member of a detestable cult" },
    { high: false, second: 5, text: "They have psychic powers" },
    { high: false, second: 6, text: "They killed the last trader who crossed them" },
    { high: true, second: 1, text: "They have a side business trading in drugs" },
    { high: true, second: 2, text: "The local government has a mole in their business" },
    { high: true, second: 3, text: "They secretly allied to anti-government revolutionaries" },
    { high: true, second: 4, text: "They have truly detestable sexual proclivities" },
    { high: true, second: 5, text: "They trade in slaves" },
    { high: true, second: 6, text: "Their weakness is a very expensive addiction" }
  ];

  // All 20 Sample NPCs verbatim from Rules/Social Encounters.md
  const SAMPLE_NPCS = [
    {
      id: "petty-thug",
      name: "Petty Thug",
      role: "Street Enforcer",
      attributes: { str: 9, dex: 8, end: 7, int: 6, edu: 4, soc: 4 },
      lifeblood: 16,
      stamina: 8,
      armor: 2,
      skills: ["Melee Combat 1", "Stealth 1", "Gun Combat 1", "Athletics 1"],
      equipment: ["Pistol (2D)", "Stun Prod (2D)", "Leather Jacket (2)"],
      weapons: [
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 1 },
        { name: "Stun Prod", damage: "2D", category: "Melee Combat", dm: 1 }
      ]
    },
    {
      id: "gang-boss",
      name: "Gang Boss",
      role: "Crime Leader",
      attributes: { str: 8, dex: 9, end: 10, int: 8, edu: 8, soc: 5 },
      lifeblood: 22,
      stamina: 11,
      armor: 6,
      skills: ["Athletics 1", "Melee Combat 1", "Gun Combat 1", "Leadership 1", "Tactics 1", "Streetwise 2"],
      equipment: ["Pistol (2D)", "Knife (1D)", "Cloth Armor (6)"],
      weapons: [
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 2 },
        { name: "Knife", damage: "1D", category: "Melee Combat", dm: 1 }
      ]
    },
    {
      id: "guard",
      name: "Guard",
      role: "Security",
      attributes: { str: 8, dex: 6, end: 9, int: 7, edu: 7, soc: 7 },
      lifeblood: 20,
      stamina: 10,
      armor: 6,
      skills: ["Gun Combat 1", "Athletics 1", "Melee Combat 1"],
      equipment: ["Assault Rifle (3D)", "Cloth Armor (6)", "Comm"],
      weapons: [
        { name: "Assault Rifle", damage: "3D", category: "Gun Combat", dm: 1 }
      ]
    },
    {
      id: "veteran-guard",
      name: "Veteran Guard",
      role: "Security Veteran",
      attributes: { str: 7, dex: 7, end: 10, int: 8, edu: 8, soc: 7 },
      lifeblood: 22,
      stamina: 11,
      armor: 6,
      skills: ["Gun Combat 2", "Recon 2", "Melee Combat 1", "Tactics 1"],
      equipment: ["Assault Rifle (3D)", "Cloth Armor (6)", "Comm"],
      weapons: [
        { name: "Assault Rifle", damage: "3D", category: "Gun Combat", dm: 2 }
      ]
    },
    {
      id: "police-officer",
      name: "Police Officer",
      role: "Law Enforcement",
      attributes: { str: 7, dex: 9, end: 7, int: 8, edu: 8, soc: 7 },
      lifeblood: 16,
      stamina: 8,
      armor: 6,
      skills: ["Gun Combat 1", "Recon 1", "Investigate 1", "Streetwise 1"],
      equipment: ["Stunner (3D)", "Pistol (2D)", "Cloth Armor (6)", "Comm"],
      weapons: [
        { name: "Stunner", damage: "3D (Stun)", category: "Gun Combat", dm: 2 },
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 2 }
      ]
    },
    {
      id: "police-detective",
      name: "Police Detective",
      role: "Law Enforcement",
      attributes: { str: 7, dex: 9, end: 8, int: 10, edu: 10, soc: 9 },
      lifeblood: 16,
      stamina: 8,
      armor: 6,
      skills: ["Gun Combat 1", "Recon 2", "Investigate 3", "Streetwise 3", "Liaison 2", "Computers 1", "Admin 1"],
      equipment: ["Stunner (3D)", "Pistol (2D)", "Cloth Armor (6)", "Comm"],
      weapons: [
        { name: "Stunner", damage: "3D (Stun)", category: "Gun Combat", dm: 2 },
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 2 }
      ]
    },
    {
      id: "technician",
      name: "Technician",
      role: "Civilian Specialist",
      attributes: { str: 6, dex: 8, end: 7, int: 8, edu: 10, soc: 7 },
      lifeblood: 14,
      stamina: 7,
      armor: 0,
      skills: ["Repair 1", "Driving 1", "Computer 1"],
      equipment: ["Toolkit", "Comm"],
      weapons: [
        { name: "Unarmed / Tool", damage: "1D", category: "Melee Combat", dm: 0 }
      ]
    },
    {
      id: "spacer-crew",
      name: "Spacer Crew",
      role: "Ship Crew",
      attributes: { str: 7, dex: 7, end: 7, int: 7, edu: 7, soc: 7 },
      lifeblood: 14,
      stamina: 7,
      armor: 6,
      skills: ["Pilot 1", "Computer 1", "Engineering 1", "Repair 2", "Gunnery 1", "Zero-G 1"],
      equipment: ["Toolkit", "Space Suit (6)", "Pistol (2D)"],
      weapons: [
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 0 }
      ]
    },
    {
      id: "veteran-spacer",
      name: "Veteran Spacer",
      role: "Ship Veteran",
      attributes: { str: 6, dex: 9, end: 8, int: 10, edu: 10, soc: 7 },
      lifeblood: 16,
      stamina: 8,
      armor: 6,
      skills: ["Pilot 3", "Zero-G 2", "Computer 2", "Repair 2", "Engineering 3", "Gunnery 2"],
      equipment: ["Toolkit", "Pistol (2D)", "Space Suit (6)"],
      weapons: [
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 1 }
      ]
    },
    {
      id: "ship-officer",
      name: "Ship Officer",
      role: "Command Crew",
      attributes: { str: 7, dex: 9, end: 7, int: 8, edu: 10, soc: 10 },
      lifeblood: 14,
      stamina: 7,
      armor: 6,
      skills: ["Pilot 2", "Zero-G 1", "Computer 1", "Leadership 2", "Tactics 2", "Liaison 1", "Melee Combat 1"],
      equipment: ["Pistol (2D)", "Cutlass (3D)", "Comm", "Space Suit (6)"],
      weapons: [
        { name: "Pistol", damage: "2D", category: "Gun Combat", dm: 1 },
        { name: "Cutlass", damage: "3D", category: "Melee Combat", dm: 1 }
      ]
    },
    {
      id: "belter",
      name: "Belter",
      role: "Asteroid Miner",
      attributes: { str: 7, dex: 7, end: 9, int: 7, edu: 7, soc: 4 },
      lifeblood: 18,
      stamina: 9,
      armor: 6,
      skills: ["Zero-G 1", "Demolitions 1", "Pilot 1", "Carousing 1", "Science 1", "Repair 1"],
      equipment: ["Blade (2D)", "Space Suit (6)"],
      weapons: [
        { name: "Blade", damage: "2D", category: "Melee Combat", dm: 0 }
      ]
    },
    {
      id: "noble",
      name: "Noble",
      role: "High Society",
      attributes: { str: 6, dex: 7, end: 7, int: 7, edu: 9, soc: 13 },
      lifeblood: 14,
      stamina: 7,
      armor: 6,
      skills: ["Carousing 2", "Liaison 1", "Admin 1", "Melee Combat 1"],
      equipment: ["Sword (3D)", "Comm", "Cloth Armor (6)"],
      weapons: [
        { name: "Sword", damage: "3D", category: "Melee Combat", dm: 1 }
      ]
    },
    {
      id: "diplomat",
      name: "Diplomat",
      role: "High Society / Envoy",
      attributes: { str: 6, dex: 7, end: 6, int: 10, edu: 13, soc: 14 },
      lifeblood: 12,
      stamina: 6,
      armor: 6,
      skills: ["Admin 2", "Liaison 3", "Deception 2", "Carousing 1", "Investigate 2", "Computers 1"],
      equipment: ["Stealth Pistol (2D)", "Comm", "Cloth Armor (6)"],
      weapons: [
        { name: "Stealth Pistol", damage: "2D", category: "Gun Combat", dm: 0 }
      ]
    },
    {
      id: "investigative-journalist",
      name: "Investigative Journalist",
      role: "Media",
      attributes: { str: 6, dex: 8, end: 7, int: 9, edu: 9, soc: 8 },
      lifeblood: 14,
      stamina: 7,
      armor: 0,
      skills: ["Streetwise 2", "Investigation 3", "Stealth 1", "Recon 1", "Liaison 2", "Deception 2", "Admin 1"],
      equipment: ["Comm", "Stealth Pistol (2D)"],
      weapons: [
        { name: "Stealth Pistol", damage: "2D", category: "Gun Combat", dm: 0 }
      ]
    },
    {
      id: "scientist",
      name: "Scientist",
      role: "Academic / Researcher",
      attributes: { str: 5, dex: 7, end: 7, int: 12, edu: 13, soc: 7 },
      lifeblood: 14,
      stamina: 7,
      armor: 0,
      skills: ["Admin 1", "Computers 2", "Investigate 2", "Science 3", "Medicine 1", "Engineering 1"],
      equipment: ["Hand Computer", "Comm"],
      weapons: [
        { name: "Unarmed", damage: "1D", category: "Melee Combat", dm: 0 }
      ]
    },
    {
      id: "elite-bodyguard",
      name: "Elite Bodyguard",
      role: "High-Threat Protection",
      attributes: { str: 10, dex: 9, end: 10, int: 7, edu: 7, soc: 7 },
      lifeblood: 24,
      stamina: 12,
      armor: 9,
      skills: ["Gun Combat 3", "Melee Combat 3", "Athletics 2", "Recon 2"],
      equipment: ["Gauss Pistol (3D)", "Cloth Armor (6)", "Comm", "Medkit", "Subdermal Armor (3)", "Internal Blade (2D)"],
      weapons: [
        { name: "Gauss Pistol", damage: "3D", category: "Gun Combat", dm: 4 },
        { name: "Internal Blade", damage: "2D", category: "Melee Combat", dm: 4 }
      ]
    },
    {
      id: "entertainer",
      name: "Entertainer",
      role: "Performer",
      attributes: { str: 9, dex: 9, end: 9, int: 7, edu: 7, soc: 7 },
      lifeblood: 20,
      stamina: 10,
      armor: 0,
      skills: ["Carousing 2", "Liaison 3", "Athletics 1"],
      equipment: ["Comm"],
      weapons: [
        { name: "Unarmed", damage: "1D", category: "Melee Combat", dm: 1 }
      ]
    },
    {
      id: "free-trader",
      name: "Free Trader",
      role: "Merchant",
      attributes: { str: 6, dex: 7, end: 7, int: 9, edu: 8, soc: 7 },
      lifeblood: 14,
      stamina: 7,
      armor: 0,
      skills: ["Pilot 1", "Liaison 2", "Admin 1", "Streetwise 2", "Repair 1"],
      equipment: ["Comm", "Free Trader starship"],
      weapons: [
        { name: "Unarmed", damage: "1D", category: "Melee Combat", dm: 0 }
      ]
    },
    {
      id: "local-guide",
      name: "Local Guide",
      role: "Scout / Guide",
      attributes: { str: 8, dex: 8, end: 10, int: 7, edu: 5, soc: 4 },
      lifeblood: 20,
      stamina: 10,
      armor: 0,
      skills: ["Pilot 1", "Liaison 2", "Admin 1", "Streetwise 2", "Repair 1"],
      equipment: ["Comm", "Free Trader starship"],
      weapons: [
        { name: "Unarmed", damage: "1D", category: "Melee Combat", dm: 0 }
      ]
    },
    {
      id: "mercenary-gunman",
      name: "Mercenary Gunman",
      role: "Mercenary",
      attributes: { str: 9, dex: 9, end: 10, int: 8, edu: 8, soc: 6 },
      lifeblood: 20,
      stamina: 10,
      armor: 9,
      skills: ["Gun Combat 2", "Melee Combat 2", "Recon 1", "Stealth 1", "Carouse 1", "Heavy Weapons 2"],
      equipment: ["Pulse Rifle (3D)", "Encased Armor (9)", "Comm", "Blade (2D)", "Grenades", "Cybereye (TL9 with Low-Light)"],
      weapons: [
        { name: "Pulse Rifle", damage: "3D", category: "Gun Combat", dm: 3 },
        { name: "Blade", damage: "2D", category: "Melee Combat", dm: 3 }
      ]
    }
  ];

  // ---------------------------------------------------------------------------
  // 3. XENOFAUNA GENERATOR (Rules/Xenofauna Encounters.md)
  // ---------------------------------------------------------------------------
  const XENOFAUNA_TERRAINS = [
    { id: "clear", label: "Clear", subtypeDm: 3, sizeDm: 0, rolls: ["W", "W", "W", "W", "W+2", "F-6"] },
    { id: "plain", label: "Plain or Prairie", subtypeDm: 4, sizeDm: 0, rolls: ["W", "W", "W", "W+2", "W+4", "F-6"] },
    { id: "desert", label: "Desert", subtypeDm: 3, sizeDm: -3, rolls: ["W", "W", "W", "W", "F-4", "F-6"] },
    { id: "hills", label: "Hills", subtypeDm: 0, sizeDm: 0, rolls: ["W", "W", "W", "W+2", "F-4", "F-6"] },
    { id: "mountain", label: "Mountain", subtypeDm: 0, sizeDm: 0, rolls: ["W", "W", "W", "F-2", "F-4", "F-6"] },
    { id: "forest", label: "Forest", subtypeDm: -4, sizeDm: -4, rolls: ["W", "W", "W", "W", "F-4", "F-6"] },
    { id: "jungle", label: "Jungle", subtypeDm: -4, sizeDm: -3, rolls: ["W", "W", "W", "W", "W+2", "F-6"] },
    { id: "broken", label: "Broken Ground", subtypeDm: -3, sizeDm: -3, rolls: ["W", "W", "W", "W", "F-4", "F-6"] },
    { id: "swamp", label: "Swamp or Marsh", subtypeDm: -2, sizeDm: 4, rolls: ["S-6", "A+2", "W", "W", "F-4", "F-6"] },
    { id: "beach", label: "Beach or Shore", subtypeDm: 3, sizeDm: 2, rolls: ["S+1", "A+2", "W", "W", "F-4", "F-6"] },
    { id: "riverbank", label: "Riverbank", subtypeDm: 1, sizeDm: 1, rolls: ["S-4", "A", "W", "W", "W", "F-6"] },
    { id: "shallow_sea", label: "Shallow Sea", subtypeDm: 4, sizeDm: 1, rolls: ["S+2", "S+2", "S", "S", "F-4", "F-6"] },
    { id: "open_ocean", label: "Open Ocean", subtypeDm: 4, sizeDm: -4, rolls: ["S+4", "S+4", "S+2", "S", "F-4", "F-6"] },
    { id: "deep_ocean", label: "Deep Ocean", subtypeDm: 4, sizeDm: 2, rolls: ["S+8", "S+6", "S+4", "S+2", "S", "S-2"] }
  ];

  const XENOFAUNA_NICHE_TABLE = {
    2: "Scavenger", 3: "Omnivore", 4: "Scavenger", 5: "Omnivore",
    6: "Herbivore", 7: "Herbivore", 8: "Herbivore",
    9: "Carnivore", 10: "Carnivore", 11: "Carnivore", 12: "Carnivore"
  };

  const XENOFAUNA_SUBTYPES_TABLE = {
    1: { Herbivore: "Filter (1D)", Omnivore: "Gatherer", Carnivore: "Pouncer", Scavenger: "Carrion-Eater (2D)" },
    2: { Herbivore: "Filter", Omnivore: "Eater", Carnivore: "Siren", Scavenger: "Reducer (1D)" },
    3: { Herbivore: "Intermittent", Omnivore: "Gatherer", Carnivore: "Pouncer", Scavenger: "Hijacker (1D)" },
    4: { Herbivore: "Intermittent", Omnivore: "Eater (2D)", Carnivore: "Killer (1D)", Scavenger: "Carrion-Eater (2D)" },
    5: { Herbivore: "Intermittent (1D)", Omnivore: "Gatherer", Carnivore: "Trapper", Scavenger: "Intimidator (1D)" },
    6: { Herbivore: "Intermittent", Omnivore: "Hunter", Carnivore: "Pouncer", Scavenger: "Reducer" },
    7: { Herbivore: "Grazer", Omnivore: "Hunter (1D)", Carnivore: "Chaser", Scavenger: "Carrion-Eater (1D)" },
    8: { Herbivore: "Grazer (1D)", Omnivore: "Hunter", Carnivore: "Chaser (3D)", Scavenger: "Reducer (3D)" },
    9: { Herbivore: "Grazer (2D)", Omnivore: "Gatherer", Carnivore: "Chaser", Scavenger: "Hijacker" },
    10: { Herbivore: "Grazer (3D)", Omnivore: "Eater (1D)", Carnivore: "Killer", Scavenger: "Intimidator (2D)" },
    11: { Herbivore: "Grazer (4D)", Omnivore: "Hunter (1D)", Carnivore: "Chaser (2D)", Scavenger: "Reducer (1D)" },
    12: { Herbivore: "Grazer (5D)", Omnivore: "Gatherer", Carnivore: "Siren", Scavenger: "Hijacker" },
    13: { Herbivore: "Grazer", Omnivore: "Gatherer", Carnivore: "Chaser (1D)", Scavenger: "Intimidator (1D)" }
  };

  const XENOFAUNA_SUBTYPE_META = {
    "Carrion-Eater": { example: "vulture", speedOffset: -3, minSpeed: 10, surpriseDm: 1, reaction: { attack: "11+", flee: "7-" }, desc: "Scavengers who wait for all other threats to disperse before eating. DM+1 surprise." },
    "Chaser": { example: "wolf", speedOffset: -2, minSpeed: 20, surpriseDm: 0, reaction: { attack: "Outnumber PCs", flee: "5-" }, desc: "Carnivores who chase and exhaust their prey." },
    "Eater": { example: "army ant", speedOffset: -3, minSpeed: 10, surpriseDm: 0, reaction: { attack: "5+", flee: "4-" }, desc: "Omnivores who eat anything they encounter, including adventurers." },
    "Filter": { example: "earthworm", speedOffset: -5, minSpeed: 0, surpriseDm: 0, reaction: { attack: "10+ if possible", flee: "5-" }, desc: "Herbivores who pass the environment through their bodies." },
    "Gatherer": { example: "chimpanzee", speedOffset: -3, minSpeed: 10, surpriseDm: 1, reaction: { attack: "9+", flee: "7-" }, desc: "Omnivores who collect and store food. DM+1 surprise." },
    "Grazer": { example: "antelope", speedOffset: -2, minSpeed: 20, surpriseDm: 0, reaction: { attack: "8+", flee: "6-" }, desc: "Herbivores who move from food source to food source." },
    "Hijacker": { example: "lion", speedOffset: -4, minSpeed: 10, surpriseDm: 0, reaction: { attack: "7+", flee: "6-" }, desc: "Scavengers who steal the kills of others through brute force." },
    "Hunter": { example: "baboon", speedOffset: -4, minSpeed: 10, surpriseDm: 0, reaction: { attack: "6+ if larger; 10+ else", flee: "5-" }, desc: "Omnivores who are opportunistic predators when easy prey presents." },
    "Intermittent": { example: "elephant", speedOffset: -4, minSpeed: 10, surpriseDm: 0, reaction: { attack: "10+", flee: "4-" }, desc: "Herbivores who do not devote their entire time to searching for food." },
    "Intimidator": { example: "coyote", speedOffset: -4, minSpeed: 10, surpriseDm: 0, reaction: { attack: "8+", flee: "7-" }, desc: "Scavengers who establish claim to food by intimidating others." },
    "Killer": { example: "shark", speedOffset: -3, minSpeed: 10, surpriseDm: 0, reaction: { attack: "6+", flee: "3-" }, desc: "Carnivores with a raw, frenzied killing instinct." },
    "Pouncer": { example: "cat", speedOffset: -4, minSpeed: 10, surpriseDm: 3, reaction: { attack: "If it has surprise", flee: "If surprised" }, desc: "Carnivores who stalk and ambush prey. DM+3 surprise." },
    "Reducer": { example: "vermin", speedOffset: -4, minSpeed: 10, surpriseDm: 0, reaction: { attack: "10+", flee: "7-" }, desc: "Scavengers who devour any source of food, including leftovers." },
    "Siren": { example: "angler fish", speedOffset: -4, minSpeed: 0, surpriseDm: 3, reaction: { attack: "If it has surprise", flee: "4-" }, desc: "Carnivores who use a lure to attract prey. DM+3 surprise." },
    "Trapper": { example: "spider", speedOffset: -5, minSpeed: 0, surpriseDm: 3, reaction: { attack: "If it has surprise", flee: "5-" }, desc: "Carnivores who use traps to capture prey. DM+3 surprise." }
  };

  const XENOFAUNA_SIZE_TABLE = {
    1: { weightKg: 1, staminaDice: 0, staminaFlat: 1, lifebloodDice: 1, dmgMod: "-2D" },
    2: { weightKg: 3, staminaDice: 1, staminaFlat: 0, lifebloodDice: 1, dmgMod: "-2D" },
    3: { weightKg: 6, staminaDice: 1, staminaFlat: 0, lifebloodDice: 2, dmgMod: "-1D" },
    4: { weightKg: 12, staminaDice: 2, staminaFlat: 0, lifebloodDice: 2, dmgMod: "—" },
    5: { weightKg: 25, staminaDice: 2, staminaFlat: 0, lifebloodDice: 3, dmgMod: "—" },
    6: { weightKg: 50, staminaDice: 2, staminaFlat: 0, lifebloodDice: 4, dmgMod: "—" },
    7: { weightKg: 100, staminaDice: 2, staminaFlat: 0, lifebloodDice: 5, dmgMod: "—" },
    8: { weightKg: 200, staminaDice: 3, staminaFlat: 0, lifebloodDice: 5, dmgMod: "+1D" },
    9: { weightKg: 400, staminaDice: 3, staminaFlat: 0, lifebloodDice: 6, dmgMod: "+2D" },
    10: { weightKg: 800, staminaDice: 3, staminaFlat: 0, lifebloodDice: 7, dmgMod: "+3D" },
    11: { weightKg: 1600, staminaDice: 3, staminaFlat: 0, lifebloodDice: 8, dmgMod: "+4D" },
    12: { weightKg: 3200, staminaDice: 4, staminaFlat: 0, lifebloodDice: 8, dmgMod: "+5D" },
    13: { weightKg: 5000, staminaDice: 4, staminaFlat: 0, lifebloodDice: 9, dmgMod: "+6D" },
    14: { weightKg: 10000, staminaDice: 5, staminaFlat: 0, lifebloodDice: 10, dmgMod: "x2" },
    15: { weightKg: 15000, staminaDice: 5, staminaFlat: 0, lifebloodDice: 12, dmgMod: "x2" },
    16: { weightKg: 20000, staminaDice: 7, staminaFlat: 0, lifebloodDice: 14, dmgMod: "x3" },
    17: { weightKg: 25000, staminaDice: 7, staminaFlat: 0, lifebloodDice: 15, dmgMod: "x4" },
    18: { weightKg: 30000, staminaDice: 8, staminaFlat: 0, lifebloodDice: 16, dmgMod: "x4" },
    19: { weightKg: 35000, staminaDice: 9, staminaFlat: 0, lifebloodDice: 17, dmgMod: "x5" },
    20: { weightKg: 40000, staminaDice: 9, staminaFlat: 0, lifebloodDice: 18, dmgMod: "x6" }
  };

  const XENOFAUNA_WEAPONS_ARMOR_TABLE = {
    1: { weapon: "Hooves", damage: "2D", armor: 0 },
    2: { weapon: "Hooves and Horns", damage: "2D/2D", armor: 0 },
    3: { weapon: "Horns", damage: "2D", armor: 0 },
    4: { weapon: "Hooves and Teeth", damage: "2D/2D", armor: 1 },
    5: { weapon: "Horns and Teeth", damage: "2D/2D", armor: 1 },
    6: { weapon: "Thrasher", damage: "3D", armor: 2 },
    7: { weapon: "Claws", damage: "2D", armor: 2 },
    8: { weapon: "Teeth", damage: "2D", armor: 3 },
    9: { weapon: "Claws and Teeth", damage: "2D/2D", armor: 3 },
    10: { weapon: "Claws+1", damage: "2D", armor: 4 },
    11: { weapon: "Stinger", damage: "3D", armor: 4 },
    12: { weapon: "Teeth+1", damage: "2D", armor: 5 },
    13: { weapon: "Claws+1 and Teeth+1", damage: "2D/2D", armor: 6 },
    14: { weapon: "Claws+1 and Stinger+1", damage: "2D/3D", armor: 7 },
    15: { weapon: "Claws+2", damage: "2D", armor: 8 },
    16: { weapon: "Teeth+2", damage: "2D", armor: 9 },
    17: { weapon: "Claws+2 and Teeth+2", damage: "2D", armor: 10 },
    18: { weapon: "Claws+2 and Stinger+2", damage: "2D/3D", armor: 10 },
    19: { weapon: "Projectile", damage: "As Weapon", armor: 10 }
  };

  function parseMovementSpec(code) {
    const m = String(code || "W").match(/^([AFSW])([+-]\d+)?$/i);
    if (!m) return { letter: "W", label: "Walking", sizeDm: 0 };
    const letter = m[1].toUpperCase();
    const labelMap = { A: "Amphibious", F: "Flying", S: "Swimming", W: "Walking" };
    return {
      letter,
      label: labelMap[letter] || "Walking",
      sizeDm: m[2] ? Number(m[2]) : 0
    };
  }

  function applyXenofaunaDamageMod(baseDamage, dmgMod) {
    const parts = String(baseDamage || "2D").split("/");
    const transformed = parts.map((p) => {
      const m = p.trim().match(/^(\d+)D$/i);
      if (!m) return p.trim();
      let dice = Number(m[1]);
      if (dmgMod === "—") return `${dice}D`;
      if (/^[+-]\d+D$/i.test(dmgMod)) {
        dice += Number(dmgMod.replace(/D/i, ""));
      } else if (/^x(\d+)$/i.test(dmgMod)) {
        dice *= Number(dmgMod.slice(1));
      }
      if (dice <= 0) return "1";
      return `${dice}D`;
    });
    return transformed.join(" / ");
  }

  function generateXenofauna(options = {}) {
    const terrain = XENOFAUNA_TERRAINS.find((t) => t.id === options.terrainId) || XENOFAUNA_TERRAINS[0];
    const moveDie = Number.isFinite(Number(options.movementRoll))
      ? Math.min(6, Math.max(1, Number(options.movementRoll)))
      : d6();
    const moveCode = terrain.rolls[moveDie - 1];
    const movement = parseMovementSpec(moveCode);

    const nicheDie = rollNd6(2).total;
    const niche = ["Herbivore", "Omnivore", "Carnivore", "Scavenger"].includes(options.niche)
      ? options.niche
      : (XENOFAUNA_NICHE_TABLE[nicheDie] || "Herbivore");

    const subtypeRoll = rollNd6(2).total;
    const subtypeIdx = Math.min(13, Math.max(1, subtypeRoll + terrain.subtypeDm));
    const subtypeRaw = XENOFAUNA_SUBTYPES_TABLE[subtypeIdx]?.[niche] || "Grazer";
    const packMatch = subtypeRaw.match(/^(.+?)\s*\((\d+D)\)$/);
    const subtypeName = packMatch ? packMatch[1].trim() : subtypeRaw.trim();
    const packDice = packMatch ? packMatch[2] : "";
    const meta = XENOFAUNA_SUBTYPE_META[subtypeName] || XENOFAUNA_SUBTYPE_META.Grazer;

    const sizeRawRoll = Number.isFinite(Number(options.sizeRoll))
      ? Math.min(12, Math.max(2, Number(options.sizeRoll)))
      : rollNd6(2).total;
    const totalSizeDm = terrain.sizeDm + movement.sizeDm;
    const sizeKey = Math.min(20, Math.max(1, sizeRawRoll + totalSizeDm));
    const sizeSpec = XENOFAUNA_SIZE_TABLE[sizeKey];

    const staminaMax = sizeSpec.staminaDice > 0 ? rollNd6(sizeSpec.staminaDice).total : sizeSpec.staminaFlat;
    const lifebloodMax = rollNd6(sizeSpec.lifebloodDice).total;

    const weaponNicheDm = niche === "Carnivore" ? 8 : niche === "Omnivore" ? 4 : niche === "Herbivore" ? -6 : 0;
    const weaponRoll = rollNd6(2).total;
    const weaponKey = Math.min(19, Math.max(1, weaponRoll + weaponNicheDm));
    const weaponRow = XENOFAUNA_WEAPONS_ARMOR_TABLE[weaponKey];

    const armorNicheDm = niche === "Herbivore" ? 4 : niche === "Scavenger" ? 2 : niche === "Carnivore" ? -2 : 0;
    const flyerDm = movement.letter === "F" ? -2 : 0;
    const armorRoll = rollNd6(2).total - 7 + sizeRawRoll + armorNicheDm + flyerDm;
    const armorKey = Math.min(19, Math.max(1, armorRoll));
    const armor = XENOFAUNA_WEAPONS_ARMOR_TABLE[armorKey].armor;

    const speedRoll = d6() + meta.speedOffset;
    const speedMeters = Math.max(meta.minSpeed, speedRoll * 10);

    const weaponParts = weaponRow.weapon.split(/\s+and\s+/i);
    const baseDamages = weaponRow.damage.split("/");
    const effectiveDamage = applyXenofaunaDamageMod(weaponRow.damage, sizeSpec.dmgMod);
    const weapons = weaponParts.map((wp, idx) => {
      const dmMatch = wp.match(/([+-]\d+)$/);
      const baseDmg = baseDamages[idx] || baseDamages[0] || "2D";
      return {
        name: wp.trim(),
        damage: applyXenofaunaDamageMod(baseDmg, sizeSpec.dmgMod),
        dm: dmMatch ? Number(dmMatch[1]) : 0
      };
    });

    return {
      terrainId: terrain.id,
      terrainLabel: terrain.label,
      movementCode: moveCode,
      movementType: movement.label,
      movementLetter: movement.letter,
      niche,
      subtype: subtypeName,
      subtypeRaw,
      packDice,
      subtypeExample: meta.example,
      subtypeDescription: meta.desc,
      surpriseDm: meta.surpriseDm,
      sizeRollRaw: sizeRawRoll,
      sizeModified: sizeKey,
      sizeLabel: sizeKey === 1 ? "1-" : sizeKey === 20 ? "20+" : String(sizeKey),
      weightKg: sizeSpec.weightKg,
      staminaFormula: sizeSpec.staminaDice > 0 ? `${sizeSpec.staminaDice}D` : String(sizeSpec.staminaFlat),
      lifebloodFormula: `${sizeSpec.lifebloodDice}D`,
      staminaMax,
      lifebloodMax,
      damageModifier: sizeSpec.dmgMod,
      weaponLabel: weaponRow.weapon,
      weaponDamageBase: weaponRow.damage,
      weaponDamageEffective: effectiveDamage,
      attacksPerRound: weaponParts.length,
      weapons,
      armor,
      speedMeters,
      reactions: meta.reaction
    };
  }

  function rollReactionOutcome(beast) {
    const roll = rollNd6(2).total;
    const reaction = beast?.reactions || { attack: "8+", flee: "5-" };
    const atkMatch = String(reaction.attack || "").match(/^(\d+)\+/);
    const fleeMatch = String(reaction.flee || "").match(/^(\d+)-/);
    let summary = `Rolled ${roll} vs Attack (${reaction.attack}) / Flee (${reaction.flee}): `;
    if (atkMatch && roll >= Number(atkMatch[1])) summary += "Attacks!";
    else if (fleeMatch && roll <= Number(fleeMatch[1])) summary += "Flees!";
    else summary += "Ignores PCs unless provoked.";
    return { roll, summary };
  }

  // ---------------------------------------------------------------------------
  // 4. GM PREP: ADVENTURE SEEDS & REFEREE ADVICE
  // ---------------------------------------------------------------------------
  const ADVENTURE_SEEDS = [
    {
      id: "special-cargo",
      number: 1,
      title: "Special Cargo",
      hook: "The crew of a cargo ship agree to carry a mysterious 30-ton module as cargo.",
      characterType: "Any",
      requiredEquipment: "Starship with at least 30 tons of available cargo space.",
      playerInfo: "Right before departure, a shipper contacts the PCs with a lucrative opportunity: ship a 30-ton container to their next destination at up to 200% of the going rate (suggesting bumping lower-priority cargo). Classified by corporate security, papered as non-hazardous and legal; shipper accompanies paying High Passage at up to 50% premium.",
      refereeInfo: "Contents are listed as 'miscellaneous farming equipment,' yet the shipper guards the module nervously as though very valuable or perishable.",
      complications: [
        "1 · Illegal at Destination: Legal here, illegal at destination; discovery by customs triggers smuggling charges.",
        "2 · Volatile Explosives: Illegal and dangerous — various volatile high explosives (non-nuclear).",
        "3 · Perishable: Any transit mishap affecting gravity, life support, or stability ruins the cargo.",
        "4 · High-Tech Prototype: Above destination TL — advanced computers bound for a trade show with strict deadlines.",
        "5 · Human Trafficking: Container holds humans in cryoberths — high-value slaves bound for market.",
        "6 · Ancient Alien Artifacts: Probably inert, yet who knows what happens during Jump?"
      ]
    },
    {
      id: "distress-call",
      number: 2,
      title: "Distress Call",
      hook: "The players are operating a starship and receive a distress signal from a nearby ship.",
      characterType: "Any",
      requiredEquipment: "Starship",
      playerInfo: "A nearby starship broadcasts a distress signal after a jump drive explosion knocked all systems offline, including life support. No power or comms beyond emergency beacons.",
      refereeInfo: "Determine whether the call is genuine or a trap, what happened aboard, and intercept distance.",
      complications: [
        "1 · Mutiny / Boarding Ambush: Ship is disabled, but mutineers took over and will seize the PCs' ship first chance.",
        "2 · Passengers vs. Crew: Unsafe jump incapacitated Captain and Engineer; injured crew and panicked passengers need help.",
        "3 · Unscrupulous Rivals: Another nearby vessel races to loot the stricken cargo and actively interferes.",
        "4 · Imminent Explosion: Worse damage than reported; ship explodes as PCs approach, scattering escape pods to recover.",
        "5 · Saboteur Among Survivors: Same explosion as #4, plus the saboteur is among rescued survivors.",
        "6 · Pirate Trap of Necessity: Legitimate SOS from a dying pirate Corsair; once rescued, pirates try to take the PCs' ship."
      ]
    },
    {
      id: "missing-child",
      number: 3,
      title: "Missing Child",
      hook: "The characters are approached by a man seeking a small team to rescue his daughter.",
      characterType: "Any (military experience helps)",
      requiredEquipment: "A vehicle legal on the planet.",
      playerInfo: "Mr. Nathanos Goranca seeks 'security contractors' to rescue his six-year-old daughter Conni, kidnapped by his ex-wife to a farm ~10 km outside the city. He warns against involving police and thinks she has at most a knife.",
      refereeInfo: "Ex-wife Malisia abducted Conni in a custody dispute and has a brother in the police. The house is an old Cutter module (Protection 20, 100 damage to breach) surrounded by 10 hectares of 1m-tall nuwheet.",
      complications: [
        "1 · As Described: No extra defenders; Malisia has a kitchen knife (Dagger).",
        "2 · Trained Veteran: Malisia has Gun Combat 2, synthsilk armor, and an assault rifle.",
        "3 · Armed Farmhands: Farmhands equal in number to the PCs defend Malisia with Clubs and Knives.",
        "4 · Fortified Perimeter: As #2, plus property sensors, encased armor, gauss rifle, and grenade/flare tripwires.",
        "5 · Custody Deception: Malisia actually holds legal custody; Nathanos is using the PCs to steal the child.",
        "6 · Survivalist Compound: Heavily armed survivalist camp with twice as many defenders as PCs."
      ]
    },
    {
      id: "quiet-war",
      number: 4,
      title: "A Quiet War",
      hook: "The characters are part of a mercenary group hired to raid a safe house harboring an enemy leader.",
      characterType: "Mercenaries or heavily armed crew",
      requiredEquipment: "Armor and weapons.",
      playerInfo: "Hired to defend the local government from insurgents, the squad must raid a suburban safe house and capture (or kill if necessary) an insurgent leader staying for two days.",
      refereeInfo: "Two-story suburban home (3 bedrooms / 2 baths upstairs; open living area + half-bath downstairs). Minimal guards (1–2) expected.",
      complications: [
        "1 · Good Intel: Leader + 2 guards with autopistols & bulletproof vests; leader surrenders if guards fall.",
        "2 · Heavy Guard: Four guards in synthsilk armor with gauss rifles; leader surrenders only if seriously injured.",
        "3 · Fight to the Death: As #2, plus leader wears synthsilk armor, wields a gauss rifle, and fights to the death.",
        "4 · Family Present: As #1, plus leader's wife and two young children are present; surrenders if family is threatened.",
        "5 · Empty Nest / Ambush: Leader is absent, but four heavy guards (#2) lie in wait and fight to the death.",
        "6 · Defection: The insurgent leader immediately surrenders and turns on their own guards."
      ]
    },
    {
      id: "corporate-espionage",
      number: 5,
      title: "Corporate Espionage",
      hook: "An old contact hires a morally flexible team to steal corporate secrets.",
      characterType: "Any (military or espionage preferred)",
      requiredEquipment: "Sensors, weapons, and inconspicuous ground transport.",
      playerInfo: "Steal a laptop and prototype samples from a remote lab 500 km outside the capital (~6h by groundcar). Radar catches flyers.",
      refereeInfo: "En route through Forest biome ('everblue' trees — roll Xenofauna). Facility has a Greenhouse (2 kg prototype gene-splicer, +1 TL) and 6-room Office (target Omnicomp laptop).",
      complications: [
        "1 · Skeleton Crew: Gene-splicer bolted to table; 1 cleaner runs and calls security (arrives in 10 minutes).",
        "2 · Light Security: ~12 workers plus 1 guard (bulletproof vest, laser pistol).",
        "3 · Robot Defense: Guarded by two Security Bots + guard from #2; alerted workers destroy research.",
        "4 · Dark Secret: As #3, except gene-splicer is used on 4 unwilling human captives; guard has cloth armor, internal TL13 Blaster & cybereye.",
        "5 · Heavy Robotics: As #3, except guarded by two War Bots.",
        "6 · Fortress Lab: Platoon of mercenaries shooting on sight; all personnel carry laser pistols; splicer makes longevity treatments."
      ]
    },
    {
      id: "alien-contact",
      number: 6,
      title: "Alien Contact",
      hook: "An alien approaches the characters in desperation seeking off-world passage.",
      characterType: "Any (Scout beneficial)",
      requiredEquipment: "Starship",
      playerInfo: "At a quiet starport spot, an alien begs for undocumented passage 2 parsecs away for herself and her family, claiming attacks by xenophobic locals.",
      refereeInfo: "Refugee family of 4 hiding in a starport warehouse with torn spinal quills and blue blood. Can pay Steerage passage (up to 2x if pressed).",
      complications: [
        "1 · Race Against Time: As described. If not off-world within 12 hours, a club-wielding mob attacks them.",
        "2 · Hidden Wealth: Family carries 2 tons of personal gear and can pay 3x passage rates.",
        "3 · Dockside Mob: Mob attacks as the PCs load the family aboard, then turns on the ship and crew.",
        "4 · Corrupt Pursuit: As #3, plus starport police launch a 200-ton System Defense Boat to pursue.",
        "5 · Alien Thieves: The alien parents are criminals who stole valuable artifacts from the locals.",
        "6 · Deposed Tyrants: As #5, except they are hated ex-rulers fleeing with looted wealth."
      ]
    }
  ];

  const CAREERS_SETTING_GUIDE = [
    { career: "Agents", themes: "Spies, espionage, bounty hunting, missing persons, police corruption, shady cutouts, coded tradecraft, top-secret couriers." },
    { career: "Army", themes: "Wars, insurgencies, hostile-world patrols, refugees, artillery, special forces, local double-dealing." },
    { career: "Belters", themes: "EVA asteroid mining, claim jumpers, syndicate protection rackets, rowdy habitats, rickety prospectors, buried secrets in the void." },
    { career: "Colonists", themes: "Untamed wilderness, rare pharmaceuticals, not-dinosaurs, old war ruins, hostile weather, uneasy indigenous neighbors." },
    { career: "Elites", themes: "Family drama, boardroom & palace intrigue, hostile takeovers, space yachts, opulent parties, rescuing wealthy fools." },
    { career: "Marines", themes: "Space hulk bug-hunts, boarding actions, orbital drop insertions, embassy defense, VIP security, shipyard raids." },
    { career: "Merchants", themes: "Cutthroat megacorp competition, foreclosing banks, smuggling past customs, bribing officials, tall tales in starport bars." },
    { career: "Navy", themes: "5-year frontier frigate patrols, fleet battles, fighter aces, cutlass boarding duels, corrupt quartermasters, blockades, pirate hunting." },
    { career: "Pirates", themes: "Raiding shipping lanes before navy response, fences, shore-watchers, crime boss cuts, treasure jump routes, double-crosses." },
    { career: "Rogues", themes: "Crime & punishment, informants, big-score heists, bribery, extortion, fraud, card sharks." },
    { career: "Scholars", themes: "Precursor ruins, alien languages, dangerous artifacts, racing rival labs, rogue bio-weapons, colony plague cures." },
    { career: "Scouts", themes: "Uncharted worlds, first contact, lost colonies, Explorer Society eccentricities, lonely misjumps, stumbling into classified ops." }
  ];

  const SAMPLE_FACTIONS = [
    { category: "Religious", name: "The Path", summary: "Pacifistic neo-Jainite strict vegans observing weekly silence, preaching enlightenment." },
    { category: "Religious", name: "Neo-Luddism", summary: "Anti-automation zealots who destroy robots and AI on sight to protect human work." },
    { category: "Religious", name: "Pact of Ur", summary: "Apocalyptic neo-Sumerian tech cult behind catastrophic life-support failures." },
    { category: "Religious", name: "Calatravans", summary: "Monastic militant order of elite vibroblade knights claiming the sector." },
    { category: "Armed", name: "Unser Ding", summary: "Extremely violent organized cartel dealing in drugs, weapons, and slaves." },
    { category: "Armed", name: "Arnum Liberty", summary: "Exiled freedom fighters stockpiling munitions for a planetary insurrection; need trainers." },
    { category: "Armed", name: "The Cerna", summary: "Nihilistic anarchists bombing naval stations and starports for opaque aims." },
    { category: "Armed", name: "The Hourglass Gang", summary: "Pirates operating a captured 400-ton frigate (Black Widow) plus smaller raiders." },
    { category: "Armed", name: "Hotch Regiment", summary: "50-person elite mercenary unit with suspiciously top-tier military backing." },
    { category: "Advocacy", name: "Children Eat Free", summary: "Fearless famine-relief charity workers frequently needing emergency aid or transport." },
    { category: "Advocacy", name: "IMPACT", summary: "Political lobbying syndicate behind a dozen peaceful planetary regime changes." },
    { category: "Advocacy", name: "High Academy of Sciences", summary: "Prestigious research body sponsoring frontier expeditions with deep government ties." },
    { category: "Advocacy", name: "The Better Way", summary: "Automation/AI advocacy NGO pushing to replace human drudgery entirely." },
    { category: "Advocacy", name: "Project Xeno-Sapiens", summary: "Militant xeno-ecology NGO opposing human encroachment on alien habitats." }
  ];

  const REFEREE_GUIDES = {
    highLevelPlay: [
      "Triggered when planetary governors or regional powers must factor the PCs into their strategic plans.",
      "Track five pillars: Money/Income, Weapons & Personnel, Ships & Crews, Social Standing (titles/lavish patronage), and a Clear Cause.",
      "Offload routine accounting to Administration hirelings so the campaign stays focused on Adventures, Crises, and Making History."
    ],
    superScienceChecklist: [
      "Preserve Cepheus Deluxe baseline assumptions: No FTL comms, slow travel, physical over virtual action, slugthrowers commoner than energy weapons, human-centric action.",
      "Will it make PCs too powerful too fast? Why isn't it already standard?",
      "Does it duplicate existing gear? How will governments react (Law Level / legality)?",
      "What are its purchase & repair costs, TL threshold, and potential abuses?",
      "NEVER allow a device to substitute for a character having a skill."
    ],
    contactsGuide: [
      "Patrons & Allies: Keep patron contacts dependable — betrayals require clear forewarning and a costly escape.",
      "Adventure Hooks: Put a trusted contact in danger, short-handed on a job, or wronged by a rival.",
      "Track Reactions: Log every significant NPC encounter; high scores yield extra favors, low scores risk betrayal."
    ]
  };

  // ---------------------------------------------------------------------------
  // 5. APPENDIX D: PLAYABLE ALIEN SPECIES (Rules/Appendices.md)
  // ---------------------------------------------------------------------------
  const ALIEN_SPECIES = {
    Human: {
      id: "Human",
      label: "Human (Standard)",
      attrMods: {},
      startAge: 18,
      agingAfterTerm: 3,
      agingStartAge: 34,
      maxTerms: 7,
      naturalArmor: 0,
      naturalArmorMaxStack: null,
      rollFormula: null,
      traits: []
    },
    Gray: {
      id: "Gray",
      label: "Gray",
      attrMods: {},
      startAge: 18,
      agingAfterTerm: 3,
      agingStartAge: 34,
      maxTerms: 7,
      naturalArmor: 0,
      naturalArmorMaxStack: null,
      rollFormula: { str: 1, end: 1, dex: 3, int: 3, edu: 2, soc: 2 },
      traits: [
        "All Grays are biologically female (asexual clones).",
        "Requires TL10+ medical facilities/tools (otherwise DM-2 medical throws).",
        "Immune to low-gravity acclimatization.",
        "Chargen Characteristics: 1D STR, 1D END, 3D DEX, 3D INT (2D EDU/SOC)."
      ]
    },
    "Reptiloid (Male)": {
      id: "Reptiloid (Male)",
      label: "Reptiloid (Male)",
      attrMods: { str: 1, int: -2 },
      startAge: 18,
      agingAfterTerm: 3,
      agingStartAge: 34,
      maxTerms: 7,
      naturalArmor: 0,
      naturalArmorMaxStack: null,
      rollFormula: null,
      traits: [
        "+1 STR, -2 INT (minimum 1).",
        "Low-light vision 2x human distance.",
        "DM+2 Athletics to climb; cling to walls/ceilings (Athletics/STR 8+).",
        "No hourly heat exposure damage up to 50°C."
      ]
    },
    "Reptiloid (Female)": {
      id: "Reptiloid (Female)",
      label: "Reptiloid (Female)",
      attrMods: { edu: 1, str: -2 },
      startAge: 18,
      agingAfterTerm: 3,
      agingStartAge: 34,
      maxTerms: 7,
      naturalArmor: 0,
      naturalArmorMaxStack: null,
      rollFormula: null,
      traits: [
        "+1 EDU, -2 STR (minimum 1).",
        "Low-light vision 2x human distance.",
        "DM+2 Athletics to climb; cling to walls/ceilings (Athletics/STR 8+).",
        "No hourly heat exposure damage up to 50°C."
      ]
    },
    Insectoid: {
      id: "Insectoid",
      label: "Insectoid",
      attrMods: { edu: -2 },
      startAge: 10,
      agingAfterTerm: 3,
      agingStartAge: 22,
      maxTerms: 5,
      naturalArmor: 2,
      naturalArmorMaxStack: 2,
      rollFormula: null,
      traits: [
        "-2 EDU (minimum 1).",
        "Fast-growing: start career at age 10, begin aging after Term 3 (age 22), max 5 career terms.",
        "2 points natural armor (stacks only up to Leather Jacket AR 2).",
        "Immune to low-gravity acclimatization.",
        "DM+2 poison/disease saves & cures; Action jump 10m (Athletics/STR 6+)."
      ]
    }
  };

  function resolveAlienSpecies(speciesName) {
    const raw = String(speciesName || "Human").trim();
    if (!raw || /^human$/i.test(raw)) return ALIEN_SPECIES.Human;
    if (/gray/i.test(raw)) return ALIEN_SPECIES.Gray;
    if (/reptiloid/i.test(raw)) {
      return /female/i.test(raw) ? ALIEN_SPECIES["Reptiloid (Female)"] : ALIEN_SPECIES["Reptiloid (Male)"];
    }
    if (/insectoid/i.test(raw)) return ALIEN_SPECIES.Insectoid;
    return ALIEN_SPECIES.Human;
  }

  function rollGrayCharacteristics() {
    return {
      str: d6(),
      end: d6(),
      dex: rollNd6(3).total,
      int: rollNd6(3).total,
      edu: rollNd6(2).total,
      soc: rollNd6(2).total
    };
  }

  // ---------------------------------------------------------------------------
  // 6. OPTIONAL CLASSIC CAREER ROLLS (Off by default!)
  // ---------------------------------------------------------------------------
  const CLASSIC_CAREER_ROLLS = {
    Agent: { qual: { stat: "int", target: 6 }, surv: { stat: "int", target: 6 }, adv: { stat: "edu", target: 7 } },
    Army: { qual: { stat: "end", target: 5 }, surv: { stat: "end", target: 6 }, adv: { stat: "edu", target: 6 } },
    Belter: { qual: { stat: "int", target: 5 }, surv: { stat: "dex", target: 7 }, adv: { stat: "int", target: 7 } },
    Colonist: { qual: { stat: "end", target: 5 }, surv: { stat: "end", target: 6 }, adv: { stat: "edu", target: 6 } },
    Elite: { qual: { stat: "soc", target: 8 }, surv: { stat: "soc", target: 5 }, adv: { stat: "int", target: 7 } },
    Marine: { qual: { stat: "end", target: 6 }, surv: { stat: "end", target: 6 }, adv: { stat: "edu", target: 7 } },
    Merchant: { qual: { stat: "int", target: 6 }, surv: { stat: "int", target: 5 }, adv: { stat: "edu", target: 7 } },
    Navy: { qual: { stat: "int", target: 6 }, surv: { stat: "int", target: 5 }, adv: { stat: "edu", target: 7 } },
    Pirate: { qual: { stat: "dex", target: 6 }, surv: { stat: "dex", target: 6 }, adv: { stat: "str", target: 7 } },
    Rogue: { qual: { stat: "dex", target: 6 }, surv: { stat: "int", target: 6 }, adv: { stat: "int", target: 7 } },
    Scholar: { qual: { stat: "edu", target: 7 }, surv: { stat: "edu", target: 5 }, adv: { stat: "int", target: 7 } },
    Scout: { qual: { stat: "int", target: 6 }, surv: { stat: "end", target: 7 }, adv: { stat: "edu", target: 7 } }
  };

  function rollStarshipEncounter({ systemId = "going_concern", encounterRoll = null, sensorDm = 0, rangeRoll = null, reactionRoll = null } = {}) {
    const sys = STARSHIP_SYSTEM_TYPES.find((s) => s.id === systemId) || STARSHIP_SYSTEM_TYPES[2];
    const roll = encounterRoll != null ? Math.min(12, Math.max(2, Number(encounterRoll))) : rollNd6(2).total;
    const rawCell = SHIP_ENCOUNTER_TABLE[roll]?.[sys.id] || "-";
    const hasEncounter = rawCell !== "-";
    const opportunisticPirate = /\(P\)/i.test(rawCell);
    const shipClass = hasEncounter ? rawCell.replace(/\s*\(P\)/i, "").trim() : "";
    const meta = shipClass ? SHIP_ENCOUNTER_DESCRIPTIONS[shipClass] : null;

    const sensorDice = rollNd6(2);
    const sensorTotal = sensorDice.total + Number(sensorDm || 0);
    const sensorEffect = sensorTotal - 8;
    const rangeD6 = rangeRoll != null ? Math.min(6, Math.max(1, Number(rangeRoll))) : d6();
    const rawHours = rangeD6 + sensorEffect;
    const distanceLabel = rawHours <= 0 ? "6 minutes (1 Space Combat Round)" : `${rawHours} hour${rawHours === 1 ? "" : "s"} at 1G thrust`;

    const reactTotal = reactionRoll != null ? Math.min(12, Math.max(2, Number(reactionRoll))) : rollNd6(2).total;
    const reaction = getNpcReaction(reactTotal);

    return {
      system: sys,
      roll,
      rawCell,
      hasEncounter,
      shipClass,
      opportunisticPirate,
      description: meta?.description || "",
      commonShipIds: meta?.commonShipIds || [],
      fallbackSpec: meta?.fallbackSpec || null,
      defaultSide: meta?.defaultSide || "neutral",
      sensorCheck: { dice: sensorDice.dice, total: sensorTotal, effect: sensorEffect, target: 8 },
      rangeD6,
      rawHours,
      distanceLabel,
      reactionRoll: reactTotal,
      reaction
    };
  }

  function rollSocialDetailBundle(tableId = "starport") {
    const tbl = SOCIAL_D66_TABLES[tableId] || SOCIAL_D66_TABLES.starport;
    const encounterD66 = rollD66();
    const problemD6 = [d6(), d6()];
    const motivationD6 = [d6(), d6()];
    const buildD6 = d6();
    const characteristicD66 = rollD66();
    const reactionRoll = rollNd6(2).total;
    return {
      tableId,
      tableLabel: tbl.label,
      d66: encounterD66.code,
      encounter: tbl.entries[encounterD66.code] || "Unknown Contact",
      reactionRoll,
      reaction: getNpcReaction(reactionRoll),
      problem: `${problemD6[0]},${problemD6[1]}: ${pickTwoD6Table(NPC_PROBLEM_ROWS, problemD6[0], problemD6[1])}`,
      motivation: `${motivationD6[0]},${motivationD6[1]}: ${pickTwoD6Table(NPC_MOTIVATION_ROWS, motivationD6[0], motivationD6[1])}`,
      build: `${buildD6}: ${NPC_BUILD_ROWS[buildD6]}`,
      characteristic: `${characteristicD66.code}: ${NPC_CHARACTERISTIC_D66[characteristicD66.code]}`
    };
  }

  function rollPatronJobBundle() {
    const patronD66 = rollD66();
    const trustD6 = d6();
    const hireD6 = d6();
    const assetD6 = [d6(), d6()];
    const antagD6 = [d6(), d6()];
    const goalD6 = [d6(), d6()];
    const reactionRoll = rollNd6(2).total;
    return {
      patronType: `${patronD66.code}: ${SOCIAL_D66_TABLES.patron.entries[patronD66.code]}`,
      reactionRoll,
      reaction: getNpcReaction(reactionRoll),
      trustworthiness: `${trustD6}: ${PATRON_TRUST_ROWS[trustD6]}`,
      whyHired: `${hireD6}: ${PATRON_HIRE_ROWS[hireD6]}`,
      asset: `${assetD6[0]},${assetD6[1]}: ${pickTwoD6Table(PATRON_ASSET_ROWS, assetD6[0], assetD6[1])}`,
      antagonist: `${antagD6[0]},${antagD6[1]}: ${pickTwoD6Table(PATRON_ANTAGONIST_ROWS, antagD6[0], antagD6[1])}`,
      goal: `${goalD6[0]},${goalD6[1]}: ${pickTwoD6Table(PATRON_GOAL_ROWS, goalD6[0], goalD6[1])}`
    };
  }

  function rollBusinessContactBundle() {
    const trustD6 = d6();
    const reasonD6 = d6();
    const allyD6 = [d6(), d6()];
    const enemyD6 = [d6(), d6()];
    const rumorD6 = [d6(), d6()];
    const reactionRoll = rollNd6(2).total;
    return {
      reactionRoll,
      reaction: getNpcReaction(reactionRoll),
      trustworthiness: `${trustD6}: ${BUSINESS_TRUST_ROWS[trustD6]}`,
      whyDeal: `${reasonD6}: ${BUSINESS_REASON_ROWS[reasonD6]}`,
      ally: `${allyD6[0]},${allyD6[1]}: ${pickTwoD6Table(BUSINESS_ALLY_ROWS, allyD6[0], allyD6[1])}`,
      enemy: `${enemyD6[0]},${enemyD6[1]}: ${pickTwoD6Table(BUSINESS_ENEMY_ROWS, enemyD6[0], enemyD6[1])}`,
      rumor: `${rumorD6[0]},${rumorD6[1]}: ${pickTwoD6Table(BUSINESS_RUMOR_ROWS, rumorD6[0], rumorD6[1])}`
    };
  }

  window.PhaseCRules = {
    STARSHIP_SYSTEM_TYPES,
    SHIP_ENCOUNTER_TABLE,
    SHIP_ENCOUNTER_DESCRIPTIONS,
    NPC_REACTION_TABLE,
    SOCIAL_D66_TABLES,
    SAMPLE_NPCS,
    XENOFAUNA_TERRAINS,
    XENOFAUNA_NICHE_TABLE,
    XENOFAUNA_SUBTYPES_TABLE,
    XENOFAUNA_SUBTYPE_META,
    XENOFAUNA_SIZE_TABLE,
    XENOFAUNA_WEAPONS_ARMOR_TABLE,
    ADVENTURE_SEEDS,
    CAREERS_SETTING_GUIDE,
    SAMPLE_FACTIONS,
    REFEREE_GUIDES,
    ALIEN_SPECIES,
    CLASSIC_CAREER_ROLLS,
    getNpcReaction,
    rollStarshipEncounter,
    rollSocialDetailBundle,
    rollPatronJobBundle,
    rollBusinessContactBundle,
    generateXenofauna,
    rollReactionOutcome,
    applyXenofaunaDamageMod,
    resolveAlienSpecies,
    rollGrayCharacteristics
  };
})();
