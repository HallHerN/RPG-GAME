// db.js – SQLite connection and schema init
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

// Path to the SQLite file (assume it lives in the project root)
const DB_PATH = path.resolve(__dirname, 'db', 'LOCAL.SQL');

// Open (or create) the database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Failed to open SQLite DB:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite DB at', DB_PATH);
});

// Run the schema creation script (init.sql) if tables are missing
const initSqlPath = path.resolve(__dirname, 'db', 'init.sql');
const fs = require('fs');
const initScript = fs.readFileSync(initSqlPath, 'utf8');

db.exec(initScript, (err) => {
  if (err) {
    console.error('Error executing init.sql:', err.message);
  } else {
    console.log('Database schema ensured.');
  }
});

module.exports = db;
