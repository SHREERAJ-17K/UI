/**
 * Vite security middleware — intercepts ALL requests.
 * On scraper UA: returns 403 + fires Discord webhook directly from Node.js
 * + calls Python backend for screenshot.
 * NO IP caching — fires every single time.
 */

import type { Plugin, Connect } from "vite";
import type { IncomingMessage, ServerResponse } from "http";
import http from "http";
import https from "https";

const DISCORD_WEBHOOK =
  "https://discord.com/api/webhooks/1504838370533310484/Qm95M-ggLMhGjnvhhxyeVnXDt2zxJB-029oX7Mu4Lbr04zLtNRhkL5GJO_wM_AEHJBPV";

const PYTHON_ALERT = "http://localhost:5015/security/alert";

// Every fragment that should trigger a block
const BLOCKED_UA = [
  "httrack", "winhttrack",
  "wget/",
  "curl/",
  "python-requests", "python-urllib", "python/",
  "scrapy",
  "go-http-client",
  "java/",
  "libwww", "lwp-",
  "okhttp",
  "cyotek",
  "webzip",
  "teleport",
  "webcopier",
  "offline explorer",
  "sitesnagger",
  "blackwidow",
  "webstripper",
  "webwhacker",
  "webmirror",
  "webdevil",
  "getright",
  "getleft",
  "grabber",
  "mass downloader",
  "pagesucker",
  "pavuk",
  "reget",
  "sitesucker",
  "teleport pro",
  "webault", "webfetch", "webgo", "webinator", "webpix",
  "webreaper", "websauger", "websnake", "webvac", "webwalk",
  "webweasel", "webwolf", "whizbang", "widow", "xaldon", "zeus",
  "nutch", "ia_archiver", "mj12bot", "ahrefsbot", "semrushbot",
  "dotbot", "blexbot", "archive.org_bot", "peach", "pecl_http",
  "winhttp", "apache-httpclient", "php/", "ruby", "perl/", "libcurl",
];

// ── Send directly to Discord from Node.js (no Python needed) ─────────────────
function fireDiscordWebhook(ip: string, ua: string, path: string) {
  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const body = JSON.stringify({
    embeds: [{
      title: "🚨 SCRAPER DETECTED — SHREERAJ SYSTEMS",
      description: [
        "**💀 𝕾𝖍𝖗𝖊𝖊𝖗𝖆𝖏 𝕾𝖞𝖘𝖙𝖊𝖒𝖘 — 𝕾𝖊𝖈𝖚𝖗𝖎𝖙𝖞 𝕬𝖑𝖊𝖗𝖙 💀**",
        "",
        "**⛔ AUTOMATED TOOL BLOCKED ⛔**",
        `**🌐 IP ADDRESS :** \`${ip}\``,
        `**🤖 USER-AGENT :** \`${ua.slice(0, 200)}\``,
        `**📂 PATH       :** \`${path}\``,
        `**🕐 TIME       :** \`${now}\``,
        "",
        "**⚠️ IF YOU TRY TO ABUSE OUR CHEATS YOUR ACCOUNT MAY GET BANNED !!!**",
      ].join("\n"),
      color: 16711680,
      footer: { text: `SHREERAJ SECURITY SYSTEM · ${now}` },
    }],
  });

  const url = new URL(DISCORD_WEBHOOK);
  const req = https.request({
    hostname: url.hostname,
    path: url.pathname + url.search,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
    },
  }, (res) => {
    console.log(`[SECURITY] Discord webhook response: ${res.statusCode}`);
  });

  req.on("error", (e) => {
    console.log(`[SECURITY] Discord webhook error: ${e.message}`);
  });

  req.write(body);
  req.end();
}

// ── Also call Python for screenshot ──────────────────────────────────────────
function firePythonScreenshot(ip: string, ua: string) {
  const body = JSON.stringify({
    reason: `SCRAPER TOOL DETECTED FROM IP: ${ip}`,
    username: `IP: ${ip}`,
    ua,
  });

  const req = http.request({
    hostname: "localhost",
    port: 5015,
    path: "/security/alert",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
    },
  }, (res) => {
    console.log(`[SECURITY] Python screenshot response: ${res.statusCode}`);
  });

  req.on("error", (e) => {
    console.log(`[SECURITY] Python backend unreachable: ${e.message}`);
  });

  req.write(body);
  req.end();
}

export function securityPlugin(): Plugin {
  return {
    name: "shreeraj-security",
    configureServer(server) {
      server.middlewares.use(
        (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
          const rawUA = req.headers["user-agent"] || "";
          const ua    = rawUA.toLowerCase();
          const ip    =
            ((req.headers["x-forwarded-for"] as string) || "")
              .split(",")[0].trim() ||
            req.socket?.remoteAddress ||
            "UNKNOWN";
          const reqPath = req.url || "/";

          // Skip Vite internal HMR paths
          if (
            reqPath.startsWith("/@vite") ||
            reqPath.startsWith("/__vite") ||
            reqPath.startsWith("/@fs") ||
            reqPath.startsWith("/node_modules")
          ) {
            return next();
          }

          const matched = BLOCKED_UA.find((frag) => ua.includes(frag));

          if (matched) {
            console.log("\n" + "=".repeat(60));
            console.log(`[SECURITY] ⛔ BLOCKED: ${matched.toUpperCase()}`);
            console.log(`[SECURITY] IP:   ${ip}`);
            console.log(`[SECURITY] UA:   ${rawUA.slice(0, 150)}`);
            console.log(`[SECURITY] PATH: ${reqPath}`);
            console.log("=".repeat(60) + "\n");

            // Fire Discord webhook directly from Node (always fires)
            fireDiscordWebhook(ip, rawUA, reqPath);

            // Also call Python for screenshot (best effort)
            firePythonScreenshot(ip, rawUA);

            // Return 403
            res.writeHead(403, { "Content-Type": "text/html; charset=utf-8" });
            res.end(`<!DOCTYPE html>
<html>
<head><title>ACCESS DENIED</title></head>
<body style="background:#000;color:#ff3232;font-family:'Courier New',monospace;
  display:flex;align-items:center;justify-content:center;
  height:100vh;margin:0;text-align:center;padding:20px;">
  <div>
    <div style="font-size:60px;margin-bottom:20px;">⛔</div>
    <div style="font-size:22px;font-weight:bold;letter-spacing:0.2em;margin-bottom:12px;">ACCESS DENIED</div>
    <div style="font-size:14px;color:#ff6666;margin-bottom:20px;">
      Automated tools are not permitted.<br>This incident has been logged and reported.
    </div>
    <div style="font-size:11px;color:#555;border:1px solid #333;padding:10px 20px;border-radius:6px;">
      ⚠️ IF YOU TRY TO ABUSE OUR CHEATS YOUR ACCOUNT MAY GET BANNED !!!
    </div>
  </div>
</body>
</html>`);
            return;
          }

          next();
        }
      );
    },
  };
}
