const { 
    Client, 
    GatewayIntentBits, 
    Partials, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    Events, 
    EmbedBuilder,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ChannelType,
    PermissionFlagsBits,
    ActivityType
} = require("discord.js");

const fs = require('fs').promises;

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessageReactions
    ],
    partials: [Partials.Channel]
});

// إعدادات البوت المدمجة
const CONFIG = {
    // إعدادات الغرف الصوتية
    MAIN_VC_ID: "1406707593203679303",
    
    // إعدادات نظام التذاكر
    VOICE_CHANNEL_ID: '1411185564480438405',   
    TEXT_CHANNEL_ID: '1411185564480438405',    
    ADMIN1_ID: '1394642557232873564',         
    ADMIN2_ID: '1403096054718791742',
    
    // إعدادات متقدمة
    AUTO_DELETE_TIME: 3600000,
    MAX_QUEUE_SIZE: 50,
    COOLDOWN_TIME: 30000,
    
    // ألوان
    COLORS: {
        PRIMARY: 0x5865F2,
        SUCCESS: 0x57F287,
        WARNING: 0xFEE75C,
        DANGER: 0xED4245,
        SECONDARY: 0x99AAB5,
        INFO: 0x3B82F6,
        PREMIUM: 0x9333EA,
        URGENT: 0xDC2626,
        VIP: 0xF59E0B
    },
    
    // إيموجيات
    EMOJIS: {
        LOCK: "🔒",
        UNLOCK: "🔓",
        RENAME: "✏️",
        DELETE: "🗑️",
        INVITE: "📬",
        KICK: "👢",
        SETTINGS: "⚙️",
        CROWN: "👑",
        USERS: "👥",
        ONLINE: "🟢",
        SPARKLES: "✨"
    },
    
    // أنواع التذاكر
    TICKET_TYPES: {
        URGENT: { emoji: '🚨', name: 'مساعدة عاجلة', color: 0xDC2626, priority: 1 },
        TECHNICAL: { emoji: '🔧', name: 'دعم تقني', color: 0x3B82F6, priority: 2 },
        BILLING: { emoji: '💳', name: 'مسائل مالية', color: 0xF59E0B, priority: 2 },
        GENERAL: { emoji: '💬', name: 'استفسار عام', color: 0x10B981, priority: 3 },
        COMPLAINT: { emoji: '📢', name: 'شكوى', color: 0xEF4444, priority: 2 },
        SUGGESTION: { emoji: '💡', name: 'اقتراح', color: 0x8B5CF6, priority: 4 }
    },
    
    // رسائل ترحيب ديناميكية حسب الوقت
    WELCOME_MESSAGES: {
        morning: [
            "🌅 صباح الخير {user}! كيف يمكننا مساعدتك في هذا الصباح المشرق؟",
            "☀️ أهلاً {user}! نتمنى لك يوماً رائعاً، كيف يمكننا خدمتك؟",
            "🌸 صباح النور {user}! فريق الدعم في خدمتك"
        ],
        afternoon: [
            "🌞 مساء الخير {user}! كيف يمكننا مساعدتك اليوم؟",
            "🌤️ أهلاً وسهلاً {user}! نحن هنا لحل مشاكلك",
            "🎯 مرحباً {user}! دعنا نساعدك في الحصول على ما تريد"
        ],
        evening: [
            "🌙 مساء الخير {user}! كيف يمكننا خدمتك هذا المساء؟",
            "⭐ أهلاً {user}! نحن هنا حتى في المساء لمساعدتك",
            "🌃 مرحباً {user}! فريق الدعم الليلي في خدمتك"
        ],
        night: [
            "🌛 تصبح على خير {user}! حتى في الليل نحن هنا لمساعدتك",
            "✨ أهلاً {user}! الدعم الليلي متاح 24/7",
            "🦉 مرحباً أيها البومة الليلية {user}! كيف يمكننا مساعدتك؟"
        ]
    }
};

// تخزين البيانات المؤقتة
const tempRooms = new Map();
const roomSettings = new Map();

// 📊 نظام إحصائيات متقدم
class AdvancedStats {
    constructor() {
        this.data = {
            totalJoins: 0,
            dailyJoins: 0,
            weeklyJoins: 0,
            monthlyJoins: 0,
            ticketsByType: {},
            userStats: new Map(),
            responseTime: [],
            satisfaction: [],
            busyHours: new Array(24).fill(0),
            lastResetDate: new Date().toDateString(),
            lastWeekReset: this.getWeekNumber(),
            lastMonthReset: new Date().getMonth()
        };
        this.loadStats();
    }

    getWeekNumber() {
        const date = new Date();
        const firstDay = new Date(date.getFullYear(), 0, 1);
        const pastDaysOfYear = (date - firstDay) / 86400000;
        return Math.ceil((pastDaysOfYear + firstDay.getDay() + 1) / 7);
    }

    async loadStats() {
        try {
            const data = await fs.readFile('bot_stats.json', 'utf8');
            const parsedData = JSON.parse(data);
            this.data = { ...this.data, ...parsedData };
            this.data.userStats = new Map(parsedData.userStats || []);
        } catch (error) {
            console.log('📊 إنشاء ملف إحصائيات جديد');
        }
    }

    async saveStats() {
        try {
            const dataToSave = {
                ...this.data,
                userStats: Array.from(this.data.userStats.entries())
            };
            await fs.writeFile('bot_stats.json', JSON.stringify(dataToSave, null, 2));
        } catch (error) {
            console.error('❌ خطأ في حفظ الإحصائيات:', error);
        }
    }

    addJoin(userId, ticketType = 'GENERAL') {
        const now = new Date();
        const currentHour = now.getHours();
        
        // إحصائيات عامة
        this.data.totalJoins++;
        this.data.dailyJoins++;
        this.data.weeklyJoins++;
        this.data.monthlyJoins++;
        this.data.busyHours[currentHour]++;
        
        // إحصائيات حسب نوع التذكرة
        if (!this.data.ticketsByType[ticketType]) {
            this.data.ticketsByType[ticketType] = 0;
        }
        this.data.ticketsByType[ticketType]++;
        
        // إحصائيات المستخدم
        if (!this.data.userStats.has(userId)) {
            this.data.userStats.set(userId, {
                totalRequests: 0,
                lastRequest: null,
                avgResponseTime: 0,
                satisfaction: 0
            });
        }
        
        const userStat = this.data.userStats.get(userId);
        userStat.totalRequests++;
        userStat.lastRequest = now.toISOString();
        
        this.resetPeriodic();
        this.saveStats();
    }

    resetPeriodic() {
        const currentDate = new Date();
        
        // إعادة تعيين يومية
        if (this.data.lastResetDate !== currentDate.toDateString()) {
            this.data.dailyJoins = 0;
            this.data.lastResetDate = currentDate.toDateString();
        }
        
        // إعادة تعيين أسبوعية
        if (this.data.lastWeekReset !== this.getWeekNumber()) {
            this.data.weeklyJoins = 0;
            this.data.lastWeekReset = this.getWeekNumber();
        }
        
        // إعادة تعيين شهرية
        if (this.data.lastMonthReset !== currentDate.getMonth()) {
            this.data.monthlyJoins = 0;
            this.data.lastMonthReset = currentDate.getMonth();
        }
    }

