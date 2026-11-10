const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dbName = "database.db";
const dbPath = path.join(__dirname, "../database", dbName);

const newDatabse = !fs.existsSync(dbPath);

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");

if (newDatabse) {
    console.log("Initializing database...");
    try {
        const schemaPath = path.join(__dirname, "../database", "schema.sql");
        const schemaContent = fs.readFileSync(schemaPath, "utf8");
        db.exec(schemaContent);

        const seedPath = path.join(__dirname, "../database", "seed.sql");
        const seedContent = fs.readFileSync(seedPath, "utf8");
        db.exec(seedContent);

        console.log("Database initialized");
    } catch (error) {
        console.log("Database initialize fail: ", error.message);
    }
} else {
    console.log("Database is already exist");
}

module.exports = db;