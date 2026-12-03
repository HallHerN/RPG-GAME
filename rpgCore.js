// rpgCore.js – Core game logic for Assimilação RPG using the SQLite DB
// This module provides high‑level functions that the front‑end (app.js) or any API
// can call to persist and retrieve game data.

const db = require('./db'); // db.js in the same folder
const { v4: uuidv4 } = require('uuid'); // optional, for generating ids for actions

/** Utility to run a SQL statement with parameters and return a Promise */
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}
/** Utility to get a single row */
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}
/** Utility to get all rows */
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

/** ---------- CHARACTER MANAGEMENT ---------- */
/** Create a new Infectado character */
async function createCharacter(data) {
  const {
    name,
    humanity = 9,
    assimilation = 1,
    power = 0,
    perception = 0,
    reaction = 0,
    resolution = 0,
    sagacity = 0,
    charisma = 0,
    // knowledge/practice defaults
    biology = 0,
    erudition = 0,
    engineering = 0,
    geography = 0,
    medicine = 0,
    security = 0,
    weapons = 0,
    athletics = 0,
    expression = 0,
    stealth = 0,
    manufacturing = 0,
    survival = 0,
    event_marcante = null,
    occupation = null,
    personal_purposes = JSON.stringify([]),
    collective_purpose = null,
    health_points = null, // will be calculated if not supplied
    health_level = 6,
    mutations = JSON.stringify([])
  } = data;

  // Calculate health points if not provided
  const hp = health_points !== null ? health_points : (1 + power + resolution) * 6;

  const sql = `INSERT INTO characters (
    name, humanity, assimilation, power, perception, reaction, resolution, sagacity, charisma,
    biology, erudition, engineering, geography, medicine, security,
    weapons, athletics, expression, stealth, manufacturing, survival,
    event_marcante, occupation, personal_purposes, collective_purpose,
    health_level, health_points, mutations
  ) VALUES (?,?,?,?,?,?,?,?,?, ?,?,?,?,?,?, ?,?,?,?,?,?, ?,?, ?,?, ?,?, ?,?)`;

  const params = [
    name, humanity, assimilation, power, perception, reaction, resolution, sagacity, charisma,
    biology, erudition, engineering, geography, medicine, security,
    weapons, athletics, expression, stealth, manufacturing, survival,
    event_marcante, occupation, personal_purposes, collective_purpose,
    health_level, hp, mutations
  ];

  const result = await run(sql, params);
  return result.lastID; // character id
}

/** Retrieve a character by id */
async function getCharacter(id) {
  const row = await get('SELECT * FROM characters WHERE id = ?', [id]);
  if (row) {
    // Parse JSON fields for easier use
    row.personal_purposes = JSON.parse(row.personal_purposes || '[]');
    row.mutations = JSON.parse(row.mutations || '[]');
  }
  return row;
}

/** Update Determinação / Assimilação points (and optionally other fields) */
async function updateCaboDeGuerra(id, { humanity, assimilation }) {
  const sql = `UPDATE characters SET humanity = ?, assimilation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  await run(sql, [humanity, assimilation, id]);
}

/** Update health (level and remaining points) */
async function updateHealth(id, health_level, health_points) {
  const sql = `UPDATE characters SET health_level = ?, health_points = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  await run(sql, [health_level, health_points, id]);
}

/** Add a mutation card to a character */
async function addMutation(id, mutationObj) {
  // mutationObj must contain at least {card, category, pressures}
  const character = await getCharacter(id);
  const mutations = character.mutations || [];
  mutations.push(mutationObj);
  const sql = `UPDATE characters SET mutations = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  await run(sql, [JSON.stringify(mutations), id]);
}

/** ---------- DICE ROLLING ---------- */
/** Convert a numeric roll into symbols according to the conversion table */
function numberToSymbol(value, dieType) {
  // dieType: 'd6', 'd10', 'd12'
  // The book uses a custom conversion. We implement the table described in the guide.
  const map = {
    d6: {
      1: '', 2: '', 3: 'C', 4: 'C', 5: 'BC', 6: 'A'
    },
    d10: {
      1: '', 2: '', 3: 'C', 4: 'C', 5: 'BC', 6: 'A', 7: 'AA', 8: 'AB', 9: 'ABC', 10: 'AAC'
    },
    d12: {
      1: '', 2: '', 3: 'C', 4: 'C', 5: 'BC', 6: 'A', 7: 'AA', 8: 'AB', 9: 'ABC', 10: 'AAC', 11: 'ABBC', 12: 'CC'
    }
  };
  return map[dieType][value] || '';
}

/** Roll a pool of dice and return an array of symbols */
function rollDice(pool) {
  const { d6 = 0, d10 = 0, d12 = 0 } = pool;
  const results = [];
  const rand = (max) => Math.floor(Math.random() * max) + 1; // inclusive
  for (let i = 0; i < d6; i++) results.push(numberToSymbol(rand(6), 'd6'));
  for (let i = 0; i < d10; i++) results.push(numberToSymbol(rand(10), 'd10'));
  for (let i = 0; i < d12; i++) results.push(numberToSymbol(rand(12), 'd12'));
  return results.filter(r => r !== ''); // discard blanks (1‑2)
}

/** Persist a dice roll */
async function saveRoll({ character_id, roll_type, pool, resultSymbols, keptSymbol, used_determination = 0, used_assimilation = 0 }) {
  const sql = `INSERT INTO dice_rolls (
    character_id, roll_type, d6, d10, d12, result, kept_symbol, used_determination, used_assimilation
  ) VALUES (?,?,?,?,?,?,?,?,?)`;
  const params = [
    character_id,
    roll_type,
    pool.d6 || 0,
    pool.d10 || 0,
    pool.d12 || 0,
    resultSymbols.join(' '),
    keptSymbol,
    used_determination,
    used_assimilation
  ];
  const res = await run(sql, params);
  return res.lastID;
}

/** ---------- CONFLICT MANAGEMENT ---------- */
/** Create a new conflict record */
async function createConflict({ title, description }) {
  const sql = `INSERT INTO conflicts (title, description) VALUES (?,?)`;
  const res = await run(sql, [title, description]);
  return res.lastID;
}

/** Add a round to an existing conflict */
async function addConflictRound({ conflict_id, round_number, player_actions = [], assimilator_actions = [] }) {
  const sql = `INSERT INTO conflict_rounds (conflict_id, round_number, player_actions, assimilator_actions)
    VALUES (?,?,?,?)`;
  const params = [
    conflict_id,
    round_number,
    JSON.stringify(player_actions),
    JSON.stringify(assimilator_actions)
  ];
  const res = await run(sql, params);
  return res.lastID;
}

/** Retrieve a conflict with its rounds */
async function getConflict(id) {
  const conflict = await get('SELECT * FROM conflicts WHERE id = ?', [id]);
  if (!conflict) return null;
  const rounds = await all('SELECT * FROM conflict_rounds WHERE conflict_id = ? ORDER BY round_number', [id]);
  conflict.rounds = rounds.map(r => ({
    round_number: r.round_number,
    player_actions: JSON.parse(r.player_actions || '[]'),
    assimilator_actions: JSON.parse(r.assimilator_actions || '[]')
  }));
  return conflict;
}

/** ---------- EXPORT ---------- */
module.exports = {
  // character
  createCharacter,
  getCharacter,
  updateCaboDeGuerra,
  updateHealth,
  addMutation,
  // dice
  rollDice,
  saveRoll,
  // conflict
  createConflict,
  addConflictRound,
  getConflict,
  // utilities
  numberToSymbol
};
