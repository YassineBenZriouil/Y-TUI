const blessed = require('blessed');
const { themeManager } = require('../theme');

class List extends blessed.List {
    constructor(options = {}) {
        const colors = themeManager.getColors();

        super({
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            border: 'line',
            keys: true,
            mouse: true,
            vi: true,
            tags: true,
            style: {
                fg: colors.fg,
                bg: colors.bg,
                border: { fg: colors.border },
                selected: {
                    bg: colors.primary,
                    fg: colors.bg,
                    bold: true
                },
                item: {
                    hover: {
                        bg: colors.secondary,
                        fg: colors.bg
                    }
                }
            },
            scrollbar: {
                ch: ' ',
                style: { bg: colors.accent }
            },
            ...options
        });
    }

    setItems(items) {
        super.setItems(items);
        this.screen.render();
    }
}

module.exports = { List };
