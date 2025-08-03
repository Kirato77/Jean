const Logger = require('../utils/logger');
const { 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  ActionRowBuilder, 
  StringSelectMenuBuilder, 
  UserSelectMenuBuilder, 
  RoleSelectMenuBuilder, 
  PermissionFlagsBits 
} = require('discord.js');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    try {
      // Handle slash commands
      if (interaction.isChatInputCommand()) {
        const command = interaction.client.commands.get(interaction.commandName);

        if (!command) {
          Logger.warn(`Command ${interaction.commandName} not found`);
          return;
        }

        try {
          await command.execute(interaction);
        } catch (error) {
          Logger.error(`Error executing command ${interaction.commandName}:`, error);
          
          const errorMessage = {
            content: 'There was an error while executing this command!',
            flags: 64
          };

          if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorMessage);
          } else {
            await interaction.reply(errorMessage);
          }
        }
      }

      // Handle button interactions
      else if (interaction.isButton()) {
        await handleButtonInteraction(interaction);
      }

      // Handle modal submissions
      else if (interaction.isModalSubmit()) {
        await handleModalSubmission(interaction);
      }

      // Handle select menu interactions
      else if (interaction.isStringSelectMenu()) {
        await handleSelectMenuInteraction(interaction);
      }
      
      // Handle user select menu interactions
      else if (interaction.isUserSelectMenu()) {
        await handleUserSelectMenuInteraction(interaction);
      }
      
      // Handle role select menu interactions
      else if (interaction.isRoleSelectMenu()) {
        await handleRoleSelectMenuInteraction(interaction);
      }

    } catch (error) {
      Logger.error('Error in interactionCreate event:', error);
    }
  },
};

async function handleButtonInteraction(interaction) {
  try {
    const customId = interaction.customId;
    
    if (customId.startsWith('edit_channel_')) {
      await showEditChannelModal(interaction);
    } else if (customId.startsWith('permissions_')) {
      await showPermissionsMenu(interaction);
    } else if (customId.startsWith('lock_')) {
      await toggleChannelLock(interaction);
    }
  } catch (error) {
    Logger.error('Error handling button interaction:', error);
    await interaction.reply({ content: 'An error occurred while processing your request.', flags: 64 });
  }
}

async function showEditChannelModal(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[2];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  // Check if user is the channel creator or has manage permissions
  const tempChannelManager = interaction.client.tempChannelManager;
  const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
  
  if (!channelInfo || (channelInfo.creatorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))) {
    return await interaction.reply({ content: 'You can only edit channels you created.', ephemeral: true });
  }

  const modal = new ModalBuilder()
    .setCustomId(`edit_modal_${channelId}`)
    .setTitle('Edit Voice Channel');

  const nameInput = new TextInputBuilder()
    .setCustomId('channel_name')
    .setLabel('Channel Name')
    .setStyle(TextInputStyle.Short)
    .setValue(channel.name.replace('🔊 ', ''))
    .setRequired(true)
    .setMaxLength(100);

  const userLimitInput = new TextInputBuilder()
    .setCustomId('user_limit')
    .setLabel('User Limit (0 for unlimited)')
    .setStyle(TextInputStyle.Short)
    .setValue(channel.userLimit?.toString() || '0')
    .setRequired(false)
    .setMaxLength(3);

  const firstActionRow = new ActionRowBuilder().addComponents(nameInput);
  const secondActionRow = new ActionRowBuilder().addComponents(userLimitInput);

  modal.addComponents(firstActionRow, secondActionRow);

  await interaction.showModal(modal);
}

async function showPermissionsMenu(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
  }

  const channelId = interaction.customId.split('_')[1];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', ephemeral: true });
  }

  // Check permissions
  const tempChannelManager = interaction.client.tempChannelManager;
  const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
  
  if (!channelInfo || (channelInfo.creatorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))) {
    return await interaction.reply({ content: 'You can only manage permissions for channels you created.', ephemeral: true });
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(`permissions_menu_${channelId}`)
    .setPlaceholder('Select permission to modify')
    .addOptions([
      {
        label: 'Invite Specific Members',
        description: 'Allow only invited members to join',
        value: 'invite_members',
        emoji: '📨'
      },
      {
        label: 'Allow Specific Roles',
        description: 'Give access to specific roles only',
        value: 'restrict_roles',
        emoji: '🎭'
      },
      {
        label: 'Reset Permissions',
        description: 'Reset to default permissions',
        value: 'reset',
        emoji: '🔄'
      }
    ]);

  const row = new ActionRowBuilder().addComponents(select);

  await interaction.reply({ content: 'Select a permission option:', components: [row], ephemeral: true });
}

