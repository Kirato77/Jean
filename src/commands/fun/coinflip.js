const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Logger = require('../../utils/logger');
const config = require('../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('coinflip')
    .setDescription('Flip a coin'),
  
  async execute(interaction) {
    try {
      const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
      const emoji = result === 'Heads' ? '🪙' : '🪙';
      
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle(`${emoji} Coin Flip`)
        .setDescription(`The coin landed on: **${result}**!`)
        .setTimestamp();
      
      await interaction.reply({ embeds: [embed] });
      
      Logger.info(`Coinflip command executed by ${interaction.user.tag} - Result: ${result}`);
    } catch (error) {
      Logger.error('Error executing coinflip command:', error);
      const errorEmbed = Logger.createErrorEmbed(
        'Command Error',
        'An error occurred while flipping the coin.'
      );
      await interaction.reply({ embeds: [errorEmbed], flags: 64 });
    }
  },
}; 