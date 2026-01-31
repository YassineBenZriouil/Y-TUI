const { createScreen } = require('./screen');
const { handleInput } = require('./input');

class YTUIApp {
    constructor() {
        this.screen = createScreen();
        handleInput(this.screen, this); // input logic
    }

    start() {
        this.screen.render();
    }
}

const blessed = require('blessed');

module.exports = { YTUIApp, blessed };
