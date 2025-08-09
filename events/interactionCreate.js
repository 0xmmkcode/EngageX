import User from "../models/user.js"
import Logger from "../utils/logger.js";
import { generateVerificationCode } from "../utils/verfication.js"
import rateLimiter from "../utils/rateLimiter.js";
import { getUserDetails, extractVerificationCode, checkUserEngagement } from "../utils/twitterApi.js";
import activityLogger from "../utils/activityLogger.js";

export default async (interaction, client) => {
    Logger.info(`[INTERACTION] New interaction received: ${interaction.type}`);
    Logger.info(`[INTERACTION] User: ${interaction.user?.username || 'unknown'} (${interaction.user?.id || 'unknown'})`);
    Logger.info(`[INTERACTION] Channel: ${interaction.channel?.name || 'unknown'} (${interaction.channel?.id || 'unknown'})`);
    
    // Check if bot is enabled before processing any interactions
    Logger.info(`[INTERACTION] Global botEnabled: ${global.botEnabled}`);
    if (global.botEnabled === false) {
      Logger.info('[INTERACTION] Bot is disabled, rejecting interaction');
      await interaction.reply({ 
        content: '🤖 **Bot is currently stopped.** Please contact an administrator to restart the bot.', 
        ephemeral: true 
      });
      return;
    }

    if (interaction.isCommand()){
      Logger.info(`[INTERACTION] Processing command: ${interaction.commandName}`);
      const command = client.commands.get(interaction.commandName);
      if (!command) {
        Logger.warn(`[INTERACTION] Command not found: ${interaction.commandName}`);
        return;
      }
      
      const startTime = Date.now();
      let commandSuccess = false;
      let commandError = null;
      
      try {
        Logger.info(`[INTERACTION] Executing command: ${interaction.commandName}`);
        await command.execute(interaction);
        commandSuccess = true;
        Logger.info(`[INTERACTION] Command executed successfully: ${interaction.commandName}`);
      } catch (err) {
        commandSuccess = false;
        commandError = err;
        Logger.error(`[INTERACTION] Error executing command ${interaction.commandName}:`, err);
        await interaction.reply({ content: '❌ There was an error', ephemeral: true });
      }

      // Log the command execution activity
      const responseTime = Date.now() - startTime;
      await activityLogger.logCommandExecution(
        interaction.commandName,
        interaction.user.id,
        interaction.user.username,
        interaction.member?.displayName || interaction.user.displayName,
        {
          success: commandSuccess,
          responseTime,
          guildId: interaction.guildId,
          channelId: interaction.channelId,
          error: commandError ? {
            name: commandError.name,
            message: commandError.message
          } : null,
          parameters: interaction.options ? Object.fromEntries(
            interaction.options.data.map(opt => [opt.name, opt.value])
          ) : {}
        }
      );
    } 
    

    // Inside interactionCreate.js
    if (interaction.isModalSubmit() && interaction.customId === 'linkTwitter') {
      const handle = interaction.fields.getTextInputValue('twitterHandle').trim();

      if (!/^@?[a-zA-Z0-9_]{1,15}$/.test(handle)) {
        return interaction.reply({ content: '❌ Invalid Twitter handle.', ephemeral: true });
      }

      const twitterHandle = handle.startsWith('@') ? handle : '@' + handle;

      // Check if user already exists (to determine if this is a relink)
      const existingUser = await User.findOne({ discordId: interaction.user.id });
      const isRelink = !!(existingUser && existingUser.twitterHandle);

      // verification code
      let verification_code = generateVerificationCode(10);

      await User.findOneAndUpdate(
        { discordId: interaction.user.id },
        {
          discordId: interaction.user.id,
          discordUsername: interaction.user.tag,
          twitterHandle,
          verification: verification_code
        },
        { upsert: true }
      );

      // Log the Twitter linking activity
      await activityLogger.logTwitterLinking(
        interaction.user.id,
        interaction.user.username,
        interaction.member?.displayName || interaction.user.displayName,
        {
          twitterHandle,
          verificationCode: verification_code,
          isRelink,
          guildId: interaction.guildId,
          channelId: interaction.channelId
        }
      );

      Logger.info(`${interaction.user.id} has linked their twitter handle ${twitterHandle}`);
      await interaction.reply({ content: `✅ Linked Twitter handle: ${twitterHandle}\n\nNow add "${verification_code}" to your Twitter bio then type: /verify`, ephemeral: true });
    }

    // Handle engage post button clicks
    if (interaction.isButton() && interaction.customId.startsWith('engage_post_')) {
      const tweetId = interaction.customId.replace('engage_post_', '');
      
      Logger.info(`[BUTTON] Engage post button clicked for tweet ${tweetId} by user ${interaction.user.username}`);
      
      // Check if user has linked Twitter account
      const user = await User.findOne({ discordId: interaction.user.id });
      if (!user || !user.twitterHandle) {
        await interaction.reply({
          content: "❌ **Not Linked!** You need to link your Twitter account first using `/link`.",
          ephemeral: true
        });
        return;
      }

      // Check if user has verified their Twitter account
      if (!user.verified_twitter || user.verified_twitter === "false") {
        await interaction.reply({
          content: "❌ **Not Verified!** You need to verify your Twitter account first using `/verify`.",
          ephemeral: true
        });
        return;
      }

      // Check rate limiting
      const rateLimitInfo = await rateLimiter.isRateLimited(interaction.user.id, 'verify', tweetId);
      if (rateLimitInfo.limited) {
        const retryAfter = rateLimitInfo.retryAfter ? Math.ceil(rateLimitInfo.retryAfter / 60) : 60;
        const resetTime = rateLimitInfo.resetTime ? new Date(rateLimitInfo.resetTime * 1000).toLocaleString() : 'Unknown';
        
        await interaction.reply({
          content: `⏰ **Rate Limited!** You've reached the maximum attempts for this action.\n\n**Try again in:** ${retryAfter} minutes\n**Reset time:** ${resetTime}`,
          ephemeral: true
        });
        return;
      }

      // Record the attempt
      await rateLimiter.recordAttempt(interaction.user.id, 'verify', tweetId);

              // Check if user has already engaged with this tweet
        const hasEngaged = await rateLimiter.hasVerifiedTweet(interaction.user.id, tweetId);
        if (hasEngaged) {
          await interaction.reply({
            content: "❌ **Already Engaged!** You have already engaged with this post. Each post can only be engaged with once per user.",
            ephemeral: true
          });
          return;
        }

        // Check real engagement with the tweet
        Logger.info(`[BUTTON] Checking real engagement for user ${user.twitterHandle} on tweet ${tweetId}`);
        const engagement = await checkUserEngagement(user.twitterHandle, tweetId);
        
        if (!engagement.engaged) {
          await interaction.reply({
            content: `❌ **No Engagement Detected!**\n\nPlease make sure you have:\n• ❤️ **Liked** the tweet\n• 🔄 **Retweeted** the tweet\n• 💬 **Commented** on the tweet\n\nThen try again.`,
            ephemeral: true
          });
          return;
        }

        // Mark tweet as engaged
        await rateLimiter.markTweetVerified(interaction.user.id, tweetId);

        // Update user points
        await User.findOneAndUpdate(
          { discordId: interaction.user.id },
          { $inc: { points: 15 } }, // Add 15 points for engagement
          { new: true }
        );

        // Create engagement summary
        const engagementTypes = [];
        if (engagement.details.liked) engagementTypes.push('❤️ Liked');
        if (engagement.details.retweeted) engagementTypes.push('🔄 Retweeted');
        if (engagement.details.commented) engagementTypes.push('💬 Commented');

        // Log the post verification activity
        await activityLogger.logPostVerification(
          interaction.user.id,
          interaction.user.username,
          interaction.member?.displayName || interaction.user.displayName,
          {
            url: `https://twitter.com/i/status/${tweetId}`,
            id: tweetId,
            interactionType: engagementTypes.join(', '),
            pointsEarned: 15,
            totalPoints: user.points + 15,
            guildId: interaction.guildId,
            channelId: interaction.channelId
          }
        );

        await interaction.reply({
          content: `✅ **Post Engagement Verified!**\n\n🎉 You've earned **15 points** for engaging with this post!\n📊 **Total Points:** ${user.points + 15}\n\n✅ **Engagement Detected:** ${engagementTypes.join(', ')}`,
          ephemeral: true
        });

      Logger.info(`[BUTTON] Tweet ${tweetId} engagement verified successfully by user ${interaction.user.username}`);
    }

    // Handle verify bio button clicks
    if (interaction.isButton() && interaction.customId.startsWith('verify_bio_')) {
      const userId = interaction.customId.replace('verify_bio_', '');
      
      // Check if the button was clicked by the same user who requested verification
      if (userId !== interaction.user.id) {
        await interaction.reply({
          content: "❌ **Access Denied!** Only the user who requested verification can click this button.",
          ephemeral: true
        });
        return;
      }
      
      Logger.info(`[BUTTON] Verify bio button clicked by user ${interaction.user.username}`);
      
      try {
        // Check rate limiting for verify button
        const rateLimitInfo = await rateLimiter.isRateLimited(interaction.user.id, 'verify', 'bio');
        if (rateLimitInfo.limited) {
          const retryAfter = rateLimitInfo.retryAfter ? Math.ceil(rateLimitInfo.retryAfter / 60) : 60;
          const resetTime = rateLimitInfo.resetTime ? new Date(rateLimitInfo.resetTime * 1000).toLocaleString() : 'Unknown';
          
          await interaction.reply({
            content: `⏰ **Rate Limited!** You've reached the maximum attempts for verification.\n\n**Try again in:** ${retryAfter} minutes\n**Reset time:** ${resetTime}`,
            ephemeral: true
          });
          return;
        }

        // Record the attempt
        await rateLimiter.recordAttempt(interaction.user.id, 'verify', 'bio');

        // Fetch user data from MongoDB
        const user = await User.findOne({ discordId: interaction.user.id });
        if (!user || !user.twitterHandle) {
          await interaction.reply({
            content: "❌ **Not Linked!** You need to link your Twitter account first using `/link`.",
            ephemeral: true
          });
          return;
        }

        // Check if user is already verified
        if (user.verified_twitter) {
          await interaction.reply({
            content: "✅ **Already Verified!** Your Twitter account is already verified.",
            ephemeral: true
          });
          return;
        }

        // Get fresh Twitter data
        const twitterData = await getUserDetails(user.twitterHandle);
        if (!twitterData || !twitterData.description) {
          await interaction.reply({
            content: "❌ **Error!** Could not fetch your Twitter bio. Please make sure your account is public and try again.",
            ephemeral: true
          });
          return;
        }

        // Extract verification code from bio
        const verificationCode = extractVerificationCode(twitterData.description);
        if (!verificationCode) {
          // Generate a new verification code
          const newCode = generateVerificationCode();
          await User.findOneAndUpdate(
            { discordId: interaction.user.id },
            { verification: newCode },
            { new: true }
          );
          
          await interaction.reply({
            content: `❌ **No verification code found!**\n\n**Please add this code to your Twitter bio:**\n\`${newCode}\`\n\nThen click the "Verify Bio" button again.`,
            ephemeral: true
          });
          return;
        }

        // Check if verification code matches
        if (verificationCode === user.verification) {
          // Mark user as verified
          await User.findOneAndUpdate(
            { discordId: interaction.user.id },
            { verified_twitter: true },
            { new: true }
          );

          // Log the verification activity
          await activityLogger.logUserVerification(
            interaction.user.id,
            interaction.user.username,
            interaction.member?.displayName || interaction.user.displayName,
            {
              method: 'twitter_bio',
              twitterHandle: user.twitterHandle,
              verificationCode: user.verification,
              guildId: interaction.guildId,
              channelId: interaction.channelId
            }
          );

          await interaction.reply({
            content: "✅ **Verification successful!** Your Twitter account has been verified. Use `/status` to view your profile status.",
            ephemeral: true
          });
          
          Logger.info(`[BUTTON] Twitter bio verified successfully by user ${interaction.user.username}`);
        } else {
          await interaction.reply({
            content: `❌ **Verification failed!** The code in your bio (\`${verificationCode}\`) doesn't match your assigned code (\`${user.verification}\`).\n\nPlease make sure you have the correct code in your Twitter bio and try again.`,
            ephemeral: true
          });
          
          Logger.warn(`[BUTTON] Verification failed for user ${interaction.user.username} - Code mismatch`);
        }

      } catch (error) {
        Logger.error('[BUTTON] Error in verify bio button:', error);
        await interaction.reply({
          content: "❌ **Error!** An unexpected error occurred during verification. Please try again later.",
          ephemeral: true
        });
      }
    }
    
  };
  