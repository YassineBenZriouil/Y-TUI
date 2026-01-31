const commands = {
    new: (args) => console.log('New command:', args),
    quit: () => process.exit(0)
};

function runCommand(input) {
    const [cmd, ...args] = input.split(' ');
    if (commands[cmd]) commands[cmd](args);
}

module.exports = { runCommand, commands };
