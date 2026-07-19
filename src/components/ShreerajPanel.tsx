import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  Search,
  ChevronRight,
  Activity,
  Cpu,
  Wifi,
  Bell,
  Zap,
  LogOut,
  Target,
  Eye,
  Crosshair,
  Wind,
  Settings,
  Command,
  Map,
  Dna,
  Terminal,
  MousePointer2,
  Box,
  EyeOff,
  Scan,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  ChevronDown,
  MessageSquare,
  Send,
  Star,
  Menu
} from "lucide-react";
import { HexColorPicker } from "react-colorful";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import AimbotExternalSection from "./AimbotExternalSection";
import AimbotRageSection from "./AimbotRageSection";
import AimbotAiSection from "./AimbotAiSection";
import PyBackendSection from "./PyBackendSection";
import { Switch } from "@/components/ui/switch";
import {
  enableCheats, disableCheats,
  enableEspLine, disableEspLine,
  enableEspBox, disableEspBox,
  enableFov, disableFov, setFovSize,
  enableStreamerMode, disableStreamerMode,
  getStatus, waitForDll,
  setEspLineColor, setEspBoxColor, setFovColor,
  enableSilentAim, disableSilentAim,
  enableMarkTeleport, disableMarkTeleport,
  ColorData, getPyUrl
} from "@/lib/cheatApi";

// Dynamic host — works on localhost AND network IP (192.168.x.x)
// All backend calls go to the same host the panel was opened from.
const HOST = window.location.hostname;
const PY = (port: number) => `http://${HOST}:${port}`;
const CS = `http://${HOST}:1818`;

type Tab = "AIMBOT" | "SNIPER" | "VISUALS" | "MISC" | "SETTINGS";

