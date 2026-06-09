import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { LANG_META, PLAN_META } from "../lib/meta";
import { Plus, Server, Cpu, MemoryStick, HardDrive, Activity } from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [bots, setBots] = useState([]);
  const [health, setHealth] = useState(null);

  const load = async () => {
    try {
      const [b, h] = await Promise.all([api.get("/bots"), api.get("/system/health")]);
      setBots(b.data);
      setHealth(h.data);
    } catch (e) {}
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const online = bots.filter(b => b.status === "online").length;
  const plan = PLAN_META[user?.plan || "free"];

  return (
    <AppShell>
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs text-slate-400 mb-1">مرحباً بك</div>
          <h1 className="text-3xl font-bold" data-testid="dashboard-heading">{user?.username} 👋</h1>
        </div>
        <Link to="/bots/new" className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold btn-glow flex items-center gap-2" data-testid="dashboard-create-bot-btn">
          <Plus size={16} /> إنشاء بوت جديد
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="بوتاتي" value={bots.length} icon={Server} accent="#3b82f6" testid="stat-bots" />
        <StatCard label="قيد التشغيل" value={online} icon={Activity} accent="#10b981" testid="stat-online" />
        <StatCard label="رام النظام" value={health ? `${health.ram_pct}%` : "—"} icon={MemoryStick} accent="#06b6d4" testid="stat-ram" />
        <StatCard label="معالج النظام" value={health ? `${health.cpu}%` : "—"} icon={Cpu} accent="#a855f7" testid="stat-cpu" />
      </div>

      {/* Plan banner */}
      <div className="glass rounded-2xl p-5 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: `${plan.color}22`, border: `1px solid ${plan.color}55` }}>
            <HardDrive size={20} style={{ color: plan.color }} />
          </div>
          <div>
            <div className="text-xs text-slate-400">باقتك الحالية</div>
            <div className="font-bold text-lg" style={{ color: plan.color }} data-testid="current-plan-name">
              {user?.plan === "north_friends" ? "North Friends" : (user?.plan || "free").toUpperCase()}
            </div>
          </div>
        </div>
        <Link to="/plans" className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm" data-testid="upgrade-plan-link">ترقية الباقة ←</Link>
      </div>

      {/* Bot list */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">بوتاتي</h2>
        <div className="text-xs text-slate-400">{bots.length} بوت</div>
      </div>

      {bots.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <Server size={36} className="mx-auto text-slate-500 mb-3" />
          <div className="text-lg font-semibold mb-2">لا توجد بوتات حتى الآن</div>
          <div className="text-sm text-slate-400 mb-6">ابدأ بإنشاء بوتك الأول واستضفه على Draw Bot Dashboard</div>
          <Link to="/bots/new" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-sm font-semibold btn-glow" data-testid="empty-create-bot-btn">
            <Plus size={16} /> إنشاء بوت
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bots.map(b => <BotCard key={b.id} bot={b} />)}
        </div>
      )}
    </AppShell>
  );
}

function StatCard({ label, value, icon: Icon, accent, testid }) {
  return (
    <div className="glass rounded-2xl p-5" data-testid={testid}>
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs text-slate-400">{label}</div>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${accent}22`, border: `1px solid ${accent}55` }}>
          <Icon size={16} style={{ color: accent }} />
        </div>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function BotCard({ bot }) {
  const lang = LANG_META[bot.language] || LANG_META.python;
  const isOnline = bot.status === "online";
  return (
    <Link to={`/bots/${bot.id}`} className="glass rounded-2xl p-5 hover:bg-white/[0.04] transition group" data-testid={`bot-card-${bot.id}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${lang.color}22`, border: `1px solid ${lang.color}44` }}>
            <lang.Icon size={20} style={{ color: lang.color }} />
          </div>
          <div>
            <div className="font-bold group-hover:text-blue-300 transition" data-testid={`bot-name-${bot.id}`}>{bot.name}</div>
            <div className="text-xs text-slate-400">{lang.name}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`relative inline-block w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 pulse-dot text-emerald-400" : "bg-slate-500"}`} />
          <span className={`text-xs ${isOnline ? "text-emerald-400" : "text-slate-500"}`} data-testid={`bot-status-${bot.id}`}>
            {isOnline ? "يعمل" : "متوقف"}
          </span>
        </div>
      </div>
      {bot.description && <div className="text-xs text-slate-400 line-clamp-2 mb-3">{bot.description}</div>}
      <div className="text-[11px] text-slate-500">أنشئ: {new Date(bot.created_at).toLocaleDateString("ar")}</div>
    </Link>
  );
}
