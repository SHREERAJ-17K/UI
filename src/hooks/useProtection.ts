/**
 * useProtection — Anti-tamper, anti-scrape, anti-devtools protection
 * Blocks: DevTools, right-click, view-source, keyboard shortcuts,
 *         HTTrack / wget / curl / scrapers via UA detection,
 *         iframe embedding, text selection, drag, copy.
 * On any violation: shows popup + fires backend screenshot → Discord webhook.
 */

import { useEffect, useRef, useCallback } from "react";

// Dynamic host — works on localhost AND network IP
const SECURITY_ENDPOINT = `http://${window.location.hostname}:5015/security/alert`;

// Known scraper / downloader user-agent fragments
const BLOCKED_UA_FRAGMENTS = [
  "httrack", "wget", "curl", "python-requests", "scrapy",
  "go-http-client", "java/", "libwww", "lwp-", "okhttp",
  "cyotek", "webzip", "teleport", "webcopier", "offline explorer",
  "sitesnagger", "blackwidow", "webstripper", "webwhacker",
  "webmirror", "webdevil", "getright", "getleft", "grabber",
  "mass downloader", "pagesucker", "pavuk", "peach", "pecl_http",
  "pockey", "reget", "sitesucker", "surf", "teleport pro",
  "webault", "webfetch", "webgo", "webinator", "webpix",
  "webreaper", "websauger", "website quester", "websnake",
  "webvac", "webwalk", "webweasel", "webwolf", "webxm",
  "whizbang", "widow", "winhttrack", "xaldon", "zeus",
  "nutch", "archive.org_bot", "ia_archiver", "mj12bot",
  "ahrefsbot", "semrushbot", "dotbot", "blexbot",
];

// Use sessionStorage so it persists across React re-renders but resets on new tab
function hasAlertFired(): boolean {
  return sessionStorage.getItem("__srj_alert__") === "1";
}
function markAlertFired() {
  sessionStorage.setItem("__srj_alert__", "1");
}

export function useProtection(username: string) {
  const popupShownRef = useRef(false);

  const fireAlert = useCallback(
    async (reason: string) => {
      if (hasAlertFired()) return;
      markAlertFired();

      // Show popup immediately — don't wait for backend
      showSecurityPopup();

      // Fire backend with retries — screenshot + webhook
      const payload = {
        reason,
        username: username || "UNKNOWN (NOT LOGGED IN)",
      };

      // Try up to 3 times with 1s delay between attempts
      for (let i = 0; i < 3; i++) {
        try {
          const res = await fetch(SECURITY_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (res.ok) break;
        } catch {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    },
    [username]
  );

  // ── 1. Block scrapers by User-Agent ──────────────────────────────────────
  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    for (const frag of BLOCKED_UA_FRAGMENTS) {
      if (ua.includes(frag)) {
        document.body.innerHTML =
          '<div style="background:#000;color:#ff4444;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;font-size:24px;text-align:center;padding:40px;">⛔ ACCESS DENIED — AUTOMATED TOOLS ARE NOT ALLOWED</div>';
        fireAlert(`BLOCKED UA: ${navigator.userAgent}`);
        return;
      }
    }
  }, [fireAlert]);

  // ── 2. Block iframe embedding ─────────────────────────────────────────────
  useEffect(() => {
    if (window.self !== window.top) {
      try {
        window.top!.location.href = window.self.location.href;
      } catch {
        document.body.innerHTML = "";
      }
      fireAlert("IFRAME EMBEDDING ATTEMPT");
    }
  }, [fireAlert]);

  // ── 3. Disable right-click ────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      e.preventDefault();
      fireAlert("RIGHT-CLICK / CONTEXT MENU");
    };
    document.addEventListener("contextmenu", handler);
    return () => document.removeEventListener("contextmenu", handler);
  }, [fireAlert]);

  // ── 4. Block keyboard shortcuts ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      // F12
      if (k === "f12") { e.preventDefault(); fireAlert("F12 DEVTOOLS"); return; }
      // Ctrl+U (view source)
      if (ctrl && k === "u") { e.preventDefault(); fireAlert("CTRL+U VIEW SOURCE"); return; }
      // Ctrl+S (save page)
      if (ctrl && k === "s") { e.preventDefault(); fireAlert("CTRL+S SAVE PAGE"); return; }
      // Ctrl+Shift+I / Ctrl+Shift+J (devtools)
      if (ctrl && shift && (k === "i" || k === "j")) { e.preventDefault(); fireAlert("DEVTOOLS SHORTCUT"); return; }
      // Ctrl+Shift+C (inspect element)
      if (ctrl && shift && k === "c") { e.preventDefault(); fireAlert("INSPECT ELEMENT"); return; }
      // Ctrl+A (select all)
      if (ctrl && k === "a") { e.preventDefault(); return; }
      // Ctrl+C (copy)
      if (ctrl && k === "c") { e.preventDefault(); return; }
      // Ctrl+P (print)
      if (ctrl && k === "p") { e.preventDefault(); fireAlert("CTRL+P PRINT"); return; }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [fireAlert]);

  // ── 5. Disable text selection & drag ─────────────────────────────────────
  useEffect(() => {
    const noSelect = (e: Event) => e.preventDefault();
    const noDrag   = (e: DragEvent) => e.preventDefault();
    document.addEventListener("selectstart", noSelect);
    document.addEventListener("dragstart",   noDrag);
    return () => {
      document.removeEventListener("selectstart", noSelect);
      document.removeEventListener("dragstart",   noDrag);
    };
  }, []);

  // ── 6. Disable copy / cut ─────────────────────────────────────────────────
  useEffect(() => {
    const block = (e: ClipboardEvent) => e.preventDefault();
    document.addEventListener("copy", block);
    document.addEventListener("cut",  block);
    return () => {
      document.removeEventListener("copy", block);
      document.removeEventListener("cut",  block);
    };
  }, []);

  // ── 7. DevTools open detection (size-based) ───────────────────────────────
  useEffect(() => {
    const THRESHOLD = 160;
    let fired = false;
    const check = () => {
      const widthDiff  = window.outerWidth  - window.innerWidth;
      const heightDiff = window.outerHeight - window.innerHeight;
      if ((widthDiff > THRESHOLD || heightDiff > THRESHOLD) && !fired) {
        fired = true;
        fireAlert("DEVTOOLS OPENED (SIZE DETECTION)");
      }
    };
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [fireAlert]);

  // ── 8. Block view-source:// navigation ───────────────────────────────────
  useEffect(() => {
    if (window.location.protocol === "view-source:") {
      window.location.replace("about:blank");
      fireAlert("VIEW-SOURCE PROTOCOL");
    }
  }, [fireAlert]);
}

