const required = ["TELEGRAM_BOT_TOKEN"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
const trimSlash = (value) => value.replace(/\/+$/, "");
module.exports = {
  token: process.env.TELEGRAM_BOT_TOKEN,
  apiKey: process.env.API_KEY || "",
  jsApi: trimSlash(process.env.JS_API_URL || "https://hoon-js-api.onrender.com"),
  pythonApi: trimSlash(process.env.PYTHON_API_URL || "https://hoon-python-api.onrender.com"),
  universalApi: trimSlash(process.env.UNIVERSAL_API_URL || "https://hoon-universal-downloader-api.onrender.com"),
  universalApiKey: process.env.UNIVERSAL_API_KEY || process.env.API_KEY || "",
  botName: process.env.BOT_NAME || "HOON UNIVERSAL DOWNLOADER BOT",
  maxFileBytes: Math.max(1, Number(process.env.MAX_FILE_SIZE_MB || 48)) * 1024 * 1024,
  downloadTimeoutMs: Math.max(30000, Number(process.env.DOWNLOAD_TIMEOUT_MS || 240000))
};
