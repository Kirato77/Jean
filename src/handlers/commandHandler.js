const { Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const Logger = require('../utils/logger');

class CommandHandler {
  constructor(client) {
    this.client = client;
    this.commands = new Collection();
  }

  async loadCommands() {
    try {
      const commandsPath = path.join(__dirname, '../commands');
      const commandFolders = fs.readdirSync(commandsPath);

      for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);
        const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
          const filePath = path.join(folderPath, file);
          const command = require(filePath);

          if ('data' in command && 'execute' in command) {
            this.commands.set(command.data.name, command);
            Logger.info(`Loaded command: ${command.data.name}`);
          } else {
            Logger.warn(`Command at ${filePath} is missing required properties`);
          }
        }
      }

      // Attach commands to client for easy access
      this.client.commands = this.commands;
      Logger.info(`Loaded ${this.commands.size} commands`);
    } catch (error) {
      Logger.error('Error loading commands:', error);
    }
  }

  async registerCommands() {
    try {
      const commands = Array.from(this.commands.values()).map(command => command.data);
      
      if (this.client.application) {
        await this.client.application.commands.set(commands);
        Logger.info('Registered slash commands globally');
      }
    } catch (error) {
      Logger.error('Error registering commands:', error);
    }
  }
}

module.exports = CommandHandler; 