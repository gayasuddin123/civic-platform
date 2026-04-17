import { useMemo, useState } from "react";
import ChatUI from "./components/ChatUI";
import MapView from "./components/MapView";
import AdminDashboard from "./components/AdminDashboard";
import { AuthProvider, useAuth } from "./context/AuthContext";

function AuthScreen() {
  const { login, register, loading } = useAuth();
  const [mode, setMode] = useState("login"); // login | register
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!email || !password) return setErr("Enter email and password");

    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password);
    } catch (e2) {
      setErr(e2?.response?.data?.message || e2.message || "Auth failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
            🏙️
          </div>
          <div>
            <h1 className="text-white font-bold text-lg">Civic Reporter</h1>
            <p className="text-gray-300 text-sm">Sign in to continue</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm text-gray-300">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="w-full px-3 py-2 rounded-xl bg-black/20 border border-white/10 text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm text-gray-300">Password</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="w-full px-3 py-2 rounded-xl bg-black/20 border border-white/10 text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="••••••••"
              required
            />
          </div>

          {err && <div className="text-sm text-red-200 bg-red-500/10 border border-red-500/20 rounded-xl p-2">{err}</div>}

          <button
            disabled={busy || loading}
            className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold disabled:opacity-50"
          >
            {busy ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
          </button>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="text-sm text-purple-200 hover:text-purple-100"
            >
              {mode === "login" ? "Need an account?" : "Already have an account?"}
            </button>
          </div>

          <div className="text-xs text-gray-400 leading-relaxed pt-2">
            Admin seeded at backend start:
            <div className="text-gray-300">
              <span className="font-medium">ADMIN_EMAIL</span> / <span className="font-medium">ADMIN_PASSWORD</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function InnerApp() {
  const { user, loading, logout } = useAuth();
  const [view, setView] = useState("chat");

  const isAdmin = user?.role === "Admin";

  const nav = useMemo(() => {
    return (
      <nav className="flex space-x-2">
        <button
          onClick={() => setView("chat")}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            view === "chat" ? "bg-purple-600 text-white shadow-lg shadow-purple-500/50" : "text-gray-300 hover:bg-white/10"
          }`}
        >
          Report Issue
        </button>
        <button
          onClick={() => setView("map")}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            view === "map" ? "bg-purple-600 text-white shadow-lg shadow-purple-500/50" : "text-gray-300 hover:bg-white/10"
          }`}
        >
          Heatmap
        </button>
        {isAdmin && (
          <button
            onClick={() => setView("admin")}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              view === "admin" ? "bg-purple-600 text-white shadow-lg shadow-purple-500/50" : "text-gray-300 hover:bg-white/10"
            }`}
          >
            Dashboard
          </button>
        )}
        <button
          onClick={logout}
          className="ml-2 px-4 py-2 rounded-lg font-medium text-gray-200 hover:bg-white/10"
        >
          Logout
        </button>
      </nav>
    );
  }, [view, isAdmin, logout]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center text-white">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AuthScreen />
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 overflow-hidden">
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">🏙️</span>
              </div>
              <div>
                <h1 className="text-white text-xl font-bold">Civic Reporter AI</h1>
                <p className="text-xs text-gray-300">{user.role} • {user.email}</p>
              </div>
            </div>
            {nav}
          </div>
        </div>
      </header>

      <main className="h-[calc(100vh-4rem)]">
        {view === "chat" && <ChatUI />}
        {view === "map" && <MapView />}
        {view === "admin" && isAdmin && <AdminDashboard />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <InnerApp />
    </AuthProvider>
  );
}