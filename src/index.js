require("dotenv").config();
const { bot } = require("./bot");

async function main() {
  await bot.api.setMyCommands([
    { command: "start", description: "Start the downloader bot" },
    { command: "help", description: "How to use the bot" },
    { command: "about", description: "About this bot" },
    { command: "ping", description: "Check bot status" }
  ]);
  await bot.start({
    onStart: (info) => console.log(`@ ${info.username} is running`),
    allowed_updates: ["message"]
  });
}

main().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});

process.once("SIGINT", () => bot.stop());
process.once("SIGTERM", () => bot.stop());