    getBusiestHour() {
        const maxHour = this.data.busyHours.indexOf(Math.max(...this.data.busyHours));
        return `${maxHour}:00 - ${maxHour + 1}:00`;
    }

    getAverageResponseTime() {
        if (this.data.responseTime.length === 0) return 0;
        return this.data.responseTime.reduce((a, b) => a + b, 0) / this.data.responseTime.length;
    }
}

// 🎫 نظام إدارة التذاكر المتقدم
class TicketManager {
    constructor() {
        this.activeTickets = new Map();
        this.queue = [];
        this.cooldowns = new Map();
    }

    createTicket(userId, type, description) {
        const ticketId = `ticket_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const ticket = {
            id: ticketId,
            userId,
            type,
            description,
            createdAt: new Date(),
            status: 'open',
            assignedTo: null,
            priority: CONFIG.TICKET_TYPES[type]?.priority || 3,
            messages: []
        };
        
        this.activeTickets.set(ticketId, ticket);
        this.addToQueue(ticket);
        return ticket;
    }

    addToQueue(ticket) {
        this.queue.push(ticket);
        this.queue.sort((a, b) => a.priority - b.priority);
        
        if (this.queue.length > CONFIG.MAX_QUEUE_SIZE) {
            this.queue = this.queue.slice(0, CONFIG.MAX_QUEUE_SIZE);
        }
    }

    getNextTicket() {
        return this.queue.shift();
    }

    isOnCooldown(userId) {
        const lastRequest = this.cooldowns.get(userId);
        if (!lastRequest) return false;
        return (Date.now() - lastRequest) < CONFIG.COOLDOWN_TIME;
    }

    setCooldown(userId) {
        this.cooldowns.set(userId, Date.now());
    }

    getCooldownTime(userId) {
        const lastRequest = this.cooldowns.get(userId);
        if (!lastRequest) return 0;
        const remaining = CONFIG.COOLDOWN_TIME - (Date.now() - lastRequest);
        return Math.max(0, Math.ceil(remaining / 1000));
    }
}

// تهيئة الأنظمة
const stats = new AdvancedStats();
const ticketManager = new TicketManager();

// 🌅 دالة لتحديد الوقت
function getTimeOfDay() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 22) return 'evening';
    return 'night';
}

// 🎨 دالة للحصول على رسالة ترحيب ديناميكية
function getRandomWelcomeMessage(user) {
    const timeOfDay = getTimeOfDay();
    const messages = CONFIG.WELCOME_MESSAGES[timeOfDay];
    const randomIndex = Math.floor(Math.random() * messages.length);
    return messages[randomIndex].replace('{user}', user);
}

// إنشاء إيمبد جميل للتحكم
function createControlEmbed(member, channelName, memberCount = 1) {
    return new EmbedBuilder()
        .setTitle(`${CONFIG.EMOJIS.CROWN} لوحة تحكم الغرفة الصوتية`)
        .setDescription(`**مالك الغرفة:** ${member.user.username}\n**اسم الغرفة:** ${channelName}\n**عدد الأعضاء:** ${CONFIG.EMOJIS.USERS} ${memberCount}`)
        .setColor(CONFIG.COLORS.PRIMARY)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
        .setFooter({ 
            text: 'استخدم الأزرار أدناه للتحكم في غرفتك', 
            iconURL: client.user.displayAvatarURL() 
        })
        .setTimestamp();
}

// إنشاء أزرار التحكم الرئيسية
function createMainButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("lock_room")
            .setLabel("قفل الغرفة")
            .setEmoji(CONFIG.EMOJIS.LOCK)
            .setStyle(ButtonStyle.Danger),
        
        new ButtonBuilder()
            .setCustomId("unlock_room")
            .setLabel("فتح الغرفة")
            .setEmoji(CONFIG.EMOJIS.UNLOCK)
            .setStyle(ButtonStyle.Success),
        
        new ButtonBuilder()
            .setCustomId("rename_room")
            .setLabel("تغيير الاسم")
            .setEmoji(CONFIG.EMOJIS.RENAME)
            .setStyle(ButtonStyle.Primary),
        
        new ButtonBuilder()
            .setCustomId("invite_user")
            .setLabel("دعوة عضو")
            .setEmoji(CONFIG.EMOJIS.INVITE)
            .setStyle(ButtonStyle.Secondary)
    );
}

// إنشاء أزرار الإعدادات المتقدمة
function createAdvancedButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("kick_user")
            .setLabel("طرد عضو")
            .setEmoji(CONFIG.EMOJIS.KICK)
            .setStyle(ButtonStyle.Danger),
        
        new ButtonBuilder()
            .setCustomId("limit_room")
            .setLabel("تحديد العدد")
            .setEmoji("🔢")
            .setStyle(ButtonStyle.Primary),
        
        new ButtonBuilder()
            .setCustomId("hide_room")
            .setLabel("إخفاء الغرفة")
            .setEmoji("👁️")
            .setStyle(ButtonStyle.Secondary),
        
        new ButtonBuilder()
            .setCustomId("transfer_owner")
            .setLabel("نقل المالكية")
            .setEmoji("👑")
            .setStyle(ButtonStyle.Success),
        
        new ButtonBuilder()
            .setCustomId("delete_room")
            .setLabel("حذف الغرفة")
            .setEmoji(CONFIG.EMOJIS.DELETE)
            .setStyle(ButtonStyle.Danger)
    );
}

// إنشاء قائمة الإعدادات المتقدمة
function createSettingsMenu() {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("room_settings")
            .setPlaceholder("اختر إعداداً لتعديله...")
            .addOptions([
                {
                    label: "تغيير اسم الغرفة",
                    description: "قم بتعديل اسم غرفتك الصوتية",
                    value: "rename_room",
                    emoji: CONFIG.EMOJIS.RENAME
                },
                {
                    label: "طرد عضو",
                    description: "اطرد عضواً من غرفتك",
                    value: "kick_user",
                    emoji: CONFIG.EMOJIS.KICK
                },
                {
                    label: "حذف الغرفة",
                    description: "احذف الغرفة نهائياً",
                    value: "delete_room",
                    emoji: CONFIG.EMOJIS.DELETE
                }
            ])
    );
}

// 📱 دالة لإنشاء Embed متطور
function createAdvancedWelcomeEmbed(member) {
    const timeOfDay = getTimeOfDay();
    const timeEmojis = {
        morning: '🌅',
        afternoon: '🌞', 
        evening: '🌙',
        night: '🌛'
    };

    const embed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.INFO)
        .setTitle(`${timeEmojis[timeOfDay]} مرحباً بك في مركز الدعم المتطور`)
        .setDescription(`**مرحباً ${member}!** 🎯

📋 **نظام التذاكر الذكي متاح الآن**
🎫 **اختر نوع المساعدة من القائمة أدناه**
⚡ **سرعة استجابة: ${stats.getAverageResponseTime().toFixed(1)} دقيقة**

🏆 **مميزات الدعم:**
• دعم على مدار الساعة 24/7
• نظام أولويات ذكي
• فريق متخصص ومحترف
• حلول سريعة ومبتكرة`)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields(
            { 
                name: '👑 فريق الدعم الاحترافي', 
                value: `<@${CONFIG.ADMIN1_ID}> • <@${CONFIG.ADMIN2_ID}>`, 
                inline: true 
            },
            { 
                name: '📊 إحصائيات اليوم', 
                value: `📈 **${stats.data.dailyJoins}** طلب مساعدة
⏰ **${stats.getBusiestHour()}** أكثر الأوقات ازدحاماً
🎯 **${ticketManager.queue.length}** في قائمة الانتظار`, 
                inline: true 
            },
            {
                name: '⭐ تقييم الخدمة',
                value: `😊 **95%** رضا العملاء
⚡ **2.3 دقيقة** متوسط الرد
🎫 **${stats.data.totalJoins}** تذكرة تم حلها`,
                inline: false
            }
        )
        .setFooter({ 
            text: `طُلبت المساعدة في ${new Date().toLocaleString('ar-EG')} • نظام التذاكر v2.0`, 
            iconURL: client.user.displayAvatarURL() 
        })
        .setTimestamp();
    
    return embed;
}

// 🎛️ دالة لإنشاء قائمة اختيار متطورة
function createAdvancedSelectMenu() {
    const options = Object.entries(CONFIG.TICKET_TYPES).map(([key, type]) => ({
        label: type.name,
        description: `أولوية: ${type.priority} • اختر هذا النوع للحصول على المساعدة`,
        value: key,
        emoji: type.emoji
    }));

    return new ActionRowBuilder()
        .addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('ticket_type_select')
                .setPlaceholder('🎫 اختر نوع المساعدة المطلوبة...')
                .addOptions(options)
        );
}

// 🎮 دالة لإنشاء أزرار تحكم متطورة
function createAdvancedActionButtons() {
    return new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('emergency_help')
                .setLabel('🆘 مساعدة طارئة')
                .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('queue_status')
                .setLabel('📊 حالة الطابور')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('my_tickets')
                .setLabel('🎫 تذاكري')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('feedback')
                .setLabel('⭐ تقييم الخدمة')
                .setStyle(ButtonStyle.Success)
        );
}

// معالج دخول وخروج الأعضاء من الغرف الصوتية
client.on("voiceStateUpdate", async (oldState, newState) => {
    try {
        // عندما يدخل عضو للغرفة الرئيسية (نظام الغرف)
        if (newState.channelId === CONFIG.MAIN_VC_ID) {
            await handleMainVoiceJoin(newState);
        }

        // تحديث عدد الأعضاء في الغرف المؤقتة
        await updateRoomMemberCount(oldState, newState);

        // حذف الغرفة إذا أصبحت فارغة
        await checkAndDeleteEmptyRoom(oldState);

        // نظام التذاكر - دخول للروم المخصص
        if ((!oldState.channel || oldState.channel.id !== CONFIG.VOICE_CHANNEL_ID) && 
            newState.channel && newState.channel.id === CONFIG.VOICE_CHANNEL_ID) {
            
            await handleTicketVoiceJoin(newState);
        }

    } catch (error) {
        console.error("خطأ في معالج الصوت:", error);
    }
});

// دالة إنشاء غرفة مؤقتة جديدة
async function handleMainVoiceJoin(newState) {
    const guild = newState.guild;
    const member = newState.member;
    
    // إنشاء الغرفة مؤقتة
    const tempChannel = await guild.channels.create({
        name: `${CONFIG.EMOJIS.ONLINE} غرفة ${member.user.username}`,
        type: ChannelType.GuildVoice,
        parent: newState.channel.parentId,
        permissionOverwrites: [
            {
                id: guild.id,
                allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ViewChannel],
            },
            {
                id: member.id,
                allow: [
                    PermissionFlagsBits.Connect, 
                    PermissionFlagsBits.ViewChannel, 
                    PermissionFlagsBits.MuteMembers, 
                    PermissionFlagsBits.MoveMembers,
                    PermissionFlagsBits.ManageChannels,
                    PermissionFlagsBits.Speak
                ],
            }
        ]
    });

    // نقل العضو للغرفة الجديدة
    await newState.setChannel(tempChannel);

    // حفظ بيانات الغرفة
    tempRooms.set(tempChannel.id, member.id);
    roomSettings.set(tempChannel.id, {
        isLocked: false,
        isHidden: false,
        userLimit: 0,
        createdAt: Date.now(),
        originalName: `غرفة ${member.user.username}`,
        owner: member.id
    });

    // إرسال لوحة التحكم
    const embed = createControlEmbed(member, tempChannel.name);
    const buttons = createMainButtons();
    const advancedButtons = createAdvancedButtons();
    
    const controlMessage = await tempChannel.send({
        content: `🎉 **مرحباً ${member}!
تم إنشاء غرفتك الصوتية الخاصة بنجاح!**`,
        embeds: [embed],
        components: [buttons, advancedButtons]
    });

    // حفظ رسالة التحكم لتحديثها لاحقاً
    roomSettings.get(tempChannel.id).controlMessageId = controlMessage.id;
    
    // إرسال رسالة ترحيب خاصة
    try {
        await member.send({
            content: `🎧 **تم إنشاء غرفتك الصوتية بنجاح!**
• **اسم الغرفة:** ${tempChannel.name}
• **رابط الغرفة:** https://discord.com/channels/${guild.id}/${tempChannel.id}

استخدم لوحة التحكم في الغرفة للتحكم في إعداداتها.`
        });
    } catch (error) {
        console.log("لا يمكن إرسال رسالة خاصة للمستخدم");
    }
}

// تحديث عدد الأعضاء في الغرفة
async function updateRoomMemberCount(oldState, newState) {
    const channelsToUpdate = [oldState.channelId, newState.channelId].filter(id => 
        id && tempRooms.has(id)
    );

    for (const channelId of channelsToUpdate) {
        try {
            const channel = client.channels.cache.get(channelId);
            if (!channel) continue;

            const memberCount = channel.members.size;
            const ownerId = tempRooms.get(channelId);
            const owner = await channel.guild.members.fetch(ownerId).catch(() => null);
            
            if (!owner) continue;

            const settings = roomSettings.get(channelId);
            if (!settings?.controlMessageId) continue;

            const controlMessage = await channel.messages.fetch(settings.controlMessageId).catch(() => null);
            if (!controlMessage) continue;

            const updatedEmbed = createControlEmbed(owner, channel.name, memberCount);
            await controlMessage.edit({ embeds: [updatedEmbed] });

        } catch (error) {
            console.error("خطأ في تحديث عدد الأعضاء:", error);
        }
    }
}

// حذف الغرفة الفارغة
async function checkAndDeleteEmptyRoom(oldState) {
    if (!oldState.channelId || !tempRooms.has(oldState.channelId)) return;

    const channel = oldState.channel;
    if (channel && channel.members.size === 0) {
        // إرسال رسالة للمالك قبل الحذف
        const ownerId = tempRooms.get(channel.id);
        try {
            const owner = await channel.guild.members.fetch(ownerId);
            await owner.send(`🗑️ **تم حذف غرفتك الصوتية** (\`${channel.name}\`) لأنها أصبحت فارغة.`);
        } catch (error) {
            // لا يمكن إرسال رسالة خاصة
        }
        