async function toggleChannelLock(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
  }

  const channelId = interaction.customId.split('_')[1];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', ephemeral: true });
  }

  // Check permissions
  const tempChannelManager = interaction.client.tempChannelManager;
  const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
  
  if (!channelInfo || (channelInfo.creatorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))) {
    return await interaction.reply({ content: 'You can only lock/unlock channels you created.', ephemeral: true });
  }

  try {
    const isLocked = channel.permissionOverwrites.cache.has(interaction.guild.roles.everyone.id) &&
                     channel.permissionOverwrites.cache.get(interaction.guild.roles.everyone.id).deny.has(PermissionFlagsBits.Connect);

    if (isLocked) {
      // Unlock the channel
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone.id, {
        Connect: true,
        ViewChannel: true
      });
      await interaction.reply({ content: '🔓 Channel unlocked! Anyone can now join.', ephemeral: true });
    } else {
      // Lock the channel
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone.id, {
        Connect: false,
        ViewChannel: true
      });
      await interaction.reply({ content: '🔒 Channel locked! Only you and invited users can join.', ephemeral: true });
    }
  } catch (error) {
    Logger.error('Error toggling channel lock:', error);
    await interaction.reply({ content: 'An error occurred while locking/unlocking the channel.', ephemeral: true });
  }
}

async function handleModalSubmission(interaction) {
  try {
    const customId = interaction.customId;
    
            if (customId.startsWith('edit_modal_')) {
      await handleEditChannelModal(interaction);
    }
  } catch (error) {
    Logger.error('Error handling modal submission:', error);
    await interaction.reply({ content: 'An error occurred while processing your request.', ephemeral: true });
  }
}

async function handleEditChannelModal(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
  }

  const channelId = interaction.customId.split('_')[2];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', ephemeral: true });
  }

  const newName = interaction.fields.getTextInputValue('channel_name');
  const userLimit = parseInt(interaction.fields.getTextInputValue('user_limit')) || 0;

  try {
    await channel.setName(`🔊 ${newName}`);
    if (userLimit > 0) {
      await channel.setUserLimit(userLimit);
    } else {
      await channel.setUserLimit(0);
    }
    
    await interaction.reply({ content: `✅ Channel updated! Name: **${newName}**, User Limit: **${userLimit === 0 ? 'Unlimited' : userLimit}**`, ephemeral: true });
  } catch (error) {
    Logger.error('Error updating channel:', error);
    await interaction.reply({ content: 'An error occurred while updating the channel.', ephemeral: true });
  }
}

async function handleSelectMenuInteraction(interaction) {
  try {
    const customId = interaction.customId;
    
    if (customId.startsWith('permissions_menu_')) {
      await handlePermissionsMenu(interaction);
    } else if (customId.startsWith('invite_user_select_')) {
      await handleInviteUserSelection(interaction);
    }
  } catch (error) {
    Logger.error('Error handling select menu interaction:', error);
    await interaction.reply({ content: 'An error occurred while processing your request.', flags: 64 });
  }
}

async function handleUserSelectMenuInteraction(interaction) {
  try {
    const customId = interaction.customId;
    
    if (customId.startsWith('invite_user_select_')) {
      await handleInviteUserSelection(interaction);
    }
  } catch (error) {
    Logger.error('Error handling user select menu interaction:', error);
    await interaction.reply({ content: 'An error occurred while processing your request.', flags: 64 });
  }
}

async function handleRoleSelectMenuInteraction(interaction) {
  try {
    const customId = interaction.customId;
    
    if (customId.startsWith('invite_role_select_')) {
      await handleInviteRoleSelection(interaction);
    }
  } catch (error) {
    Logger.error('Error handling role select menu interaction:', error);
    await interaction.reply({ content: 'An error occurred while processing your request.', flags: 64 });
  }
}

async function showInviteMemberModal(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[2];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  // Check if user is the channel creator or has manage permissions
  const tempChannelManager = interaction.client.tempChannelManager;
  const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
  
  if (!channelInfo || (channelInfo.creatorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))) {
    return await interaction.reply({ content: 'You can only invite members to channels you created.', flags: 64 });
  }

  // Fetch all guild members first to ensure we have the latest data
  await interaction.guild.members.fetch();
  
  // Get all guild members who are not in the channel and not bots
  Logger.info(`Total guild members: ${interaction.guild.members.cache.size}`);
  Logger.info(`Channel members: ${channel.members.size}`);
  Logger.info(`Current user ID: ${interaction.user.id}`);
  
  const availableMembers = interaction.guild.members.cache.filter(member => 
    !member.user.bot && 
    !channel.members.has(member.id) && 
    member.id !== interaction.user.id
  );

  Logger.info(`Available members to invite: ${availableMembers.size}`);
  
  if (availableMembers.size === 0) {
    return await interaction.reply({ 
      content: `No members available to invite. (Total: ${interaction.guild.members.cache.size}, Channel: ${channel.members.size}, Bots: ${interaction.guild.members.cache.filter(m => m.user.bot).size})`, 
      flags: 64 
    });
  }

  const userSelect = new UserSelectMenuBuilder()
    .setCustomId(`invite_user_select_${channelId}`)
    .setPlaceholder('Select members to invite')
    .setMinValues(1)
    .setMaxValues(Math.min(availableMembers.size, 25)); // Discord limit is 25

  const row = new ActionRowBuilder().addComponents(userSelect);

  await interaction.reply({ 
    content: 'Select one or more members to invite to your voice channel:', 
    components: [row], 
    flags: 64 
  });
}

