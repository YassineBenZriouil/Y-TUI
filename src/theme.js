const { configManager } = require('./config');

// ... THEMES definitions remain SAME ...
const THEMES = {
    cloud: {
        name: 'cloud',
        colors: {
            primary: 'blue',
            secondary: 'cyan',
            accent: 'white',
            bg: 'black',
            fg: 'white',
            border: 'blue',
            success: 'green',
            error: 'red',
            warning: 'yellow'
        },
        styles: {
            header: { bold: true, fg: 'blue' },
            label: { bold: true, fg: 'cyan' },
            text: { fg: 'white' }
        }
    },
    matrix: {
        name: 'matrix',
        colors: {
            primary: 'green',
            secondary: 'black',
            accent: 'white',
            bg: 'black',
            fg: 'green',
            border: 'green',
            success: 'green',
            error: 'red',
            warning: 'yellow'
        },
        styles: {
            header: { bold: true, fg: 'green' },
            label: { bold: false, fg: 'green' },
            text: { fg: 'green' }
        }
    },
    monokai: {
        name: 'monokai',
        colors: {
            primary: '#ff007f', // Pink/Magenta
            secondary: '#66d9ef', // Cyan
            accent: '#a6e22e', // Green
            bg: '#272822',
            fg: '#f8f8f2',
            border: '#75715e',
            success: '#a6e22e',
            error: '#f92672',
            warning: '#fd971f'
        },
        styles: {
            header: { bold: true, fg: '#f92672' },
            label: { bold: true, fg: '#66d9ef' },
            text: { fg: '#f8f8f2' }
        }
    },
    red: {
        name: 'red',
        colors: {
            primary: 'red', secondary: 'red', accent: 'red',
            bg: 'black', fg: 'red', border: 'red',
            success: 'red', error: 'red', warning: 'red'
        },
        styles: {
            header: { bold: true, fg: 'red' },
            label: { bold: true, fg: 'red' },
            text: { fg: 'red' }
        }
    },
    green: {
        name: 'green',
        colors: {
            primary: 'green', secondary: 'green', accent: 'green',
            bg: 'black', fg: 'green', border: 'green',
            success: 'green', error: 'green', warning: 'green'
        },
        styles: {
            header: { bold: true, fg: 'green' },
            label: { bold: true, fg: 'green' },
            text: { fg: 'green' }
        }
    },
    yellow: {
        name: 'yellow',
        colors: {
            primary: 'yellow', secondary: 'yellow', accent: 'yellow',
            bg: 'black', fg: 'yellow', border: 'yellow',
            success: 'yellow', error: 'yellow', warning: 'yellow'
        },
        styles: {
            header: { bold: true, fg: 'yellow' },
            label: { bold: true, fg: 'yellow' },
            text: { fg: 'yellow' }
        }
    },
    purple: {
        name: 'purple',
        colors: {
            primary: 'magenta', secondary: 'magenta', accent: 'magenta',
            bg: 'black', fg: 'magenta', border: 'magenta',
            success: 'magenta', error: 'magenta', warning: 'magenta'
        },
        styles: {
            header: { bold: true, fg: 'magenta' },
            label: { bold: true, fg: 'magenta' },
            text: { fg: 'magenta' }
        }
    }
};

class ThemeManager {
    constructor() {
        this.currentTheme = THEMES.cloud;
    }

    /**
     * Initialize theme manager (waits for persistence)
     */
    async init() {
        await configManager.waitForLoad();
        const saved = configManager.get('theme');
        if (saved && THEMES[saved]) {
            this.currentTheme = THEMES[saved];
        }
    }

    /**
     * Set the current theme by name
     * @param {string} name
     */
    setTheme(name) {
        if (THEMES[name]) {
            this.currentTheme = THEMES[name];
            configManager.set('theme', name);
            return true;
        }
        return false;
    }

    get() {
        return this.currentTheme;
    }

    getThemes() {
        return Object.keys(THEMES);
    }

    getColors() {
        return this.currentTheme.colors;
    }

    getStyle(element) {
        return this.currentTheme.styles[element] || {};
    }
}

// Global instance
const themeManager = new ThemeManager();

module.exports = { ThemeManager, themeManager, THEMES };