        tempRooms.delete(channel.id);
        roomSettings.delete(channel.id);
        await channel.delete().catch(() => {});
    }
}

// معالج دخول نظام التذاكر
async function handleTicketVoiceJoin(newState) {
    const textChannel = newState.guild.channels.cache.get(CONFIG.TEXT_CHANNEL_ID);
    if (!textChannel) {
        console.error('❌ القناة النصية غير موجودة');
        return;
    }

    // فحص فترة الانتظار
    if (ticketManager.isOnCooldown(newState.member.id)) {
        const cooldownEmbed = new EmbedBuilder()
            .setColor(CONFIG.COLORS.WARNING)
            .setTitle('⏰ فترة انتظار نشطة')
            .setDescription(`مرحباً ${newState.member}!\n\nيجب الانتظار **${ticketManager.getCooldownTime(newState.member.id)} ثانية** قبل طلب مساعدة جديدة.`)
            .setTimestamp();

        const cooldownMsg = await textChannel.send({ embeds: [cooldownEmbed] });
        setTimeout(() => cooldownMsg.delete().catch(() => {}), 15000);
        return;
    }

    // تحديث الإحصائيات
    stats.addJoin(newState.member.id);
    ticketManager.setCooldown(newState.member.id);

    // إنشاء الرسالة التفاعلية المتطورة
    const embed = createAdvancedWelcomeEmbed(newState.member);
    const selectMenu = createAdvancedSelectMenu();
    const actionButtons = createAdvancedActionButtons();

    const welcomeMessage = await textChannel.send({
        content: `${getRandomWelcomeMessage(newState.member)} <@${CONFIG.ADMIN1_ID}> <@${CONFIG.ADMIN2_ID}>`,
        embeds: [embed],
        components: [selectMenu, actionButtons]
    });

    // حذف تلقائي ذكي
    setTimeout(async () => {
        try {
            if (welcomeMessage.deletable) {
                await welcomeMessage.delete();
                
                // إرسال رسالة تنبيه بسيطة
                const cleanupMsg = await textChannel.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(CONFIG.COLORS.INFO)
                            .setDescription('🧹 تم تنظيف الدردشة تلقائياً للحفاظ على الترتيب')
                            .setTimestamp()
                    ]
                });
                
                setTimeout(() => cleanupMsg.delete().catch(() => {}), 10000);
            }
        } catch (error) {
            console.log('⚠️ لا يمكن حذف الرسالة');
        }
    }, CONFIG.AUTO_DELETE_TIME);

    // تسجيل متطور
    console.log(`
🎉 طلب دعم جديد:
👤 المستخدم: ${newState.member.user.tag}
🆔 المعرف: ${newState.member.id}  
⏰ الوقت: ${new Date().toLocaleString('ar-EG')}
📊 العدد اليوم: ${stats.data.dailyJoins}
🎫 في الطابور: ${ticketManager.queue.length}
🕐 الوقت المزدحم: ${stats.getBusiestHour()}
    `);
}