async function handleInviteUserSelection(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[3]; // invite_user_select_CHANNELID
  const channel = interaction.guild.channels.cache.get(channelId);
  const selectedUserIds = interaction.values; // Array of user IDs
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  try {
    const invitedMembers = [];
    const failedMembers = [];
    const alreadyInChannel = [];

    // Process each selected user
    for (const userId of selectedUserIds) {
      // Get the user object from the client
      const targetUser = interaction.client.users.cache.get(userId);
      
      if (!targetUser) {
        failedMembers.push(`Unknown User (${userId})`);
        continue;
      }

      // Get the member object for the guild
      const targetMember = interaction.guild.members.cache.get(userId);
      
      if (!targetMember) {
        failedMembers.push(targetUser.username);
        continue;
      }

      // Check if member is already in the channel
      if (channel.members.has(targetMember.id)) {
        alreadyInChannel.push(targetUser.username);
        continue;
      }

      try {
        // Give the member permission to connect to the channel
        await channel.permissionOverwrites.edit(targetMember.id, {
          Connect: true,
          ViewChannel: true,
          Speak: true,
          UseVAD: true,
          Stream: true,
          UseEmbeddedActivities: true
        });
        
        invitedMembers.push(targetUser.username);
        Logger.info(`${interaction.user.tag} invited ${targetUser.tag} to ${channel.name}`);
      } catch (error) {
        Logger.error(`Error inviting ${targetUser.tag}:`, error);
        failedMembers.push(targetUser.username);
      }
    }

    // Create response message
    let responseMessage = '';
    
    if (invitedMembers.length > 0) {
      responseMessage += `✅ **${invitedMembers.length} member(s) invited:** ${invitedMembers.join(', ')}\n`;
    }
    
    if (alreadyInChannel.length > 0) {
      responseMessage += `⚠️ **${alreadyInChannel.length} already in channel:** ${alreadyInChannel.join(', ')}\n`;
    }
    
    if (failedMembers.length > 0) {
      responseMessage += `❌ **${failedMembers.length} failed to invite:** ${failedMembers.join(', ')}`;
    }

    if (responseMessage === '') {
      responseMessage = 'No members were processed.';
    }

    await interaction.update({ 
      content: responseMessage, 
      components: [] 
    });

  } catch (error) {
    Logger.error('Error inviting members:', error);
    await interaction.update({ content: 'An error occurred while inviting members.', components: [] });
  }
}

async function showInviteRoleModal(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[2];
  const channel = interaction.guild.channels.cache.get(channelId);
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  // Check if user is the channel creator or has manage permissions
  const tempChannelManager = interaction.client.tempChannelManager;
  const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
  
  if (!channelInfo || (channelInfo.creatorId !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))) {
    return await interaction.reply({ content: 'You can only invite roles to channels you created.', flags: 64 });
  }

  // Get all guild roles (excluding @everyone and managed roles)
  const availableRoles = interaction.guild.roles.cache.filter(role => 
    role.id !== interaction.guild.id && // Exclude @everyone
    !role.managed && // Exclude managed roles (bot roles)
    role.id !== interaction.guild.roles.everyone.id // Double check @everyone
  );

  Logger.info(`Available roles to invite: ${availableRoles.size}`);
  
  if (availableRoles.size === 0) {
    return await interaction.reply({ 
      content: 'No roles available to invite. Make sure you have roles in your server.', 
      flags: 64 
    });
  }

  // Create role select menu
  const roleSelect = new RoleSelectMenuBuilder()
    .setCustomId(`invite_role_select_${channelId}`)
    .setPlaceholder('Select roles to allow access')
    .setMinValues(1)
    .setMaxValues(Math.min(availableRoles.size, 25)); // Discord limit is 25

  const row = new ActionRowBuilder().addComponents(roleSelect);

  await interaction.reply({ 
    content: 'Select one or more roles to allow access to your voice channel:', 
    components: [row], 
    flags: 64 
  });
}

