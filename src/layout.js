const blessed = require('blessed');
const { themeManager } = require('./theme');

function createLayout(screen, config = {}) {
    const colors = themeManager.getColors();
    const style = themeManager.get();

    const sidebar = blessed.box({
        top: 0,
        left: 0,
        width: '25%',
        height: '100%-3',
        border: 'line',
        label: ' Sidebar ',
        style: {
            border: { fg: colors.border },
            label: style.styles.header
        },
        tags: true,
        ...config.sidebar
    });

    const main = blessed.box({
        top: 0,
        left: '25%',
        width: '75%',
        height: '100%-3',
        border: 'line',
        label: ' Main ',
        keys: true,
        mouse: true,
        style: {
            border: { fg: colors.secondary },
            label: style.styles.label,
            focus: {
                border: {
                    fg: colors.primary
                }
            }
        },
        tags: true,
        ...config.main
    });

    const commandInput = blessed.textbox({
        bottom: 0,
        left: 0,
        width: '100%',
        height: 3,
        border: 'line',
        label: ' Command ',
        inputOnFocus: true,
        style: {
            border: { fg: colors.border },
            label: style.styles.label,
            bg: colors.bg,
            fg: colors.fg
        },
        ...config.commandInput
    });

    screen.append(sidebar);
    screen.append(main);
    screen.append(commandInput);

    return { sidebar, main, commandInput };
}

module.exports = { createLayout };