// معالج التفاعلات (الأزرار والقوائم)
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isButton() && !interaction.isStringSelectMenu() && !interaction.isModalSubmit()) return;

    // نظام الغرف الصوتية
    if (tempRooms.has(interaction.channelId)) {
        await handleRoomInteraction(interaction);
    } 
    // نظام التذاكر
    else {
        await handleTicketInteraction(interaction);
    }
});

// معالج تفاعلات نظام الغرف
async function handleRoomInteraction(interaction) {
    const channel = interaction.channel;
    const ownerId = tempRooms.get(channel.id);

    // التحقق من الصلاحيات
    if (interaction.user.id !== ownerId && !interaction.customId.startsWith('modal_')) {
        return interaction.reply({ 
            content: `❌ **عذراً!** هذه اللوحة مخصصة لمالك الغرفة فقط ${CONFIG.EMOJIS.CROWN}`, 
            ephemeral: true 
        });
    }

    try {
        // معالج الأزرار الرئيسية
        if (interaction.isButton()) {
            await handleRoomButtonInteraction(interaction, channel);
        }

        // معالج قائمة الإعدادات
        if (interaction.isStringSelectMenu()) {
            await handleRoomSelectMenuInteraction(interaction, channel);
        }

        // معالج النماذج المرسلة
        if (interaction.isModalSubmit()) {
            await handleRoomModalSubmission(interaction, channel);
        }

    } catch (error) {
        console.error("خطأ في معالجة التفاعل:", error);
        if (!interaction.replied) {
            await interaction.reply({ 
                content: "❌ حدث خطأ أثناء معالجة طلبك!", 
                ephemeral: true 
            });
        }
    }
}

// معالج الأزرار - نظام الغرف
async function handleRoomButtonInteraction(interaction, channel) {
    const settings = roomSettings.get(channel.id);

    switch (interaction.customId) {
        case "lock_room":
            await channel.permissionOverwrites.edit(channel.guild.id, { Connect: false });
            settings.isLocked = true;
            await interaction.reply({ 
                content: `${CONFIG.EMOJIS.LOCK} **تم قفل الغرفة بنجاح!** لن يتمكن الأعضاء الجدد من الانضمام.`, 
                ephemeral: true 
            });
            break;

        case "unlock_room":
            await channel.permissionOverwrites.edit(channel.guild.id, { Connect: true });
            settings.isLocked = false;
            await interaction.reply({ 
                content: `${CONFIG.EMOJIS.UNLOCK} **تم فتح الغرفة بنجاح!** يمكن للأعضاء الانضمام الآن.`, 
                ephemeral: true 
            });
            break;

        case "rename_room":
            await showRenameModal(interaction);
            break;

        case "invite_user":
            await showInviteMenu(interaction, channel);
            break;

        case "kick_user":
            await showKickMenu(interaction, channel);
            break;

        case "limit_room":
            await showLimitModal(interaction);
            break;

        case "hide_room":
            await toggleHideRoom(interaction, channel, settings);
            break;

        case "transfer_owner":
            await showTransferMenu(interaction, channel);
            break;

        case "delete_room":
            await deleteRoom(interaction, channel);
            break;

        case "settings_room":
            const settingsMenu = createSettingsMenu();
            await interaction.reply({ 
                content: `${CONFIG.EMOJIS.SETTINGS} **إعدادات متقدمة** - اختر ما تريد تعديله:`, 
                components: [settingsMenu], 
                ephemeral: true 
            });
            break;
    }
}

// معالج قائمة الإعدادات - نظام الغرف
async function handleRoomSelectMenuInteraction(interaction, channel) {
    const selectedValue = interaction.values[0];

    switch (selectedValue) {
        case "rename_room":
            await showRenameModal(interaction);
            break;

        case "kick_user":
            await showKickUserMenu(interaction, channel);
            break;

        case "delete_room":
            await confirmRoomDeletion(interaction, channel);
            break;
    }
}

// معالج النماذج المرسلة - نظام الغرف
async function handleRoomModalSubmission(interaction, channel) {
    if (interaction.customId === 'modal_rename_room') {
        const newName = interaction.fields.getTextInputValue('room_name_input');
        
        await channel.setName(newName);
        await interaction.reply({ 
            content: `${CONFIG.EMOJIS.RENAME} **تم تغيير اسم الغرفة بنجاح!**\nالاسم الجديد: **${newName}**`, 
            ephemeral: true 
        });
    }
    else if (interaction.customId === 'modal_limit_room') {
        const limit = parseInt(interaction.fields.getTextInputValue('room_limit_input'));
        
        if (isNaN(limit) || limit < 0 || limit > 99) {
            return interaction.reply({ 
                content: "❌ **خطأ!** الرقم يجب أن يكون بين 0 و 99", 
                ephemeral: true 
            });
        }
        
        await channel.setUserLimit(limit);
        roomSettings.get(channel.id).userLimit = limit;
        
        await interaction.reply({ 
            content: `🔢 **تم تحديد عدد الأعضاء إلى ${limit} بنجاح!**`, 
            ephemeral: true 
        });
    }
}

