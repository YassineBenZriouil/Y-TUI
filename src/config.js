const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const os = require('os');
const fs = require('fs');

const CONFIG_DIR = path.join(os.homedir(), '.ytui');
if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
}

const DB_PATH = path.join(CONFIG_DIR, 'config.db');

class ConfigManager {
    constructor() {
        this.db = new sqlite3.Database(DB_PATH);
        this.cache = {};
        this.ready = new Promise((resolve) => {
            this.init(resolve);
        });
    }

    init(resolveReady) {
        this.db.serialize(() => {
            this.db.run(`CREATE TABLE IF NOT EXISTS config (
                key TEXT PRIMARY KEY,
                value TEXT
            )`);

            // Initial load of all configs into cache for sync access
            this.db.all("SELECT key, value FROM config", (err, rows) => {
                if (!err && rows) {
                    rows.forEach(row => {
                        this.cache[row.key] = row.value;
                    });
                }
                if (resolveReady) resolveReady();
            });
        });
    }

    /**
     * Wait for config to be loaded
     */
    async waitForLoad() {
        return this.ready;
    }

    /**
     * Get a config value (synchronous from cache)
     * @param {string} key 
     * @param {string} defaultValue 
     */
    get(key, defaultValue = null) {
        return this.cache.hasOwnProperty(key) ? this.cache[key] : defaultValue;
    }

    /**
     * Set a config value (updates cache + persists async)
     * @param {string} key 
     * @param {string} value 
     */
    set(key, value) {
        this.cache[key] = value;
        this.db.run(`INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)`, [key, value], (err) => {
            if (err) console.error('YTUI Config Save Error:', err);
        });
    }
}

// Global instance
const configManager = new ConfigManager();

module.exports = { configManager, ConfigManager };
