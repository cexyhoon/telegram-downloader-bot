const required = ["TELEGRAM_BOT_TOKEN", "API_KEY"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}

const trimSlash = (value) => value.replace(/\/+$/, "");

module.exports = {
  token: process.env.TELEGRAM_BOT_TOKEN,
  apiKey: process.env.API_KEY,
  jsApi: trimSlash(process.env.JS_API_URL || "https://hoon-js-api.onrender.com"),
  pythonApi: trimSlash(process.env.PYTHON_API_URL || "https://hoon-python-api.onrender.com"),
  botName: process.env.BOT_NAME || "TESSA DOWNLOADER BOT",
  maxFileBytes: Math.max(1, Number(process.env.MAX_FILE_SIZE_MB || 48)) * 1024 * 1024
};
