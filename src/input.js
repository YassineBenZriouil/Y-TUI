const { runCommand } = require('./commands');

function handleInput(screen, app) {
    const { commandInput } = app.layout;

    screen.key([':'], () => {
        commandInput.setValue(':');
        commandInput.focus();
        screen.render();
    });

    commandInput.key('enter', () => {
        const input = commandInput.getValue();
        const cmd = input.startsWith(':') ? input.slice(1) : input;

        // Execute command
        if (cmd.length > 0) {
            runCommand(cmd);
        }

        // Reset input
        commandInput.clearValue();
        screen.focusPush(app.layout.main); // Focus main content or fallback
        screen.render();
    });

    commandInput.key('escape', () => {
        commandInput.clearValue();
        screen.focusPush(app.layout.main);
        screen.render();
    });
}

module.exports = { handleInput };
