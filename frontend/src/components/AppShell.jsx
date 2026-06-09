import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, Server, CreditCard, LogOut, Plus, User } from "lucide-react";

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const item = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all ${
      isActive
        ? "bg-blue-500/15 text-white border border-blue-500/30"
        : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
    }`;

  return (
    <div className="min-h-screen flex" dir="rtl">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 glass-strong sticky top-0 h-screen flex flex-col" data-testid="app-sidebar">
        <Link to="/dashboard" className="flex items-center gap-3 px-6 py-6" data-testid="sidebar-logo">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-black text-lg">
            D
          </div>
          <div>
            <div className="font-bold leading-tight">Draw Bot</div>
            <div className="text-[11px] text-slate-400">Dashboard</div>
          </div>
        </Link>

        <nav className="flex-1 px-3 space-y-1">
          <NavLink to="/dashboard" className={item} data-testid="nav-dashboard">
            <LayoutDashboard size={18} /> الرئيسية
          </NavLink>
          <NavLink to="/bots" className={item} data-testid="nav-bots">
            <Server size={18} /> بوتاتي
          </NavLink>
          <NavLink to="/bots/new" className={item} data-testid="nav-create-bot">
            <Plus size={18} /> إنشاء بوت
          </NavLink>
          <NavLink to="/plans" className={item} data-testid="nav-plans">
            <CreditCard size={18} /> الباقات
          </NavLink>
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-blue-500 flex items-center justify-center">
              <User size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate" data-testid="sidebar-username">{user?.username}</div>
              <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
            </div>
            <button
              onClick={async () => { await logout(); nav("/login"); }}
              className="p-2 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-300 transition"
              title="تسجيل الخروج"
              data-testid="logout-btn"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        <div className="px-8 py-6 max-w-[1500px] mx-auto">{children}</div>
      </main>
    </div>
  );
}
