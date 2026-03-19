const { Client, GatewayIntentBits, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionsBitField, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

// ✅ يجب أن يكون جزء Express هنا، خارج إعدادات الـ Client
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('البوت شغال!');
});

app.listen(port, () => {
    console.log(`✨ خادم الحفاظ على البوت شغال على port ${port}`);
});

// ✅ الآن إعدادات الـ Client سليمة
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
    ] // ✅ إغلاق مصفوفة الـ intents بشكل صحيح
});

// استخدام المتغيرات البيئية
const TOKEN = process.env.TOKEN;
const TICKET_IMAGE_URL = process.env.TICKET_IMAGE_URL || 'https://cdn.discordapp.com/attachments/1471109682310680656/1483952351424417933/hYuNpYM.png?ex=69bc75d3&is=69bb2453&hm=13295f5b89a31a269c1b38e44284f880fe4545a39598ea6eb27c5a582efe4651&';
const TICKET_OPEN_IMAGE = process.env.TICKET_OPEN_IMAGE || 'https://cdn.discordapp.com/attachments/1471109682310680656/1483965016049979442/ABGpQ6K.png?ex=69bc819e&is=69bb301e&hm=b7f9f3c610787f9e7aebcd3aa2a4da455e570eabf1b696a67d67942c72c608fa&';

// صورة افتتاح التذكرة
const TICKET_OPEN_IMAGE = process.env.TICKET_OPEN_IMAGE || 'https://cdn.discordapp.com/attachments/1471109682310680656/1483965016049979442/ABGpQ6K.png?ex=69bc819e&is=69bb301e&hm=b7f9f3c610787f9e7aebcd3aa2a4da455e570eabf1b696a67d67942c72c608fa&';

// تخزين مؤقت لرسائل التذاكر
const ticketMessages = new Map();

// إضافة خادم للحفاظ على البوت شغال (لـ Render)
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('البوت شغال!');
});

app.listen(port, () => {
    console.log(`✨ خادم الحفاظ على البوت شغال على port ${port}`);
});

client.once('ready', () => {
    console.log(`✅ ${client.user.tag} is online!`);
    client.user.setActivity('Ticket System', { type: 'WATCHING' });
});