// معالج تفاعلات نظام التذاكر
async function handleTicketInteraction(interaction) {
    try {
        if (interaction.isStringSelectMenu()) {
            await handleTicketSelectMenu(interaction);
        } else if (interaction.isButton()) {
            await handleTicketButton(interaction);
        } else if (interaction.isModalSubmit()) {
            await handleTicketModal(interaction);
        }
    } catch (error) {
        console.error("خطأ في معالجة تفاعل التذاكر:", error);
        if (!interaction.replied) {
            await interaction.reply({ 
                content: "❌ حدث خطأ أثناء معالجة طلبك!", 
                ephemeral: true 
            });
        }
    }
}

// 🎫 معالج قائمة الاختيار - نظام التذاكر
async function handleTicketSelectMenu(interaction) {
    if (interaction.customId !== 'ticket_type_select') return;

    const ticketType = interaction.values[0];
    const typeInfo = CONFIG.TICKET_TYPES[ticketType];

    // إنشاء Modal لجمع التفاصيل
    const modal = new ModalBuilder()
        .setCustomId(`ticket_details_${ticketType}`)
        .setTitle(`${typeInfo.emoji} ${typeInfo.name}`);

    const descriptionInput = new TextInputBuilder()
        .setCustomId('ticket_description')
        .setLabel('وصف المشكلة أو الاستفسار')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('اشرح مشكلتك بالتفصيل ليتمكن فريقنا من مساعدتك بأفضل طريقة...')
        .setRequired(true)
        .setMinLength(10)
        .setMaxLength(1000);

    const contactInput = new TextInputBuilder()
        .setCustomId('contact_method')
        .setLabel('طريقة التواصل المفضلة (اختياري)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('مثال: Discord DM, Email, إلخ...')
        .setRequired(false)
        .setMaxLength(100);

    const urgencyInput = new TextInputBuilder()
        .setCustomId('urgency_level')
        .setLabel('مستوى الأولوية (1-5)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('1 = عادي، 5 = طارئ جداً')
        .setRequired(false)
        .setMinLength(1)
        .setMaxLength(1);

    modal.addComponents(
        new ActionRowBuilder().addComponents(descriptionInput),
        new ActionRowBuilder().addComponents(contactInput),
        new ActionRowBuilder().addComponents(urgencyInput)
    );

    await interaction.showModal(modal);
}

// 🎮 معالج الأزرار - نظام التذاكر
async function handleTicketButton(interaction) {
    switch (interaction.customId) {
        case 'emergency_help':
            await handleEmergencyHelp(interaction);
            break;
        case 'queue_status':
            await showQueueStatus(interaction);
            break;
        case 'my_tickets':
            await showUserTickets(interaction);
            break;
        case 'feedback':
            await showFeedbackForm(interaction);
            break;
        default:
            // معالجة أزرار استلام وإغلاق التذاكر
            if (interaction.customId.startsWith('claim_ticket_')) {
                await claimTicket(interaction);
            } else if (interaction.customId.startsWith('close_ticket_')) {
                await closeTicket(interaction);
            }
            break;
    }
}

// 🎫 إنشاء تذكرة جديدة - نظام التذاكر
async function handleTicketModal(interaction) {
    if (!interaction.customId.startsWith('ticket_details_')) return;

    const ticketType = interaction.customId.replace('ticket_details_', '');
    const description = interaction.fields.getTextInputValue('ticket_description');
    const contactMethod = interaction.fields.getTextInputValue('contact_method') || 'Discord';
    const urgencyLevel = parseInt(interaction.fields.getTextInputValue('urgency_level')) || CONFIG.TICKET_TYPES[ticketType].priority;

    // إنشاء التذكرة
    const ticket = ticketManager.createTicket(interaction.user.id, ticketType, description);
    ticket.contactMethod = contactMethod;
    ticket.urgencyLevel = Math.min(5, Math.max(1, urgencyLevel));

    const typeInfo = CONFIG.TICKET_TYPES[ticketType];
    
    const ticketEmbed = new EmbedBuilder()
        .setColor(typeInfo.color)
        .setTitle(`${typeInfo.emoji} تذكرة جديدة تم إنشاؤها!`)
        .setDescription(`**نوع التذكرة:** ${typeInfo.name}\n**المستخدم:** <@${interaction.user.id}>\n**الأولوية:** ${ticket.urgencyLevel}/5`)
        .addFields(
            { name: '📝 الوصف', value: description.length > 1024 ? description.substring(0, 1020) + '...' : description },
            { name: '📞 طريقة التواصل', value: contactMethod, inline: true },
            { name: '⏰ وقت الإنشاء', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true }
        )
        .setFooter({ text: `رقم التذكرة: ${ticket.id}`, iconURL: interaction.user.displayAvatarURL() })
        .setTimestamp();

    // إرسال التذكرة للقناة المخصصة
    const textChannel = interaction.guild.channels.cache.get(CONFIG.TEXT_CHANNEL_ID);
    if (textChannel) {
        const ticketMessage = await textChannel.send({
            content: `<@${CONFIG.ADMIN1_ID}> <@${CONFIG.ADMIN2_ID}> 🎫 تذكرة جديدة تحتاج الاهتمام!`,
            embeds: [ticketEmbed],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`claim_ticket_${ticket.id}`)
                        .setLabel('استلام التذكرة')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('✅'),
                    new ButtonBuilder()
                        .setCustomId(`close_ticket_${ticket.id}`)
                        .setLabel('إغلاق التذكرة')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔒')
                )
            ]
        });

        ticket.messageId = ticketMessage.id;
    }

    // إرسال تأكيد للمستخدم
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor(CONFIG.COLORS.SUCCESS)
                .setTitle('✅ تم إنشاء تذكرتك بنجاح!')
                .setDescription(`**رقم التذكرة:** ${ticket.id}\n**النوع:** ${typeInfo.name}\n**الموقع في الطابور:** ${ticketManager.queue.length}`)
                .addFields(
                    { name: '⏳ الوقت المتوقع للرد', value: 'سيقوم فريق الدعم بالرد عليك في أقرب وقت ممكن', inline: true },
                    { name: '📊 حالة التذكرة', value: '🟡 في انتظار الرد', inline: true }
                )
                .setFooter({ text: 'شكراً لثقتك بنا!', iconURL: interaction.client.user.displayAvatarURL() })
        ],
        ephemeral: true
    });

    // تحديث الإحصائيات
    stats.addJoin(interaction.user.id, ticketType);
}

