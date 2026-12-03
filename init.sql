-- Schema for Assimilação RPG persisted in SQLite (LOCAL.SQL)

-- Table: characters

-- Table: character_items
CREATE TABLE IF NOT EXISTS character_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    slot INTEGER NOT NULL, -- 0-2 corpo, 3-8 mochila (6 slots total)
    scarcity INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_char_item ON character_items(character_id);

-- Table: characters
CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    humanity INTEGER NOT NULL DEFAULT 0, -- Determinação total (max 9)
    assimilation INTEGER NOT NULL DEFAULT 1, -- Assimilação total (max 9)
    power INTEGER NOT NULL DEFAULT 0,          -- Potência (Instinto)
    perception INTEGER NOT NULL DEFAULT 0,
    reaction INTEGER NOT NULL DEFAULT 0,
    resolution INTEGER NOT NULL DEFAULT 0,
    sagacity INTEGER NOT NULL DEFAULT 0,
    charisma INTEGER NOT NULL DEFAULT 0,
    -- Knowledge / Practice points (max 2 each at creation)
    biology INTEGER NOT NULL DEFAULT 0,
    erudition INTEGER NOT NULL DEFAULT 0,
    engineering INTEGER NOT NULL DEFAULT 0,
    geography INTEGER NOT NULL DEFAULT 0,
    medicine INTEGER NOT NULL DEFAULT 0,
    security INTEGER NOT NULL DEFAULT 0,
    weapons INTEGER NOT NULL DEFAULT 0,
    athletics INTEGER NOT NULL DEFAULT 0,
    expression INTEGER NOT NULL DEFAULT 0,
    stealth INTEGER NOT NULL DEFAULT 0,
    manufacturing INTEGER NOT NULL DEFAULT 0,
    survival INTEGER NOT NULL DEFAULT 0,
    -- Origin fields
    event_marcante TEXT,
    occupation TEXT,
    -- Purpose fields (store as JSON string for flexibility)
    personal_purposes TEXT,
    collective_purpose TEXT,
    -- Health tracking (6 levels, each level stores remaining points)
    health_level INTEGER NOT NULL DEFAULT 6,
    health_points INTEGER NOT NULL,
    -- JSON for mutations owned, format [{card:'C1',category:'Copas',pressures:0},...]
    mutations TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    humanity INTEGER NOT NULL DEFAULT 0, -- Determinação total (max 9)
    assimilation INTEGER NOT NULL DEFAULT 1, -- Assimilação total (max 9)
    power INTEGER NOT NULL DEFAULT 0,          -- Potência (Instinto)
    perception INTEGER NOT NULL DEFAULT 0,
    reaction INTEGER NOT NULL DEFAULT 0,
    resolution INTEGER NOT NULL DEFAULT 0,
    sagacity INTEGER NOT NULL DEFAULT 0,
    charisma INTEGER NOT NULL DEFAULT 0,
    -- Knowledge / Practice points (max 2 each at creation)
    biology INTEGER NOT NULL DEFAULT 0,
    erudition INTEGER NOT NULL DEFAULT 0,
    engineering INTEGER NOT NULL DEFAULT 0,
    geography INTEGER NOT NULL DEFAULT 0,
    medicine INTEGER NOT NULL DEFAULT 0,
    security INTEGER NOT NULL DEFAULT 0,
    weapons INTEGER NOT NULL DEFAULT 0,
    athletics INTEGER NOT NULL DEFAULT 0,
    expression INTEGER NOT NULL DEFAULT 0,
    stealth INTEGER NOT NULL DEFAULT 0,
    manufacturing INTEGER NOT NULL DEFAULT 0,
    survival INTEGER NOT NULL DEFAULT 0,
    -- Origin fields
    event_marcante TEXT,
    occupation TEXT,
    -- Purpose fields (store as JSON string for flexibility)
    personal_purposes TEXT,
    collective_purpose TEXT,
    -- Health tracking (6 levels, each level stores remaining points)
    health_level INTEGER NOT NULL DEFAULT 6,
    health_points INTEGER NOT NULL,
    -- JSON for mutations owned, format [{card:'C1',category:'Copas',pressures:0},...]
    mutations TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Table: dice_rolls (history of rolls)
CREATE TABLE IF NOT EXISTS dice_rolls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id INTEGER NOT NULL,
    roll_type TEXT NOT NULL, -- 'simple' or 'conflict' or 'assimilation'
    d6 INTEGER DEFAULT 0,
    d10 INTEGER DEFAULT 0,
    d12 INTEGER DEFAULT 0,
    result TEXT NOT NULL, -- e.g. 'A B C'
    kept_symbol TEXT, -- symbol the player kept
    used_determination INTEGER DEFAULT 0,
    used_assimilation INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- Table: mutations_cards (reference deck – optional, could be generated on‑the‑fly)
CREATE TABLE IF NOT EXISTS mutation_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    suit TEXT NOT NULL CHECK(suit IN ('Copas','Ouros','Espadas','Paus')),
    name TEXT NOT NULL,
    description TEXT,
    cost INTEGER NOT NULL DEFAULT 0 -- pressões C que a mutação carrega
);

-- Table: conflicts (high level record of a conflict encounter)
CREATE TABLE IF NOT EXISTS conflicts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active', -- active, resolved, aborted
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Table: conflict_rounds (each round of a conflict)
CREATE TABLE IF NOT EXISTS conflict_rounds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conflict_id INTEGER NOT NULL,
    round_number INTEGER NOT NULL,
    player_actions TEXT, -- JSON array of actions and kept symbols
    assimilator_actions TEXT, -- JSON array of activations
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conflict_id) REFERENCES conflicts(id) ON DELETE CASCADE
);

-- Table: resources (global world resources, useful for refúgios)
CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- water, food, wood, etc.
    quantity INTEGER NOT NULL DEFAULT 0,
    scarcity INTEGER NOT NULL DEFAULT 0 -- 0 = abundante, >0 = scarcer
);

-- Table: refugios (communities)
CREATE TABLE IF NOT EXISTS refugios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    population INTEGER NOT NULL DEFAULT 0,
    reserves INTEGER NOT NULL DEFAULT 0,
    mobility INTEGER NOT NULL DEFAULT 0,
    defense INTEGER NOT NULL DEFAULT 0,
    morale INTEGER NOT NULL DEFAULT 0,
    beligerance INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for quick lookup
CREATE INDEX IF NOT EXISTS idx_char_name ON characters(name);
CREATE INDEX IF NOT EXISTS idx_conflict_status ON conflicts(status);
