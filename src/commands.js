class CommandRegistry {
    constructor() {
        this.commands = new Map();
    }

    /**
     * Register a new command
     * @param {Object} cmd - Command object
     * @param {string} cmd.name - Command keyword (e.g. 'new')
     * @param {string} cmd.usage - Usage string
     * @param {string} cmd.description - Short description
     * @param {Function} cmd.action - Function(args, context)
     */
    register(cmd) {
        this.commands.set(cmd.name, cmd);
    }

    /**
     * Execute a command string
     * @param {string} input - Full command string (e.g. ":new title body")
     * @param {Object} context - App context (screen, layout, etc)
     */
    execute(input, context) {
        // Strip leading ':' if present
        const cleanInput = input.startsWith(':') ? input.slice(1) : input;
        const [name, ...args] = cleanInput.trim().split(/\s+/);

        const cmd = this.commands.get(name);
        if (cmd) {
            // Pass the original input string for complex parsing needs
            return cmd.action(args, context, input);
        } else {
            return { error: `Unknown command: ${name}` };
        }
    }

    /**
     * Generate help text
     */
    getHelp() {
        const list = Array.from(this.commands.values()).map(c => {
            return {
                name: `:${c.name}`,
                usage: c.usage,
                desc: c.description
            };
        });
        return list;
    }
}

// Global instance
const registry = new CommandRegistry();

// Default commands
registry.register({
    name: 'help',
    usage: ':help',
    description: 'Show available commands',
    action: (args, { print }) => {
        const help = registry.getHelp();
        // This relies on the new Theme-aware printer or UI to format it
        // We return raw data or formatted string? 
        // Let's return the data for flexible rendering, or let the action side effect print.
        // For CLI compatibility, let's print.
        // But context might be minimal.
        return { type: 'help', data: help };
    }
});

module.exports = { CommandRegistry, registry };