async function handleInviteRoleSelection(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[3]; // invite_role_select_CHANNELID
  const channel = interaction.guild.channels.cache.get(channelId);
  const selectedRoleIds = interaction.values; // Array of role IDs
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  try {
    const invitedRoles = [];
    const failedRoles = [];
    const alreadyInChannel = [];

    // Process each selected role
    for (const roleId of selectedRoleIds) {
      // Get the role object from the guild
      const targetRole = interaction.guild.roles.cache.get(roleId);
      
      if (!targetRole) {
        failedRoles.push(`Unknown Role (${roleId})`);
        continue;
      }

      // Check if role already has permissions
      const existingOverwrite = channel.permissionOverwrites.cache.get(roleId);
      if (existingOverwrite && existingOverwrite.allow.has(PermissionFlagsBits.Connect)) {
        alreadyInChannel.push(targetRole.name);
        continue;
      }

      try {
        // Give the role permission to connect to the channel
        await channel.permissionOverwrites.edit(targetRole.id, {
          Connect: true,
          ViewChannel: true,
          Speak: true,
          UseVAD: true,
          Stream: true,
          UseEmbeddedActivities: true
        });
        
        invitedRoles.push(targetRole.name);
        Logger.info(`${interaction.user.tag} invited role ${targetRole.name} to ${channel.name}`);
      } catch (error) {
        Logger.error(`Error inviting role ${targetRole.name}:`, error);
        failedRoles.push(targetRole.name);
      }
    }

    // Create response message
    let responseMessage = '';
    
    if (invitedRoles.length > 0) {
      responseMessage += `✅ **${invitedRoles.length} role(s) invited:** ${invitedRoles.join(', ')}\n`;
    }
    
    if (alreadyInChannel.length > 0) {
      responseMessage += `⚠️ **${alreadyInChannel.length} already have access:** ${alreadyInChannel.join(', ')}\n`;
    }
    
    if (failedRoles.length > 0) {
      responseMessage += `❌ **${failedRoles.length} failed to invite:** ${failedRoles.join(', ')}`;
    }

    if (responseMessage === '') {
      responseMessage = 'No roles were processed.';
    }

    await interaction.update({ 
      content: responseMessage, 
      components: [] 
    });

  } catch (error) {
    Logger.error('Error inviting roles:', error);
    await interaction.update({ content: 'An error occurred while inviting roles.', components: [] });
  }
}

async function handlePermissionsMenu(interaction) {
  // Check if interaction is from a guild (not DM)
  if (!interaction.guild) {
    return await interaction.reply({ content: 'This command can only be used in a server.', flags: 64 });
  }

  const channelId = interaction.customId.split('_')[2];
  const channel = interaction.guild.channels.cache.get(channelId);
  const selectedValue = interaction.values[0];
  
  if (!channel) {
    return await interaction.reply({ content: 'Channel not found.', flags: 64 });
  }

  try {
    switch (selectedValue) {
      case 'invite_members':
        await showInviteMemberModal(interaction);
        break;
        
      case 'restrict_roles':
        await showInviteRoleModal(interaction);
        break;
        
      case 'reset':
        // Remove all permission overwrites except the channel creator's
        const tempChannelManager = interaction.client.tempChannelManager;
        const channelInfo = tempChannelManager.getTempChannelInfo(channelId);
        const creatorId = channelInfo ? channelInfo.creatorId : interaction.user.id;
        
        // Get all current permission overwrites
        const currentOverwrites = channel.permissionOverwrites.cache;
        
        // Remove all overwrites except the creator's
        for (const [id, overwrite] of currentOverwrites) {
          if (id !== creatorId && id !== interaction.guild.roles.everyone.id) {
            await channel.permissionOverwrites.delete(id);
          }
        }
        
        // Reset @everyone to default (no overwrites)
        await channel.permissionOverwrites.delete(interaction.guild.roles.everyone.id);
        
        // Ensure creator still has full permissions
        await channel.permissionOverwrites.edit(creatorId, {
          ManageChannels: true,
          ManageMessages: true,
          MoveMembers: true,
          MuteMembers: true,
          DeafenMembers: true,
          ViewChannel: true,
          Connect: true,
          Speak: true,
          UseVAD: true,
          Stream: true,
          UseEmbeddedActivities: true,
          KickMembers: true,
          ManageRoles: true
        });
        
        await interaction.update({ 
          content: '🔄 **Permissions reset!** All invited members and roles removed. Channel is now private (only you can join).', 
          components: [] 
        });
        break;
    }
  } catch (error) {
    Logger.error('Error updating permissions:', error);
    await interaction.update({ content: 'An error occurred while updating permissions.', components: [] });
  }
}