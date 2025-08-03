const { SlashCommandBuilder } = require('discord.js');
const Logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check the bot\'s latency'),
  
  async execute(interaction) {
    try {
      const sent = await interaction.reply({ 
        content: '🏓 Pinging...', 
        fetchReply: true 
      });
      
      const latency = sent.createdTimestamp - interaction.createdTimestamp;
      const apiLatency = Math.round(interaction.client.ws.ping);
      
      const embed = Logger.createInfoEmbed(
        '🏓 Pong!',
        `**Bot Latency:** ${latency}ms\n**API Latency:** ${apiLatency}ms`
      );
      
      await interaction.editReply({ content: null, embeds: [embed] });
      
      Logger.info(`Ping command executed by ${interaction.user.tag}`);
    } catch (error) {
      Logger.error('Error executing ping command:', error);
      const errorEmbed = Logger.createErrorEmbed(
        'Command Error',
        'An error occurred while executing the ping command.'
      );
      await interaction.reply({ embeds: [errorEmbed], flags: 64 });
    }
  },
}; 