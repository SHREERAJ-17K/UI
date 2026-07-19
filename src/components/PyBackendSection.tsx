/**
 * PyBackendSection — reusable card for Python Flask backend features.
 * Has MODULE (load) + STATUS (enable/disable) + KEYBIND.
 * Calls load/enable/disable endpoints on the given base URL.
 */
import { useState, useRef, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Sparkles, X, ChevronDown, Loader2 } from "lucide-react";

// Dynamic host — works on localhost AND network IP
const HOST = window.location.hostname;
const PY = (port: number) => `http://${HOST}:${port}`;

interface PyBackendSectionProps {
  title: string;
  index: number;
  color?: "primary" | "yellow" | "red" | "blue";
  baseUrl: string;        // e.g. "http://localhost:5002/sniper/scope"
  state: { loaded: boolean, enabled: boolean, keybind: string };
  setState: (newState: Partial<{ loaded: boolean, enabled: boolean, keybind: string }>) => void;
  triggerNotif: (msg: string, title?: string, color?: string) => void;
}

const PyBackendSection = ({ title, index, color = "primary", baseUrl, state, setState, triggerNotif }: PyBackendSectionProps) => {
  const { loaded, enabled, keybind } = state;
  const [loadBusy,   setLoadBusy]   = useState(false);
  const [enableBusy, setEnableBusy] = useState(false);
  const [showKeyMenu, setShowKeyMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const colorMap: Record<string, string> = {
    primary: "text-primary",
    yellow:  "text-yellow-400",
    red:     "text-red-400",
    blue:    "text-blue-400",
  };
  const dotMap: Record<string, string> = {
    primary: "bg-primary",
    yellow:  "bg-yellow-400",
    red:     "bg-red-400",
    blue:    "bg-blue-400",
  };
  const col = colorMap[color] ?? colorMap.primary;
  const dot = dotMap[color]   ?? dotMap.primary;

  // Check if this is a risky feature
  const riskyFeatures = ["AIMBOT RAGE", "SPIN BOT", "WALL HACK", "SPEED HACK", "CAMERA HACK", "FAST RELOAD"];
  const isRisky = riskyFeatures.some(f => title.includes(f));

  const call = async (endpoint: string): Promise<{ success: boolean; message: string }> => {
    try {
      // 8s timeout per call — prevents infinite "LOADING..." on mobile/LAN
      const r = await fetch(`${baseUrl}/${endpoint}`, {
        method: "POST",
        signal: AbortSignal.timeout(8000),
      });
      return await r.json();
    } catch {
      return { success: false, message: "BACKEND OFFLINE" };
    }
  };

  const handleModuleChange = async (val: boolean) => {
    if (loadBusy) return;
    if (val) {
      setLoadBusy(true);
      const r = await call("load");
      if (r.success) {
        setState({ loaded: true });
        triggerNotif(`${title} MODULE LOADED`, "MODULE", "primary");
      }
      else triggerNotif(r.message, "LOAD ERROR", "red");
      setLoadBusy(false);
    } else {
      if (enabled) {
        setEnableBusy(true);
        const disableResult = await call("disable");
        if (disableResult.success) {
          setState({ enabled: false });
        }
        setEnableBusy(false);
      }
      setLoadBusy(true);
      const unloadResult = await call("unload");
      if (unloadResult.success) {
        triggerNotif(`${title} MODULE UNLOADED`, "MODULE", "primary");
      }
      setState({ loaded: false, enabled: false });
      setLoadBusy(false);
    }
  };

  const handleStatusChange = async (val: boolean) => {
    if (enableBusy || !loaded) return;
    setEnableBusy(true);
    const r = await call(val ? "enable" : "disable");
    if (r.success) {
      setState({ enabled: val });
      triggerNotif(`${title} ${val ? 'ENABLED' : 'DISABLED'}`, "STATUS", "primary");
      // Sync state with global keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: title.toLowerCase().replace(/\s+/g, '_'), state: val })
      }).catch(() => {});
    }
    else triggerNotif(r.message, "STATUS ERROR", "red");
    setEnableBusy(false);
  };

  const handleKeybindChange = async (key: string) => {
    const displayKey = key === "NONE" ? "—" : key;
    setState({ keybind: displayKey });
    
    // Register with global keybind manager
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: title.toLowerCase().replace(/\s+/g, '_'),
          key: key,
          url: baseUrl,
          state: enabled
        })
      });
    } catch (e) {
      console.error("Failed to register keybind:", e);
    }
  };

  const keyGroups = {
    SYSTEM: ["NONE","CTRL","ALT","SHIFT","TAB","CAPS","SPACE","ENTER","ESC"],
    ALPHA:  ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    NUMERIC:["1","2","3","4","5","6","7","8","9","0"],
    FUNCTION:["F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],
    NAVIGATION:["UP","DOWN","LEFT","RIGHT","HOME","END","PGUP","PGDN","INS","DEL"],
  };

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowKeyMenu(false);
    };
    if (showKeyMenu) document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showKeyMenu]);

  const active = loaded && enabled;

  return (
    <div className="panel-raised panel-hover p-5 animate-slide-up grain relative" style={{ animationDelay: `${index * 60}ms` }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${active ? `${dot} animate-pulse-soft` : loaded ? dot : "bg-muted-foreground/30"}`} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              {active ? "RUNNING" : loaded ? "LOADED" : "STANDBY"}
            </span>
          </div>
          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
            {title.split(" ").map((w, i) => (
              <span key={i} className={i > 0 ? col : ""}>{i === 0 ? w : ` ${w}`}</span>
            ))}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Small Safe/Risk Box */}
          <div className={`px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest ${
            isRisky 
              ? "bg-red-500/10 border-red-500/30 text-red-500" 
              : "bg-status-green/10 border-status-green/30 text-status-green"
          }`}>
            {isRisky ? "RISKY" : "SAFE"}
          </div>
          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
            {(loadBusy || enableBusy)
              ? <Loader2 className={`w-4 h-4 ${col} animate-spin`} />
              : <Sparkles className={`w-4 h-4 ${active ? col : "text-muted-foreground"}`} />
            }
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {/* MODULE */}
        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">MODULE</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${loaded ? col : "text-muted-foreground/50"}`}>
              {loaded ? "LOADED" : "OFF"}
            </span>
            <Switch checked={loaded} onCheckedChange={handleModuleChange} disabled={loadBusy} />
          </div>
        </div>

        {/* STATUS */}
        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${enabled ? "text-status-green" : "text-muted-foreground/50"}`}>
              {enabled ? "ENABLED" : "DISABLED"}
            </span>
            <Switch checked={enabled} onCheckedChange={handleStatusChange} disabled={enableBusy || !loaded} />
          </div>
        </div>

        {/* KEYBIND */}
        <div className="relative">
          <button onClick={() => setShowKeyMenu(!showKeyMenu)}
            className={`w-full flex items-center justify-between p-3 rounded-lg surface-2 border transition-all duration-300 group ${showKeyMenu ? "border-primary shadow-[0_0_15px_rgba(154,230,10,0.15)]" : "border-border/60 hover:border-primary/40"}`}>
            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">KEYBIND</span>
            <span className="flex items-center gap-2 text-[11px] font-mono">
              <kbd className="px-2 py-0.5 rounded bg-background border border-border text-foreground min-w-[28px] text-center uppercase group-hover:border-primary/50 transition-colors">{keybind}</kbd>
              <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${showKeyMenu ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
            </span>
          </button>
          {showKeyMenu && (
            <div ref={menuRef} className="absolute bottom-full left-0 right-0 mb-2 z-[60] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 animate-fade-in backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
                <span className="text-[10px] font-mono text-primary tracking-widest uppercase">SELECT KEYBIND</span>
                <button onClick={() => setShowKeyMenu(false)} className="text-muted-foreground hover:text-foreground"><X className="w-3 h-3" /></button>
              </div>
              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1 scrollbar-thin">
                {Object.entries(keyGroups).map(([group, keys]) => (
                  <div key={group} className="space-y-1.5">
                    <div className="text-[8px] font-mono text-muted-foreground/60 tracking-[0.2em] uppercase pl-1">{group}</div>
                    <div className="grid grid-cols-4 gap-1.5">
                    {keys.map((k) => (
                      <button key={k} onClick={() => { handleKeybindChange(k); setShowKeyMenu(false); }}
                        className={`h-8 rounded-md flex items-center justify-center text-[9px] font-mono font-bold transition-all ${
                          k === "NONE" ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20 mb-1"
                          : keybind === k ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(154,230,10,0.4)]"
                          : "bg-surface-2 hover:bg-primary/20 hover:text-primary text-muted-foreground border border-border"}`}>
                        {k}
                      </button>
                    ))}
                  </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PyBackendSection;
