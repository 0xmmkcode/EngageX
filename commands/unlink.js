import { SlashCommandBuilder, InteractionType } from 'discord.js';
import User from "../models/user.js";
import Logger from '../utils/logger.js';
import ChannelValidator from "../utils/channelValidator.js";
import activityLogger from "../utils/activityLogger.js";

export default {
  data: new SlashCommandBuilder()
    .setName('unlink')
    .setDescription('Unlink your twitter from your account'),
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

    const user = await User.findOne({ discordId: interaction.user.id });

    if (!user || !user.twitterHandle) {
        Logger.info(`${interaction.user.id} couldn't unlink their twitter handle`);

        await interaction.reply({
            content: "❌ You have not linked your Twitter account yet. Please use the `/link` command to link your Twitter.",
            ephemeral: true
        });
        return; // Stop further execution if needed
    }

    // Store the previous Twitter handle for logging
    const previousTwitterHandle = user.twitterHandle;

    await User.findOneAndUpdate(
        { discordId: interaction.user.id },
        { twitterHandle: "" }
      );

    // Log the Twitter unlinking activity
    await activityLogger.logTwitterUnlinking(
        interaction.user.id,
        interaction.user.username,
        interaction.member?.displayName || interaction.user.displayName,
        {
            previousTwitterHandle,
            guildId: interaction.guildId,
            channelId: interaction.channelId
        }
    );
      
    Logger.info(`${interaction.user.id} has unlinked their twitter handle`);

    await interaction.reply({
        content: "🚫 Your Twitter account has been unlinked.",
        ephemeral: true
    });
    
  }
};
