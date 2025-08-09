import { SlashCommandBuilder } from 'discord.js';
import ChannelValidator from "../utils/channelValidator.js";

export default {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Replies with pong'),
  async execute(interaction) {
    // Check if bot should respond in this channel
    const shouldRespond = await ChannelValidator.shouldRespondInChannel(interaction.channelId, interaction.guildId);
    if (!shouldRespond) {
      const responseChannelId = await ChannelValidator.getResponseChannelId();
      await interaction.reply({
        content: `❌ **Wrong Channel!** This command can only be used in <#${responseChannelId}>.`,
        ephemeral: true
      });
      return;
    }

    await interaction.reply('🏓 Pong!');
  }
};
