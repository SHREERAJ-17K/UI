import { useState } from "react";
import ShreerajPanel from "@/components/ShreerajPanel";
import LoadingScreen from "@/components/LoadingScreen";
import Login from "./Login";

interface UserData {
  username: string;
  password: string;
  hwid: string;
  expiry: string;
  subscription: string;
}

const Index = () => {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [userData, setUserData] = useState<UserData>({
    username: "", password: "", hwid: "", expiry: "", subscription: "PREMIUM"
  });

  const handleLogin = (data: UserData) => {
    try {
      setUserData(data);
      setLoggedIn(true);
      setLoading(true);
    } catch (e) {
      console.error("Login state update failed:", e);
    }
  };

  const handleReady = () => setLoading(false);

  try {
    if (!loggedIn) return <Login onLogin={handleLogin} />;
    if (loading)   return <LoadingScreen onReady={handleReady} />;
    return (
      <div className="animate-fade-in h-screen bg-background">
        <ShreerajPanel userData={userData} />
      </div>
    );
  } catch (e) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white p-10 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-red-500">CRITICAL UI ERROR</h1>
          <p className="text-sm text-gray-400">The panel failed to render.</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary text-black rounded-lg">RELOAD</button>
        </div>
      </div>
    );
  }
};

export default Index;
