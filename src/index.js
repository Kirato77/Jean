const { Client, GatewayIntentBits } = require('discord.js');
const config = require('./config/config');
const Logger = require('./utils/logger');
const CommandHandler = require('./handlers/commandHandler');
const EventHandler = require('./handlers/eventHandler');
const TempChannelManager = require('./utils/tempChannelManager');

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
  ],
});

// Initialize handlers
const commandHandler = new CommandHandler(client);
const eventHandler = new EventHandler(client);

// Initialize temp channel manager
client.tempChannelManager = new TempChannelManager();

// Load commands and events
async function initializeBot() {
  try {
    Logger.info('Starting bot initialization...');
    
    // Load events first
    await eventHandler.loadEvents();
    
    // Load commands
    await commandHandler.loadCommands();
    
    // Login to Discord
    await client.login(config.token);
    
    // Register commands after login
    await commandHandler.registerCommands();
    
    Logger.info('Bot initialization completed successfully!');
  } catch (error) {
    Logger.error('Error during bot initialization:', error);
    process.exit(1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  Logger.info('Received SIGINT, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  Logger.info('Received SIGTERM, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  Logger.error('Unhandled promise rejection:', error);
});

// Start the bot
initializeBot(); 