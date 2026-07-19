/**
 * cheatApi.ts — all calls to C# WebServer on <host>:1818
 * Uses dynamic hostname so it works from any device on the same network.
 */

// Always use the same hostname the panel was opened from.
// - On localhost: resolves to "localhost"   → http://localhost:1818
// - On network:   resolves to "192.168.x.x" → http://192.168.x.x:1818
const HOST = window.location.hostname;
const BASE = `http://${HOST}:1818`;

export interface ApiResult {
  success: boolean;
  message: string;
  value?: boolean | number;
}

export interface ColorData {
  r: number;
  g: number;
  b: number;
  a: number;
}

async function post(endpoint: string, body?: object): Promise<ApiResult> {
  try {
    const res = await fetch(`${BASE}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000), // 8s — prevents hang over LAN from phone
    });
    return await res.json();
  } catch {
    return { success: false, message: "C# DLL NOT RUNNING — INJECT FIRST" };
  }
}

async function get(endpoint: string): Promise<any> {
  try {
    const res = await fetch(`${BASE}${endpoint}`, {
      signal: AbortSignal.timeout(5000), // 5s per status poll
    });
    return await res.json();
  } catch {
    return null;
  }
}

// ── Status ───────────────────────────────────────────────────────────────────
export const getStatus = () => get("/status");

// ── Wait for C# WebServer to come online (polls /status until it responds) ──
export async function waitForDll(timeoutMs = 90000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      // 3000ms timeout per attempt — enough for LAN hops from phone
      const res = await fetch(`${BASE}/status`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return true;
    } catch {
      // not up yet — keep polling silently
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  return false;
}

// ── Master ───────────────────────────────────────────────────────────────────
export const enableCheats  = () => post("/cheats/enable");
export const disableCheats = () => post("/cheats/disable");

// ── Aimbot Visible (Aimbot AI card) ──────────────────────────────────────────
export const enableAimbotVisible  = () => post("/aimbot/visible/enable");
export const disableAimbotVisible = () => post("/aimbot/visible/disable");

// ── Aimbot Rage ───────────────────────────────────────────────────────────────
export const enableAimbotRage  = () => post("/aimbot/rage/enable");
export const disableAimbotRage = () => post("/aimbot/rage/disable");
export const setRageSmooth     = (value: number) => post("/aimbot/rage/smooth", { value });
export const enableRageFov     = () => post("/aimbot/rage/fov/enable");
export const disableRageFov    = () => post("/aimbot/rage/fov/disable");

// ── SpinBot ───────────────────────────────────────────────────────────────────
export const enableSpinBot  = () => post("/spinbot/enable");
export const disableSpinBot = () => post("/spinbot/disable");
export const setSpinSpeed   = (value: number) => post("/spinbot/speed", { value });

// ── ESP ───────────────────────────────────────────────────────────────────────
export const enableEspLine  = () => post("/esp/line/enable");
export const disableEspLine = () => post("/esp/line/disable");
export const enableEspBox   = () => post("/esp/box/enable");
export const disableEspBox  = () => post("/esp/box/disable");
export const enableFov      = () => post("/esp/fov/enable");
export const disableFov     = () => post("/esp/fov/disable");
export const setFovSize     = (value: number) => post("/esp/fov/size", { value });

// ── ESP Colors ───────────────────────────────────────────────────────────────
export const setEspLineColor = (color: ColorData) => post("/esp/line/color", color);
export const setEspBoxColor = (color: ColorData) => post("/esp/box/color", color);
export const setFovColor = (color: ColorData) => post("/esp/fov/color", color);

// ── Streamer Mode ─────────────────────────────────────────────────────────────
export const enableStreamerMode  = () => post("/streamer/enable");
export const disableStreamerMode = () => post("/streamer/disable");

// ── Silent Aim ────────────────────────────────────────────────────────────────
export const enableSilentAim  = () => post("/silentaim/enable");
export const disableSilentAim = () => post("/silentaim/disable");

// ── Mark Teleport ─────────────────────────────────────────────────────────────
export const enableMarkTeleport  = () => post("/markteleport/enable");
export const disableMarkTeleport = () => post("/markteleport/disable");

// ── Helper: get dynamic backend URL for Python services ──────────────────────
export function getPyUrl(port: number): string {
  return `http://${HOST}:${port}`;
}
