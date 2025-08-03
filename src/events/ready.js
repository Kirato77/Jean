const Logger = require('../utils/logger');
const config = require('../config/config');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    try {
      Logger.info(`✅ ${client.user.tag} is online!`);
      Logger.info(`Bot is serving ${client.guilds.cache.size} guilds`);
      Logger.info(`Bot is serving ${client.users.cache.size} users`);
      
      // Set bot status
      client.user.setPresence({
        activities: [{ name: config.activity }],
        status: config.status,
      });
      
      Logger.info(`Bot status set to: ${config.status} - ${config.activity}`);
    } catch (error) {
      Logger.error('Error in ready event:', error);
    }
  },
}; 