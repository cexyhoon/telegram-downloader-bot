const axios = require("axios");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const { Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const config = require("./config");

function classifyUrl(raw) {
  let url;
  try { url = new URL(raw); } catch { throw new Error("লিংকটি সঠিক URL নয়।"); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("শুধু HTTP/HTTPS লিংক দেওয়া যাবে।");
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch") return "facebook";
  if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
  if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") return "youtube";
  if (host === "pinterest.com" || host.endsWith(".pinterest.com") || host === "pin.it") return "pinterest";
  if (host === "soundcloud.com" || host.endsWith(".soundcloud.com")) return "soundcloud";
  return "other";
}

function legacyEndpointFor(platform, url) {
  const encoded = encodeURIComponent(url);
  switch (platform) {
    case "tiktok": return { method: "GET", base: config.pythonApi, path: `/api/tiktok/stream?url=${encoded}`, ext: ".mp4", kind: "video", apiKey: config.apiKey, engine: "Hoon Python API" };
    case "facebook": return { method: "GET", base: config.pythonApi, path: `/api/facebook/download?url=${encoded}`, ext: ".mp4", kind: "video", apiKey: config.apiKey, engine: "Hoon Python API" };
    case "instagram": {
      const isPost = /\/(p|tv)\//i.test(new URL(url).pathname);
      return { method: "GET", base: config.pythonApi, path: `${isPost ? "/instagram/image" : "/instagram/video"}?url=${encoded}`, ext: isPost ? ".jpg" : ".mp4", kind: isPost ? "photo" : "video", apiKey: config.apiKey, engine: "Hoon Python API" };
    }
    case "youtube": return { method: "POST", base: config.pythonApi, path: "/download", data: { url, quality: "best", audio_only: false }, ext: ".mp4", kind: "video", apiKey: config.apiKey, engine: "Hoon Python API" };
    case "pinterest": return { method: "GET", base: config.jsApi, path: `/api/download/mp4?url=${encoded}`, ext: ".mp4", kind: "video", apiKey: config.apiKey, engine: "Hoon JS API" };
    case "soundcloud": return { method: "GET", base: config.jsApi, path: `/soundcloud/download?q=${encoded}`, ext: ".mp3", kind: "audio", apiKey: config.apiKey, engine: "Hoon JS API" };
    default: return null;
  }
}

function universalEndpoint(url) {
  return { method: "POST", base: config.universalApi, path: "/download", data: { url, format: "best", audio_only: false }, ext: ".mp4", kind: "video", apiKey: config.universalApiKey, engine: "Hoon Universal Downloader" };
}

async function streamRoute(route, filePath) {
  const response = await axios({
    method: route.method, url: route.base + route.path, data: route.data,
    headers: { ...(route.apiKey ? { "X-API-Key": route.apiKey } : {}), "User-Agent": "HoonTelegramDownloader/1.1", ...(route.data ? { "Content-Type": "application/json" } : {}) },
    responseType: "stream", timeout: config.downloadTimeoutMs, maxRedirects: 5,
    maxContentLength: config.maxFileBytes, maxBodyLength: config.maxFileBytes,
    validateStatus: (status) => status >= 200 && status < 300
  });
  const contentType = String(response.headers["content-type"] || "").toLowerCase();
  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    let body = "";
    for await (const chunk of response.data) body += chunk.toString();
    throw new Error(body.slice(0, 450) || "API থেকে মিডিয়া ফাইল পাওয়া যায়নি।");
  }
  const declared = Number(response.headers["content-length"] || 0);
  if (declared > config.maxFileBytes) {
    response.data.destroy();
    throw new Error(`ফাইলটি Telegram upload limit অতিক্রম করেছে (সর্বোচ্চ ${Math.floor(config.maxFileBytes / 1024 / 1024)} MB)।`);
  }
  let total = 0;
  const limiter = new Transform({
    transform(chunk, encoding, callback) {
      total += chunk.length;
      if (total > config.maxFileBytes) return callback(new Error("ফাইলটি নির্ধারিত সাইজ সীমা অতিক্রম করেছে।"));
      callback(null, chunk);
    }
  });
  try { await pipeline(response.data, limiter, fs.createWriteStream(filePath)); }
  catch (error) { await fsp.rm(filePath, { force: true }).catch(() => {}); throw error; }
  if (!total) { await fsp.rm(filePath, { force: true }).catch(() => {}); throw new Error("API খালি ফাইল পাঠিয়েছে।"); }
  return { filePath, kind: route.kind, size: total, engine: route.engine, ext: route.ext };
}

async function downloadMedia(rawUrl) {
  const platform = classifyUrl(rawUrl);
  const routes = [];
  if (config.universalApi && config.universalApiKey) routes.push(universalEndpoint(rawUrl));
  const legacy = legacyEndpointFor(platform, rawUrl);
  if (legacy) routes.push(legacy);
  if (!routes.length) throw new Error("Universal API configuration missing. Set UNIVERSAL_API_URL and UNIVERSAL_API_KEY.");
  const errors = [];
  for (const route of routes) {
    const filePath = path.join(os.tmpdir(), `hoon-dl-${Date.now()}-${Math.random().toString(16).slice(2)}${route.ext}`);
    try { return { ...(await streamRoute(route, filePath)), platform }; }
    catch (error) {
      await fsp.rm(filePath, { force: true }).catch(() => {});
      const status = error.response?.status ? `HTTP ${error.response.status}: ` : "";
      errors.push(`${route.engine}: ${status}${error.message || "download failed"}`);
    }
  }
  throw new Error(errors.join("\n").slice(0, 900) || "কোনো downloader engine কাজ করেনি।");
}

async function removeFile(filePath) {
  if (filePath) await fsp.rm(filePath, { force: true }).catch(() => {});
}
module.exports = { downloadMedia, removeFile, classifyUrl };
