const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Logger = require('../../utils/logger');
const config = require('../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Display information about the server'),
  
  async execute(interaction) {
    try {
      const guild = interaction.guild;
      
      // Fetch guild to ensure we have the latest data
      await guild.fetch();
      
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle(`📊 ${guild.name} Server Information`)
        .setThumbnail(guild.iconURL({ dynamic: true }))
        .addFields(
          {
            name: '👑 Owner',
            value: `<@${guild.ownerId}>`,
            inline: true
          },
          {
            name: '📅 Created',
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
            inline: true
          },
          {
            name: '🆔 Server ID',
            value: guild.id,
            inline: true
          },
          {
            name: '👥 Members',
            value: `${guild.memberCount} members`,
            inline: true
          },
          {
            name: '🤖 Bots',
            value: `${guild.members.cache.filter(member => member.user.bot).size} bots`,
            inline: true
          },
          {
            name: '💬 Channels',
            value: `${guild.channels.cache.size} channels`,
            inline: true
          },
          {
            name: '🎭 Roles',
            value: `${guild.roles.cache.size} roles`,
            inline: true
          },
          {
            name: '😀 Emojis',
            value: `${guild.emojis.cache.size} emojis`,
            inline: true
          },
          {
            name: '🔒 Verification Level',
            value: this.getVerificationLevel(guild.verificationLevel),
            inline: true
          },
          {
            name: '📈 Boost Level',
            value: `Level ${guild.premiumTier}`,
            inline: true
          },
          {
            name: '🚀 Boost Count',
            value: `${guild.premiumSubscriptionCount || 0} boosts`,
            inline: true
          },
          {
            name: '📝 Description',
            value: guild.description || 'No description set',
            inline: false
          }
        )
        .setTimestamp();
      
      // Add features if any
      if (guild.features.length > 0) {
        const features = guild.features.map(feature => 
          feature.toLowerCase().replace(/_/g, ' ')
        ).join(', ');
        embed.addFields({
          name: '✨ Features',
          value: features,
          inline: false
        });
      }
      
      await interaction.reply({ embeds: [embed] });
      
      Logger.info(`Serverinfo command executed by ${interaction.user.tag} in ${guild.name}`);
    } catch (error) {
      Logger.error('Error executing serverinfo command:', error);
      const errorEmbed = Logger.createErrorEmbed(
        'Command Error',
        'An error occurred while fetching server information.'
      );
      await interaction.reply({ embeds: [errorEmbed], flags: 64 });
    }
  },
  
  getVerificationLevel(level) {
    const levels = {
      0: 'None',
      1: 'Low',
      2: 'Medium',
      3: 'High',
      4: 'Very High'
    };
    return levels[level] || 'Unknown';
  }
}; 