const VisualsTab = ({ 
  isInjected, 
  onInject, 
  streamerMode, 
  setStreamerMode,
  cheatsLoading,
  setCheatsLoading,
  handleToggleCheats,
  triggerNotification,
  fovEnabled,
  setFovEnabled
}: { 
  isInjected: boolean, 
  onInject: () => void, 
  streamerMode: boolean, 
  setStreamerMode: React.Dispatch<React.SetStateAction<boolean>>,
  cheatsLoading: boolean,
  setCheatsLoading: React.Dispatch<React.SetStateAction<boolean>>,
  handleToggleCheats: () => Promise<void>,
  triggerNotification: (msg: string, title?: string, color?: string) => void,
  fovEnabled: boolean,
  setFovEnabled: React.Dispatch<React.SetStateAction<boolean>>
}) => {
  const [aimFovEnabled, setAimFovEnabled] = useState(false);
  const [aimFovValue, setAimFovValue] = useState(90);
  const [injectLoading, setInjectLoading] = useState(false);

  // ESP MENU state — connected to DLL
  const [espLine, setEspLine] = useState(false);
  const [espBox, setEspBox] = useState(false);
  // fovEnabled is now passed as prop from parent
  const [fovValue, setFovValue] = useState(100);
  
  // ESP Color states
  const [espLineColor, setEspLineColorState] = useState<ColorData>({ r: 1, g: 1, b: 1, a: 1 });
  const [espBoxColor, setEspBoxColorState] = useState<ColorData>({ r: 1, g: 1, b: 1, a: 1 });
  const [fovColor, setFovColorState] = useState<ColorData>({ r: 1, g: 1, b: 1, a: 1 });

  // Keybind states for ESP
  const [espLineKey, setEspLineKey] = useState("—");
  const [espBoxKey, setEspBoxKey] = useState("—");
  const [fovKey, setFovKey] = useState("—");

  const keyGroups = {
    SYSTEM: ["NONE","CTRL","ALT","SHIFT","TAB","CAPS","SPACE","ENTER","ESC"],
    ALPHA:  ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    NUMERIC:["1","2","3","4","5","6","7","8","9","0"],
    FUNCTION:["F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],
    NAVIGATION:["UP","DOWN","LEFT","RIGHT","HOME","END","PGUP","PGDN","INS","DEL"],
  };

  // Sync with C# backend status
  useEffect(() => {
    const sync = async () => {
      const data = await getStatus();
      if (data) {
        if (espLine !== data.espLine) setEspLine(data.espLine);
        if (espBox !== data.espBox) setEspBox(data.espBox);
        if (fovEnabled !== data.fovEnabled) setFovEnabled(data.fovEnabled);
        if (fovValue !== data.aimFov) setFovValue(data.aimFov);
        if (streamerMode !== data.streamMode) setStreamerMode(data.streamMode);
        
        if (data.espLineColor && 
            (espLineColor.r !== data.espLineColor.r ||
             espLineColor.g !== data.espLineColor.g ||
             espLineColor.b !== data.espLineColor.b ||
             espLineColor.a !== data.espLineColor.a)) {
          setEspLineColorState(data.espLineColor);
        }
        
        if (data.espBoxColor && 
            (espBoxColor.r !== data.espBoxColor.r ||
             espBoxColor.g !== data.espBoxColor.g ||
             espBoxColor.b !== data.espBoxColor.b ||
             espBoxColor.a !== data.espBoxColor.a)) {
          setEspBoxColorState(data.espBoxColor);
        }
        
        if (data.fovColor && 
            (fovColor.r !== data.fovColor.r ||
             fovColor.g !== data.fovColor.g ||
             fovColor.b !== data.fovColor.b ||
             fovColor.a !== data.fovColor.a)) {
          setFovColorState(data.fovColor);
        }
      }
    };
    sync();
    const interval = setInterval(sync, 2000);
    return () => clearInterval(interval);
  }, [espLine, espBox, fovEnabled, fovValue, streamerMode, espLineColor, espBoxColor, fovColor]);

  const KeybindSelector = ({ currentKey, onSelect, id }: { currentKey: string, onSelect: (k: string) => void, id: string }) => {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md surface-3 border transition-all duration-300 hover:border-primary/40`}>
            <kbd className="text-[9px] font-mono font-bold text-foreground min-w-[20px] text-center uppercase">{currentKey}</kbd>
            <ChevronDown className="w-2.5 h-2.5 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-[220px] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 backdrop-blur-xl"
          side="top"
          align="end"
          sideOffset={8}
        >
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border">
            <span className="text-[9px] font-mono text-primary tracking-widest uppercase">KEYBIND</span>
          </div>
          <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
            {Object.entries(keyGroups).map(([group, keys]) => (
              <div key={group} className="space-y-1">
                <div className="text-[7px] font-mono text-muted-foreground/60 tracking-widest uppercase pl-0.5">{group}</div>
                <div className="grid grid-cols-4 gap-1">
                  {keys.map((k) => (
                    <button key={k} onClick={() => onSelect(k === "NONE" ? "—" : k)}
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
        </PopoverContent>
      </Popover>
    );
  };

  const ColorSelector = ({ 
    currentColor, 
    onSelect, 
    id 
  }: { 
    currentColor: ColorData, 
    onSelect: (c: ColorData) => void, 
    id: string 
  }) => {
    
    const toHex = (c: ColorData) => {
      const r = Math.round(c.r * 255).toString(16).padStart(2, '0');
      const g = Math.round(c.g * 255).toString(16).padStart(2, '0');
      const b = Math.round(c.b * 255).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`;
    };
    
    const fromHex = (hex: string): ColorData => {
      const r = parseInt(hex.slice(1, 3), 16) / 255;
      const g = parseInt(hex.slice(3, 5), 16) / 255;
      const b = parseInt(hex.slice(5, 7), 16) / 255;
      return { r, g, b, a: 1 };
    };
    
    const handleColorChange = (hex: string) => {
      const color = fromHex(hex);
      onSelect(color);
    };

    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md surface-3 border transition-all duration-300 hover:border-primary/40`}>
            <div 
              className="w-5 h-5 rounded border border-border"
              style={{ backgroundColor: toHex(currentColor) }}
            />
            <ChevronDown className="w-2.5 h-2.5 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-auto p-2 border border-primary/30 surface-3 rounded-xl shadow-2xl backdrop-blur-xl"
          side="top"
          align="end"
          sideOffset={8}
        >
          <div className="flex flex-col items-center">
            <HexColorPicker 
              color={toHex(currentColor)} 
              onChange={handleColorChange}
            />
          </div>
        </PopoverContent>
      </Popover>
    );
  };

  const handleEspLine = async (val: boolean) => {
    const r = val ? await enableEspLine() : await disableEspLine();
    if (r.success) {
      setEspLine(val);
      syncWithManager("esp_line", val);
    }
  };
  const handleEspBox = async (val: boolean) => {
    const r = val ? await enableEspBox() : await disableEspBox();
    if (r.success) {
      setEspBox(val);
      syncWithManager("esp_box", val);
    }
  };
  const handleFovToggle = async (val: boolean) => {
    const r = val ? await enableFov() : await disableFov();
    if (r.success) {
      setFovEnabled(val);
      syncWithManager("esp_fov", val);
    }
  };

  const syncWithManager = (id: string, state: boolean) => {
    fetch(`${PY(5013)}/keybind/sync_state`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, state })
    }).catch(() => {});
  };

  const registerKeybind = async (id: string, key: string, url: string, state: boolean) => {
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, key, url, state })
      });
    } catch (e) {
      console.error("Failed to register keybind:", e);
    }
  };

  const handleEspLineKey = (k: string) => {
    setEspLineKey(k);
    registerKeybind("esp_line", k, `${CS}/esp/line`, espLine);
  };
  const handleEspBoxKey = (k: string) => {
    setEspBoxKey(k);
    registerKeybind("esp_box", k, `${CS}/esp/box`, espBox);
  };
  const handleFovKey = (k: string) => {
    setFovKey(k);
    registerKeybind("esp_fov", k, `${CS}/esp/fov`, fovEnabled);
  };
  
  const handleEspLineColor = async (color: ColorData) => {
    const r = await setEspLineColor(color);
    if (r.success) {
      setEspLineColorState(color);
    }
  };
  
  const handleEspBoxColor = async (color: ColorData) => {
    const r = await setEspBoxColor(color);
    if (r.success) {
      setEspBoxColorState(color);
    }
  };
  
  const handleFovColor = async (color: ColorData) => {
    const r = await setFovColor(color);
    if (r.success) {
      setFovColorState(color);
    }
  };
  
  const handleFovSize = (val: number) => {
    setFovValue(val);
    // Real-time update (no debounce)
    setFovSize(val);
  };
  const handleFovSizeCommit = async (val: number) => {
    await setFovSize(val);
  };

  return (
    <div className="grid grid-cols-1 gap-6 animate-fade-in h-full min-w-0">
      {/* Left Side: Photo Frame */}
      <div className="flex flex-col min-w-0">
        {/* Cool Photo Frame */}
        <div className="panel-raised p-1 overflow-hidden relative border-primary/20 bg-black min-h-[300px] md:min-h-[400px] shrink-0">
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Main photo frame container - FULL SIZE */}
            <div className="relative w-full h-full p-4 md:p-6 group">
              {/* Outer glow ring */}
              <div className="absolute inset-6 md:inset-8 rounded-full border border-primary/20 animate-pulse-slow shadow-[0_0_60px_rgba(154,230,10,0.1)]" />
              
              {/* Corner accents - SHARP CORNERS */}
              <div className="absolute top-2 md:top-4 left-2 md:left-4 w-8 md:w-12 h-8 md:h-12 border-l-[2px] md:border-l-[3px] border-t-[2px] md:border-t-[3px] border-primary" />
              <div className="absolute top-2 md:top-4 right-2 md:right-4 w-8 md:w-12 h-8 md:h-12 border-r-[2px] md:border-r-[3px] border-t-[2px] md:border-t-[3px] border-primary" />
              <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 w-8 md:w-12 h-8 md:h-12 border-l-[2px] md:border-l-[3px] border-b-[2px] md:border-b-[3px] border-primary" />
              <div className="absolute bottom-2 md:bottom-4 right-2 md:right-4 w-8 md:w-12 h-8 md:h-12 border-r-[2px] md:border-r-[3px] border-b-[2px] md:border-b-[3px] border-primary" />
              
              {/* Frame border with gradient - SHARP CORNERS */}
              <div className="absolute inset-4 md:inset-6 bg-gradient-to-br from-primary/40 via-primary/10 to-primary/40 p-[2px] md:p-[3px]">
                <div className="w-full h-full bg-black overflow-hidden">
                  {/* ESP.webp Photo - SHARP CORNERS */}
                  <img 
                    src="/ESP.webp" 
                    alt="ESP" 
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
              
              {/* Hover glow effect */}
              <div className="absolute inset-2 bg-primary/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10" />
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: ESP and CHAMS */}
      <div className="flex flex-col gap-4 min-w-0">
        <div className="panel-raised p-4 space-y-4 shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-primary/60 border-b border-border pb-2">ESP MENU</div>


          {/* ESP LINE */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP LINE</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espLine" currentKey={espLineKey} onSelect={handleEspLineKey} />
                <ColorSelector id="espLineColor" currentColor={espLineColor} onSelect={handleEspLineColor} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${espLine ? "text-primary" : "text-muted-foreground/30"}`}>{espLine ? "ON" : "OFF"}</span>
              <Switch className="scale-75" checked={espLine} onCheckedChange={handleEspLine} />
            </div>
          </div>

          {/* ESP BOX */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP BOX</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espBox" currentKey={espBoxKey} onSelect={handleEspBoxKey} />
                <ColorSelector id="espBoxColor" currentColor={espBoxColor} onSelect={handleEspBoxColor} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${espBox ? "text-primary" : "text-muted-foreground/30"}`}>{espBox ? "ON" : "OFF"}</span>
              <Switch className="scale-75" checked={espBox} onCheckedChange={handleEspBox} />
            </div>
          </div>

          {/* ESP NAME */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP NAME</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espName" currentKey="—" onSelect={() => {}} />
                <ColorSelector id="espNameColor" currentColor={{ r: 1, g: 1, b: 1, a: 1 }} onSelect={() => {}} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors text-muted-foreground/30`}>OFF</span>
              <Switch className="scale-75" checked={false} onCheckedChange={() => {}} />
            </div>
          </div>

          {/* ESP IGNORE */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP IGNORE</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espIgnore" currentKey="—" onSelect={() => {}} />
                <ColorSelector id="espIgnoreColor" currentColor={{ r: 1, g: 1, b: 1, a: 1 }} onSelect={() => {}} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors text-muted-foreground/30`}>OFF</span>
              <Switch className="scale-75" checked={false} onCheckedChange={() => {}} />
            </div>
          </div>

          {/* ESP HEALTH */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP HEALTH</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espHealth" currentKey="—" onSelect={() => {}} />
                <ColorSelector id="espHealthColor" currentColor={{ r: 1, g: 1, b: 1, a: 1 }} onSelect={() => {}} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors text-muted-foreground/30`}>OFF</span>
              <Switch className="scale-75" checked={false} onCheckedChange={() => {}} />
            </div>
          </div>

          {/* ESP WEAPON */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">ESP WEAPON</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="espWeapon" currentKey="—" onSelect={() => {}} />
                <ColorSelector id="espWeaponColor" currentColor={{ r: 1, g: 1, b: 1, a: 1 }} onSelect={() => {}} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors text-muted-foreground/30`}>OFF</span>
              <Switch className="scale-75" checked={false} onCheckedChange={() => {}} />
            </div>
          </div>

          {/* Separator line before AIM FOV section */}
          <div className="border-t border-primary/20 my-2"></div>

          {/* AIM FOV Toggle */}
          <div className="flex items-center justify-between group gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">AIM FOV</span>
              <div className="flex items-center gap-1">
                <KeybindSelector id="aimFov" currentKey={fovKey} onSelect={handleFovKey} />
                <ColorSelector id="fovColor" currentColor={fovColor} onSelect={handleFovColor} />
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${fovEnabled ? "text-primary" : "text-muted-foreground/30"}`}>{fovEnabled ? "ON" : "OFF"}</span>
              <Switch className="scale-75" checked={fovEnabled} onCheckedChange={handleFovToggle} />
            </div>
          </div>

          {/* AIM FOV Slider */}
          <div className={`space-y-2 transition-opacity duration-300 ${fovEnabled ? "opacity-100" : "opacity-40 pointer-events-none"}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">AIM FOV SIZE</span>
              <span className="text-[11px] font-mono font-bold text-primary tabular-nums">{fovValue}°</span>
            </div>
            <div className="relative h-8 flex items-center">
              {/* Background track - full width gray line */}
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-border" style={{ zIndex: 1 }} />
              
              {/* Progress bar - green glowing line up to thumb position */}
              <div 
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-primary transition-all duration-100"
                style={{ 
                  width: `${((fovValue - 10) / (360 - 10)) * 100}%`,
                  boxShadow: fovEnabled ? "0 0 8px hsl(75 95% 60% / 0.7)" : "none",
                  zIndex: 2
                }} 
              />
              
              {/* Slider input with thumb on top */}
              <input 
                type="range" 
                min={10} 
                max={360} 
                value={fovValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  handleFovSize(val);
                }}
                onMouseUp={(e) => handleFovSizeCommit(Number((e.target as HTMLInputElement).value))}
                onTouchEnd={(e) => handleFovSizeCommit(Number((e.target as HTMLInputElement).value))}
                className="relative w-full appearance-none bg-transparent cursor-pointer"
                style={{ zIndex: 10 }}
              />
              
              {/* Custom styling for range input thumb */}
              <style>{`
                input[type="range"]::-webkit-slider-thumb {
                  appearance: none;
                  width: 20px;
                  height: 20px;
                  border-radius: 50%;
                  background: hsl(75 95% 60%);
                  border: 3px solid hsl(0 0% 9%);
                  box-shadow: 0 0 12px rgba(154, 230, 10, 0.8);
                  cursor: grab;
                  transition: transform 0.2s;
                  z-index: 100;
                  position: relative;
                }
                input[type="range"]::-webkit-slider-thumb:hover {
                  transform: scale(1.1);
                }
                input[type="range"]::-webkit-slider-thumb:active {
                  cursor: grabbing;
                }
                input[type="range"]::-moz-range-thumb {
                  appearance: none;
                  width: 20px;
                  height: 20px;
                  border-radius: 50%;
                  background: hsl(75 95% 60%);
                  border: 3px solid hsl(0 0% 9%);
                  box-shadow: 0 0 12px rgba(154, 230, 10, 0.8);
                  cursor: grab;
                  transition: transform 0.2s;
                  z-index: 100;
                  position: relative;
                }
                input[type="range"]::-moz-range-thumb:hover {
                  transform: scale(1.1);
                }
                input[type="range"]::-moz-range-thumb:active {
                  cursor: grabbing;
                }
              `}</style>
            </div>
            <div className="flex justify-between text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest">
              <span>10°</span><span>90°</span><span>180°</span><span>270°</span><span>360°</span>
            </div>
          </div>
        </div>

        {/* STREAMER MOD BUTTON (Moved Outside) */}
        <div className="panel-raised p-1 shrink-0 transition-all duration-500">
          <button
            onClick={async () => {
              const next = !streamerMode;
              const r = next ? await enableStreamerMode() : await disableStreamerMode();
              if (r.success) setStreamerMode(next);
            }}
            className={`w-full py-4 rounded-xl font-bricolage font-bold text-xs uppercase tracking-[0.15em] flex items-center justify-center gap-3 transition-all duration-500 active:scale-[0.98] shadow-lg ${
              streamerMode
                ? "bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.4)] border-none"
                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/10"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 transition-all ${streamerMode ? "bg-black animate-pulse" : "bg-primary-foreground/50"}`} />
            STREAMER MOD {streamerMode ? "ON" : "OFF"}
          </button>
        </div>


        <div className="panel-raised p-4 space-y-4 shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-primary/60 border-b border-border pb-2">CHAMS MENU</div>
          {["CHAMS 3D", "CHAMS GLOW", "CHAM BOXS", "WALLHACK"].map((t) => (
            <div key={t} className="flex items-center justify-between gap-3 py-1 group cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-1 h-3 bg-border group-hover:bg-primary/40 transition-colors rounded-full shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover:text-foreground transition-colors truncate">{t}</span>
              </div>
              {/* Safe Box for all CHAMS features */}
              <div className="px-1.5 py-0.5 rounded border text-[7px] font-mono uppercase tracking-widest bg-status-green/10 border-status-green/30 text-status-green shrink-0">
                SAFE
              </div>
            </div>
          ))}
        </div>

        {/* INJECT DLL BUTTON WITH STATE EFFECT */}
        <div className="panel-raised p-1 mt-auto shrink-0 transition-all duration-500">
          <button
            onClick={async () => {
              if (isInjected || injectLoading) return;
              setInjectLoading(true);
              try {
                const res = await fetch(`${PY(5011)}/inject/mcm`, {
                  method: "POST",
                  signal: AbortSignal.timeout(8000), // 8s — prevents hang on LAN
                });
                const data = await res.json();
                if (data.success) {
                  onInject();
                  triggerNotification("MCM.DLL INJECTED SUCCESSFULLY", "INJECTION", "primary");
                } else {
                  triggerNotification(`INJECTION FAILED: ${data.message}`, "ERROR", "red");
                }
              } catch {
                triggerNotification("MCM INJECTOR OFFLINE — START START.BAT", "ERROR", "red");
              }
              setInjectLoading(false);
            }}
            className={`w-full py-4 rounded-xl font-bricolage font-bold text-xs uppercase tracking-[0.15em] flex items-center justify-center gap-3 transition-all duration-500 active:scale-[0.98] shadow-lg ${isInjected
                ? "bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.4)] border-none"
                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/10"
              }`}
          >
            {injectLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isInjected ? <CheckCircle2 className="w-4 h-4" /> : <Terminal className="w-4 h-4" />)}
            {injectLoading ? "INJECTING..." : (isInjected ? "MCM INJECTED" : "INJECT MCM.DLL")}
          </button>
        </div>
      </div>
    </div>
  );
};

