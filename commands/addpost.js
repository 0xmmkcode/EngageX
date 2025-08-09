import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import Logger from "../utils/logger.js";
import { getTweetDetails } from "../utils/twitterApi.js";
import ChannelValidator from "../utils/channelValidator.js";

export default {
  data: new SlashCommandBuilder()
    .setName('addpost')
    .setDescription('Add a Twitter post for community engagement (Admin only)')
    .addStringOption(option =>
      option.setName('link')
        .setDescription('The Twitter post URL')
        .setRequired(true)),

  async execute(interaction) {
    try {
      Logger.info(`[ADDPOST] Command started by user ${interaction.user.username} (${interaction.user.id})`);
      
      // Check if user has admin permissions
      if (!interaction.member.permissions.has('ADMINISTRATOR')) {
        await interaction.reply({
          content: "❌ **Access Denied!** This command is only available to administrators.",
          ephemeral: true
        });
        return;
      }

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
      
      // Defer reply since we'll be posting an embed
      await interaction.deferReply();
      
      const tweetUrl = interaction.options.getString('link');
      
      // Validate Twitter URL
      if (!tweetUrl.includes('twitter.com') && !tweetUrl.includes('x.com')) {
        await interaction.editReply({
          content: "❌ **Invalid URL!** Please provide a valid Twitter/X post URL."
        });
        return;
      }

      // Extract tweet ID from URL
      const tweetIdMatch = tweetUrl.match(/status\/(\d+)/);
      if (!tweetIdMatch) {
        await interaction.editReply({
          content: "❌ **Invalid URL!** Please provide a valid Twitter/X post URL with a status ID."
        });
        return;
      }

      const tweetId = tweetIdMatch[1];
      
      Logger.info(`[ADDPOST] Tweet ID extracted: ${tweetId} from URL: ${tweetUrl} by admin ${interaction.user.username}`);

      // Fetch tweet details from API
      Logger.info(`[ADDPOST] Fetching tweet details for ID: ${tweetId}`);
      const tweetData = await getTweetDetails(tweetId);
      
      if (!tweetData) {
        await interaction.editReply({
          content: "❌ **Error!** Could not fetch tweet details. Please check the URL and try again."
        });
        return;
      }

      Logger.info(`[ADDPOST] Tweet data received:`, {
        tweetId: tweetData.tweet_id,
        text: tweetData.text ? tweetData.text.substring(0, 50) + '...' : 'No text',
        user: tweetData.user?.name || 'Unknown',
        mediaCount: tweetData.media_url?.length || 0
      });

      // Create success message
      await interaction.editReply({
        content: "✅ **Post added successfully!** The community engagement embed has been posted below."
      });

      // Format creation date
      const creationDate = new Date(tweetData.creation_date).toLocaleString();
      
      // Create comprehensive embed for the Twitter post
      const embed = new EmbedBuilder()
        .setColor(0x1DA1F2) // Twitter blue color
        .setTitle('🐦 Community Engagement Post')
        .setDescription(`**${tweetData.text}**`)
        .setThumbnail(tweetData.user?.profile_pic_url || null)
        .addFields(
          { name: '👤 Author', value: `**${tweetData.user?.name || 'Unknown'}** (@${tweetData.user?.username || 'unknown'})`, inline: true },
          { name: '📅 Posted', value: creationDate, inline: true },
          { name: '📊 Stats', value: `❤️ ${tweetData.favorite_count || 0} | 🔄 ${tweetData.retweet_count || 0} | 💬 ${tweetData.reply_count || 0} | 👁️ ${tweetData.views?.toLocaleString() || 0}`, inline: false },
          { name: '👥 Author Stats', value: `**${tweetData.user?.follower_count?.toLocaleString() || 0}** followers | **${tweetData.user?.following_count?.toLocaleString() || 0}** following`, inline: true },
          { name: '📍 Location', value: tweetData.user?.location || 'Not specified', inline: true },
          { name: '🔗 Post Link', value: `[View on Twitter](${tweetUrl})`, inline: true },
          { name: '📝 Instructions', value: 'Click the "Engage with Post" button below to verify your engagement with this Twitter post.', inline: false },
          { name: '⏰ Time Limit', value: 'You have 30 minutes to complete verification after clicking the button.', inline: false },
          { name: '🎯 Engagement', value: 'Like, retweet, or comment on the post, then click the button to verify.', inline: false }
        )
        .setFooter({ text: `Posted by Admin ${interaction.user.tag} • Tweet ID: ${tweetId}` })
        .setTimestamp();

      // Add media if available
      if (tweetData.media_url && tweetData.media_url.length > 0) {
        embed.setImage(tweetData.media_url[0]);
      }

      // Create engage button
      const engageButton = new ButtonBuilder()
        .setCustomId(`engage_post_${tweetId}`)
        .setLabel('Engage with Post')
        .setStyle(ButtonStyle.Success)
        .setEmoji('🎯');

      const row = new ActionRowBuilder()
        .addComponents(engageButton);

      // Post the embed with button in the specified channel
      const targetChannel = interaction.client.channels.cache.get('1402992235603034133');
      if (!targetChannel) {
        await interaction.editReply({
          content: "❌ **Error!** Could not find the target channel. Please check the channel ID."
        });
        return;
      }

      await targetChannel.send({
        embeds: [embed],
        components: [row]
      });

      Logger.info(`[ADDPOST] Successfully posted community engagement embed for tweet ${tweetId} by admin ${interaction.user.username}`);

    } catch (error) {
      Logger.error(`[ADDPOST] Error in addpost command:`, error);
      await interaction.editReply({
        content: "❌ **Error!** An unexpected error occurred while adding the post."
      });
    }
  }
}; 