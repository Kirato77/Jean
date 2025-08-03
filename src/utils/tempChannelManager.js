const { 
  ChannelType, 
  PermissionFlagsBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle 
} = require('discord.js');
const Logger = require('./logger');

class TempChannelManager {
  constructor() {
    this.tempChannels = new Map(); // channelId -> { creatorId, originalChannelId, createdAt }
  }

  // Create a temporary voice channel
  async createTempChannel(member, originalChannel) {
    try {
      const channelName = `🔊 ${member.user.username}'s Channel`;
      
      const newChannel = await originalChannel.guild.channels.create({
        name: channelName,
        type: ChannelType.GuildVoice,
        parent: originalChannel.parent,
        position: originalChannel.position + 1,
        permissionOverwrites: [
          {
            id: member.id,
            allow: [
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.ManageMessages,
              PermissionFlagsBits.MoveMembers,
              PermissionFlagsBits.MuteMembers,
              PermissionFlagsBits.DeafenMembers,
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.Connect,
              PermissionFlagsBits.Speak,
              PermissionFlagsBits.UseVAD,
              PermissionFlagsBits.Stream,
              PermissionFlagsBits.UseEmbeddedActivities,
              PermissionFlagsBits.KickMembers,
              PermissionFlagsBits.ManageRoles
            ]
          },
          {
            id: originalChannel.guild.roles.everyone.id,
            deny: [
              PermissionFlagsBits.Connect
            ],
            allow: [
              PermissionFlagsBits.ViewChannel
            ]
          }
        ]
      });

      // Store channel info
      this.tempChannels.set(newChannel.id, {
        creatorId: member.id,
        originalChannelId: originalChannel.id,
        createdAt: Date.now()
      });

      // Move the user to the new channel
      await member.voice.setChannel(newChannel);

      // Send controls to the channel creator
      await this.sendChannelControls(newChannel, member);

      Logger.info(`Created temp channel ${newChannel.name} for ${member.user.tag}`);
      return newChannel;
    } catch (error) {
      Logger.error('Error creating temporary channel:', error);
      throw error;
    }
  }

  // Send interactive controls to the channel creator
  async sendChannelControls(channel, creator) {
    try {
      const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('🎛️ Channel Controls')
        .setDescription(`Welcome to your new channel, **${creator.user.username}**!`)
        .addFields(
          {
            name: '📝 Edit Channel',
            value: 'Rename your channel or change user limits',
            inline: true
          },
          {
            name: '👥 Manage Permissions',
            value: 'Invite specific members or roles to your channel',
            inline: true
          },
          {
            name: '🔒 Lock/Unlock',
            value: 'Quickly lock or unlock your channel',
            inline: true
          }
        )
        .setFooter({ text: 'Click the buttons below to manage your channel' })
        .setTimestamp();

      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId(`edit_channel_${channel.id}`)
            .setLabel('Edit Channel')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('📝'),
          new ButtonBuilder()
            .setCustomId(`permissions_${channel.id}`)
            .setLabel('Permissions')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('👥'),
          new ButtonBuilder()
            .setCustomId(`lock_${channel.id}`)
            .setLabel('Lock/Unlock')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('🔒'),

        );

      // Send controls directly to the voice channel's associated text chat
      try {
        Logger.info(`Sending controls to voice channel: ${channel.name}`);
        await channel.send({ 
          content: `${creator}, here are your channel controls:`, 
          embeds: [embed], 
          components: [row] 
        });
      } catch (error) {
        Logger.error('Error sending to voice channel, trying general:', error);
        // Fallback to general channel if voice channel doesn't have text chat
        const generalChannel = channel.guild.channels.cache.find(
          ch => ch.type === 0 && ch.name === 'general'
        );
        
        if (generalChannel) {
          await generalChannel.send({ 
            content: `${creator}, here are your channel controls:`, 
            embeds: [embed], 
            components: [row] 
          });
        } else {
          Logger.error('No suitable text channel found to send controls');
        }
      }

    } catch (error) {
      Logger.error('Error sending channel controls:', error);
    }
  }

  // Check if a channel is temporary
  isTempChannel(channelId) {
    return this.tempChannels.has(channelId);
  }

  // Get temp channel info
  getTempChannelInfo(channelId) {
    return this.tempChannels.get(channelId);
  }

  // Remove a temporary channel
  async removeTempChannel(channel) {
    try {
      if (this.tempChannels.has(channel.id)) {
        this.tempChannels.delete(channel.id);
        await channel.delete();
        Logger.info(`Deleted temp channel ${channel.name}`);
      }
    } catch (error) {
      Logger.error('Error removing temporary channel:', error);
    }
  }

  // Check if channel should be deleted (empty temp channel)
  async checkAndDeleteEmptyChannel(channel) {
    if (this.isTempChannel(channel.id) && channel.members.size === 0) {
      await this.removeTempChannel(channel);
    }
  }

  // Get all temp channels for a user
  getTempChannelsByUser(userId) {
    const userChannels = [];
    for (const [channelId, info] of this.tempChannels.entries()) {
      if (info.creatorId === userId) {
        userChannels.push({ channelId, ...info });
      }
    }
    return userChannels;
  }

  // Clean up old temp channels (optional - for maintenance)
  async cleanupOldChannels(maxAge = 24 * 60 * 60 * 1000) { // 24 hours default
    const now = Date.now();
    for (const [channelId, info] of this.tempChannels.entries()) {
      if (now - info.createdAt > maxAge) {
        const channel = await this.getChannelById(channelId);
        if (channel) {
          await this.removeTempChannel(channel);
        }
      }
    }
  }

  // Helper to get channel by ID
  async getChannelById(channelId) {
    try {
      // This would need to be called with a guild context
      // For now, we'll handle this in the event handler
      return null;
    } catch (error) {
      return null;
    }
  }
}

module.exports = TempChannelManager; 