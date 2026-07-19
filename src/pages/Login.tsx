import { useState, useEffect } from "react";
import { ArrowRight, Cpu, Lock, User, Loader2, Shield, Zap, Sparkles, Star, AlertTriangle, X } from "lucide-react";
import logo from "../../public/TOP LOGO.png";

// Dynamic host — works on localhost AND network IP (192.168.x.x)
const HOST = window.location.hostname;
const AUTH_URL = `http://${HOST}:5000`;

interface LoginProps {
  onLogin: (userData: { username: string; password: string; hwid: string; expiry: string; subscription: string; paused?: boolean }) => void;
}

const isLicenseKey = (text: string) => {
  // License format: SRJ-XXXX-XXXX-XXXX-XXXX
  const pattern = /^SRJ-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;
  return pattern.test(text.trim().toUpperCase());
};

const Login = ({ onLogin }: LoginProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [hwid, setHwid] = useState("");
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  const [notification, setNotification] = useState<{ show: boolean; title: string; message: string }>({ show: false, title: "", message: "" });

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setTime(d.toLocaleTimeString("en-US", { hour12: false }));
      setDate(d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    // Fetch the REAL Windows SID from our backend
    const getRealHwid = async () => {
      try {
        const response = await fetch(`${AUTH_URL}/get-hwid`);
        const data = await response.json();
        if (data.hwid) {
          setHwid(data.hwid);
        }
      } catch (error) {
        console.warn("Backend not running, using fallback HWID...");
        // Fallback to fingerprint if backend isn't started yet
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl');
        const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info');
        const renderer = debugInfo ? gl?.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : "";
        const fingerprint = `${navigator.userAgent}-${renderer}-${screen.width}x${screen.height}`;
        try {
          setHwid(btoa(unescape(encodeURIComponent(fingerprint))).substring(0, 32));
        } catch {
          setHwid("BROWSER-CLIENT-" + Math.random().toString(36).substring(2, 10).toUpperCase());
        }
      }
    };
    getRealHwid();
  }, []);

  const showNotification = (title: string, message: string) => {
    setNotification({ show: true, title, message });
    setTimeout(() => setNotification({ show: false, title: "", message: "" }), 5000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-detect mode
    const isLicense = !username && password && isLicenseKey(password);

    // Validation
    if (!isLicense && (!username || !password)) {
      showNotification("LOGIN ERROR", "ENTER USERNAME AND PASSWORD");
      return;
    }
    if (isLicense && !password) {
      showNotification("LOGIN ERROR", "ENTER LICENSE KEY");
      return;
    }
    if (!hwid) {
      showNotification("LOGIN ERROR", "HWID NOT DETECTED - RESTART PANEL");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${AUTH_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          username: username.trim().toUpperCase(), 
          password: password.trim().toUpperCase(), 
          hwid 
        }),
      });

      const data = await response.json();

      if (data.success) {
        const displayUsername = data.username || username || "LICENSE USER";
        setTimeout(() => {
          setLoading(false);
          onLogin({ 
            username: displayUsername, 
            password, 
            hwid, 
            expiry: data.expiry || "UNKNOWN", 
            subscription: data.subscription || "PREMIUM",
            paused: data.paused
          });
        }, 800);
      } else {
        setLoading(false);
        showNotification("AUTHENTICATION FAILED", data.message || "INVALID CREDENTIALS");
      }
    } catch (error) {
      setLoading(false);
      console.error("Login error:", error);
      showNotification("CONNECTION ERROR", "CHECK IF BACKEND IS RUNNING");
    }
  };

  const marqueeItems = ["SHREERAJ'S SYSTUM !!!", "★", "SHREERAJ'S SYSTUM !!!", "★", "SHREERAJ'S SYSTUM !!!", "★", "SHREERAJ'S SYSTUM !!!", "★", "SHREERAJ'S SYSTUM !!!", "★", "SHREERAJ'S SYSTUM !!!", "★"];

  return (
    <>
      {/* Notification - Fixed Top for Mobile, Top Right for Desktop */}
      {notification.show && (
        <div className="fixed top-4 right-4 left-4 md:left-auto z-[99999]">
          <div className="relative surface-2 border border-red-500/40 shadow-red-500/20 p-4 rounded-2xl shadow-2xl flex items-center gap-4 max-w-full md:max-w-md backdrop-blur-xl overflow-hidden animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <div className="text-[10px] font-mono text-red-500 uppercase tracking-widest mb-0.5">{notification.title}</div>
              <div className="text-xs font-bold text-foreground leading-relaxed">{notification.message}</div>
            </div>
            <button
              onClick={() => setNotification({ show: false, title: "", message: "" })}
              className="w-8 h-8 rounded-lg surface-3 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-0 left-0 h-1 bg-red-500/40 animate-[progress_5s_linear]" style={{ width: '100%' }} />
          </div>
        </div>
      )}

      <div className="min-h-screen w-full grid lg:grid-cols-[1.2fr_1fr] bg-background overflow-hidden">
      {/* LEFT — Hero */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 surface-1 border-r border-border overflow-hidden noise-bg">
        <div className="absolute inset-0 dot-grid opacity-50" />
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full bg-primary/[0.10] blur-[140px] animate-pulse-soft" />
        <div className="absolute -bottom-40 right-0 w-[500px] h-[500px] rounded-full bg-accent/[0.08] blur-[120px]" />

        {/* Top */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-primary glow-ring shadow-lg shadow-primary/20 bg-background flex items-center justify-center">
              <img src="/TOP LOGO.png" alt="SHREERAJ" className="w-full h-full object-cover" />
            </div>
            <div className="leading-none">
              <div className="font-bricolage font-bold text-base tracking-tight uppercase">SHREERAJ<span className="text-primary">.</span></div>
              <div className="text-[10px] font-mono tracking-widest text-muted-foreground mt-1">CHEATS · v2.4.1</div>
            </div>
          </div>
          <span className="pill"><span className="status-dot" />SYSTEMS ONLINE</span>
        </div>

        {/* Center */}
        <div className="relative space-y-10 max-w-2xl">
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <span className="pill"><Sparkles className="w-3 h-3 text-primary" /> TOP CLASS</span>
              <span className="pill"><Star className="w-3 h-3 text-primary" /> 5.0 RATING</span>
            </div>
            <h1 className="font-bricolage font-extrabold tracking-[-0.04em] leading-[0.92] text-[clamp(3.5rem,7vw,6.5rem)] uppercase display-gradient">
              SHREERAJ
              <br />
              <span className="font-serif-display normal-case text-primary uppercase">CHEATS.</span>
            </h1>
            <p className="text-base text-muted-foreground max-w-lg leading-relaxed uppercase tracking-wide text-sm">
              THE MOST ADVANCED STREAMER PANEL MADE BY SHREERAJ CHEATS.
              BUILT FOR OPERATORS WHO REFUSE TO LOSE.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-5 max-w-lg">
            {[
              { v: "12.4K", l: "OPERATORS" },
              { v: "99.9%", l: "UPTIME" },
              { v: "0", l: "DETECTIONS" },
            ].map((s) => (
              <div key={s.l} className="space-y-1.5 border-l-2 border-primary/40 pl-3">
                <div className="text-3xl font-bricolage font-bold tracking-tight lime-gradient-text">{s.v}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Marquee */}
        <div className="relative space-y-4">
          <div className="marquee py-3 border-y border-border surface-2/40">
            <div className="marquee-track">
              {[...marqueeItems, ...marqueeItems].map((item, i) => (
                <span key={i} className="font-bricolage font-bold text-sm uppercase tracking-[0.2em] text-foreground/80 whitespace-nowrap">
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            <span>2026-2027</span>
            <span>{date} · {time}</span>
            <span>SHREERAJ'S SYSTUM !!!</span>
          </div>
        </div>
      </div>

      {/* RIGHT — Form */}
      <div className="relative flex items-center justify-center p-6 sm:p-10 noise-bg">
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <span className="pill"><span className="status-dot" />INDIA</span>
        </div>

        <div className="w-full max-w-sm space-y-7 animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-primary glow-ring shadow-lg shadow-primary/20 bg-background flex items-center justify-center">
              <img src={logo} alt="SHREERAJ" className="w-full h-full object-cover" />
            </div>
            <div className="font-bricolage font-bold tracking-tight uppercase">SHREERAJ<span className="text-primary">.</span></div>
          </div>

          <div className="space-y-2.5">
            <span className="pill"><Lock className="w-3 h-3" /> SECURE LOGIN</span>
            <h2 className="text-4xl font-bricolage font-extrabold tracking-[-0.03em] leading-[1] uppercase">
              ENTER THE
              <br />
              <span className="font-serif-display normal-case text-primary uppercase">SHREERAJ'S ARENA.</span>
            </h2>
            <p className="text-xs uppercase tracking-wider text-muted-foreground pt-1">
              AUTHORIZE YOUR HARDWARE TO PROCEED.
            </p>
          </div>


          <form onSubmit={handleLogin} className="space-y-3.5">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono font-semibold text-muted-foreground tracking-[0.2em] flex items-center justify-between uppercase">
                <span>USERNAME</span>
                <span className="opacity-60 text-[9px]">LEAVE EMPTY FOR LICENSE KEY</span>
              </label>
              <div className="relative group">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toUpperCase())}
                  placeholder="E.G. = SHREERAJ"
                  className="w-full h-12 rounded-xl border border-border bg-input pr-4 font-medium text-foreground placeholder:text-muted-foreground/35 placeholder:uppercase placeholder:tracking-wider focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all uppercase text-sm pl-10"
                />
              </div>
            </div>

            {/* Password / License Key */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono font-semibold text-muted-foreground tracking-[0.2em] flex items-center justify-between uppercase">
                <span>PASSWORD / LICENSE KEY</span>
                {password && isLicenseKey(password) && <span className="text-primary text-[9px]">LICENSE KEY DETECTED</span>}
              </label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type={password && isLicenseKey(password) ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value.toUpperCase())}
                  placeholder="PASSWORD OR SRJ-XXXX-XXXX-XXXX-XXXX"
                  className="w-full h-12 rounded-xl border border-border bg-input pr-4 font-medium text-foreground placeholder:text-muted-foreground/35 placeholder:uppercase placeholder:tracking-wider focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all text-sm pl-10"
                />
              </div>
            </div>

            {/* HWID - Read Only */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono font-semibold text-muted-foreground tracking-[0.2em] flex items-center justify-between uppercase">
                <span>HWID</span>
                <span className="opacity-60">AUTO-DETECT</span>
              </label>
              <div className="relative group">
                <Cpu className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={hwid}
                  readOnly
                  className="w-full h-12 rounded-xl border border-border bg-muted pr-4 font-medium text-muted-foreground text-[11px] font-mono tracking-tighter pl-9 cursor-not-allowed opacity-70"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !password || (!username && !isLicenseKey(password)) || !hwid}
              className="w-full h-12 rounded-xl btn-primary-lime font-bricolage font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none mt-2 group uppercase tracking-wider"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> AUTHENTICATING</>
              ) : (
                <>ENTER PANEL <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></>
              )}
            </button>
          </form>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">END-TO-END ENCRYPTED</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { l: "PING", v: "12MS" },
              { l: "TLS", v: "1.3" },
              { l: "STATUS", v: "OK" },
            ].map((s) => (
              <div key={s.l} className="p-2.5 rounded-lg surface-2 border border-border">
                <div className="text-xs font-bricolage font-bold text-foreground">{s.v}</div>
                <div className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground mt-0.5">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default Login;
