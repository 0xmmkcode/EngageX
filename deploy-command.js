import { REST, Routes } from 'discord.js';
import fs from 'fs';
import path from 'path';
import config from './config.js';

const commands = [];
const commandsPath = './commands';

const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = await import(`./commands/${file}`);
  commands.push(command.default.data.toJSON());
}

const rest = new REST({ version: '10' }).setToken(config.token);

try {
  console.log('🔄 Refreshing slash commands...');
  await rest.put(
    Routes.applicationGuildCommands(config.clientId,config.guildId),
    { body: commands }
  );
  console.log('✅ Slash commands registered!');
} catch (err) {
  console.error('❌ Error registering commands:', err);
}
