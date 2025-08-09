// commands/status.js
import User from "../models/user.js";
import ChannelValidator from "../utils/channelValidator.js";
import activityLogger from "../utils/activityLogger.js";

import {
    SlashCommandBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder
  } from 'discord.js';
  
  export default {
    data: new SlashCommandBuilder()
      .setName('status')
      .setDescription('Get status of your points and linked twitter'),
  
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

      // Fetch user data from MongoDB
      const user = await User.findOne({ discordId: interaction.user.id });
      if (!user) {
        await interaction.reply({ content: "❌ You have not linked your Twitter account yet.", ephemeral: true });
        return;
      }

      // Log the status check activity
      await activityLogger.logStatusCheck(
        interaction.user.id,
        interaction.user.username,
        interaction.member?.displayName || interaction.user.displayName,
        {
          status: user.verified_twitter ? 'verified' : 'unverified',
          points: user.points,
          engagements: user.engagements || 0,
          twitterHandle: user.twitterHandle,
          guildId: interaction.guildId,
          channelId: interaction.channelId
        }
      );

      await interaction.reply({
        content: `👤 **User:** ${interaction.user.tag}\n🏅 **Points:** ${user.points}\n🐦 **Twitter:** ${user.twitterHandle} \n☑ **Verified:** ${user.verified_twitter}`,
        ephemeral: true
      });
    }
  };
  