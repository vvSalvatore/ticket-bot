import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { formatApiError } from "../lib/api";
import AppShell from "../components/AppShell";
import { LANG_META } from "../lib/meta";
import { Loader2, ArrowLeft } from "lucide-react";

export default function CreateBot() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("python");
  const [description, setDescription] = useState("");
  const [token, setToken] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [langs, setLangs] = useState([]);

  useEffect(() => {
    api.get("/languages").then(r => setLangs(r.data)).catch(()=>{});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      const { data } = await api.post("/bots", { name, language, description, token });
      nav(`/bots/${data.id}`);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setLoading(false); }
  };

  return (
    <AppShell>
      <div className="max-w-3xl">
        <button onClick={()=>nav(-1)} className="text-sm text-slate-400 hover:text-white mb-4 flex items-center gap-2" data-testid="back-btn">
          <ArrowLeft size={16} /> رجوع
        </button>
        <h1 className="text-3xl font-bold mb-1">إنشاء بوت جديد</h1>
        <p className="text-sm text-slate-400 mb-8">اختر اللغة، حدد اسماً، وستكون جاهزاً للبدء</p>

        <form onSubmit={submit} className="space-y-6">
          <div className="glass rounded-2xl p-6">
            <label className="text-sm font-semibold mb-2 block">اختر لغة البوت</label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-3">
              {langs.map(l => {
                const meta = LANG_META[l.id];
                if (!meta) return null;
                const active = language === l.id;
                return (
                  <button
                    type="button"
                    key={l.id}
                    onClick={()=>setLanguage(l.id)}
                    data-testid={`lang-option-${l.id}`}
                    className={`p-4 rounded-xl border transition flex flex-col items-center gap-2 ${
                      active ? "bg-blue-500/15 border-blue-500/50" : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <meta.Icon size={28} style={{ color: meta.color }} />
                    <div className="text-sm font-semibold">{meta.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass rounded-2xl p-6 space-y-4">
            <div>
              <label className="text-sm font-semibold mb-2 block">اسم البوت</label>
              <input required value={name} onChange={e=>setName(e.target.value)} placeholder="My Awesome Bot"
                className="w-full px-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 outline-none text-sm"
                data-testid="bot-name-input" />
            </div>
            <div>
              <label className="text-sm font-semibold mb-2 block">الوصف (اختياري)</label>
              <textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} placeholder="وصف مختصر لبوتك..."
                className="w-full px-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 outline-none text-sm resize-none"
                data-testid="bot-description-input" />
            </div>
            <div>
              <label className="text-sm font-semibold mb-2 block">Discord Bot Token (اختياري)</label>
              <input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="ضع التوكن هنا - يمكنك إضافته لاحقاً"
                className="w-full px-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 outline-none text-sm font-mono"
                data-testid="bot-token-input" />
              <div className="text-xs text-slate-500 mt-1">سيتم تمريره كمتغير بيئة DISCORD_TOKEN عند التشغيل</div>
            </div>
          </div>

          {err && <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg" data-testid="create-bot-error">{err}</div>}

          <button disabled={loading} className="px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold btn-glow flex items-center gap-2" data-testid="create-bot-submit-btn">
            {loading && <Loader2 size={16} className="animate-spin" />} إنشاء البوت
          </button>
        </form>
      </div>
    </AppShell>
  );
}
