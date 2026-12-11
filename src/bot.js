const { Bot, InlineKeyboard, InputFile } = require("grammy");
const path = require("node:path");
const fs = require("node:fs");
const config = require("./config");
const { downloadMedia, removeFile } = require("./downloader");

const bot = new Bot(config.token);
const busy = new Set();

const welcome = (ctx) => ctx.reply(
  `👋 স্বাগতম ${config.botName}-এ!\n\nযেকোনো public video link পাঠাও। Universal Downloader দিয়ে download করে Telegram-এ পাঠাব।\n\nসমর্থিত: YouTube • TikTok • Facebook • Instagram • Pinterest • Reddit • X • Vimeo এবং yt-dlp-এর অন্যান্য supported site।\n\n/help লিখলে বিস্তারিত পাবে।`,
  { reply_markup: new InlineKeyboard().url("Developer", "https://github.com/cexyhoon") }
);
bot.command("start", welcome);
bot.command("help", (ctx) => ctx.reply(
  "📥 ব্যবহার:\n1. যেকোনো public video link পাঠাও।\n2. Bot প্রথমে Hoon Universal Downloader API ব্যবহার করবে।\n3. সেটি ব্যর্থ হলে পরিচিত কিছু সাইটে পুরোনো Hoon API fallback চেষ্টা করবে।\n\nসাইটের extractor থাকা মানেই সব link কাজ করবে এমন নয়। Private, login-protected, DRM বা unavailable media download করা যাবে না। Telegram upload limit-এর কারণে বড় ফাইল পাঠানো নাও যেতে পারে।"
));
bot.command("about", (ctx) => ctx.reply(
  `${config.botName}\nPowered by Hoon Universal Downloader + Hoon JS/Python API fallback.\nSource: https://github.com/cexyhoon/telegram-downloader-bot`
));
bot.command("ping", (ctx) => ctx.reply("🏓 Bot is online."));
bot.command("engines", async (ctx) => {
  try {
    const response = await fetch(`${config.universalApi}/engines`, { headers: { "X-API-Key": config.universalApiKey }, signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || `HTTP ${response.status}`);
    const a = data.available || {};
    await ctx.reply(`⚙️ Universal API\nPrimary: ${data.primary || "yt-dlp"}\nFallback: ${data.fallback || "Streamlink"}\nyt-dlp: ${a.yt_dlp ? "✅" : "❌"}\nStreamlink: ${a.streamlink ? "✅" : "❌"}\nFFmpeg: ${a.ffmpeg ? "✅" : "❌"}`);
  } catch (error) { await ctx.reply(`❌ Engine status পাওয়া যায়নি: ${error.message}`); }
});

bot.on("message:text", async (ctx) => {
  const text = ctx.message.text.trim();
  if (!/^https?:\/\//i.test(text)) return ctx.reply("একটি public video link পাঠাও। /help দেখো।");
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
    const caption = `✅ Download complete • ${result.platform.toUpperCase()}\n⚙️ ${result.engine}\n📦 ${(result.size / 1024 / 1024).toFixed(2)} MB`;
    if (result.kind === "video") await ctx.replyWithVideo(new InputFile(stream, filename), { caption, supports_streaming: true });
    else if (result.kind === "photo") await ctx.replyWithPhoto(new InputFile(stream, filename), { caption });
    else if (result.kind === "audio") await ctx.replyWithAudio(new InputFile(stream, filename), { caption, title: "Downloaded audio" });
    else await ctx.replyWithDocument(new InputFile(stream, filename), { caption, filename });
    await ctx.api.deleteMessage(chatId, status.message_id).catch(() => {});
  } catch (error) {
    const detail = (error.message || "Unknown error").slice(0, 850);
    await ctx.api.editMessageText(chatId, status.message_id, `❌ Download করা যায়নি।\n${detail}\n\nলিংকটি public কিনা যাচাই করে আবার চেষ্টা করো।`).catch(() => {});
  } finally {
    await removeFile(filePath);
    busy.delete(chatId);
  }
});
bot.catch((error) => console.error("Bot handler error:", error.error || error));
module.exports = { bot };
