const blessed = require('blessed');

function createLayout(screen) {
    const sidebar = blessed.box({
        top: 0,
        left: 0,
        width: '25%',
        height: '100%',
        border: 'line',
        label: 'Sidebar'
    });

    const main = blessed.box({
        top: 0,
        left: '25%',
        width: '75%',
        height: '100%',
        border: 'line',
        label: 'Main'
    });

    screen.append(sidebar);
    screen.append(main);

    return { sidebar, main };
}

module.exports = { createLayout };
