import React, { useEffect } from "react";

interface LoadingScreenProps {
  onReady?: () => void;
}

const LoadingScreen = ({ onReady }: LoadingScreenProps) => {

  useEffect(() => {
    // Just wait for a brief "authentication" period, no injection here
    const timer = setTimeout(() => {
      onReady?.();
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[200] bg-background flex flex-col items-center justify-center animate-fade-in">
      <div className="loader-container">
        <div className="loader">
          <svg width="100" height="100" viewBox="0 0 100 100">
            <defs>
              <mask id="clipping">
                <polygon points="0,0 100,0 100,100 0,100" fill="black"></polygon>
                <polygon points="25,25 75,25 50,75" fill="white"></polygon>
                <polygon points="50,25 75,75 25,75" fill="white"></polygon>
                <polygon points="35,35 65,35 50,65" fill="white"></polygon>
                <polygon points="35,35 65,35 50,65" fill="white"></polygon>
                <polygon points="35,35 65,35 50,65" fill="white"></polygon>
                <polygon points="35,35 65,35 50,65" fill="white"></polygon>
              </mask>
            </defs>
          </svg>
          <div className="box"></div>
        </div>

        <div className="mt-20 text-center space-y-4">
          <div className="text-2xl font-bricolage font-bold uppercase tracking-[0.4em] display-gradient animate-pulse">
            AUTHENTICATING
          </div>
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.2em]">
            CONNECTING TO SHREERAJ'S SERVER !!!
          </div>
          <div className="flex items-center justify-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
          </div>
        </div>
      </div>

      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] animate-pulse-slow" />
      </div>
    </div>
  );
};

export default LoadingScreen;
