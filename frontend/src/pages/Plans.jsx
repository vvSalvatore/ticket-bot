import { useEffect, useState } from "react";
import api, { formatApiError } from "../lib/api";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { PLAN_META } from "../lib/meta";
import { Check, Lock, Loader2, Crown } from "lucide-react";

export default function Plans() {
  const { user, refresh } = useAuth();
  const [plans, setPlans] = useState({});
  const [loading, setLoading] = useState(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [northPw, setNorthPw] = useState("");
  const [showPwInput, setShowPwInput] = useState(false);

  useEffect(() => { api.get("/plans").then(r => setPlans(r.data)); }, []);

  const subscribe = async (planId) => {
    setErr(""); setOk(""); setLoading(planId);
    try {
      const body = { plan: planId };
      if (planId === "north_friends") body.password = northPw;
      await api.post("/plans/subscribe", body);
      setOk(`تم تفعيل باقة ${plans[planId]?.name} بنجاح`);
      await refresh();
      setShowPwInput(false);
      setNorthPw("");
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setLoading(null); }
  };

  return (
    <AppShell>
      <h1 className="text-3xl font-bold mb-2">الباقات</h1>
      <p className="text-sm text-slate-400 mb-8">اختر الباقة التي تناسبك. باقتك الحالية: <span className="text-blue-300 font-semibold" data-testid="current-plan-label">{user?.plan}</span></p>

      {err && <div className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg" data-testid="plans-error">{err}</div>}
      {ok && <div className="mb-4 text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-lg" data-testid="plans-success">{ok}</div>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {Object.entries(plans).map(([id, p]) => {
          const meta = PLAN_META[id];
          const isCurrent = user?.plan === id;
          const isNorth = id === "north_friends";
          return (
            <div key={id} className={`relative glass rounded-2xl p-6 flex flex-col ${id === "premium" ? "tracing-border" : ""} ${isNorth ? "tracing-border gold-border" : ""}`} data-testid={`plan-card-${id}`}>
              {isNorth && <div className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-amber-500 text-black text-[11px] font-bold flex items-center gap-1"><Crown size={12} /> حصري</div>}
              {id === "premium" && <div className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-blue-500 text-white text-[11px] font-bold">الأكثر شيوعاً</div>}

              <div className="font-bold text-lg mb-1" style={{ color: meta?.color }}>{p.name}</div>
              <div className="flex items-end gap-1 mb-4">
                <div className="text-4xl font-black">{isNorth ? <Lock size={26} className="text-amber-400 mb-1" /> : p.price}</div>
                {!isNorth && p.price > 0 && <div className="text-slate-400 text-sm mb-1">$/شهر</div>}
                {!isNorth && p.price === 0 && <div className="text-slate-400 text-sm mb-1">/ مجاناً</div>}
              </div>
              <ul className="space-y-2 text-sm text-slate-300 flex-1 mb-4">
                {p.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2"><Check size={14} className="text-emerald-400 shrink-0" /> {f}</li>
                ))}
              </ul>

              {isNorth && !isCurrent && showPwInput && (
                <input
                  type="password"
                  value={northPw}
                  onChange={e=>setNorthPw(e.target.value)}
                  placeholder="كلمة سر الأصدقاء"
                  className="mb-2 w-full px-3 py-2.5 rounded-xl bg-white/5 border border-amber-500/40 focus:border-amber-400 outline-none text-sm"
                  data-testid="north-password-input"
                />
              )}

              {isCurrent ? (
                <button disabled className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 text-sm font-semibold cursor-default" data-testid={`current-plan-btn-${id}`}>
                  الباقة الحالية
                </button>
              ) : isNorth && !showPwInput ? (
                <button onClick={()=>setShowPwInput(true)} className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-sm font-semibold" data-testid={`subscribe-${id}-btn`}>
                  أدخل كلمة السر
                </button>
              ) : (
                <button
                  onClick={()=>subscribe(id)}
                  disabled={loading === id}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                    isNorth ? "bg-amber-500 hover:bg-amber-400 text-black" : "bg-blue-500 hover:bg-blue-600 text-white btn-glow"
                  }`}
                  data-testid={`subscribe-${id}-btn`}
                >
                  {loading === id && <Loader2 size={14} className="animate-spin" />}
                  {isNorth ? "تفعيل بالسر" : "ترقية الآن"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
