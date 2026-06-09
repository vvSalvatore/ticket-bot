import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { formatApiError } from "../lib/api";
import AppShell from "../components/AppShell";
import { LANG_META } from "../lib/meta";
import {
  Play, Square, RotateCw, Trash2, Terminal as TerminalIcon, FolderOpen, Settings, Activity,
  Loader2, ArrowLeft, Upload, FileText, FilePlus, Trash, Download, Eraser, Package,
} from "lucide-react";
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from "recharts";

export default function BotDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [bot, setBot] = useState(null);
  const [tab, setTab] = useState("console");
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const logRef = useRef(null);

  const loadBot = useCallback(async () => {
    try {
      const { data } = await api.get(`/bots/${id}`);
      setBot(data);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    }
  }, [id]);

  const loadLogs = useCallback(async () => {
    try {
      const { data } = await api.get(`/bots/${id}/logs?tail=500`);
      setLogs(data.lines || []);
      setTimeout(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
      }, 30);
    } catch (e) {}
  }, [id]);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get(`/bots/${id}/stats`);
      setStats(data);
      setHistory(h => [...h.slice(-29), { t: Date.now(), cpu: data.cpu, ram: data.ram_mb }]);
    } catch (e) {}
  }, [id]);

  useEffect(() => { loadBot(); loadLogs(); loadStats(); }, [loadBot, loadLogs, loadStats]);
  useEffect(() => {
    const t = setInterval(() => { loadBot(); loadLogs(); loadStats(); }, 2500);
    return () => clearInterval(t);
  }, [loadBot, loadLogs, loadStats]);

  const action = async (op) => {
    setBusy(op); setErr("");
    try {
      await api.post(`/bots/${id}/${op}`);
      await loadBot(); await loadLogs(); await loadStats();
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setBusy(""); }
  };

  const installDeps = async () => {
    setBusy("install"); setErr("");
    try {
      await api.post(`/bots/${id}/install`);
      await loadLogs();
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setBusy(""); }
  };

  const clearLogs = async () => {
    await api.post(`/bots/${id}/logs/clear`);
    await loadLogs();
  };

  const removeBot = async () => {
    if (!window.confirm("هل تريد حذف البوت نهائياً؟")) return;
    await api.delete(`/bots/${id}`);
    nav("/dashboard");
  };

  if (!bot) return <AppShell><div className="text-slate-400">جاري التحميل...</div></AppShell>;
  const lang = LANG_META[bot.language] || LANG_META.python;
  const isOnline = bot.status === "online";

  return (
    <AppShell>
      <button onClick={()=>nav("/dashboard")} className="text-sm text-slate-400 hover:text-white mb-4 flex items-center gap-2" data-testid="back-to-dash-btn">
        <ArrowLeft size={16} /> الرئيسية
      </button>

      {/* Header */}
      <div className="glass rounded-2xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: `${lang.color}22`, border: `1px solid ${lang.color}55` }}>
            <lang.Icon size={26} style={{ color: lang.color }} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold" data-testid="bot-detail-name">{bot.name}</h1>
              <span className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                isOnline ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40" : "bg-slate-500/15 text-slate-400 border border-slate-500/30"
              }`}>
                <span className={`relative w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 pulse-dot text-emerald-400" : "bg-slate-500"}`} />
                {isOnline ? "يعمل" : "متوقف"}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1">{lang.name} • {bot.description || "بدون وصف"}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline ? (
            <button onClick={()=>action("start")} disabled={!!busy} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2" data-testid="start-bot-btn">
              {busy==="start" ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} تشغيل
            </button>
          ) : (
            <button onClick={()=>action("stop")} disabled={!!busy} className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2" data-testid="stop-bot-btn">
              {busy==="stop" ? <Loader2 size={14} className="animate-spin" /> : <Square size={14} />} إيقاف
            </button>
          )}
          <button onClick={()=>action("restart")} disabled={!!busy} className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold flex items-center gap-2" data-testid="restart-bot-btn">
            {busy==="restart" ? <Loader2 size={14} className="animate-spin" /> : <RotateCw size={14} />} إعادة
          </button>
          <button onClick={removeBot} className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300" data-testid="delete-bot-btn" title="حذف">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {err && <div className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg" data-testid="bot-error">{err}</div>}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <MiniStat label="CPU" value={stats ? `${stats.cpu}%` : "—"} color="#3b82f6" data={history.map(h=>({v:h.cpu}))} testid="stat-cpu" />
        <MiniStat label="رام (MB)" value={stats ? stats.ram_mb : "—"} color="#06b6d4" data={history.map(h=>({v:h.ram}))} testid="stat-ram" />
        <SimpleStat label="PID" value={stats?.pid || "—"} testid="stat-pid" />
        <SimpleStat label="مدة التشغيل" value={fmtUptime(stats?.uptime_seconds || 0)} testid="stat-uptime" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-white/10 overflow-x-auto">
        {[
          { k: "console", label: "كونسول", Icon: TerminalIcon },
          { k: "files", label: "الملفات", Icon: FolderOpen },
          { k: "settings", label: "إعدادات", Icon: Settings },
          { k: "stats", label: "إحصائيات", Icon: Activity },
        ].map(t => (
          <button
            key={t.k}
            onClick={()=>setTab(t.k)}
            className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition ${
              tab===t.k ? "text-blue-300 border-blue-400" : "text-slate-400 border-transparent hover:text-white"
            }`}
            data-testid={`tab-${t.k}`}
          >
            <t.Icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "console" && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs text-slate-400">آخر 500 سطر — تحديث تلقائي كل 2.5 ثانية</div>
            <div className="flex gap-2">
              {(bot.language === "python" || bot.language === "nodejs") && (
                <button onClick={installDeps} disabled={busy==="install"} className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center gap-2" data-testid="install-deps-btn">
                  {busy==="install" ? <Loader2 size={12} className="animate-spin" /> : <Package size={12} />}
                  تثبيت المكتبات
                </button>
              )}
              <button onClick={clearLogs} className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center gap-2" data-testid="clear-logs-btn">
                <Eraser size={12} /> مسح
              </button>
            </div>
          </div>
          <div ref={logRef} className="terminal rounded-xl p-4 h-[520px] overflow-y-auto" data-testid="console-output">
            {logs.length === 0 ? (
              <div className="text-slate-500">لا يوجد سجل بعد. شغّل البوت لتظهر المخرجات هنا...</div>
            ) : (
              logs.map((l, i) => <div key={i} className="whitespace-pre-wrap break-words">{l}</div>)
            )}
          </div>
        </div>
      )}

      {tab === "files" && <FileManager botId={id} mainFile={bot.main_file} />}
      {tab === "settings" && <BotSettings bot={bot} onUpdated={loadBot} />}
      {tab === "stats" && <StatsView history={history} stats={stats} />}
    </AppShell>
  );
}

function fmtUptime(s) {
  if (!s) return "—";
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
  return `${h}س ${m}د ${sec}ث`;
}

function MiniStat({ label, value, color, data, testid }) {
  return (
    <div className="glass rounded-2xl p-4" data-testid={testid}>
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs text-slate-400">{label}</div>
        <div className="text-lg font-bold" style={{ color }}>{value}</div>
      </div>
      <div className="h-10">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
function SimpleStat({ label, value, testid }) {
  return (
    <div className="glass rounded-2xl p-4" data-testid={testid}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-lg font-bold mt-1 font-mono">{value}</div>
    </div>
  );
}

function StatsView({ history, stats }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="glass rounded-2xl p-5">
        <div className="text-sm font-semibold mb-2 text-slate-300">المعالج (%)</div>
        <div className="h-56">
          <ResponsiveContainer>
            <LineChart data={history}>
              <YAxis hide domain={[0, 100]} />
              <Tooltip contentStyle={{ background: "#0A101D", border: "1px solid rgba(255,255,255,0.1)" }} />
              <Line type="monotone" dataKey="cpu" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="glass rounded-2xl p-5">
        <div className="text-sm font-semibold mb-2 text-slate-300">الرام (MB)</div>
        <div className="h-56">
          <ResponsiveContainer>
            <LineChart data={history}>
              <YAxis hide />
              <Tooltip contentStyle={{ background: "#0A101D", border: "1px solid rgba(255,255,255,0.1)" }} />
              <Line type="monotone" dataKey="ram" stroke="#06b6d4" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function BotSettings({ bot, onUpdated }) {
  return (
    <div className="glass rounded-2xl p-6 space-y-4 max-w-2xl">
      <Row label="ID" value={bot.id} mono />
      <Row label="اللغة" value={LANG_META[bot.language]?.name || bot.language} />
      <Row label="الملف الرئيسي" value={bot.main_file} mono />
      <Row label="تاريخ الإنشاء" value={new Date(bot.created_at).toLocaleString("ar")} />
      <Row label="التوكن" value={bot.token ? "•••••••••••• " + bot.token.slice(-6) : "غير محدد"} mono />
      <div className="text-xs text-slate-500 pt-2">
        💡 لتعديل التوكن أو الإعدادات، احذف البوت وأنشئه مجدداً، أو ضع المتغيرات في ملف <code className="text-blue-300">.env</code> داخل الملفات.
      </div>
    </div>
  );
}
function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 pb-3 last:border-0">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-sm ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
}

function FileManager({ botId, mainFile }) {
  const [files, setFiles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [content, setContent] = useState("");
  const [origContent, setOrigContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [newName, setNewName] = useState("");

  const loadFiles = useCallback(async () => {
    try {
      const { data } = await api.get(`/bots/${botId}/files`);
      setFiles(data.files);
      if (!selected && data.files.length > 0) {
        const main = data.files.find(f => f.path === mainFile && !f.is_dir) || data.files.find(f => !f.is_dir);
        if (main) openFile(main.path);
      }
    } catch (e) {}
  }, [botId, mainFile, selected]);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  const openFile = async (path) => {
    setErr("");
    try {
      const { data } = await api.get(`/bots/${botId}/files/read`, { params: { path } });
      setSelected(path);
      setContent(data.content);
      setOrigContent(data.content);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    }
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true); setErr("");
    try {
      await api.post(`/bots/${botId}/files/write`, { path: selected, content });
      setOrigContent(content);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setSaving(false); }
  };

  const remove = async (path) => {
    if (!window.confirm(`حذف ${path}؟`)) return;
    await api.delete(`/bots/${botId}/files`, { params: { path } });
    if (path === selected) { setSelected(null); setContent(""); setOrigContent(""); }
    loadFiles();
  };

  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const form = new FormData(); form.append("file", file);
    try {
      await api.post(`/bots/${botId}/files/upload`, form, { headers: { "Content-Type": "multipart/form-data" } });
      loadFiles();
    } catch (er) { setErr(formatApiError(er.response?.data?.detail) || er.message); }
    e.target.value = "";
  };

  const createFile = async () => {
    if (!newName.trim()) return;
    await api.post(`/bots/${botId}/files/write`, { path: newName.trim(), content: "" });
    setNewName("");
    loadFiles();
    openFile(newName.trim());
  };

  const dirty = content !== origContent;

  return (
    <div className="grid grid-cols-12 gap-4 h-[600px]">
      <div className="col-span-3 glass rounded-2xl p-3 flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <label className="flex-1 cursor-pointer">
            <div className="px-3 py-2 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-semibold text-center flex items-center justify-center gap-2" data-testid="upload-file-btn">
              <Upload size={12} /> رفع ملف
            </div>
            <input type="file" className="hidden" onChange={upload} />
          </label>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="اسم ملف جديد" className="flex-1 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs outline-none focus:border-blue-500/50" data-testid="new-file-input" />
          <button onClick={createFile} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10" data-testid="create-file-btn"><FilePlus size={14} /></button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-0.5 text-sm" data-testid="file-list">
          {files.filter(f => !f.is_dir).map(f => (
            <div key={f.path} className={`group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition ${selected===f.path ? "bg-blue-500/15 text-white" : "hover:bg-white/5 text-slate-300"}`}>
              <FileText size={13} className="text-slate-500 shrink-0" />
              <button onClick={()=>openFile(f.path)} className="flex-1 text-right truncate text-xs" data-testid={`file-item-${f.name}`}>{f.path}</button>
              <button onClick={()=>remove(f.path)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/15 text-red-400" data-testid={`delete-file-${f.name}`}><Trash size={12} /></button>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-9 glass rounded-2xl p-4 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-mono text-slate-400 truncate">{selected || "اختر ملفاً لعرضه"}</div>
          {selected && (
            <button onClick={save} disabled={!dirty || saving} className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2" data-testid="save-file-btn">
              {saving && <Loader2 size={12} className="animate-spin" />} {dirty ? "حفظ التغييرات" : "محفوظ"}
            </button>
          )}
        </div>
        {err && <div className="mb-2 text-xs text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{err}</div>}
        <textarea
          value={content}
          onChange={e=>setContent(e.target.value)}
          disabled={!selected}
          spellCheck={false}
          className="flex-1 w-full bg-black/60 text-cyan-200 font-mono text-sm rounded-xl p-4 outline-none resize-none border border-white/10 focus:border-blue-500/40"
          placeholder="// محتوى الملف"
          dir="ltr"
          data-testid="file-editor"
        />
      </div>
    </div>
  );
}
