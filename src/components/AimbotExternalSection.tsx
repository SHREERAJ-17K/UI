import { useState, useRef, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Sparkles, X, ChevronDown, Loader2 } from "lucide-react";

// Dynamic host — works on localhost AND network IP
const HOST = window.location.hostname;
const PY = (port: number) => `http://${HOST}:${port}`;
const EXT = `http://${HOST}:5001`;

interface AimbotExtState {
  loaded: boolean;
  enabled: boolean;
  keybind: string;
}

interface AimbotExternalSectionProps {
  index: number;
  state: AimbotExtState;
  setState: React.Dispatch<React.SetStateAction<AimbotExtState>>;
}

const AimbotExternalSection = ({ index, state, setState }: AimbotExternalSectionProps) => {
  const [isBusy, setIsBusy] = useState(false);
  const [showKeyMenu, setShowKeyMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const keyGroups = {
    SYSTEM: ["NONE", "CTRL", "ALT", "SHIFT", "TAB", "CAPS", "SPACE", "ENTER", "ESC"],
    ALPHA: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"],
    NUMERIC: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    FUNCTION: ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
    NAVIGATION: ["UP", "DOWN", "LEFT", "RIGHT", "HOME", "END", "PGUP", "PGDN", "INS", "DEL"]
  };

  const handleSelectKey = async (key: string) => {
    const displayKey = key === "NONE" ? "—" : key;
    setState(prev => ({ ...prev, keybind: displayKey }));
    setShowKeyMenu(false);
    
    // Register with global keybind manager
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "aimbot_external",
          key: key,
          url: `${EXT}/aimbot`,
          state: state.enabled
        })
      });
    } catch (e) {
      console.error("Global keybind manager offline");
    }

    // Keep the local one too for backward compatibility if needed, 
    // though the global one will now handle it.
    try {
      await fetch(`${EXT}/aimbot/keybind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: key === "NONE" ? "NONE" : key })
      });
    } catch (e) {}
  };

  const callApi = async (action: 'load' | 'enable' | 'disable' | 'unload') => {
    setIsBusy(true);
    let success = false;
    try {
      const response = await fetch(`${EXT}/aimbot/${action}`, {
        method: 'POST',
      });
      const data = await response.json();
      if (data.success) {
        success = true;
        if (action === 'load') setState(prev => ({ ...prev, loaded: true, enabled: false })); // Reset enable when loading
        if (action === 'enable') setState(prev => ({ ...prev, enabled: true }));
        if (action === 'disable' || action === 'unload') setState(prev => ({ ...prev, enabled: false }));
        if (action === 'unload') setState(prev => ({ ...prev, loaded: false }));
      } else {
        alert(data.message);
        if (action === 'load') setState(prev => ({ ...prev, loaded: false, enabled: false }));
        if (action === 'enable') setState(prev => ({ ...prev, enabled: false }));
        if (action === 'disable' || action === 'unload') setState(prev => ({ ...prev, loaded: false, enabled: false }));
      }
    } catch (error) {
      if (action !== 'unload') {
        alert("BACKEND OFFLINE - RESTART START.BAT");
      }
    } finally {
      setIsBusy(false);
    }
    return success;
  };

  const handleModuleChange = async (val: boolean) => {
    if (isBusy) return;
    if (val) {
      await callApi('load');
    } else {
      if (state.enabled) {
        await callApi('disable');
      }
      await callApi('unload');
      setState(prev => ({ ...prev, loaded: false, enabled: false }));
    }
  };

  const handleStatusChange = async (val: boolean) => {
    if (isBusy || !state.loaded) return;
    const success = await callApi(val ? 'enable' : 'disable');
    if (!success) return;

    // Sync with manager only after successful state change
    fetch(`${PY(5013)}/keybind/sync_state`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "aimbot_external", state: val })
    }).catch(() => {});
  };

  // Sync state with backend periodically (for keybind toggles)
  useEffect(() => {
    const sync = setInterval(async () => {
      try {
        const res = await fetch(`${EXT}/aimbot/status`);
        const data = await res.json();
        if (data.loaded !== state.loaded || data.enabled !== state.enabled) {
          setState(prev => ({ 
            ...prev, 
            loaded: data.loaded, 
            enabled: data.enabled 
          }));
        }
      } catch {
        // backend offline
      }
    }, 1000);
    return () => clearInterval(sync);
  }, [state.loaded, state.enabled]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowKeyMenu(false);
      }
    };
    if (showKeyMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showKeyMenu]);

  const active = state.loaded && state.enabled;

  return (
    <div
      className="panel-raised panel-hover p-5 animate-slide-up grain relative"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start justify-between mb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-status-green animate-pulse-soft" : (state.loaded ? "bg-primary" : "bg-muted-foreground/30")}`} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              {active ? "RUNNING" : (state.loaded ? "LOADED" : "STANDBY")}
            </span>
          </div>
          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
            AIMBOT <span className="text-primary">EXTERNAL</span>
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Small Safe Box */}
          <div className="px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest bg-status-green/10 border-status-green/30 text-status-green">
            SAFE
          </div>
          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
            {isBusy ? (
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            ) : (
              <Sparkles className={`w-4 h-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">MODULE</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${state.loaded ? "text-primary" : "text-muted-foreground/50"}`}>
              {state.loaded ? "LOADED" : "OFF"}
            </span>
            <Switch checked={state.loaded} onCheckedChange={handleModuleChange} disabled={isBusy} />
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest ${state.enabled ? "text-status-green" : "text-muted-foreground/50"}`}>
              {state.enabled ? "ENABLED" : "DISABLED"}
            </span>
            <Switch checked={state.enabled} onCheckedChange={handleStatusChange} disabled={isBusy || !state.loaded} />
          </div>
        </div>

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
                              : (state.keybind === k ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(154,230,10,0.4)]" : "bg-surface-2 hover:bg-primary/20 hover:text-primary text-muted-foreground border border-border")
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
      </div>
    </div>
  );
};

export default AimbotExternalSection;