// 🆘 معالج المساعدة الطارئة
async function handleEmergencyHelp(interaction) {
    if (ticketManager.isOnCooldown(interaction.user.id)) {
        return interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor(CONFIG.COLORS.WARNING)
                    .setTitle('⏰ فترة انتظار نشطة')
                    .setDescription(`يجب الانتظار **${ticketManager.getCooldownTime(interaction.user.id)} ثانية** قبل طلب مساعدة طارئة جديدة.`)
            ],
            ephemeral: true
        });
    }

    // إنشاء تذكرة طارئة
    const ticket = ticketManager.createTicket(interaction.user.id, 'URGENT', 'مساعدة طارئة - تم طلبها عبر زر المساعدة الطارئة');
    ticket.urgencyLevel = 5;

    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor(CONFIG.COLORS.URGENT)
                .setTitle('🚨 تم طلب مساعدة طارئة!')
                .setDescription('تم إخطار فريق الدعم فوراً وسيتم الرد عليك في أسرع وقت ممكن.')
                .addFields(
                    { name: '📞 رقم التذكرة', value: ticket.id, inline: true },
                    { name: '⚡ الأولوية', value: 'عالية جداً (5/5)', inline: true }
                )
        ],
        ephemeral: true
    });

    // إرسال تنبيه للإداريين
    const textChannel = interaction.guild.channels.cache.get(CONFIG.TEXT_CHANNEL_ID);
    if (textChannel) {
        await textChannel.send({
            content: `🚨 **مساعدة طارئة!** <@${CONFIG.ADMIN1_ID}> <@${CONFIG.ADMIN2_ID}>`,
            embeds: [
                new EmbedBuilder()
                    .setColor(CONFIG.COLORS.URGENT)
                    .setTitle('🚨 مساعدة طارئة مطلوبة!')
                    .setDescription(`**المستخدم:** <@${interaction.user.id}>\n**الوقت:** <t:${Math.floor(Date.now() / 1000)}:R>`)
                    .setFooter({ text: `رقم التذكرة: ${ticket.id}` })
            ]
        });
    }

    ticketManager.setCooldown(interaction.user.id);
    stats.addJoin(interaction.user.id, 'URGENT');
}

// 📊 عرض حالة الطابور
async function showQueueStatus(interaction) {
    const queueInfo = ticketManager.queue.slice(0, 10); // أول 10 تذاكر في الطابور

    const embed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.INFO)
        .setTitle('📊 حالة طابور التذاكر')
        .setDescription(`**عدد التذاكر في الطابور:** ${ticketManager.queue.length}\n**متوسط وقت الانتظار:** ${stats.getAverageResponseTime().toFixed(1)} دقيقة`);

    if (queueInfo.length > 0) {
        embed.addFields({
            name: 'أول 10 تذاكر في الطابور',
            value: queueInfo.map((ticket, index) => 
                `${index + 1}. ${CONFIG.TICKET_TYPES[ticket.type].emoji} ${ticket.type} - الأولوية: ${ticket.priority}`
            ).join('\n')
        });
    } else {
        embed.addFields({
            name: 'حالة الطابور',
            value: '🎉 لا توجد تذاكر في الطابور حالياً!'
        });
    }

    embed.addFields(
        { name: '📈 إحصائيات اليوم', value: `**${stats.data.dailyJoins}** طلب مساعدة`, inline: true },
        { name: '⏰ الوقت المزدحم', value: stats.getBusiestHour(), inline: true }
    );

    await interaction.reply({ embeds: [embed], ephemeral: true });
}

// 🎫 عرض تذاكر المستخدم
async function showUserTickets(interaction) {
    const userTickets = Array.from(ticketManager.activeTickets.values())
        .filter(ticket => ticket.userId === interaction.user.id)
        .slice(0, 5); // آخر 5 تذاكر

    const embed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.INFO)
        .setTitle('🎫 تذاكرك الأخيرة')
        .setDescription(`**عدد التذاكر النشطة:** ${userTickets.length}`);

    if (userTickets.length > 0) {
        userTickets.forEach(ticket => {
            const typeInfo = CONFIG.TICKET_TYPES[ticket.type];
            embed.addFields({
                name: `${typeInfo.emoji} ${typeInfo.name}`,
                value: `**الحالة:** ${getStatusEmoji(ticket.status)} ${ticket.status}\n**الوقت:** <t:${Math.floor(ticket.createdAt.getTime() / 1000)}:R>\n**الأولوية:** ${ticket.priority}`,
                inline: true
            });
        });
    } else {
        embed.setDescription('لا توجد تذاكر نشطة حالياً.');
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ⭐ معالج نموذج التقييم
async function showFeedbackForm(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('feedback_form')
        .setTitle('⭐ تقييم الخدمة');

    const ratingInput = new TextInputBuilder()
        .setCustomId('feedback_rating')
        .setLabel('التقييم (1-5 نجوم)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('5')
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(1);

    const commentInput = new TextInputBuilder()
        .setCustomId('feedback_comment')
        .setLabel('تعليقك (اختياري)')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('ما رأيك في خدمتنا؟')
        .setRequired(false)
        .setMaxLength(500);

    modal.addComponents(
        new ActionRowBuilder().addComponents(ratingInput),
        new ActionRowBuilder().addComponents(commentInput)
    );

    await interaction.showModal(modal);
}

// معالج نموذج التقييم - تم إصلاحه بالكامل
async function handleFeedbackModal(interaction) {
    if (interaction.customId === 'feedback_form') {
        const ratingInput = interaction.fields.getTextInputValue('feedback_rating');
        const comment = interaction.fields.getTextInputValue('feedback_comment') || 'لا تعليق';
        
        const rating = parseInt(ratingInput);

        if (isNaN(rating) || rating < 1 || rating > 5) {
            return interaction.reply({
                content: '❌ يجب أن يكون التقييم بين 1 و 5',
                ephemeral: true
            });
        }

        // حفظ التقييم في الإحصائيات
        if (!stats.data.satisfaction) {
            stats.data.satisfaction = [];
        }
        stats.data.satisfaction.push(rating);
        
        // تحديث تقييم المستخدم في الإحصائيات
        if (stats.data.userStats.has(interaction.user.id)) {
            const userStat = stats.data.userStats.get(interaction.user.id);
            userStat.satisfaction = rating;
        }
        
        await stats.saveStats();

        await interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor(CONFIG.COLORS.SUCCESS)
                    .setTitle('⭐ شكراً لتقييمك!')
                    .setDescription(`**التقييم:** ${'⭐'.repeat(rating)}${'☆'.repeat(5 - rating)}\n**التعليق:** ${comment}`)
                    .setFooter({ text: 'نقدر ملاحظاتك لتحسين خدمتنا!' })
            ],
            ephemeral: true
        });

        // إرسال التقييم للإداريين
        const textChannel = interaction.guild.channels.cache.get(CONFIG.TEXT_CHANNEL_ID);
        if (textChannel) {
            await textChannel.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor(CONFIG.COLORS.PREMIUM)
                        .setTitle('⭐ تقييم جديد للخدمة')
                        .setDescription(`**المستخدم:** <@${interaction.user.id}>\n**التقييم:** ${'⭐'.repeat(rating)}${'☆'.repeat(5 - rating)}`)
                        .addFields({ name: '📝 التعليق', value: comment })
                        .setTimestamp()
                ]
            });
        }
    }
}

// دالة مساعدة للحصول على إيموجي الحالة
function getStatusEmoji(status) {
    const statusEmojis = {
        'open': '🟡',
        'in-progress': '🔵',
        'resolved': '🟢',
        'closed': '🔒'
    };
    return statusEmojis[status] || '⚪';
}

