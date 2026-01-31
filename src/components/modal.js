const blessed = require('blessed');
const { themeManager } = require('../theme');

class Modal extends blessed.Box {
    constructor(options = {}) {
        const theme = themeManager.get();
        const colors = themeManager.getColors();

        super({
            top: 'center',
            left: 'center',
            width: '50%',
            height: 'shrink',
            border: 'line',
            content: options.content || '',
            tags: true,
            label: options.title || ' Alert ',
            style: {
                fg: colors.fg,
                bg: colors.bg,
                border: { fg: colors.warning },
                label: { fg: colors.warning, bold: true }
            },
            hidden: true,
            ...options
        });

        this.screen = options.screen;
    }

    show(text, title) {
        if (text) this.setContent(text);
        if (title) this.setLabel(` ${title} `);
        this.show();
        this.setFront();
        this.screen.render();
    }

    hide() {
        this.hide();
        this.screen.render();
    }
}

module.exports = { Modal };
