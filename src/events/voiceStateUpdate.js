const Logger = require('../utils/logger');
const TempChannelManager = require('../utils/tempChannelManager');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    try {
      const client = newState.client;
      const tempChannelManager = client.tempChannelManager;

      // If tempChannelManager doesn't exist, skip
      if (!tempChannelManager) {
        return;
      }

      // User joined a voice channel
      if (!oldState.channel && newState.channel) {
        await handleUserJoined(newState, tempChannelManager);
      }
      
      // User left a voice channel
      else if (oldState.channel && !newState.channel) {
        await handleUserLeft(oldState, tempChannelManager);
      }
      
      // User moved between channels
      else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
        await handleUserMoved(oldState, newState, tempChannelManager);
      }

    } catch (error) {
      Logger.error('Error in voiceStateUpdate event:', error);
    }
  },
};

async function handleUserJoined(newState, tempChannelManager) {
  try {
    const channel = newState.channel;
    const member = newState.member;

    // Check if this is the designated create channel
    if (channel.id === newState.client.createChannelId || 
        channel.name.toLowerCase().includes('create') || 
        channel.name.toLowerCase().includes('➕')) {
      Logger.info(`${member.user.tag} joined create channel ${channel.name}`);
      
      // Create a new temporary channel for this user
      await tempChannelManager.createTempChannel(member, channel);
    }
  } catch (error) {
    Logger.error('Error handling user joined:', error);
  }
}

async function handleUserLeft(oldState, tempChannelManager) {
  try {
    const channel = oldState.channel;
    
    // Check if this is a temporary channel that should be deleted
    if (tempChannelManager.isTempChannel(channel.id)) {
      Logger.info(`User left temp channel ${channel.name}, checking if empty...`);
      
      // Check if the channel is now empty and should be deleted
      await tempChannelManager.checkAndDeleteEmptyChannel(channel);
    }
  } catch (error) {
    Logger.error('Error handling user left:', error);
  }
}

async function handleUserMoved(oldState, newState, tempChannelManager) {
  try {
    const oldChannel = oldState.channel;
    const newChannel = newState.channel;
    const member = newState.member;

    // Check if user left a temporary channel
    if (tempChannelManager.isTempChannel(oldChannel.id)) {
      Logger.info(`User moved from temp channel ${oldChannel.name}`);
      await tempChannelManager.checkAndDeleteEmptyChannel(oldChannel);
    }

    // Check if user joined the designated create channel
    if (newChannel.id === newState.client.createChannelId || 
        newChannel.name.toLowerCase().includes('create') || 
        newChannel.name.toLowerCase().includes('➕')) {
      Logger.info(`${member.user.tag} moved to create channel ${newChannel.name}`);
      
      // Create a new temporary channel for this user
      await tempChannelManager.createTempChannel(member, newChannel);
    }
  } catch (error) {
    Logger.error('Error handling user moved:', error);
  }
} 