import { useState, useRef, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Bot, X, ChevronDown, Loader2 } from "lucide-react";
import {
  enableAimbotVisible, disableAimbotVisible,
  enableSpinBot, disableSpinBot, setSpinSpeed,
} from "@/lib/cheatApi";

// Dynamic host — works on localhost AND network IP
const HOST = window.location.hostname;
const PY = (port: number) => `http://${HOST}:${port}`;
const CS = `http://${HOST}:1818`;

interface AimbotAiState {
  spinBot: boolean;
  spinEnabled: boolean;
  spinSpeed: number;
  keybind: string;
  spinKeybind: string;
}

interface AimbotAiSectionProps {
  index: number;
  state: AimbotAiState;
  setState: React.Dispatch<React.SetStateAction<AimbotAiState>>;
}

const AimbotAiSection = ({ index, state, setState }: AimbotAiSectionProps) => {
  const [showKeyMenu, setShowKeyMenu] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [spinBusy, setSpinBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const keyGroups = {
    SYSTEM: ["NONE","CTRL","ALT","SHIFT","TAB","CAPS","SPACE","ENTER","ESC"],
    ALPHA: ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    NUMERIC: ["1","2","3","4","5","6","7","8","9","0"],
    FUNCTION: ["F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],
    NAVIGATION: ["UP","DOWN","LEFT","RIGHT","HOME","END","PGUP","PGDN","INS","DEL"],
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
          id: "aimbot_visible",
          key: key,
          url: `${CS}/aimbot/visible`,
          state: state.spinBot
        })
      });
    } catch (e) {
      console.error("Global keybind manager offline");
    }
  };

  const handleSelectSpinKey = async (key: string) => {
    setState(prev => ({ ...prev, spinKeybind: key === "NONE" ? "—" : key }));
    setActiveMenu(null);

    // Register with global keybind manager
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "spinbot",
          key: key,
          url: `${CS}/spinbot`,
          state: state.spinEnabled
        })
      });
    } catch (e) {
      console.error("Global keybind manager offline");
    }
  };

  const KeybindSelector = ({ currentKey, onSelect, id }: { currentKey: string, onSelect: (k: string) => void, id: string }) => {
    const isOpen = activeMenu === id;
    return (
      <div className="relative">
        <button onClick={() => setActiveMenu(isOpen ? null : id)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md surface-3 border transition-all duration-300 group ${isOpen ? "border-primary shadow-[0_0_10px_rgba(154,230,10,0.1)]" : "border-border/60 hover:border-primary/40"}`}>
          <kbd className="text-[9px] font-mono font-bold text-foreground min-w-[20px] text-center uppercase">{currentKey}</kbd>
          <ChevronDown className={`w-2.5 h-2.5 transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
        </button>
        {isOpen && (
          <div ref={menuRef} className="absolute bottom-full right-0 mb-2 z-[60] w-[220px] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 animate-fade-in backdrop-blur-xl">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border">
              <span className="text-[9px] font-mono text-primary tracking-widest uppercase">KEYBIND</span>
              <button onClick={() => setActiveMenu(null)} className="text-muted-foreground hover:text-foreground"><X className="w-2.5 h-2.5" /></button>
            </div>
            <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
              {Object.entries(keyGroups).map(([group, keys]) => (
                <div key={group} className="space-y-1">
                  <div className="text-[7px] font-mono text-muted-foreground/60 tracking-widest uppercase pl-0.5">{group}</div>
                  <div className="grid grid-cols-4 gap-1">
                    {keys.map((k) => (
                      <button key={k} onClick={() => { onSelect(k); setActiveMenu(null); }}
                        className={`h-6 rounded flex items-center justify-center text-[8px] font-mono font-bold transition-all ${
                          k === "NONE" ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20"
                          : currentKey === k ? "bg-primary text-primary-foreground shadow-[0_0_5px_rgba(154,230,10,0.3)]"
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
    );
  };

  // STATUS → AimbotVisible
  const handleStatusChange = async (val: boolean) => {
    if (isBusy) return;
    setIsBusy(true);
    const result = val ? await enableAimbotVisible() : await disableAimbotVisible();
    if (result.success) {
      setState(prev => ({ ...prev, spinBot: val }));
      // Sync state with global keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "aimbot_visible", state: val })
      }).catch(() => {});
    }
    setIsBusy(false);
  };

  // SPIN BOT toggle
  const handleSpinBotChange = async (val: boolean) => {
    if (spinBusy) return;
    setSpinBusy(true);
    const result = val ? await enableSpinBot() : await disableSpinBot();
    if (result.success) {
      setState(prev => ({ ...prev, spinEnabled: val }));
      // Sync state with global keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "spinbot", state: val })
      }).catch(() => {});
    }
    setSpinBusy(false);
  };

  // SPIN SPEED — debounced on release
  const handleSpinSpeedChange = (val: number) => {
    setState(prev => ({ ...prev, spinSpeed: val }));
  };
  const handleSpinSpeedCommit = async (val: number) => {
    await setSpinSpeed(val);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowKeyMenu(false);
        setActiveMenu(null);
      }
    };
    if (showKeyMenu || activeMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showKeyMenu, activeMenu]);

  return (
    <div className="panel-raised panel-hover p-5 animate-slide-up grain relative" style={{ animationDelay: `${index * 60}ms` }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full transition-colors ${state.spinBot ? "bg-yellow-400 animate-pulse-soft" : "bg-muted-foreground/30"}`} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              {state.spinBot ? "AI ACTIVE" : "STANDBY"}
            </span>
          </div>
          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
            AIMBOT <span className="text-yellow-400">AI</span>
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Small Safe Box */}
          <div className="px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest bg-status-green/10 border-status-green/30 text-status-green">
            SAFE
          </div>
          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
            {isBusy ? <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" /> : <Bot className={`w-4 h-4 ${state.spinBot ? "text-yellow-400" : "text-muted-foreground"}`} />}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {/* STATUS */}
        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
          <div className="flex items-center gap-2.5">
            <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${state.spinBot ? "text-yellow-400" : "text-muted-foreground/50"}`}>
              {state.spinBot ? "ENABLED" : "DISABLED"}
            </span>
            <Switch checked={state.spinBot} onCheckedChange={handleStatusChange} disabled={isBusy} />
          </div>
        </div>

        {/* SPIN BOT + SPIN SPEED */}
        <div className="p-3 rounded-lg surface-2 border border-border/60 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">SPIN BOT</span>
              <KeybindSelector id="spinBot" currentKey={state.spinKeybind} onSelect={(k) => setState(prev => ({ ...prev, spinKeybind: k === "NONE" ? "—" : k }))} />
              {/* RISKY Badge */}
              <div className="px-1.5 py-0.5 rounded border text-[7px] font-mono uppercase tracking-widest bg-red-500/10 border-red-500/30 text-red-500">
                RISKY
              </div>
            </div>
            <div className="flex items-center gap-2">
              {spinBusy && <Loader2 className="w-3 h-3 text-yellow-400 animate-spin" />}
              <span className={`text-[9px] font-mono uppercase tracking-widest transition-colors ${state.spinEnabled ? "text-yellow-400" : "text-muted-foreground/40"}`}>
                {state.spinEnabled ? "ON" : "OFF"}
              </span>
              <Switch className="scale-75 origin-right" checked={state.spinEnabled} onCheckedChange={handleSpinBotChange} disabled={spinBusy} />
            </div>
          </div>

          <div className="h-px bg-border/50" />

          <div className={`space-y-1.5 transition-opacity duration-200 ${state.spinEnabled ? "opacity-100" : "opacity-35 pointer-events-none"}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">SPIN SPEED</span>
              <span className={`text-[10px] font-mono font-bold tabular-nums ${state.spinEnabled ? "text-yellow-400" : "text-muted-foreground/40"}`}>{state.spinSpeed}</span>
            </div>
            <div className="relative h-4 flex items-center">
              <div className="absolute w-full h-1 rounded-full bg-border overflow-hidden">
                <div className="h-full rounded-full transition-all duration-100"
                  style={{ width: `${(state.spinSpeed / 20) * 100}%`, background: "linear-gradient(90deg, hsl(45 95% 50%), hsl(50 100% 60%))", boxShadow: state.spinEnabled ? "0 0 6px rgba(250,204,21,0.5)" : "none" }} />
              </div>
              <input type="range" min={0} max={20} value={state.spinSpeed}
                onChange={(e) => handleSpinSpeedChange(Number(e.target.value))}
                onMouseUp={(e) => handleSpinSpeedCommit(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => handleSpinSpeedCommit(Number((e.target as HTMLInputElement).value))}
                className="relative w-full h-1 appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-yellow-400 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-yellow-400 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-background [&::-moz-range-thumb]:cursor-pointer" />
            </div>
            <div className="flex justify-between text-[8px] font-mono text-muted-foreground/30 tracking-widest">
              <span>0</span><span>5</span><span>10</span><span>15</span><span>20</span>
            </div>
          </div>
        </div>

        {/* KEYBIND */}
        <div className="relative">
          <button onClick={() => setShowKeyMenu(!showKeyMenu)}
            className={`w-full flex items-center justify-between p-3 rounded-lg surface-2 border transition-all duration-300 group ${showKeyMenu ? "border-primary shadow-[0_0_15px_rgba(154,230,10,0.15)]" : "border-border/60 hover:border-primary/40"}`}>
            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">KEYBIND</span>
            <span className="flex items-center gap-2 text-[11px] font-mono">
              <kbd className="px-2 py-0.5 rounded bg-background border border-border text-foreground min-w-[28px] text-center uppercase group-hover:border-primary/50 transition-colors">{state.keybind}</kbd>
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
                        <button key={k} onClick={() => handleSelectKey(k)}
                          className={`h-8 rounded-md flex items-center justify-center text-[9px] font-mono font-bold transition-all ${k === "NONE" ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20 mb-1" : state.keybind === k ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(154,230,10,0.4)]" : "bg-surface-2 hover:bg-primary/20 hover:text-primary text-muted-foreground border border-border"}`}>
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

        {/* AI LEGIT BUTTON */}
        <button
          onClick={() => {
            // Show notification
            const event = new CustomEvent('showNotification', {
              detail: { message: "FEATURE COMING SOON !!!", title: "AI LEGIT", color: "yellow" }
            });
            window.dispatchEvent(event);
          }}
          className="w-full py-3 rounded-lg surface-2 border border-border/60 hover:border-yellow-400/40 transition-all duration-300 group active:scale-[0.98]"
        >
          <div className="flex items-center justify-center gap-2">
            <Bot className="w-4 h-4 text-yellow-400 group-hover:animate-pulse" />
            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground group-hover:text-yellow-400 transition-colors">
              AI LEGIT
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default AimbotAiSection;
