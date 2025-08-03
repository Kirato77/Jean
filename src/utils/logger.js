const { EmbedBuilder } = require('discord.js');

class Logger {
  static info(message, data = null) {
    const timestamp = new Date().toISOString();
    console.log(`[INFO] [${timestamp}] ${message}`);
    if (data) console.log(data);
  }

  static warn(message, data = null) {
    const timestamp = new Date().toISOString();
    console.warn(`[WARN] [${timestamp}] ${message}`);
    if (data) console.warn(data);
  }

  static error(message, error = null) {
    const timestamp = new Date().toISOString();
    console.error(`[ERROR] [${timestamp}] ${message}`);
    if (error) console.error(error);
  }

  static debug(message, data = null) {
    if (process.env.NODE_ENV === 'development') {
      const timestamp = new Date().toISOString();
      console.log(`[DEBUG] [${timestamp}] ${message}`);
      if (data) console.log(data);
    }
  }

  // Create error embed for Discord
  static createErrorEmbed(title, description) {
    return new EmbedBuilder()
      .setColor('#ED4245')
      .setTitle(`❌ ${title}`)
      .setDescription(description)
      .setTimestamp();
  }

  // Create success embed for Discord
  static createSuccessEmbed(title, description) {
    return new EmbedBuilder()
      .setColor('#57F287')
      .setTitle(`✅ ${title}`)
      .setDescription(description)
      .setTimestamp();
  }

  // Create info embed for Discord
  static createInfoEmbed(title, description) {
    return new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle(`ℹ️ ${title}`)
      .setDescription(description)
      .setTimestamp();
  }
}

module.exports = Logger; 