const { createScreen } = require('./screen');
const { createLayout } = require('./layout');
const { handleInput } = require('./input');

class YTUIApp {
    constructor() {
        this.screen = createScreen();
        this.layout = createLayout(this.screen);
        handleInput(this.screen, this); // input logic
    }

    start() {
        this.screen.render();
    }
}

const blessed = require('blessed');

module.exports = { YTUIApp, blessed };
