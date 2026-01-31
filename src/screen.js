const blessed = require('blessed');

function createScreen() {
    const screen = blessed.screen({
        smartCSR: true,
        title: 'YTUI'
    });

    screen.key(['C-c', 'q'], () => process.exit(0));

    return screen;
}

module.exports = { createScreen };