// ── Popup UI ─────────────────────────────────────────────────────────────────
function showSecurityPopup() {
  // Remove existing popup if any
  const existing = document.getElementById("__shreeraj_security_popup__");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "__shreeraj_security_popup__";
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 999999;
    background: rgba(0,0,0,0.85);
    backdrop-filter: blur(12px);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Courier New', monospace;
    animation: __fadeIn 0.3s ease;
  `;

  overlay.innerHTML = `
    <style>
      @keyframes __fadeIn { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }
      @keyframes __pulse  { 0%,100% { box-shadow: 0 0 0 0 rgba(255,50,50,0.4); } 50% { box-shadow: 0 0 0 20px rgba(255,50,50,0); } }
    </style>
    <div style="
      background: #0d0d0d;
      border: 2px solid #ff3232;
      border-radius: 16px;
      padding: 40px 48px;
      max-width: 520px;
      width: 90%;
      text-align: center;
      animation: __pulse 2s infinite;
    ">
      <div style="font-size:48px; margin-bottom:16px;">⛔</div>
      <div style="
        color: #ff3232;
        font-size: 13px;
        letter-spacing: 0.3em;
        text-transform: uppercase;
        font-weight: bold;
        margin-bottom: 8px;
      ">SECURITY VIOLATION DETECTED</div>
      <div style="
        color: #ffffff;
        font-size: 18px;
        font-weight: bold;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        margin-bottom: 20px;
        line-height: 1.5;
      ">⚠️ IF YOU TRY TO ABUSE OUR CHEATS<br>YOUR ACCOUNT MAY GET BANNED !!!</div>
      <div style="
        color: #888;
        font-size: 11px;
        letter-spacing: 0.15em;
        text-transform: uppercase;
        margin-bottom: 28px;
      ">This incident has been reported to SHREERAJ SYSTEMS.<br>A screenshot has been captured and logged.</div>
      <div style="
        background: #1a0000;
        border: 1px solid #ff3232;
        border-radius: 8px;
        padding: 12px 20px;
        color: #ff6666;
        font-size: 10px;
        letter-spacing: 0.2em;
        text-transform: uppercase;
      ">🔴 INCIDENT REPORTED · SCREENSHOT CAPTURED · LOGGED</div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Clicking overlay does NOT close it — it's permanent
  overlay.addEventListener("click", (e) => e.stopPropagation());
}
