import User from "../models/user.js";
import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import Logger from "../utils/logger.js";
import { getUserDetails, extractVerificationCode, generateVerificationCode } from "../utils/twitterApi.js";
import rateLimiter from "../utils/rateLimiter.js";
import ChannelValidator from "../utils/channelValidator.js";
import activityLogger from "../utils/activityLogger.js";

export default {
  data: new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify your Twitter account by checking your bio'),

  async execute(interaction) {
    try {
      Logger.info(`[VERIFY] Command started by user ${interaction.user.username} (${interaction.user.id})`);
      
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
      
      // Defer reply since API call might take time
      Logger.info(`[VERIFY] Deferring reply for user ${interaction.user.username}`);
      await interaction.deferReply();
      Logger.info(`[VERIFY] Reply deferred successfully for user ${interaction.user.username}`);



      // Fetch user data from MongoDB
      Logger.info(`[VERIFY] Fetching user data from MongoDB for Discord ID: ${interaction.user.id}`);
      const user = await User.findOne({ discordId: interaction.user.id });
      Logger.info(`[VERIFY] User data fetched:`, user ? 'User found' : 'User not found');
      
      if (!user) {
        Logger.warn(`[VERIFY] User ${interaction.user.username} not found in database`);
        await interaction.editReply({ 
          content: "❌ You have not linked your Twitter account yet. Use `/link` first." 
        });
        return;
      }

      Logger.info(`[VERIFY] User found - Twitter handle: ${user.twitterHandle}, Verification: ${user.verification}, Verified: ${user.verified_twitter}`);

      if (!user.twitterHandle) {
        Logger.warn(`[VERIFY] User ${interaction.user.username} has no Twitter handle`);
        await interaction.editReply({ 
          content: "❌ No Twitter handle found. Please link your Twitter account first." 
        });
        return;
      }

      Logger.info(`[VERIFY] Starting Twitter API call for handle: ${user.twitterHandle}`);

      // Get Twitter user details from API
      const twitterData = await getUserDetails(user.twitterHandle);
      Logger.info(`[VERIFY] Twitter API response received:`, {
        hasData: !!twitterData,
        hasDescription: !!(twitterData && twitterData.description),
        descriptionLength: twitterData?.description?.length || 0
      });
      
      if (!twitterData || !twitterData.description) {
        Logger.error(`[VERIFY] Failed to get Twitter data for ${user.twitterHandle}:`, {
          hasData: !!twitterData,
          hasDescription: !!(twitterData && twitterData.description)
        });
        await interaction.editReply({ 
          content: "❌ Could not fetch your Twitter bio. Please make sure your account is public and try again." 
        });
        return;
      }

      Logger.info(`[VERIFY] Twitter bio content: "${twitterData.description}"`);

      // Extract verification code from bio
      const verificationCode = extractVerificationCode(twitterData.description);
      Logger.info(`[VERIFY] Extracted verification code: ${verificationCode || 'NOT FOUND'}`);

      // Create Twitter profile card embed
      const embed = new EmbedBuilder()
        .setColor(0x1DA1F2) // Twitter blue color
        .setTitle('🐦 Twitter Profile Verification')
        .setThumbnail(twitterData.profile_image_url || null)
        .addFields(
          { name: '👤 Name', value: twitterData.name || 'Unknown', inline: true },
          { name: '🐦 Handle', value: user.twitterHandle, inline: true },
          { name: '📝 Bio', value: twitterData.description || 'No bio available', inline: false },
          { name: '📍 Location', value: twitterData.location || 'Not specified', inline: true },
          { name: '🔗 Website', value: twitterData.url || 'Not specified', inline: true },
          { name: '📊 Followers', value: twitterData.public_metrics?.followers_count?.toString() || 'Unknown', inline: true },
          { name: '✅ Verification Status', value: user.verified_twitter ? '🟢 Verified' : '🔴 Not Verified', inline: true },
          { name: '🔑 Verification Code', value: verificationCode ? `\`${verificationCode}\`` : '❌ Not found in bio', inline: true }
        )
        .setFooter({ text: `Requested by ${interaction.user.tag}` })
        .setTimestamp();

      // Create verification button
      const verifyButton = new ButtonBuilder()
        .setCustomId(`verify_bio_${interaction.user.id}`)
        .setLabel('Verify Bio')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('✅')
        .setDisabled(!verificationCode); // Disable if no verification code found

      const row = new ActionRowBuilder()
        .addComponents(verifyButton);

      // Send the embed with button
      await interaction.editReply({
        embeds: [embed],
        components: [row]
      });

      Logger.info(`[VERIFY] Twitter profile card sent to user ${interaction.user.username}`);

    } catch (error) {
      Logger.error('[VERIFY] Error in verify command:', error);
      Logger.error('[VERIFY] Error stack:', error.stack);
      await interaction.editReply({ 
        content: "❌ An error occurred while fetching your Twitter profile. Please try again later." 
      });
    }
  }
};
  