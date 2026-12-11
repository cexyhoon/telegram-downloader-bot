require("dotenv").config();
const http = require("node:http");
const { bot } = require("./bot");

const port = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({ status: "ok", service: "tessa-downloader-bot", bot: "running" }));
  }
  res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ status: "not_found" }));
});

async function main() {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "0.0.0.0", resolve);
  });
  console.log(`Health server listening on port ${port}`);

  try {
    await bot.api.setMyCommands([
      { command: "start", description: "Start the downloader bot" },
      { command: "help", description: "How to use the bot" },
      { command: "about", description: "About this bot" },
      { command: "ping", description: "Check bot status" },
      { command: "engines", description: "Check downloader engine status" }
    ]);
    console.log("Telegram command menu synced");
  } catch (error) {
    console.warn("Could not sync Telegram command menu; continuing startup:", error.message);
  }

  bot.start({
    onStart: (info) => console.log(`@ ${info.username} is running`),
    allowed_updates: ["message"]
  }).catch((error) => {
    console.error("Telegram polling failed:", error);
    process.exit(1);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received; shutting down`);
  bot.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

main().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});
