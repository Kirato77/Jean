const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const Logger = require('../../utils/logger');
const config = require('../../config/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-temp-channels')
    .setDescription('Set up the temporary voice channel system')
    .addChannelOption(option =>
      option.setName('create-channel')
        .setDescription('The voice channel that creates temporary channels when joined')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  
  async execute(interaction) {
    try {
      const createChannel = interaction.options.getChannel('create-channel');
      
      // Check if it's a voice channel
      if (createChannel.type !== 2) { // 2 = GuildVoice
        const errorEmbed = Logger.createErrorEmbed(
          'Invalid Channel Type',
          'Please select a voice channel for the create channel.'
        );
        return await interaction.reply({ embeds: [errorEmbed], flags: 64 });
      }

      // Store the create channel ID in the client for easy access
      interaction.client.createChannelId = createChannel.id;
      
      const embed = new EmbedBuilder()
        .setColor(config.colors.success)
        .setTitle('✅ Temporary Channels Setup Complete')
        .setDescription(`**Create Channel:** ${createChannel.name}`)
        .addFields(
          {
            name: '🎯 How it works',
            value: 'When users join this channel, a new temporary voice channel will be created for them.',
            inline: false
          },
          {
            name: '🗑️ Auto-deletion',
            value: 'Temporary channels are automatically deleted when all members leave.',
            inline: false
          },
          {
            name: '⚙️ Permissions',
            value: 'Channel creators get full permissions to manage their temporary channel.',
            inline: false
          }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
      
      Logger.info(`Temp channels setup by ${interaction.user.tag} - Create channel: ${createChannel.name}`);
    } catch (error) {
      Logger.error('Error executing setup-temp-channels command:', error);
      const errorEmbed = Logger.createErrorEmbed(
        'Command Error',
        'An error occurred while setting up temporary channels.'
      );
      await interaction.reply({ embeds: [errorEmbed], flags: 64 });
    }
  },
}; 