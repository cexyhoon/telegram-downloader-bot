const { Bot, InlineKeyboard, InputFile } = require("grammy");
const path = require("node:path");
const fs = require("node:fs");
const config = require("./config");
const { downloadMedia, removeFile } = require("./downloader");

const bot = new Bot(config.token);
const busy = new Set();

const welcome = (ctx) => ctx.reply(
  `👋 স্বাগতম ${config.botName}-এ!\n\nযেকোনো supported ভিডিও/অডিও লিংক পাঠাও। আমি ডাউনলোড করে Telegram-এ পাঠিয়ে দেব।\n\nসমর্থিত: TikTok • Facebook • Instagram • YouTube • Pinterest • SoundCloud\n\n/help লিখলে বিস্তারিত পাবে।`,
  { reply_markup: new InlineKeyboard().url("Developer", "https://github.com/cexyhoon") }
);

bot.command("start", welcome);
bot.command("help", (ctx) => ctx.reply(
  "📥 যেভাবে ব্যবহার করবে:\n1. TikTok/Facebook/Instagram/YouTube/Pinterest/SoundCloud-এর public media link কপি করো।\n2. এখানে link পাঠাও।\n3. Bot media download করে পাঠাবে।\n\nনোট: Private, login-protected বা unavailable media ডাউনলোড করা যাবে না।"
));
bot.command("about", (ctx) => ctx.reply(
  `${config.botName}\nPowered by Hoon JS API + Hoon Python API.\nSource: https://github.com/cexyhoon/telegram-downloader-bot`
));
bot.command("ping", (ctx) => ctx.reply("🏓 Bot is online."));

bot.on("message:text", async (ctx) => {
  const text = ctx.message.text.trim();
  if (!/^https?:\/\//i.test(text)) {
    return ctx.reply("একটি supported media link পাঠাও। /help দেখো।");
  }

  const chatId = ctx.chat.id;
  if (busy.has(chatId)) return ctx.reply("⏳ তোমার আগের download এখনো চলছে। একটু অপেক্ষা করো।");
  busy.add(chatId);

  let filePath;
  const status = await ctx.reply("🔎 লিংক চেক করছি...");
  try {
    const result = await downloadMedia(text);
    filePath = result.filePath;
    await ctx.api.editMessageText(chatId, status.message_id, "⬇️ Download complete, Telegram-এ পাঠাচ্ছি...");
    const stream = fs.createReadStream(filePath);
    const filename = path.basename(filePath);
    const caption = `✅ Download complete • ${result.platform.toUpperCase()}\n📦 ${(result.size / 1024 / 1024).toFixed(2)} MB`;

    if (result.kind === "video") {
      await ctx.replyWithVideo(new InputFile(stream, filename), { caption, supports_streaming: true });
    } else if (result.kind === "photo") {
      await ctx.replyWithPhoto(new InputFile(stream, filename), { caption });
    } else if (result.kind === "audio") {
      await ctx.replyWithAudio(new InputFile(stream, filename), { caption, title: "Downloaded audio" });
    } else {
      await ctx.replyWithDocument(new InputFile(stream, filename), { caption, filename });
    }
    await ctx.api.deleteMessage(chatId, status.message_id).catch(() => {});
  } catch (error) {
    const detail = error.response?.status
      ? `API error: HTTP ${error.response.status}`
      : (error.message || "Unknown error");
    await ctx.api.editMessageText(chatId, status.message_id, `❌ Download করা যায়নি।\n${detail.slice(0, 700)}\n\nলিংকটি public কিনা যাচাই করে আবার চেষ্টা করো।`).catch(() => {});
  } finally {
    await removeFile(filePath);
    busy.delete(chatId);
  }
});

bot.catch((error) => {
  console.error("Bot handler error:", error.error || error);
});

module.exports = { bot };
