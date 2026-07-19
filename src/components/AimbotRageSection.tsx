import { useState, useRef, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Flame, X, ChevronDown, Loader2 } from "lucide-react";
import { enableAimbotRage, disableAimbotRage, setRageSmooth, enableRageFov, disableRageFov, getStatus } from "@/lib/cheatApi";

// Dynamic host — works on localhost AND network IP
const HOST = window.location.hostname;
const PY = (port: number) => `http://${HOST}:${port}`;
const CS = `http://${HOST}:1818`;

interface AimbotRageState {
  enabled: boolean;
  keybind: string;
  smoothness: number;
  smoothnessKeybind: string;
  rageFov: boolean;
}

interface AimbotRageSectionProps {
  index: number;
  state: AimbotRageState;
  setState: React.Dispatch<React.SetStateAction<AimbotRageState>>;
  triggerNotification: (msg: string, title?: string, color?: string) => void;
  fovEnabled: boolean;
}

const AimbotRageSection = ({ index, state, setState, triggerNotification, fovEnabled }: AimbotRageSectionProps) => {
  const [isBusy, setIsBusy] = useState(false);
  const [rageFovBusy, setRageFovBusy] = useState(false);
  const [showKeyMenu, setShowKeyMenu] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const keyGroups = {
    SYSTEM: ["NONE", "CTRL", "ALT", "SHIFT", "TAB", "CAPS", "SPACE", "ENTER", "ESC"],
    ALPHA: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"],
    NUMERIC: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    FUNCTION: ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
    NAVIGATION: ["UP", "DOWN", "LEFT", "RIGHT", "HOME", "END", "PGUP", "PGDN", "INS", "DEL"],
  };

  const handleSelectKey = async (key: string) => {
    setState(prev => ({ ...prev, keybind: key === "NONE" ? "—" : key }));
    setShowKeyMenu(false);

    // Register with global keybind manager
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "aimbot_rage",
          key: key,
          url: `${CS}/aimbot/rage`,
          state: state.enabled
        })
      });
    } catch (e) {
      console.error("Global keybind manager offline");
    }
  };

  const handleStatusChange = async (val: boolean) => {
    if (isBusy) return;
    setIsBusy(true);
    const result = val ? await enableAimbotRage() : await disableAimbotRage();
    if (result.success) {
      setState(prev => ({ ...prev, enabled: val }));
      // Sync state with global keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "aimbot_rage", state: val })
      }).catch(() => {});
    }
    setIsBusy(false);
  };

  const handleRageFovChange = async (val: boolean) => {
    if (rageFovBusy || !state.enabled) return;
    
    // Check if Aim FOV is enabled before allowing Rage FOV
    if (val && !fovEnabled) {
      triggerNotification("TURN ON AIM FOV TO USE RAGE FOV", "RAGE FOV ERROR", "red");
      return;
    }
    
    setRageFovBusy(true);
    const result = val ? await enableRageFov() : await disableRageFov();
    if (result.success) {
      setState(prev => ({ ...prev, rageFov: val }));
      triggerNotification(
        val ? "RAGE FOV ENABLED - TARGETING ONLY INSIDE FOV CIRCLE" : "RAGE FOV DISABLED - NORMAL RAGE MODE",
        "RAGE FOV",
        "primary"
      );
    } else {
      triggerNotification(result.message || "RAGE FOV TOGGLE FAILED", "ERROR", "red");
    }
    setRageFovBusy(false);
  };

  // Sync with C# backend status
  useEffect(() => {
    const sync = async () => {
      const data = await getStatus();
      if (data && data.rageFovEnabled !== undefined) {
        if (state.rageFov !== data.rageFovEnabled) {
          setState(prev => ({ ...prev, rageFov: data.rageFovEnabled }));
        }
      }
    };
    if (state.enabled) {
      sync();
      const interval = setInterval(sync, 2000);
      return () => clearInterval(interval);
    }
  }, [state.enabled, state.rageFov]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowKeyMenu(false);
        setActiveMenu(null);
      }
    };
    if (showKeyMenu || activeMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showKeyMenu, activeMenu]);

  const smoothnessPercent = state.smoothness;

  return (
    <div
      className="panel-raised panel-hover p-5 animate-slide-up grain relative"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${state.enabled ? "bg-red-400 animate-pulse-soft" : "bg-muted-foreground/30"}`} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              {state.enabled ? "RAGE ACTIVE" : "STANDBY"}
            </span>
          </div>
          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
            AIMBOT <span className="text-red-400">RAGE</span>
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Small Risk Box */}
          <div className="px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest bg-red-500/10 border-red-500/30 text-red-500">
            RISKY
          </div>
          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
            {isBusy ? (
              <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
            ) : (
              <Flame className={`w-4 h-4 ${state.enabled ? "text-red-400" : "text-muted-foreground"}`} />
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {/* Box 1: STATUS (Standalone) */}
        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${state.enabled ? "text-red-400" : "text-muted-foreground/50"}`}>
              {state.enabled ? "ENABLED" : "DISABLED"}
            </span>
            <Switch checked={state.enabled} onCheckedChange={handleStatusChange} disabled={isBusy} />
          </div>
        </div>

        {/* Box 2: AIMBOT SMOOTHNESS (matching Spin Bot layout) */}
        <div className="p-3 rounded-lg surface-2 border border-border/60 space-y-2.5">
          {/* AIMBOT SMOOTHNESS */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">
              AIMBOT SMOOTHNESS
            </span>
            <div className="flex items-center gap-2.5">
              <span className={`text-[9px] font-mono uppercase tracking-widest transition-colors ${state.enabled ? "text-red-400" : "text-muted-foreground/40"}`}>
                {state.enabled ? "ON" : "OFF"}
              </span>
              {/* Dummy switch to match visual layout of Spin Bot box */}
              <Switch className="scale-75 origin-right opacity-50" checked={state.enabled} disabled={true} />
            </div>
          </div>

          <div className="h-px bg-border/50" />

          <div className={`space-y-1.5 transition-opacity duration-200 ${state.enabled ? "opacity-100" : "opacity-35 pointer-events-none"}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">SMOOTH VALUE</span>
              <span className={`text-[10px] font-mono font-bold tabular-nums transition-colors ${state.enabled ? "text-red-400" : "text-muted-foreground/60"}`}>
                {state.smoothness}
              </span>
            </div>

            {/* Track + thumb */}
            <div className="relative h-4 flex items-center">
              <div className="absolute w-full h-1 rounded-full bg-border overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${smoothnessPercent}%`,
                    background: state.enabled
                      ? "linear-gradient(90deg, hsl(0 80% 55%), hsl(0 90% 65%))"
                      : "hsl(var(--border))",
                    boxShadow: state.enabled ? "0 0 6px rgba(248,113,113,0.5)" : "none",
                  }}
                />
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={state.smoothness}
                onChange={(e) => setState(prev => ({ ...prev, smoothness: Number(e.target.value) }))}
                onMouseUp={(e) => setRageSmooth(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => setRageSmooth(Number((e.target as HTMLInputElement).value))}
                className="relative w-full h-1 appearance-none bg-transparent cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-3
                  [&::-webkit-slider-thumb]:h-3
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-red-400
                  [&::-webkit-slider-thumb]:border-2
                  [&::-webkit-slider-thumb]:border-background
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:w-3
                  [&::-moz-range-thumb]:h-3
                  [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-red-400
                  [&::-moz-range-thumb]:border-2
                  [&::-moz-range-thumb]:border-background
                  [&::-moz-range-thumb]:cursor-pointer"
              />
            </div>
            <div className="flex justify-between text-[8px] font-mono text-muted-foreground/30 tracking-widest">
              <span>1</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>
        </div>

        {/* Box 3: KEYBIND (Standalone) */}
        <div className="relative">
          <button
            onClick={() => setShowKeyMenu(!showKeyMenu)}
            className={`w-full flex items-center justify-between p-3 rounded-lg surface-2 border transition-all duration-300 group ${
              showKeyMenu ? "border-primary shadow-[0_0_15px_rgba(154,230,10,0.15)]" : "border-border/60 hover:border-primary/40"
            }`}
          >
            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">KEYBIND</span>
            <span className="flex items-center gap-2 text-[11px] font-mono">
              <kbd className="px-2 py-0.5 rounded bg-background border border-border text-foreground min-w-[28px] text-center uppercase group-hover:border-primary/50 transition-colors">
                {state.keybind}
              </kbd>
              <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${showKeyMenu ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
            </span>
          </button>

          {showKeyMenu && (
            <div
              ref={menuRef}
              className="absolute bottom-full left-0 right-0 mb-2 z-[60] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 animate-fade-in backdrop-blur-xl"
            >
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
                <span className="text-[10px] font-mono text-primary tracking-widest uppercase">SELECT KEYBIND</span>
                <button onClick={() => setShowKeyMenu(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1 scrollbar-thin">
                {Object.entries(keyGroups).map(([group, keys]) => (
                  <div key={group} className="space-y-1.5">
                    <div className="text-[8px] font-mono text-muted-foreground/60 tracking-[0.2em] uppercase pl-1">{group}</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {keys.map((k) => (
                        <button
                          key={k}
                          onClick={() => handleSelectKey(k)}
                          className={`h-8 rounded-md flex items-center justify-center text-[9px] font-mono font-bold transition-all ${
                            k === "NONE"
                              ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20 mb-1"
                              : state.keybind === k
                              ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(154,230,10,0.4)]"
                              : "bg-surface-2 hover:bg-primary/20 hover:text-primary text-muted-foreground border border-border"
                          }`}
                        >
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

        {/* Box 4: RAGE FOV BUTTON (matching AI LEGIT layout) */}
        <button
          onClick={() => handleRageFovChange(!state.rageFov)}
          disabled={rageFovBusy || !state.enabled || !fovEnabled}
          className={`w-full py-3 rounded-lg surface-2 border transition-all duration-300 group active:scale-[0.98] ${
            state.rageFov 
              ? "border-red-400/60 bg-red-400/5" 
              : "border-border/60 hover:border-red-400/40"
          } ${(!state.enabled || !fovEnabled || rageFovBusy) ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <div className="flex items-center justify-center gap-2">
            {rageFovBusy ? (
              <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
            ) : (
              <Flame className={`w-4 h-4 ${state.rageFov ? "text-red-400 animate-pulse" : "text-red-400 group-hover:animate-pulse"}`} />
            )}
            <span className={`text-xs font-bricolage font-bold uppercase tracking-wide transition-colors ${
              state.rageFov 
                ? "text-red-400" 
                : "text-secondary-foreground group-hover:text-red-400"
            }`}>
              RAGE FOV
            </span>
            <span className={`text-[9px] font-mono uppercase tracking-widest transition-colors ${
              state.rageFov ? "text-red-400" : "text-muted-foreground/50"
            }`}>
              {state.rageFov ? "ON" : "OFF"}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default AimbotRageSection;