client.on('messageCreate', async (message) => {
    if (message.content === '!setup-ticket') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return message.reply('❌ ما عندك صلاحية!');
        }

        // إرسال الصورة فقط
        await message.channel.send({ content: TICKET_IMAGE_URL });

        // رسالة مع القائمة المنسدلة
        const ticketMessage = `**الرجاء اختيار نوع التذكرة المناسب من القائمة بالأسفل:**`;

        // قائمة الاختيار المنسدلة مع الإيموجيات المخصصة
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('ticket_type_select')
            .setPlaceholder('اختر نوع التذكرة...')
            .addOptions([
                {
                    label: 'كود',
                    description: 'خدمات بلاك اوبس 7 ومودرن 3',
                    value: 'code',
                    emoji: '<:Call_of_Duty:1483960798307946619>'
                },
                {
                    label: 'اوفرواتش',
                    description: 'خدمات اوفرواتش',
                    value: 'overwatch',
                    emoji: '<:Overwatch:1483960845158453352>'
                },
                {
                    label: 'استفسار',
                    description: 'للاستفسارات العامة',
                    value: 'inquiry',
                    emoji: '<:inquiry:1483962660683907223>'
                }
            ]);

        const row = new ActionRowBuilder().addComponents(selectMenu);

        // إرسال الرسالة مع القائمة
        await message.channel.send({ content: ticketMessage, components: [row] });
        await message.delete();
    }
});

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton() && !interaction.isStringSelectMenu() && !interaction.isModalSubmit()) return;

    // معالجة اختيار نوع التذكرة
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_type_select') {
        const selectedType = interaction.values[0];
        
        // إذا كان الاختيار كود أو اوفرواتش، نفتح نافذة لإدخال رقم الطلب
        if (selectedType === 'code' || selectedType === 'overwatch') {
            // إنشاء نافذة الإدخال (Modal)
            const modal = new ModalBuilder()
                .setCustomId(`order_modal_${selectedType}`)
                .setTitle('رقم الطلب');

            // حقل إدخال رقم الطلب
            const orderIdInput = new TextInputBuilder()
                .setCustomId('order_id')
                .setLabel('رقم الطلب (اختياري - اكتب "بدون" إذا مافيه)')
                .setStyle(TextInputStyle.Short)
                .setRequired(false)
                .setPlaceholder('مثال: ORD-12345 أو بدون');

            // حقل وصف المشكلة
            const descriptionInput = new TextInputBuilder()
                .setCustomId('description')
                .setLabel('وصف المشكلة أو الطلب')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
                .setPlaceholder('اكتب مشكلتك بالتفصيل...');

            const firstRow = new ActionRowBuilder().addComponents(orderIdInput);
            const secondRow = new ActionRowBuilder().addComponents(descriptionInput);

            modal.addComponents(firstRow, secondRow);

            await interaction.showModal(modal);
            return;
        } else {
            // إذا كان استفسار، نفتح نافذة لوصف المشكلة فقط
            const modal = new ModalBuilder()
                .setCustomId(`inquiry_modal`)
                .setTitle('الاستفسار');

            const descriptionInput = new TextInputBuilder()
                .setCustomId('description')
                .setLabel('الاستفسار')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
                .setPlaceholder('اكتب استفسارك...');

            const row = new ActionRowBuilder().addComponents(descriptionInput);
            modal.addComponents(row);

            await interaction.showModal(modal);
        }
    }

    // معالجة نافذة الإدخال (Modal Submit)
    if (interaction.isModalSubmit()) {
        let selectedType = '';
        let orderId = '';
        let description = '';
        let ticketType = '';
        let ticketDescription = '';
        let ticketEmoji = '';

        if (interaction.customId.startsWith('order_modal_')) {
            selectedType = interaction.customId.replace('order_modal_', '');
            orderId = interaction.fields.getTextInputValue('order_id') || 'بدون';
            description = interaction.fields.getTextInputValue('description');
        } else if (interaction.customId === 'inquiry_modal') {
            selectedType = 'inquiry';
            description = interaction.fields.getTextInputValue('description');
        }
        
        switch(selectedType) {
            case 'code':
                ticketType = 'كود';
                ticketDescription = 'خدمات بلاك اوبس 7 و خدمات مودرن 3';
                ticketEmoji = '<:Call_of_Duty:1483960798307946619>';
                break;
            case 'overwatch':
                ticketType = 'اوفرواتش';
                ticketDescription = 'خدمات اوفرواتش للمشاكل او الطلبات';
                ticketEmoji = '<:Overwatch:1483960845158453352>';
                break;
            case 'inquiry':
                ticketType = 'استفسار';
                ticketDescription = 'للاستفسارات العامة';
                ticketEmoji = '<:inquiry:1483962660683907223>';
                break;
        }
        
        const ticketId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const channelName = `ticket-${ticketId}`;
        
        // البحث عن كاتيجوري التذاكر أو إنشاؤها
        let category = interaction.guild.channels.cache.find(c => c.name === 'TICKETS' && c.type === ChannelType.GuildCategory);
        if (!category) {
            category = await interaction.guild.channels.create({
                name: 'TICKETS',
                type: ChannelType.GuildCategory
            });
        }
        
        // إنشاء قناة التذكرة
        const ticketChannel = await interaction.guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            parent: category,
            permissionOverwrites: [
                {
                    id: interaction.guild.id,
                    deny: [PermissionsBitField.Flags.ViewChannel]
                },
                {
                    id: interaction.user.id,
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                },
                {
                    id: '1296707030890975254',
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                },
                {
                    id: '699971896472502302',
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                }
            ]
        });

        // تخزين معلومات التذكرة
        ticketMessages.set(ticketChannel.id, {
            userId: interaction.user.id,
            messages: [],
            ticketId: ticketId,
            type: ticketType,
            description: description,
            orderId: orderId
        });

        await interaction.reply({ 
            content: `✅ تم إنشاء تذكرتك: ${ticketChannel}`, 
            ephemeral: true 
        });

        // رسالة الترحيب مع الصورة والمنشن معاً
        let welcomeMessage = `${TICKET_OPEN_IMAGE}

**🎫 تذكرة جديدة #${ticketId}**

📌 **النوع:** ${ticketType} ${ticketEmoji}
👤 **العميل:** <@${interaction.user.id}>`;

        // إضافة رقم الطلب إذا موجود (للكود والأوفرواتش)
        if (selectedType === 'code' || selectedType === 'overwatch') {
            welcomeMessage += `\n🧾 **رقم الطلب:** ${orderId}`;
        }

        welcomeMessage += `\n📝 **وصف المشكلة:**
${description}

<@&1296707030890975254> <@&699971896472502302>

_سيتم الرد على العميل في أقرب وقت ممكن_`;

        await ticketChannel.send({ content: welcomeMessage });

        // إرسال أزرار التحكم في رسالة منفصلة
        const controlButtons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`close_${ticketId}`)
                    .setLabel('🔒 إغلاق التذكرة')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId(`notify_${ticketId}`)
                    .setLabel('🔔 تنبيه العميل')
                    .setStyle(ButtonStyle.Primary)
            );

        await ticketChannel.send({ components: [controlButtons] });
    }

    // معالجة أزرار التحكم
    if (interaction.isButton()) {
        const [action, ticketId] = interaction.customId.split('_');
        
        // زر إغلاق التذكرة
        if (action === 'close') {
            const channel = interaction.channel;
            const ticketData = ticketMessages.get(channel.id);
            
            if (ticketData) {
                // جمع كل الرسائل
                const messages = await channel.messages.fetch({ limit: 100 });
                const messageHistory = messages.reverse().map(m => {
                    return `[${m.author.tag}] ${m.content}`;
                }).join('\n');
                
                // إرسال نسخة للعميل
                try {
                    const user = await client.users.fetch(ticketData.userId);
                    await user.send(`**📋 نسخة من تذكرتك (${ticketData.type})**\n\n${messageHistory}`);
                } catch (error) {
                    console.log('ماقدرت أرسل للخاص');
                }
                
                ticketMessages.delete(channel.id);
            }
            
            await interaction.reply('🔒 سيتم إغلاق التذكرة بعد 5 ثواني...');
            
            setTimeout(() => {
                channel.delete().catch(console.error);
            }, 5000);
        }
        
        // زر تنبيه العميل
        if (action === 'notify') {
            const channel = interaction.channel;
            const ticketData = ticketMessages.get(channel.id);
            
            if (ticketData) {
                try {
                    const user = await client.users.fetch(ticketData.userId);
                    await user.send(`🔔 **تنبيه: يوجد رد جديد في تذكرتك**\n${channel.url}`);
                    await interaction.reply({ content: '✅ تم إرسال التنبيه للعميل', ephemeral: true });
                } catch (error) {
                    await interaction.reply({ content: '❌ ماقدرت أرسل للعميل (الخاص مقفول)', ephemeral: true });
                }
            }
        }
    }
});

client.login(TOKEN);