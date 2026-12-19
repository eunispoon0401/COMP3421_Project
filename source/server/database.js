require('dotenv').config();
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const isTest = process.env.NODE_ENV === "test";

const schemaPath = path.join(__dirname, "../database", "schema.sql");
const seedPath = path.join(__dirname, "../database", "seed.sql");

let db;

if (isTest) {
    // test mode
    db = new Database(":memory:");
    db.pragma("foreign_keys = ON");

    const schemaContent = fs.readFileSync(schemaPath, "utf8");
    db.exec(schemaContent); 

    console.log("[test] in-memory database initialized");

} else {

    const dbName = process.env.DB_PATH || "../database/database.db";
    const dbPath = path.resolve(__dirname, dbName);

    const newDatabase = !fs.existsSync(dbPath);

    db = new Database(dbPath);
    db.pragma("foreign_keys = ON");

    if (newDatabase) {
        console.log("Initializing database...");
        try {
            const schemaContent = fs.readFileSync(schemaPath, "utf8");
            db.exec(schemaContent);

            const seedContent = fs.readFileSync(seedPath, "utf8");
            db.exec(seedContent);

            console.log("Database initialized");
        } catch (error) {
            console.log("Database initialize fail: ", error.message);
            db.close();
            if (fs.existsSync(dbPath)) {
                fs.unlinkSync(dbPath);
                console.log("Removed incomplete database file");
            }
            throw error;   
        }
    } else {
        console.log("Database is already exist");
    }
}
module.exports = db;