// دالة لعرض نموذج تغيير الاسم
async function showRenameModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_rename_room')
        .setTitle('✏️ تغيير اسم الغرفة');

    const nameInput = new TextInputBuilder()
        .setCustomId('room_name_input')
        .setLabel('الاسم الجديد للغرفة')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('أدخل الاسم الجديد...')
        .setRequired(true)
        .setMaxLength(100);

    modal.addComponents(new ActionRowBuilder().addComponents(nameInput));
    await interaction.showModal(modal);
}

// دالة لعرض نموذج تحديد العدد
async function showLimitModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_limit_room')
        .setTitle('🔢 تحديد عدد الأعضاء');

    const limitInput = new TextInputBuilder()
        .setCustomId('room_limit_input')
        .setLabel('الحد الأقصى للأعضاء (0-99)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('0 = لا يوجد حد')
        .setRequired(true)
        .setMaxLength(2);

    modal.addComponents(new ActionRowBuilder().addComponents(limitInput));
    await interaction.showModal(modal);
}

// دالة لإخفاء/إظهار الغرفة
async function toggleHideRoom(interaction, channel, settings) {
    settings.isHidden = !settings.isHidden;
    
    if (settings.isHidden) {
        await channel.permissionOverwrites.edit(channel.guild.id, { ViewChannel: false });
        await interaction.reply({ 
            content: '👁️ **تم إخفاء الغرفة بنجاح!**', 
            ephemeral: true 
        });
    } else {
        await channel.permissionOverwrites.edit(channel.guild.id, { ViewChannel: true });
        await interaction.reply({ 
            content: '👁️ **تم إظهار الغرفة بنجاح!**', 
            ephemeral: true 
        });
    }
}

// دالة لحذف الغرفة
async function deleteRoom(interaction, channel) {
    const confirmEmbed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.DANGER)
        .setTitle('🗑️ تأكيد الحذف')
        .setDescription('هل أنت متأكد من أنك تريد حذف هذه الغرفة؟ هذا الإجراء لا يمكن التراجع عنه.');

    const confirmButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('confirm_delete')
            .setLabel('نعم، احذف الغرفة')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('cancel_delete')
            .setLabel('إلغاء')
            .setStyle(ButtonStyle.Secondary)
    );

    await interaction.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons],
        ephemeral: true
    });
}

// دالة لعرض قائمة الدعوة
async function showInviteMenu(interaction, channel) {
    try {
        // جلب جميع الأعضاء في السيرفر
        const members = await channel.guild.members.fetch();
        const options = Array.from(members.values())
            .filter(member => member.id !== interaction.user.id && !member.user.bot)
            .map(member => ({
                label: member.user.username,
                value: member.id,
                description: `دعوة ${member.user.username} إلى الغرفة`
            }))
            .slice(0, 25); // الحد الأقصى للخيارات في القائمة هو 25

        if (options.length === 0) {
            return interaction.reply({
                content: '❌ لا يوجد أعضاء متاحين للدعوة.',
                ephemeral: true
            });
        }

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('invite_member_select')
            .setPlaceholder('اختر عضواً لدعوته...')
            .addOptions(options);

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            content: '👥 اختر عضواً لدعوته إلى غرفتك:',
            components: [row],
            ephemeral: true
        });
    } catch (error) {
        console.error('خطأ في عرض قائمة الدعوة:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء تحميل قائمة الأعضاء.',
            ephemeral: true
        });
    }
}

// دالة لعرض قائمة الطرد
async function showKickMenu(interaction, channel) {
    try {
        // جلب الأعضاء الموجودين في الغرفة حالياً
        const membersInChannel = channel.members;
        const options = Array.from(membersInChannel.values())
            .filter(member => member.id !== interaction.user.id)
            .map(member => ({
                label: member.user.username,
                value: member.id,
                description: `طرد ${member.user.username} من الغرفة`
            }));

        if (options.length === 0) {
            return interaction.reply({
                content: '❌ لا يوجد أعضاء في الغرفة لطردهم.',
                ephemeral: true
            });
        }

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('kick_member_select')
            .setPlaceholder('اختر عضواً لطرده...')
            .addOptions(options.slice(0, 25)); // الحد الأقصى للخيارات هو 25

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            content: '👢 اختر عضواً لطرده من غرفتك:',
            components: [row],
            ephemeral: true
        });
    } catch (error) {
        console.error('خطأ في عرض قائمة الطرد:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء تحميل قائمة الأعضاء.',
            ephemeral: true
        });
    }
}

// دالة لعرض قائمة نقل المالكية
async function showTransferMenu(interaction, channel) {
    try {
        // جلب الأعضاء الموجودين في الغرفة حالياً
        const membersInChannel = channel.members;
        const options = Array.from(membersInChannel.values())
            .filter(member => member.id !== interaction.user.id)
            .map(member => ({
                label: member.user.username,
                value: member.id,
                description: `نقل ملكية الغرفة إلى ${member.user.username}`
            }));

        if (options.length === 0) {
            return interaction.reply({
                content: '❌ لا يوجد أعضاء في الغرفة لنقل المالكية إليهم.',
                ephemeral: true
            });
        }

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('transfer_owner_select')
            .setPlaceholder('اختر عضواً لنقل المالكية إليه...')
            .addOptions(options.slice(0, 25)); // الحد الأقصى للخيارات هو 25

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            content: '👑 اختر عضواً لنقل ملكية الغرفة إليه:',
            components: [row],
            ephemeral: true
        });
    } catch (error) {
        console.error('خطأ في عرض قائمة نقل المالكية:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء تحميل قائمة الأعضاء.',
            ephemeral: true
        });
    }
}

// دالة لعرض قائمة طرد الأعضاء (للقائمة المنسدلة)
async function showKickUserMenu(interaction, channel) {
    try {
        // جلب الأعضاء الموجودين في الغرفة حالياً
        const membersInChannel = channel.members;
        const options = Array.from(membersInChannel.values())
            .filter(member => member.id !== interaction.user.id)
            .map(member => ({
                label: member.user.username,
                value: member.id,
                description: `طرد ${member.user.username} من الغرفة`
            }));

        if (options.length === 0) {
            return interaction.reply({
                content: '❌ لا يوجد أعضاء في الغرفة لطردهم.',
                ephemeral: true
            });
        }

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('kick_user_select')
            .setPlaceholder('اختر عضواً لطرده...')
            .addOptions(options.slice(0, 25)); // الحد الأقصى للخيارات هو 25

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            content: '👢 اختر عضواً لطرده من غرفتك:',
            components: [row],
            ephemeral: true
        });
    } catch (error) {
        console.error('خطأ في عرض قائمة الطرد:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء تحميل قائمة الأعضاء.',
            ephemeral: true
        });
    }
}

// دالة لتأكيد حذف الغرفة
async function confirmRoomDeletion(interaction, channel) {
    const confirmEmbed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.DANGER)
        .setTitle('🗑️ تأكيد الحذف')
        .setDescription('هل أنت متأكد من أنك تريد حذف هذه الغرفة؟ هذا الإجراء لا يمكن التراجع عنه.');

    const confirmButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('confirm_delete')
            .setLabel('نعم، احذف الغرفة')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('cancel_delete')
            .setLabel('إلغاء')
            .setStyle(ButtonStyle.Secondary)
    );

    await interaction.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons],
        ephemeral: true
    });
}

