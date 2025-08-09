// commands/link.js
import {
    SlashCommandBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder
  } from 'discord.js';
  
  import User from '../models/user.js';
  import ChannelValidator from "../utils/channelValidator.js";

  export default {
    data: new SlashCommandBuilder()
      .setName('link')
      .setDescription('Link your Twitter handle'),
  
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

      // check if user already exist
      const user = await User.findOne({ discordId: interaction.user.id });
      const hasLinkedTwitter = !!(user && user.twitterHandle);
      console.log(hasLinkedTwitter)
      if(hasLinkedTwitter && user.verified_twitter == "false"){
        await interaction.reply({ content: `Your already have a twitter ${user.twitterHandle} linked please verify it by putting ${user.verification} in your bio then use /verify`, ephemeral: true });
      } else {
        
        const modal = new ModalBuilder()
        .setCustomId('linkTwitter')
        .setTitle('Link Twitter');
  
        const input = new TextInputBuilder()
            .setCustomId('twitterHandle')
            .setLabel('Enter your Twitter handle (e.g. @yourname)')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);
    
        modal.addComponents(new ActionRowBuilder().addComponents(input));
    
        await interaction.showModal(modal);               
      }

      
    }
  };
  