const ShreerajPanel = ({ userData }: { userData: { username: string; password: string; hwid: string; expiry: string; subscription: string; paused?: boolean } }) => {
  const [isPaused, setIsPaused] = useState(userData.paused ?? false);
  const [activeTab, setActiveTab] = useState<Tab>(isPaused ? "SETTINGS" : "AIMBOT");
  const [isTabTransitioning, setIsTabTransitioning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activaAudioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isInjected, setIsInjected] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notifTitle, setNotifTitle] = useState("SECURITY ALERT");
  const [notifMsg, setNotifMsg] = useState("");
  const [notifColor, setNotifColor] = useState("primary");
  const [cheatsEnabled, setCheatsEnabled] = useState(false);
  const [cheatsLoading, setCheatsLoading] = useState(false);
  const [streamerMode, setStreamerMode] = useState(false);
  const [importedTrackName, setImportedTrackName] = useState("GANA SUNO - MAJE LO !!!");
  const [showClickMe, setShowClickMe] = useState(true);
  const importInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [aimbotExtState, setAimbotExtState] = useState({ loaded: false, enabled: false, keybind: "—" });
  const [aimbotRageState, setAimbotRageState] = useState({ enabled: false, keybind: "—", smoothness: 50, smoothnessKeybind: "—", rageFov: false });
  const [aimbotAiState, setAimbotAiState] = useState({ spinBot: false, spinEnabled: false, spinSpeed: 5, keybind: "—", spinKeybind: "—" });
  const [silentAimState, setSilentAimState] = useState({ enabled: false, keybind: "—" });
  const [markTeleportState, setMarkTeleportState] = useState({ enabled: false, keybind: "—" });
  const [silentAimBusy, setSilentAimBusy] = useState(false);
  const [markTeleportBusy, setMarkTeleportBusy] = useState(false);
  const [silentAimShowKeyMenu, setSilentAimShowKeyMenu] = useState(false);
  const [markTeleportShowKeyMenu, setMarkTeleportShowKeyMenu] = useState(false);
  const [fovEnabled, setFovEnabled] = useState(false); // Shared FOV state for Rage FOV check
  const [rating, setRating] = useState(0);
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [endTaskLoading, setEndTaskLoading] = useState(false);
  const [selfDestructLoading, setSelfDestructLoading] = useState(false);
  const [selfDestructConfirm, setSelfDestructConfirm] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Persistent state for all PyBackendSections
  const [sectionStates, setSectionStates] = useState<Record<string, { loaded: boolean, enabled: boolean, keybind: string }>>({
    "SNIPER SCOPE":        { loaded: false, enabled: false, keybind: "—" },
    "SNIPER SWITCH - AWM": { loaded: false, enabled: false, keybind: "—" },
    "SNIPER SCOPE LEGIT":  { loaded: false, enabled: false, keybind: "—" },
    "SNIPER SWITCH - MH2B":{ loaded: false, enabled: false, keybind: "—" },
    "SPEED HACK":          { loaded: false, enabled: false, keybind: "—" },
    "WALL HACK":           { loaded: false, enabled: false, keybind: "—" },
    "CAMERA HACK":         { loaded: false, enabled: false, keybind: "—" },
    "FAST RELOAD":         { loaded: false, enabled: false, keybind: "—" },
    "AIMBOT LEGIT":        { loaded: false, enabled: false, keybind: "—" },
  });

  const updateSectionState = (title: string, newState: Partial<{ loaded: boolean, enabled: boolean, keybind: string }>) => {
    setSectionStates(prev => ({
      ...prev,
      [title]: { ...prev[title], ...newState }
    }));
  };

  // Sync with C# backend status for master switch and new features
  useEffect(() => {
    const sync = async () => {
      const data = await getStatus();
      if (data) {
        setCheatsEnabled(data.enableCheats);
        if (data.silentAim !== undefined) setSilentAimState(prev => ({ ...prev, enabled: data.silentAim }));
        if (data.markTeleport !== undefined) setMarkTeleportState(prev => ({ ...prev, enabled: data.markTeleport }));
      }
    };
    sync();
    const interval = setInterval(sync, 2000);
    return () => clearInterval(interval);
  }, []);

  // Listen for custom notification events (from AI LEGIT button)
  useEffect(() => {
    const handleNotification = (e: any) => {
      const { message, title, color } = e.detail;
      triggerNotification(message, title, color);
    };
    window.addEventListener('showNotification', handleNotification);
    return () => window.removeEventListener('showNotification', handleNotification);
  }, []);

  const handleTabChange = (newTab: Tab) => {
    if (newTab === activeTab || isTabTransitioning) return;
    if (isPaused && newTab !== "SETTINGS") return; // Only allow SETTINGS when paused

    setIsTabTransitioning(true);
    setMobileSidebarOpen(false);
    setTimeout(() => {
      setActiveTab(newTab);
      setIsTabTransitioning(false);
    }, 2000);
  };

  const triggerNotification = (msg?: string, title = "SECURITY ALERT", color = "primary") => {
    if (msg) {
      setNotifMsg(msg);
      setNotifTitle(title);
      setNotifColor(color);
    } else {
      setNotifMsg("PLEASE TEST 1ST GAME ON NOOB ACCOUNT FOR SAFETY PURPOSE !");
      setNotifTitle("SECURITY ALERT");
      setNotifColor("primary");
    }
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 10000);
  };

  // Key groups for keybind selector
  const keyGroups = {
    SYSTEM: ["NONE","CTRL","ALT","SHIFT","TAB","CAPS","SPACE","ENTER","ESC"],
    ALPHA:  ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    NUMERIC:["1","2","3","4","5","6","7","8","9","0"],
    FUNCTION:["F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"],
    NAVIGATION:["UP","DOWN","LEFT","RIGHT","HOME","END","PGUP","PGDN","INS","DEL"],
  };

  // Silent Aim handlers
  const handleSilentAimChange = async (val: boolean) => {
    if (silentAimBusy) return;
    setSilentAimBusy(true);
    const result = val ? await enableSilentAim() : await disableSilentAim();
    if (result.success) {
      setSilentAimState(prev => ({ ...prev, enabled: val }));
      triggerNotification(`SILENT AIM ${val ? 'ENABLED' : 'DISABLED'}`, 'STATUS', 'primary');
      // Sync with keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "silent_aim", state: val })
      }).catch(() => {});
    }
    setSilentAimBusy(false);
  };

  const handleSilentAimKeybind = async (k: string) => {
    const displayKey = k === "NONE" ? "—" : k;
    setSilentAimState(prev => ({ ...prev, keybind: displayKey }));
    setSilentAimShowKeyMenu(false);
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "silent_aim",
          key: k,
          url: `${CS}/silentaim`,
          state: silentAimState.enabled
        })
      });
    } catch {}
  };

  // Mark Teleport handlers
  const handleMarkTeleportChange = async (val: boolean) => {
    if (markTeleportBusy) return;
    setMarkTeleportBusy(true);
    const result = val ? await enableMarkTeleport() : await disableMarkTeleport();
    if (result.success) {
      setMarkTeleportState(prev => ({ ...prev, enabled: val }));
      triggerNotification(`MARK TELEPORT ${val ? 'ENABLED' : 'DISABLED'}`, 'STATUS', 'primary');
      // Sync with keybind manager
      fetch(`${PY(5013)}/keybind/sync_state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "mark_teleport", state: val })
      }).catch(() => {});
    }
    setMarkTeleportBusy(false);
  };

  const handleMarkTeleportKeybind = async (k: string) => {
    const displayKey = k === "NONE" ? "—" : k;
    setMarkTeleportState(prev => ({ ...prev, keybind: displayKey }));
    setMarkTeleportShowKeyMenu(false);
    try {
      await fetch(`${PY(5013)}/keybind/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "mark_teleport",
          key: k,
          url: `${CS}/markteleport`,
          state: markTeleportState.enabled
        })
      });
    } catch {}
  };



  const handleSendFeedback = async () => {
    if (rating === 0 || isSendingFeedback) return;
    setIsSendingFeedback(true);
    
    try {
      const res = await fetch(`${PY(5015)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stars: rating,
          username: userData.username || "Unknown"
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerNotification("FEEDBACK SENT SUCCESSFULLY! SCREENSHOT CAPTURED.", "FEEDBACK SUCCESS", "primary");
        setRating(0);
        setIsPaused(false); // Unpause user
      } else {
        triggerNotification("FAILED TO SEND FEEDBACK: " + data.message, "ERROR", "red");
      }
    } catch (e) {
      triggerNotification("FEEDBACK SERVICE OFFLINE — ENSURE APP.PY IS RUNNING", "ERROR", "red");
    }
    
    setIsSendingFeedback(false);
  };

  // ── END TASK ──────────────────────────────────────────────────────────────
  const handleEndTask = async () => {
    if (endTaskLoading) return;
    setEndTaskLoading(true);
    try {
      await fetch(`${PY(5016)}/endtask`, { method: "POST" });
    } catch {
      // Server is already dying — that's fine
    }
    // Close this browser tab/window
    // Trick: open a new blank window then close it — this makes window.close() work
    // even on manually-typed URLs in most browsers
    setTimeout(() => {
      try {
        // Open about:blank in same tab then close — works in Electron/CEF (panel's browser)
        const w = window.open("about:blank", "_self");
        if (w) w.close();
      } catch { }
      window.close();
    }, 400);
  };

  // ── SELF DESTRUCT ─────────────────────────────────────────────────────────
  const handleSelfDestruct = async () => {
    if (!selfDestructConfirm) {
      // First click — ask for confirmation
      setSelfDestructConfirm(true);
      setTimeout(() => setSelfDestructConfirm(false), 5000); // auto-reset after 5s
      return;
    }
    // Second click — confirmed, execute
    if (selfDestructLoading) return;
    setSelfDestructLoading(true);
    setSelfDestructConfirm(false);
    try {
      await fetch(`${PY(5016)}/selfdestruct`, { method: "POST" });
    } catch {
      // Server is already dying — that's fine
    }
    // Close this browser tab/window
    setTimeout(() => {
      try {
        const w = window.open("about:blank", "_self");
        if (w) w.close();
      } catch { }
      window.close();
    }, 400);
  };

  // ── Enable/Disable Cheats — performs internal injection then enables ─────────────
  const handleToggleCheats = async () => {
    if (cheatsLoading) return;
    setCheatsLoading(true);

    // If we are enabling, we need to ensure internal DLLs are injected first
    if (!cheatsEnabled) {
      try {
        // 1. Start Internal Injection process (Port 5012)
        // This handles cleaning temp, copying AotBst/cimgui/Client.dll, and ADB connection
        const res = await fetch(`${PY(5012)}/inr/start`, {
          method: "POST",
          signal: AbortSignal.timeout(8000), // 8s — prevents hang if backend unreachable on LAN
        });
        const data = await res.json();
        
        if (data.success) {
          // Wait for injection to complete by polling status
          let isDone = false;
          let attempts = 0;
          while (!isDone && attempts < 60) { // Max 60 seconds wait
            try {
              const statusRes = await fetch(`${PY(5012)}/inr/status`, {
                signal: AbortSignal.timeout(5000), // 5s per poll — avoids LAN stall
              });
              const statusData = await statusRes.json();
              if (statusData.done) {
                if (statusData.success) {
                  isDone = true;
                } else {
                  alert(`INTERNAL INJECTION FAILED: ${statusData.step}`);
                  setCheatsLoading(false);
                  return;
                }
              }
            } catch {
              // single poll timed out — just keep retrying
            }
            await new Promise(r => setTimeout(r, 1000));
            attempts++;
          }
          if (!isDone) {
            triggerNotification("INTERNAL INJECTION TIMED OUT", "ERROR", "red");
            setCheatsLoading(false);
            return;
          }

          // DLLs injected — now wait for C# WebServer on :1818 to come online
          // (ADB init + libil2cpp.so search happens inside the DLL before WebServer starts)
          const dllOnline = await waitForDll(90000);
          if (!dllOnline) {
            triggerNotification("C# DLL DID NOT START — ENSURE GAME IS IN LOBBY", "ERROR", "red");
            setCheatsLoading(false);
            return;
          }
        } else {
          triggerNotification(`FAILED TO START INTERNAL INJECTION: ${data.message}`, "ERROR", "red");
          setCheatsLoading(false);
          return;
        }
      } catch (e) {
        triggerNotification("INR INJECTOR OFFLINE — START START.BAT", "ERROR", "red");
        setCheatsLoading(false);
        return;
      }
    }

    // 2. Now enable or disable the cheats (C# DLL)
    const result = cheatsEnabled ? await disableCheats() : await enableCheats();
    if (result.success) {
      const nextCheatsEnabled = !cheatsEnabled;
      setCheatsEnabled(nextCheatsEnabled);
      triggerNotification(cheatsEnabled ? "CHEATS DISABLED" : "CHEATS ENABLED SUCCESSFULLY", "SYSTEM", "primary");
      
      // Play ACTIVA.wav when cheats are enabled
      if (nextCheatsEnabled && activaAudioRef.current) {
        activaAudioRef.current.currentTime = 0;
        activaAudioRef.current.play().catch(e => console.error("Failed to play ACTIVA.wav:", e));
      }
    } else {
      triggerNotification(`DLL ERROR: ${result.message}`, "ERROR", "red");
    }
    setCheatsLoading(false);
  };

  const handleImportMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");

    if (!isVideo && !isAudio) {
      triggerNotification("Please upload a valid audio or video file", "MUSIC ERROR", "red");
      e.target.value = "";
      return;
    }

    // Stop current playback if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);

    const objectUrl = URL.createObjectURL(file);
    setImportedTrackName(file.name.replace(/\.[^.]+$/, ""));

    // Handle the file loading
    if (audioRef.current) {
      if (isVideo) {
        // For video files, use the video element for audio extraction
        if (videoRef.current) {
          URL.revokeObjectURL(videoRef.current.src);
        }
        const video = document.createElement("video");
        video.src = objectUrl;
        videoRef.current = video;

        // Load video metadata to get duration, then set audio source
        video.addEventListener("loadedmetadata", () => {
          if (audioRef.current) {
            audioRef.current.src = objectUrl;
            audioRef.current.load();
          }
        });
      } else {
        // For audio files, use directly
        audioRef.current.src = objectUrl;
        audioRef.current.load();
      }
    }

    triggerNotification(`${isVideo ? "Video" : "Audio"} imported: ${file.name.replace(/\.[^.]+$/, "")}`, "MUSIC", "primary");
    e.target.value = "";
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        // Also pause video if playing
        if (videoRef.current) {
          videoRef.current.pause();
        }
      } else {
        audioRef.current.play();
        // Also play video (muted) to keep sync for video files
        if (videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.play().catch(() => {});
        }
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skip = (amount: number) => {
    if (audioRef.current) {
      const newTime = Math.min(Math.max(0, audioRef.current.currentTime + amount), duration);
      audioRef.current.currentTime = newTime;
      // Also sync video if video file exists
      if (videoRef.current) {
        videoRef.current.currentTime = newTime;
      }
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      // Sync video time with audio for video files
      if (videoRef.current) {
        if (Math.abs(videoRef.current.currentTime - audio.currentTime) > 0.5) {
          videoRef.current.currentTime = audio.currentTime;
        }
      }
    };
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handleEnded = () => {
      setIsPlaying(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, []);

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const tabs = [
    { key: "AIMBOT", icon: Target, label: "Aimbot" },
    { key: "SNIPER", icon: Crosshair, label: "Sniper" },
    { key: "VISUALS", icon: Eye, label: "Visuals" },
    { key: "MISC", icon: Wind, label: "Misc" },
    { key: "SETTINGS", icon: Settings, label: "Settings" },
  ];

  const aimbotSections = ["AIMBOT EXTERNAL", "AIMBOT LEGIT", "AIMBOT RAGE", "AIMBOT AI"];
  const sniperSections = ["SNIPER SCOPE", "SNIPER SWITCH - AWM", "SNIPER SCOPE LEGIT", "SNIPER SWITCH - MH2B"];
  const miscSections = ["SPEED HACK", "WALL HACK", "CAMERA HACK", "FAST RELOAD"];

  const subtitles: Record<Tab, string> = {
    AIMBOT: "COMBAT TARGETING SUITE",
    SNIPER: "LONG-RANGE ENGAGEMENT",
    VISUALS: "VISUAL & ESP OVERLAYS",
    MISC: "MOVEMENT & UTILITY",
    SETTINGS: "PANEL PREFERENCES",
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-x-hidden overflow-y-hidden relative">
      <audio ref={audioRef} src="/Audio/music.mp3" />
      <audio ref={activaAudioRef} src="/ACTIVA.wav" />

      {/* Tab Transition Overlay */}
      {isTabTransitioning && (
        <div className="absolute inset-0 z-[150] bg-black/40 backdrop-blur-xl flex flex-col items-center justify-center animate-fade-in">
          <div className="relative">
            <div className="tab-loader" />
            <div className="absolute -inset-8 bg-primary/20 rounded-full blur-3xl animate-pulse" />
          </div>
          <div className="mt-8 text-center">
            <div className="text-xl font-bricolage font-bold text-white uppercase tracking-[0.3em] animate-pulse">
              LOADING MODULE
            </div>
            <div className="text-[10px] font-mono text-primary uppercase tracking-[0.2em] mt-2">
              SYNCHRONIZING SECURE STATE...
            </div>
          </div>
        </div>
      )}

      <div
        className={`fixed top-4 right-4 left-4 md:left-auto md:right-8 md:top-20 z-[100] transition-all duration-700 ${showNotification ? "translate-x-0 opacity-100" : "translate-x-full md:translate-x-full -translate-y-20 md:-translate-y-0 opacity-0"
          }`}
      >
        <div className={`relative surface-2 border ${notifColor === 'red' ? 'border-red-500/40 shadow-red-500/20' : 'border-primary/40 shadow-primary/20'} p-4 rounded-2xl shadow-2xl flex items-center gap-4 max-w-full md:max-w-md backdrop-blur-xl overflow-hidden`}>
          <div className={`w-10 h-10 rounded-full ${notifColor === 'red' ? 'bg-red-500/20' : 'bg-primary/20'} flex items-center justify-center shrink-0`}>
            {notifColor === 'red' ? <AlertTriangle className="w-5 h-5 text-red-500" /> : <AlertTriangle className="w-5 h-5 text-primary" />}
          </div>
          <div className="flex-1">
            <div className={`text-[10px] font-mono ${notifColor === 'red' ? 'text-red-500' : 'text-primary'} uppercase tracking-widest mb-0.5`}>{notifTitle}</div>
            <div className="text-xs font-bold text-foreground leading-relaxed">
              {notifMsg}
            </div>
          </div>
          <button
            onClick={() => setShowNotification(false)}
            className="w-8 h-8 rounded-lg surface-3 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className={`absolute bottom-0 left-0 h-1 ${notifColor === 'red' ? 'bg-red-500/40' : 'bg-primary/40'} animate-[progress_10s_linear]`} style={{ width: showNotification ? '100%' : '0%' }} />
        </div>
      </div>

      {/* Marquee top strip */}
      <div className="marquee py-1.5 border-b border-border surface-1 shrink-0">
        <div className="marquee-track">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="mx-8 text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground/60">
              SHREERAJ PANEL <span className="text-primary">SYSTEM ACTIVE</span> // BUILD v2.4.1 // UNDETECTED // 128-BIT ENCRYPTION //
            </span>
          ))}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* SIDEBAR */}
        <aside className="hidden md:flex w-[370px] min-w-[370px] max-w-[370px] flex-col border-r border-border surface-1 relative z-10 shrink-0 h-full overflow-hidden">
          <div className="p-6 border-b border-border bg-background/40 backdrop-blur-md shrink-0">
            <div className="flex items-center gap-4">
              {/* Avatar with first letter */}
              <div className="relative w-12 h-12 rounded-full border-2 border-primary glow-ring shadow-lg shadow-primary/20 bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center shrink-0">
                <span className="font-bricolage font-extrabold text-lg text-black uppercase leading-none">
                  {userData.username ? userData.username.charAt(0) : "?"}
                </span>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-status-green rounded-full border-2 border-background" />
              </div>
              <div className="leading-tight min-w-0">
                <div className="font-bricolage font-bold text-base tracking-tight uppercase text-foreground truncate">
                  {userData.username || "OPERATOR"}
                </div>
                <div className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase">{userData.subscription} · v2.4.1</div>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col p-4 gap-8 overflow-y-auto scrollbar-thin">
            <div className="px-1 shrink-0">
              <div className="flex items-center gap-2 px-3 h-10 rounded-xl surface-2 border border-border text-[11px] uppercase tracking-wider text-muted-foreground hover:border-primary/30 transition-colors">
                <Search className="w-4 h-4" />
                <span className="flex-1">QUICK SEARCH</span>
                <span className="pill !py-0 !px-1.5 !text-[9px] !h-5 flex items-center gap-1 opacity-60"><Command className="w-2.5 h-2.5" />K</span>
              </div>
            </div>

            <div className="space-y-4 shrink-0 px-1">
              <div className="space-y-1 opacity-20 px-2">
                <div className="h-[1px] w-full bg-muted-foreground" />
                <div className="h-[1px] w-3/4 bg-muted-foreground" />
              </div>

              <nav className="space-y-1.5">
                {tabs.map(({ key, icon: Icon, label }) => {
                  const active = activeTab === key;
                  const isDisabled = isPaused && key !== "SETTINGS";
                  return (
                    <button
                      key={key}
                      onClick={() => handleTabChange(key as Tab)}
                      disabled={isDisabled}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all relative group overflow-hidden ${isDisabled ? "opacity-50 cursor-not-allowed" : ""} ${active
                          ? "surface-2 border border-primary/30 text-foreground"
                          : "border border-transparent text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                        }`}
                    >
                      <div className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-all duration-300 ${active ? "bg-primary" : "bg-transparent group-hover:bg-primary/20"}`} />
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${active ? "bg-primary/20 border border-primary/30" : "surface-3 border border-border group-hover:border-primary/20"}`}>
                        <Icon className={`w-4 h-4 transition-colors ${active ? "text-primary" : "text-muted-foreground group-hover:text-primary/70"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-lg font-gwenchana uppercase tracking-[0.2em] transition-all duration-300 ${active ? "text-primary" : "text-muted-foreground group-hover:text-foreground group-hover:tracking-[0.25em]"}`}>{label}</div>
                      </div>
                      <div className={`transition-all duration-300 ${active ? "translate-x-0 opacity-100" : "translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-40"}`}>
                        <ChevronRight className="w-3.5 h-3.5 text-primary" />
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Locked-open Animated Music Player Widget */}
            <div className="flex flex-col items-center select-none mt-6 shrink-0">
              <div className="h-0 opacity-0 overflow-hidden transition-all duration-200">
                <svg
                  width="128"
                  height="128"
                  viewBox="0 0 128 128"
                  className={`duration-500 border-4 rounded-full shadow-md border-zinc-400 border-spacing-5 transition-all ${isPlaying ? 'animate-[spin_3s_linear_infinite]' : ''}`}
                >
                  <rect width="128" height="128" fill="black"></rect>
                  <circle cx="20" cy="20" r="2" fill="white"></circle>
                  <circle cx="40" cy="30" r="2" fill="white"></circle>
                  <circle cx="60" cy="10" r="2" fill="white"></circle>
                  <circle cx="80" cy="40" r="2" fill="white"></circle>
                  <circle cx="100" cy="20" r="2" fill="white"></circle>
                  <circle cx="120" cy="50" r="2" fill="white"></circle>
                  <circle cx="90" cy="30" r="10" fill="white" fillOpacity="0.5"></circle>
                  <circle cx="90" cy="30" r="8" fill="white"></circle>
                  <path d="M0 128 Q32 64 64 128 T128 128" fill="purple" stroke="black" strokeWidth="1"></path>
                  <path d="M0 128 Q32 48 64 128 T128 128" fill="mediumpurple" stroke="black" strokeWidth="1"></path>
                  <path d="M0 128 Q32 32 64 128 T128 128" fill="rebeccapurple" stroke="black" strokeWidth="1"></path>
                  <path d="M0 128 Q16 64 32 128 T64 128" fill="purple" stroke="black" strokeWidth="1"></path>
                  <path d="M64 128 Q80 64 96 128 T128 128" fill="mediumpurple" stroke="black" strokeWidth="1"></path>
                </svg>
                <div className="absolute z-10 w-8 h-8 bg-white border-4 rounded-full shadow-sm border-zinc-400 top-12 left-12"></div>
              </div>

              <div className="z-30 flex flex-col w-full h-40 transition-all duration-300 bg-white shadow-md rounded-2xl shadow-zinc-400 overflow-visible">
                <div className="flex flex-row w-full h-20 transition-all">
                  <div className={`relative flex items-center justify-center w-24 h-24 -top-6 -left-4 opacity-100 transition-all duration-300 shrink-0 ${isPlaying ? 'animate-[spin_3s_linear_infinite]' : ''}`}>
                    <svg
                      width="96"
                      height="96"
                      viewBox="0 0 128 128"
                      className="duration-500 border-4 rounded-full shadow-md border-zinc-400 border-spacing-5"
                    >
                      <rect width="128" height="128" fill="black"></rect>
                      <circle cx="20" cy="20" r="2" fill="white"></circle>
                      <circle cx="40" cy="30" r="2" fill="white"></circle>
                      <circle cx="60" cy="10" r="2" fill="white"></circle>
                      <circle cx="80" cy="40" r="2" fill="white"></circle>
                      <circle cx="100" cy="20" r="2" fill="white"></circle>
                      <circle cx="120" cy="50" r="2" fill="white"></circle>
                      <circle cx="90" cy="30" r="10" fill="white" fillOpacity="0.5"></circle>
                      <circle cx="90" cy="30" r="8" fill="white"></circle>
                      <path d="M0 128 Q32 64 64 128 T128 128" fill="purple" stroke="black" strokeWidth="1"></path>
                      <path d="M0 128 Q32 48 64 128 T128 128" fill="mediumpurple" stroke="black" strokeWidth="1"></path>
                      <path d="M0 128 Q32 32 64 128 T128 128" fill="rebeccapurple" stroke="black" strokeWidth="1"></path>
                      <path d="M0 128 Q16 64 32 128 T64 128" fill="purple" stroke="black" strokeWidth="1"></path>
                      <path d="M64 128 Q80 64 96 128 T128 128" fill="mediumpurple" stroke="black" strokeWidth="1"></path>
                    </svg>
                    <div className="absolute z-10 w-6 h-6 bg-white border-4 rounded-full shadow-sm border-zinc-400 top-9 left-9"></div>
                  </div>
                  <div className="flex flex-col justify-center w-full pl-3 -ml-3 overflow-hidden text-nowrap transition-all duration-300">
                    <p className="text-xl font-bold text-black">VIBE WITH SHREERAJ</p>
                    <p className="text-zinc-600 text-xs font-mono truncate">{importedTrackName}</p>
                  </div>
                </div>

                <div className="flex flex-row mx-3 mt-0 bg-indigo-100 rounded-md min-h-4 transition-all">
                  <span className="pl-3 text-[10px] font-mono text-zinc-600 inline-block items-center justify-center h-full pt-1.5">{formatTime(currentTime)}</span>
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    value={currentTime}
                    onChange={(e) => {
                      if (audioRef.current) audioRef.current.currentTime = Number(e.target.value);
                    }}
                    className="w-full flex-grow h-1 mx-2 my-auto bg-gray-300 rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-400 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md"
                  />
                  <span className="pr-3 text-[10px] font-mono text-zinc-600 inline-block items-center justify-center h-full pt-1.5">{formatTime(duration)}</span>
                </div>

                <div className="flex flex-row items-center justify-center flex-grow mx-3 space-x-5 opacity-100 transition-opacity duration-300">
                  <label htmlFor="playMode" className="flex items-center justify-center w-12 h-full cursor-pointer transition-all">
                    <input type="checkbox" id="playMode" className="hidden peer/playMode" />
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#777" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-repeat peer-checked/playMode:hidden"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#777" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="hidden feather feather-shuffle peer-checked/playMode:inline-block"><polyline points="16 3 21 3 21 8"></polyline><line x1="4" y1="20" x2="21" y2="3"></line><polyline points="21 16 21 21 16 21"></polyline><line x1="15" y1="15" x2="21" y2="21"></line><line x1="4" y1="4" x2="9" y2="9"></line></svg>
                  </label>
                  <button onClick={() => skip(-5)} className="flex items-center justify-center w-12 h-full cursor-pointer text-zinc-800 hover:text-black transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-skip-back"><polygon points="19 20 9 12 19 4 19 20"></polygon><line x1="5" y1="19" x2="5" y2="5"></line></svg>
                  </button>
                  <button onClick={togglePlay} className="flex items-center justify-center w-12 h-full cursor-pointer text-zinc-800 hover:text-black transition-colors">
                    {!isPlaying ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-play"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-pause"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
                    )}
                  </button>
                  <button onClick={() => skip(5)} className="flex items-center justify-center w-12 h-full cursor-pointer text-zinc-800 hover:text-black transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-skip-forward"><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19"></line></svg>
                  </button>
                  <div className="flex items-center justify-center w-12 h-full cursor-pointer transition-all text-zinc-600 overflow-hidden">
                    {/* IMPORT BUTTON */}
                    <label htmlFor="music-import" className="flex items-center justify-center w-full h-full cursor-pointer hover:text-black transition-colors" title="Import Audio/Video">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    </label>
                    <input id="music-import" type="file" accept="audio/*,video/*" className="hidden" onChange={handleImportMusic} ref={importInputRef} />
                  </div>
                </div>
              </div>
            </div>

            {/* Logout/Profile box */}
            <div className="px-1 pt-0 pb-4 mt-0 shrink-0">
              <div className="w-full p-3 rounded-2xl surface-2 border border-border/80 group hover:border-primary/40 transition-all duration-300 shadow-lg flex items-center">
                <div className="flex items-center gap-3 w-full">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center text-black text-sm font-bricolage font-extrabold glow-ring uppercase">
                      {userData.username ? userData.username.charAt(0) : "?"}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-status-green rounded-full border-2 border-surface-2 animate-pulse" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="text-xs font-bricolage font-bold uppercase truncate text-foreground group-hover:text-primary transition-colors">{userData.username || "OPERATOR"}</div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                      <span className="pill !py-0 !px-1.5 !text-[8px] !bg-status-green/10 !text-status-green !border-status-green/20">{userData.subscription || "PREMIUM"}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center shrink-0">
                    <button className="w-9 h-9 rounded-full surface-3 border border-border flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-all group/btn">
                      <LogOut className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
          <header className="h-16 border-b border-border surface-1 flex items-center justify-between px-5 md:px-8 gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
                <SheetTrigger asChild>
                  <button className="md:hidden w-9 h-9 rounded-xl surface-2 border border-border flex items-center justify-center">
                    <Menu className="w-4 h-4" />
                  </button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[370px] max-w-[85vw] p-0 border-r border-border surface-1">
                  <div className="flex flex-col h-full overflow-hidden">
                    <div className="p-6 border-b border-border bg-background/40 backdrop-blur-md shrink-0">
                      <div className="flex items-center gap-4">
                        <div className="relative w-12 h-12 rounded-full border-2 border-primary glow-ring shadow-lg shadow-primary/20 bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center shrink-0">
                          <span className="font-bricolage font-extrabold text-lg text-black uppercase leading-none">
                            {userData.username ? userData.username.charAt(0) : "?"}
                          </span>
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-status-green rounded-full border-2 border-background" />
                        </div>
                        <div className="leading-tight min-w-0">
                          <div className="font-bricolage font-bold text-base tracking-tight uppercase text-foreground truncate">
                            {userData.username || "OPERATOR"}
                          </div>
                          <div className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase">{userData.subscription} · v2.4.1</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col p-4 gap-8 overflow-y-auto scrollbar-thin">
                      <div className="px-1 shrink-0">
                        <div className="flex items-center gap-2 px-3 h-10 rounded-xl surface-2 border border-border text-[11px] uppercase tracking-wider text-muted-foreground hover:border-primary/30 transition-colors">
                          <Search className="w-4 h-4" />
                          <span className="flex-1">QUICK SEARCH</span>
                          <span className="pill !py-0 !px-1.5 !text-[9px] !h-5 flex items-center gap-1 opacity-60"><Command className="w-2.5 h-2.5" />K</span>
                        </div>
                      </div>
                      <div className="space-y-4 shrink-0 px-1">
                        <div className="space-y-1 opacity-20 px-2">
                          <div className="h-[1px] w-full bg-muted-foreground" />
                          <div className="h-[1px] w-3/4 bg-muted-foreground" />
                        </div>
                        <nav className="space-y-1.5">
                          {tabs.map(({ key, icon: Icon, label }) => {
                            const active = activeTab === key;
                            const isDisabled = isPaused && key !== "SETTINGS";
                            return (
                              <button
                                key={key}
                                onClick={() => handleTabChange(key as Tab)}
                                disabled={isDisabled}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all relative group overflow-hidden ${isDisabled ? "opacity-50 cursor-not-allowed" : ""} ${active
                                    ? "surface-2 border border-primary/30 text-foreground"
                                    : "border border-transparent text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                                  }`}
                              >
                                <div className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-all duration-300 ${active ? "bg-primary" : "bg-transparent group-hover:bg-primary/20"}`} />
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${active ? "bg-primary/20 border border-primary/30" : "surface-3 border border-border group-hover:border-primary/20"}`}>
                                  <Icon className={`w-4 h-4 transition-colors ${active ? "text-primary" : "text-muted-foreground group-hover:text-primary/70"}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className={`text-lg font-gwenchana uppercase tracking-[0.2em] transition-all duration-300 ${active ? "text-primary" : "text-muted-foreground group-hover:text-foreground group-hover:tracking-[0.25em]"}`}>{label}</div>
                                </div>
                                <div className={`transition-all duration-300 ${active ? "translate-x-0 opacity-100" : "translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-40"}`}>
                                  <ChevronRight className="w-3.5 h-3.5 text-primary" />
                                </div>
                              </button>
                            );
                          })}
                        </nav>
                      </div>
                      <div className="px-1 pt-0 pb-4 mt-0 shrink-0">
                        <div className="w-full p-3 rounded-2xl surface-2 border border-border/80 group hover:border-primary/40 transition-all duration-300 shadow-lg flex items-center">
                          <div className="flex items-center gap-3 w-full">
                            <div className="relative shrink-0">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center text-black text-sm font-bricolage font-extrabold glow-ring uppercase">
                                {userData.username ? userData.username.charAt(0) : "?"}
                              </div>
                              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-status-green rounded-full border-2 border-surface-2 animate-pulse" />
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <div className="text-xs font-bricolage font-bold uppercase truncate text-foreground group-hover:text-primary transition-colors">{userData.username || "OPERATOR"}</div>
                              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                <span className="pill !py-0 !px-1.5 !text-[8px] !bg-status-green/10 !text-status-green !border-status-green/20">{userData.subscription || "PREMIUM"}</span>
                              </div>
                            </div>
                            <div className="flex items-center justify-center shrink-0">
                              <button className="w-9 h-9 rounded-full surface-3 border border-border flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-all group/btn">
                                <LogOut className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="hidden md:flex w-9 h-9 rounded-xl bg-primary flex items-center justify-center glow-ring">
                <Shield className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">DASHBOARD</div>
                <div className="text-sm font-bricolage font-bold tracking-tight uppercase truncate">{subtitles[activeTab]}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 relative">
              <div className="hidden sm:flex items-center gap-2 pr-3 mr-1 border-r border-border">
                <span className="pill"><Wifi className="w-3 h-3 text-status-green" /> 17MS</span>
                <span className="pill"><Cpu className="w-3 h-3" /> 17%</span>
                <span className="pill"><Activity className="w-3 h-3 text-primary" /> 170FPS</span>
              </div>
              <div className="relative">
                {showClickMe && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none mt-1">
                    <div className="w-1.5 h-1.5 bg-primary rotate-45 animate-bounce" />
                    <div className="bg-primary text-black text-[9px] font-bold px-2 py-0.5 rounded-sm animate-bounce shadow-[0_0_10px_rgba(154,230,10,0.4)] whitespace-nowrap">
                      CLICK ME!
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    triggerNotification();
                    setShowClickMe(false);
                  }}
                  className={`w-9 h-9 rounded-lg surface-2 border flex items-center justify-center transition-all duration-300 group ${
                    showClickMe ? "border-primary animate-pulse shadow-[0_0_15px_rgba(154,230,10,0.3)]" : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Bell className={`w-4 h-4 ${showClickMe ? "text-primary animate-tada" : ""}`} />
                  <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-primary rounded-full border border-background" />
                </button>
              </div>
              <button
                onClick={handleToggleCheats}
                disabled={cheatsLoading}
                className={`flex h-9 px-4 rounded-lg font-bricolage font-bold text-xs items-center gap-2 uppercase tracking-wider transition-all duration-500 border ${
                  cheatsEnabled
                    ? "bg-white border-white text-black shadow-[0_0_24px_rgba(255,255,255,0.5)] hover:bg-red-100 hover:border-red-300 hover:text-red-600 cursor-pointer"
                    : "surface-2 border-border text-muted-foreground hover:border-primary/40 hover:text-primary cursor-pointer"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {cheatsLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <span className={`w-2 h-2 rounded-full transition-all ${cheatsEnabled ? "bg-black animate-pulse" : "bg-muted-foreground/40"}`} />
                )}
                {cheatsLoading ? "CONNECTING..." : cheatsEnabled ? "CHEATS ENABLED" : "ENABLE CHEATS"}
              </button>
            </div>
          </header>

          <div className="flex-1 p-5 md:p-8 overflow-y-auto overflow-x-hidden scrollbar-thin">
            <div className="min-h-full flex flex-col">
              <div className="flex items-end justify-between mb-7 gap-4 flex-wrap">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h1 className="text-4xl md:text-6xl font-bricolage font-extrabold tracking-[-0.03em] leading-[0.95] uppercase display-gradient">
                      {tabs.find(t => t.key === activeTab)?.label}
                      <span className="font-serif-display text-primary normal-case uppercase"> CONTROL.</span>
                    </h1>
                  </div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mt-3 font-mono">{subtitles[activeTab]} · LIVE STATE</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill"><span className="status-dot" /> SECURE SESSION</span>
                  <span className="pill">BUILD 2024.04</span>
                </div>
              </div>

              <div key={activeTab} className="animate-fade-in min-w-0 flex-1">
                {activeTab === "AIMBOT" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <AimbotExternalSection 
                      index={0} 
                      state={aimbotExtState} 
                      setState={setAimbotExtState} 
                    />
                    <PyBackendSection 
                      index={1} 
                      title="AIMBOT LEGIT" 
                      color="yellow" 
                      baseUrl={`${PY(5014)}/aimbot/legit`} 
                      state={sectionStates["AIMBOT LEGIT"]} 
                      setState={(s) => updateSectionState("AIMBOT LEGIT", s)} 
                      triggerNotif={triggerNotification}
                    />
                    <AimbotRageSection 
                      index={2} 
                      state={aimbotRageState} 
                      setState={setAimbotRageState} 
                      triggerNotification={triggerNotification}
                      fovEnabled={fovEnabled}
                    />
                    <AimbotAiSection index={3} state={aimbotAiState} setState={setAimbotAiState} />
                  </div>
                )}
                {activeTab === "SNIPER" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <PyBackendSection index={0} title="SNIPER SCOPE"        color="primary" baseUrl={`${PY(5002)}/sniper/scope`} state={sectionStates["SNIPER SCOPE"]} setState={(s) => updateSectionState("SNIPER SCOPE", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={1} title="SNIPER SWITCH - AWM"   color="yellow"  baseUrl={`${PY(5003)}/sniper/awm`}   state={sectionStates["SNIPER SWITCH - AWM"]} setState={(s) => updateSectionState("SNIPER SWITCH - AWM", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={2} title="SNIPER SCOPE LEGIT"  color="yellow"  baseUrl={`${PY(5005)}/sniper/legit`} state={sectionStates["SNIPER SCOPE LEGIT"]} setState={(s) => updateSectionState("SNIPER SCOPE LEGIT", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={3} title="SNIPER SWITCH - MH2B"  color="primary" baseUrl={`${PY(5004)}/sniper/mh2b`}  state={sectionStates["SNIPER SWITCH - MH2B"]} setState={(s) => updateSectionState("SNIPER SWITCH - MH2B", s)} triggerNotif={triggerNotification} />
                  </div>
                )}
                {activeTab === "VISUALS" && (
                  <VisualsTab 
                    isInjected={isInjected} 
                    onInject={() => setIsInjected(true)} 
                    streamerMode={streamerMode} 
                    setStreamerMode={setStreamerMode} 
                    cheatsLoading={cheatsLoading}
                    setCheatsLoading={setCheatsLoading}
                    handleToggleCheats={handleToggleCheats}
                    triggerNotification={triggerNotification}
                    fovEnabled={fovEnabled}
                    setFovEnabled={setFovEnabled}
                  />
                )}
                {activeTab === "MISC" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <PyBackendSection index={0} title="SPEED HACK"   color="primary" baseUrl={`${PY(5007)}/misc/speed`}  state={sectionStates["SPEED HACK"]} setState={(s) => updateSectionState("SPEED HACK", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={1} title="WALL HACK"    color="yellow"  baseUrl={`${PY(5006)}/misc/wallhack`} state={sectionStates["WALL HACK"]} setState={(s) => updateSectionState("WALL HACK", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={2} title="CAMERA HACK"  color="red"     baseUrl={`${PY(5009)}/misc/camera`}   state={sectionStates["CAMERA HACK"]} setState={(s) => updateSectionState("CAMERA HACK", s)} triggerNotif={triggerNotification} />
                    <PyBackendSection index={3} title="FAST RELOAD"  color="primary" baseUrl={`${PY(5008)}/misc/reload`}   state={sectionStates["FAST RELOAD"]} setState={(s) => updateSectionState("FAST RELOAD", s)} triggerNotif={triggerNotification} />
                    
                    {/* Silent Aim */}
                    <div className="panel-raised panel-hover p-5 animate-slide-up grain relative" style={{ animationDelay: `${4 * 60}ms` }}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full transition-colors ${silentAimState.enabled ? "bg-red-500 animate-pulse-soft" : "bg-muted-foreground/30"}`} />
                            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                              {silentAimState.enabled ? "ACTIVE" : "STANDBY"}
                            </span>
                          </div>
                          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
                            SILENT <span className="text-red-500">AIM</span>
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          {/* RISKY badge */}
                          <div className="px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest bg-red-500/10 border-red-500/30 text-red-500">
                            RISKY
                          </div>
                          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
                            {silentAimBusy ? <Loader2 className="w-4 h-4 text-red-500 animate-spin" /> : <Target className={`w-4 h-4 ${silentAimState.enabled ? "text-red-500" : "text-muted-foreground"}`} />}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
                          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
                          <div className="flex items-center gap-2.5">
                            <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${silentAimState.enabled ? "text-red-500" : "text-muted-foreground/50"}`}>
                              {silentAimState.enabled ? "ENABLED" : "DISABLED"}
                            </span>
                            <Switch checked={silentAimState.enabled} onCheckedChange={handleSilentAimChange} disabled={silentAimBusy} />
                          </div>
                        </div>
                        
                        <div className="relative">
                          <button onClick={() => setSilentAimShowKeyMenu(!silentAimShowKeyMenu)}
                            className={`w-full flex items-center justify-between p-3 rounded-lg surface-2 border transition-all duration-300 group ${silentAimShowKeyMenu ? "border-primary shadow-[0_0_15px_rgba(154,230,10,0.15)]" : "border-border/60 hover:border-primary/40"}`}>
                            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">KEYBIND</span>
                            <span className="flex items-center gap-2 text-[11px] font-mono">
                              <kbd className="px-2 py-0.5 rounded bg-background border border-border text-foreground min-w-[28px] text-center uppercase group-hover:border-primary/50 transition-colors">{silentAimState.keybind}</kbd>
                              <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${silentAimShowKeyMenu ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
                            </span>
                          </button>
                          {silentAimShowKeyMenu && (
                            <div className="absolute bottom-full left-0 right-0 mb-2 z-[60] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 animate-fade-in backdrop-blur-xl">
                              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border">
                                <span className="text-[9px] font-mono text-primary tracking-widest uppercase">KEYBIND</span>
                              </div>
                              <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
                                {Object.entries(keyGroups).map(([group, keys]) => (
                                  <div key={group} className="space-y-1">
                                    <div className="text-[7px] font-mono text-muted-foreground/60 tracking-widest uppercase pl-0.5">{group}</div>
                                    <div className="grid grid-cols-4 gap-1">
                                      {keys.map((k) => (
                                        <button key={k} onClick={() => handleSilentAimKeybind(k)}
                                          className={`h-6 rounded flex items-center justify-center text-[8px] font-mono font-bold transition-all ${
                                            k === "NONE" ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20"
                                            : silentAimState.keybind === k ? "bg-primary text-primary-foreground shadow-[0_0_5px_rgba(154,230,10,0.3)]"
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

                    {/* Mark Teleport */}
                    <div className="panel-raised panel-hover p-5 animate-slide-up grain relative" style={{ animationDelay: `${5 * 60}ms` }}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full transition-colors ${markTeleportState.enabled ? "bg-red-500 animate-pulse-soft" : "bg-muted-foreground/30"}`} />
                            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                              {markTeleportState.enabled ? "ACTIVE" : "STANDBY"}
                            </span>
                          </div>
                          <h3 className="font-bricolage font-bold text-base tracking-tight text-foreground uppercase">
                            MARK <span className="text-red-500">TELEPORT</span>
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          {/* RISKY badge */}
                          <div className="px-2 py-1 rounded-md border text-[8px] font-mono uppercase tracking-widest bg-red-500/10 border-red-500/30 text-red-500">
                            RISKY
                          </div>
                          <div className="w-9 h-9 rounded-lg surface-3 border border-border flex items-center justify-center">
                            {markTeleportBusy ? <Loader2 className="w-4 h-4 text-red-500 animate-spin" /> : <Crosshair className={`w-4 h-4 ${markTeleportState.enabled ? "text-red-500" : "text-muted-foreground"}`} />}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60">
                          <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">STATUS</span>
                          <div className="flex items-center gap-2.5">
                            <span className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${markTeleportState.enabled ? "text-red-500" : "text-muted-foreground/50"}`}>
                              {markTeleportState.enabled ? "ENABLED" : "DISABLED"}
                            </span>
                            <Switch checked={markTeleportState.enabled} onCheckedChange={(val) => {
                              setMarkTeleportState(prev => ({ ...prev, enabled: val }));
                              triggerNotification(`MARK TELEPORT ${val ? "ENABLED" : "DISABLED"}`, "STATUS", "primary");
                            }} disabled={markTeleportBusy} />
                          </div>
                        </div>
                        
                        <div className="relative">
                          <button onClick={() => setMarkTeleportShowKeyMenu(!markTeleportShowKeyMenu)}
                            className={`w-full flex items-center justify-between p-3 rounded-lg surface-2 border transition-all duration-300 group ${markTeleportShowKeyMenu ? "border-primary shadow-[0_0_15px_rgba(154,230,10,0.15)]" : "border-border/60 hover:border-primary/40"}`}>
                            <span className="text-xs font-bricolage font-bold uppercase tracking-wide text-secondary-foreground">KEYBIND</span>
                            <span className="flex items-center gap-2 text-[11px] font-mono">
                              <kbd className="px-2 py-0.5 rounded bg-background border border-border text-foreground min-w-[28px] text-center uppercase group-hover:border-primary/50 transition-colors">{markTeleportState.keybind}</kbd>
                              <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${markTeleportShowKeyMenu ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
                            </span>
                          </button>
                          {markTeleportShowKeyMenu && (
                            <div className="absolute bottom-full left-0 right-0 mb-2 z-[60] surface-3 border border-primary/30 rounded-xl shadow-2xl p-3 animate-fade-in backdrop-blur-xl">
                              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border">
                                <span className="text-[9px] font-mono text-primary tracking-widest uppercase">KEYBIND</span>
                              </div>
                              <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
                                {Object.entries(keyGroups).map(([group, keys]) => (
                                  <div key={group} className="space-y-1">
                                    <div className="text-[7px] font-mono text-muted-foreground/60 tracking-widest uppercase pl-0.5">{group}</div>
                                    <div className="grid grid-cols-4 gap-1">
                                      {keys.map((k) => (
                                        <button key={k} onClick={() => handleMarkTeleportKeybind(k)}
                                          className={`h-6 rounded flex items-center justify-center text-[8px] font-mono font-bold transition-all ${
                                            k === "NONE" ? "col-span-4 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white border border-destructive/20"
                                            : markTeleportState.keybind === k ? "bg-primary text-primary-foreground shadow-[0_0_5px_rgba(154,230,10,0.3)]"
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
                  </div>
                )}
                {activeTab === "SETTINGS" && (
                  <div className="flex flex-col lg:flex-row gap-6 animate-fade-in h-full">
                    {/* Left Column: User Profile & Actions */}
                    <div className="flex-1 flex flex-col gap-6">
                      {/* User Info Card */}
                      <div className="panel-raised p-6 grain flex flex-col flex-1 gap-5">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-primary/60 border-b border-border pb-3 shrink-0">OPERATOR PROFILE</div>

                        {/* Avatar + name */}
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-yellow-400 flex items-center justify-center text-black text-2xl font-bricolage font-extrabold glow-ring uppercase shrink-0">
                            {userData.username ? userData.username.charAt(0) : "?"}
                          </div>
                          <div>
                            <div className="font-bricolage font-bold text-xl uppercase text-foreground">{userData.username || "—"}</div>
                            <span className="pill !text-[9px] !bg-status-green/10 !text-status-green !border-status-green/20 mt-1">{userData.subscription || "PREMIUM"}</span>
                          </div>
                        </div>

                        {/* Info rows */}
                        <div className="space-y-3">
                          {[
                            { label: "USERNAME",  value: userData.username  || "—" },
                            { label: "PASSWORD",  value: userData.password  ? "••••••••" : "—" },
                            { label: "HWID",      value: userData.hwid      || "—", mono: true },
                            { label: "KEY EXPIRY",value: userData.expiry    || "—" },
                          ].map(({ label, value, mono }) => (
                            <div key={label} className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60 gap-4">
                              <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground shrink-0">{label}</span>
                              <span className={`text-xs font-bold text-foreground truncate text-right ${mono ? "font-mono text-[10px] text-primary" : ""}`}>{value}</span>
                            </div>
                          ))}

                          {/* Days remaining */}
                          {userData.expiry && userData.expiry !== "—" && userData.expiry !== "UNKNOWN" && (() => {
                            const parts = userData.expiry.split("/");
                            const expDate = new Date(+parts[2], +parts[1] - 1, +parts[0]);
                            const diff = Math.ceil((expDate.getTime() - Date.now()) / 86400000);
                            const color = diff <= 7 ? "text-red-400" : diff <= 30 ? "text-yellow-400" : "text-status-green";
                            return (
                              <div className="flex items-center justify-between p-3 rounded-lg surface-2 border border-border/60 gap-4">
                                <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground shrink-0">TIME REMAINING</span>
                                <span className={`text-xs font-bold ${color}`}>
                                  {diff > 0 ? `${diff} DAY${diff !== 1 ? "S" : ""} LEFT` : "EXPIRED"}
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={handleEndTask}
                          disabled={endTaskLoading}
                          className="panel-raised p-4 flex flex-col items-center gap-3 group hover:border-yellow-400/50 transition-all duration-300 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          <div className="w-10 h-10 rounded-xl surface-3 border border-border group-hover:border-yellow-400/40 group-hover:bg-yellow-400/10 flex items-center justify-center transition-all">
                            {endTaskLoading
                              ? <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />
                              : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground group-hover:text-yellow-400 transition-colors"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                            }
                          </div>
                          <div className="text-center">
                            <div className="text-xs font-bricolage font-bold uppercase tracking-wider text-muted-foreground group-hover:text-yellow-400 transition-colors">
                              {endTaskLoading ? "CLOSING..." : "END TASK"}
                            </div>
                            <div className="text-[9px] font-mono text-muted-foreground/40 uppercase mt-0.5">TERMINATE PROCESS</div>
                          </div>
                        </button>

                        <button
                          onClick={handleSelfDestruct}
                          disabled={selfDestructLoading}
                          className={`panel-raised p-4 flex flex-col items-center gap-3 group transition-all duration-300 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed ${
                            selfDestructConfirm
                              ? "border-red-500 bg-red-500/10 hover:border-red-400/80 animate-pulse"
                              : "hover:border-red-400/50"
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-xl surface-3 border flex items-center justify-center transition-all ${
                            selfDestructConfirm
                              ? "border-red-500 bg-red-500/20"
                              : "border-border group-hover:border-red-400/40 group-hover:bg-red-400/10"
                          }`}>
                            {selfDestructLoading
                              ? <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
                              : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-colors ${selfDestructConfirm ? "text-red-400" : "text-muted-foreground group-hover:text-red-400"}`}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                            }
                          </div>
                          <div className="text-center">
                            <div className={`text-xs font-bricolage font-bold uppercase tracking-wider transition-colors ${
                              selfDestructConfirm ? "text-red-400" : "text-muted-foreground group-hover:text-red-400"
                            }`}>
                              {selfDestructLoading ? "DELETING..." : selfDestructConfirm ? "CONFIRM ?" : "SELF DESTRUCT"}
                            </div>
                            <div className="text-[9px] font-mono text-muted-foreground/40 uppercase mt-0.5">
                              {selfDestructConfirm ? "CLICK AGAIN TO CONFIRM" : "WIPE ALL DATA"}
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Right Column: mirrors left column heights exactly */}
                    <div className="flex-1 flex flex-col gap-6">

                      {/* Panel 1 — Feedback ONLY — flex-1 to match operator profile card height */}
                      <div className="panel-raised p-6 grain flex flex-col flex-1">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-primary/60 border-b border-border pb-3 flex items-center gap-2 shrink-0">
                          <MessageSquare className="w-3 h-3" />
                          SUBMIT FEEDBACK
                        </div>
                        <div className="flex flex-col items-center justify-center gap-6 flex-1">
                          <div className="flex flex-col items-center gap-4">
                            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.2em]">RATE OUR SYSTEM</span>
                            <div className="flex items-center gap-3">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  onClick={() => setRating(star)}
                                  className="transition-all duration-300 transform hover:scale-110 active:scale-95"
                                >
                                  <Star
                                    className={`w-8 h-8 ${
                                      star <= rating
                                        ? "fill-primary text-primary filter drop-shadow-[0_0_8px_rgba(154,230,10,0.5)]"
                                        : "text-muted-foreground/20 hover:text-primary/40"
                                    } transition-colors`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          <button
                            onClick={handleSendFeedback}
                            disabled={rating === 0 || isSendingFeedback}
                            className={`w-full py-4 rounded-xl font-bricolage font-bold text-xs uppercase tracking-[0.15em] flex items-center justify-center gap-3 transition-all duration-300 active:scale-[0.98] shadow-lg ${
                              rating === 0 || isSendingFeedback
                                ? "surface-3 border-border text-muted-foreground/40 cursor-not-allowed opacity-60"
                                : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/20 border-none"
                            }`}
                          >
                            {isSendingFeedback ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            {isSendingFeedback ? "SENDING..." : "SEND FEEDBACK"}
                          </button>
                        </div>
                      </div>

                      {/* Panel 2 — Discord RPC UI ONLY — same height as action buttons grid */}
                      <div className="grid grid-cols-1">
                        <div className="panel-raised p-4 flex flex-col items-center justify-center gap-3">
                          <div className="w-10 h-10 rounded-xl surface-3 border border-border flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
                              <circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>
                              <path d="M7.5 7.5c3.5-1 5.5-1 9 0"/>
                              <path d="M9 19c0-1.5 1.5-3 3-3s3 1.5 3 3"/>
                            </svg>
                          </div>
                          <div className="text-center">
                            <div className="text-xs font-bricolage font-bold uppercase tracking-wider text-muted-foreground">DISCORD RPC OFF</div>
                            <div className="text-[9px] font-mono text-muted-foreground/40 uppercase mt-0.5">RICH PRESENCE</div>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                )}
              </div>

              {/* Enhanced Status Info Visibility at the absolute end of the scrollable content */}
              <div className="mt-auto pt-10 pb-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground/70 border-t border-border/20">
                <div className="flex items-center gap-4">
                  <span>UNDETECTED · SECURE · PREMIUM</span>
                </div>
                <div className="flex items-center gap-4">
                  <span>© 2024 SHREERAJ SYSTEMS</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    <span className="text-primary font-bold">STABLE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ShreerajPanel;
