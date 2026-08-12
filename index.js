require('dotenv').config(); // <-- Thêm dòng này vào đầu
const { 
    Client, 
    GatewayIntentBits, 
    SlashCommandBuilder, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle, 
    ActionRowBuilder 
} = require('discord.js');
const { Octokit } = require('@octokit/rest');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const simpleGit = require('simple-git');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Bộ nhớ tạm lưu Token hệ thống của từng User (Hoặc lưu vào DB như QuickDB/MongoDB)
const userTokens = new Map();

client.on('ready', async () => {
    console.log(`[ONLINE] Main Bot sẵn sàng: ${client.user.tag}`);

    const commands = [
        new SlashCommandBuilder()
            .setName('stk')
            .setDescription('Lưu GitHub Personal Access Token và Railway API Token'),

        new SlashCommandBuilder()
            .setName('new')
            .setDescription('Tự động tạo Repo GitHub và Deploy Bot mới lên Railway')
    ];

    try {
        await client.application.commands.set(commands);
        console.log('[SUCCESS] Đã đồng bộ lệnh Slash /stk và /new');
    } catch (error) {
        console.error('[ERROR] Lỗi đăng ký lệnh:', error);
    }
});

client.on('interactionCreate', async (interaction) => {

    // =========================================================================
    // 1. MỞ MODAL KHI GÕ LỆNH
    // =========================================================================
    if (interaction.isChatInputCommand()) {
        
        // --- Lệnh /stk ---
        if (interaction.commandName === 'stk') {
            const modal = new ModalBuilder()
                .setCustomId('modal_stk')
                .setTitle('Cấu Hình Hệ Thống Token');

            const gitTokenInput = new TextInputBuilder()
                .setCustomId('git_token')
                .setLabel('🔑 GitHub Personal Access Token (PAT)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('VD: ghp_xxxxxxxxxxxxxxxxxxxx')
                .setRequired(true);

            const railwayTokenInput = new TextInputBuilder()
                .setCustomId('railway_token')
                .setLabel('🚂 Railway API Token')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('VD: rlw_xxxxxxxxxxxxxxxxxxxx')
                .setRequired(true);

            modal.addComponents(
                new ActionRowBuilder().addComponents(gitTokenInput),
                new ActionRowBuilder().addComponents(railwayTokenInput)
            );

            await interaction.showModal(modal);
        }

        // --- Lệnh /new ---
        if (interaction.commandName === 'new') {
            // Kiểm tra xem đã thiết lập /stk chưa
            if (!userTokens.has(interaction.user.id)) {
                return await interaction.reply({
                    content: '❌ **Bạn chưa cấu hình Token!** Vui lòng gõ `/stk` để điền GitHub Token và Railway Token trước.',
                    ephemeral: true
                });
            }

            const modal = new ModalBuilder()
                .setCustomId('modal_new')
                .setTitle('Tạo Bot Mới');

            const botNameInput = new TextInputBuilder()
                .setCustomId('bot_name')
                .setLabel('📛 Tên bot (Tên Repository)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('VD: epic-moderation-bot')
                .setRequired(true);

            const botFeaturesInput = new TextInputBuilder()
                .setCustomId('bot_features')
                .setLabel('🎯 Code JS chạy Bot mới')
                .setStyle(TextInputStyle.Paragraph)
                .setPlaceholder('const { Client } = require("discord.js"); ...')
                .setRequired(true);

            const botTokenInput = new TextInputBuilder()
                .setCustomId('bot_token')
                .setLabel('🔑 Discord Bot Token (Token Bot Mới