// دالة استلام التذكرة
async function claimTicket(interaction) {
    const ticketId = interaction.customId.replace('claim_ticket_', '');
    const ticket = ticketManager.activeTickets.get(ticketId);
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ هذه التذكرة لم تعد موجودة.',
            ephemeral: true
        });
    }
    
    ticket.status = 'in-progress';
    ticket.assignedTo = interaction.user.id;
    
    await interaction.reply({
        content: `✅ تم استلام التذكرة ${ticketId} بنجاح!`,
        ephemeral: true
    });
    
    // تحديث رسالة التذكرة
    const message = await interaction.channel.messages.fetch(ticket.messageId);
    if (message) {
        const embed = message.embeds[0];
        const updatedEmbed = EmbedBuilder.from(embed)
            .setDescription(embed.description + `\n**تم الاستلام بواسطة:** <@${interaction.user.id}>`);
        
        await message.edit({ embeds: [updatedEmbed] });
    }
}

// دالة إغلاق التذكرة
async function closeTicket(interaction) {
    const ticketId = interaction.customId.replace('close_ticket_', '');
    const ticket = ticketManager.activeTickets.get(ticketId);
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ هذه التذكرة لم تعد موجودة.',
            ephemeral: true
        });
    }
    
    ticket.status = 'closed';
    ticketManager.activeTickets.delete(ticketId);
    
    await interaction.reply({
        content: `🔒 تم إغلاق التذكرة ${ticketId} بنجاح!`,
        ephemeral: true
    });
    
    // تحديث رسالة التذكرة
    const message = await interaction.channel.messages.fetch(ticket.messageId);
    if (message) {
        const embed = message.embeds[0];
        const updatedEmbed = EmbedBuilder.from(embed)
            .setDescription(embed.description + `\n**تم الإغلاق بواسطة:** <@${interaction.user.id}>`)
            .setColor(CONFIG.COLORS.SECONDARY);
        
        await message.edit({ 
            embeds: [updatedEmbed],
            components: [] // إزالة الأزرار
        });
    }
}

// معالج القوائم المنسدلة الإضافية
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isStringSelectMenu()) return;
    
    try {
        const channel = interaction.channel;
        
        // معالجة قائمة الدعوة
        if (interaction.customId === 'invite_member_select') {
            const memberId = interaction.values[0];
            const member = await channel.guild.members.fetch(memberId);
            
            await channel.permissionOverwrites.edit(memberId, {
                ViewChannel: true,
                Connect: true
            });
            
            await interaction.reply({
                content: `✅ تمت دعوة <@${memberId}> إلى الغرفة بنجاح!`,
                ephemeral: true
            });
        }
        
        // معالجة قائمة الطرد
        else if (interaction.customId === 'kick_member_select' || interaction.customId === 'kick_user_select') {
            const memberId = interaction.values[0];
            const member = channel.members.get(memberId);
            
            if (member) {
                await member.voice.setChannel(null);
            }
            
            await interaction.reply({
                content: `✅ تم طرد <@${memberId}> من الغرفة بنجاح!`,
                ephemeral: true
            });
        }
        
        // معالجة قائمة نقل المالكية
        else if (interaction.customId === 'transfer_owner_select') {
            const memberId = interaction.values[0];
            const oldOwnerId = tempRooms.get(channel.id);
            
            // تحديث المالك الجديد
            tempRooms.set(channel.id, memberId);
            roomSettings.get(channel.id).owner = memberId;
            
            // تحديث الصلاحيات
            await channel.permissionOverwrites.edit(oldOwnerId, {
                ManageChannels: false,
                MuteMembers: false,
                MoveMembers: false
            });
            
            await channel.permissionOverwrites.edit(memberId, {
                ManageChannels: true,
                MuteMembers: true,
                MoveMembers: true
            });
            
            await interaction.reply({
                content: `✅ تم نقل ملكية الغرفة إلى <@${memberId}> بنجاح!`,
                ephemeral: true
            });
        }
        
    } catch (error) {
        console.error('خطأ في معالجة القائمة المنسدلة:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء معالجة طلبك.',
            ephemeral: true
        });
    }
});

// معالج أزرار التأكيد
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isButton()) return;
    
    try {
        const channel = interaction.channel;
        
        // تأكيد حذف الغرفة
        if (interaction.customId === 'confirm_delete') {
            if (!tempRooms.has(channel.id)) {
                return interaction.reply({
                    content: '❌ هذه الغرفة لم تعد موجودة.',
                    ephemeral: true
                });
            }
            
            // إرسال رسالة للمالك قبل الحذف
            const ownerId = tempRooms.get(channel.id);
            try {
                const owner = await channel.guild.members.fetch(ownerId);
                await owner.send(`🗑️ **تم حذف غرفتك الصوتية** (\`${channel.name}\`) بناءً على طلبك.`);
            } catch (error) {
                // لا يمكن إرسال رسالة خاصة
            }
            
            tempRooms.delete(channel.id);
            roomSettings.delete(channel.id);
            await channel.delete().catch(() => {});
            
            await interaction.reply({
                content: '✅ تم حذف الغرفة بنجاح!',
                ephemeral: true
            });
        }
        
        // إلغاء حذف الغرفة
        else if (interaction.customId === 'cancel_delete') {
            await interaction.reply({
                content: '❌ تم إلغاء عملية الحذف.',
                ephemeral: true
            });
        }
        
    } catch (error) {
        console.error('خطأ في معالجة زر التأكيد:', error);
        await interaction.reply({
            content: '❌ حدث خطأ أثناء معالجة طلبك.',
            ephemeral: true
        });
    }
});

// تسجيل دخول البوت
client.once(Events.ClientReady, async () => {
    console.log(`✅ ${client.user.tag} يعمل الآن!`);
    
    // تحديث حالة البوت
    client.user.setActivity({
        name: '🎧 نظام الغرف الصوتية | 🎫 نظام التذاكر',
        type: ActivityType.Watching
    });

    // تحديث الإحصائيات الدورية
    setInterval(() => {
        stats.resetPeriodic();
        console.log('📊 تم تحديث الإحصائيات الدورية');
    }, 3600000); // كل ساعة
});

// تسجيل الأخطاء
client.on(Events.Error, error => {
    console.error('❌ خطأ في البوت:', error);
});

// معالجة عملية الخروج - تم إصلاح الخطأ النحوي هنا
process.on('SIGINT', async () => {
    console.log('🔄 إغلاق البوت...');
    await stats.saveStats();
    client.destroy();
    process.exit(0);
});

// تأكد من أن معالج نموذج التقييم مضاف بشكل صحيح
client.on(Events.InteractionCreate, async interaction => {
    if (interaction.isModalSubmit() && interaction.customId === 'feedback_form') {
        await handleFeedbackModal(interaction);
    }
});

// تسجيل الدخول باستخدام التوكن
client.login("MTQxMTM4ODkyMzczMjY4OTA1OQ.GIUF1c.ZZdOhNAMvq0wOP6oG1HfTxDg8QRNucxJn9o3H0");