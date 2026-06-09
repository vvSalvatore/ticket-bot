import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatApiError } from "../lib/api";
import { Loader2, Mail, Lock, User } from "lucide-react";
import { SiDiscord } from "react-icons/si";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      await register(email, password, username);
      nav("/dashboard");
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setLoading(false); }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-6 py-12 relative">
      <div className="absolute inset-0 grid-pattern" />
      <div className="relative w-full max-w-md glass-strong rounded-3xl p-8 fade-in">
        <Link to="/" className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-black text-lg">D</div>
          <div className="font-bold text-xl">Draw Bot Dashboard</div>
        </Link>
        <h1 className="text-2xl font-bold mb-1">أنشئ حسابك</h1>
        <p className="text-sm text-slate-400 mb-8">ابدأ باستضافة بوتاتك خلال دقائق</p>

        <button disabled className="w-full mb-6 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5865F2]/20 border border-[#5865F2]/40 text-slate-300 cursor-not-allowed opacity-70" data-testid="discord-register-btn">
          <SiDiscord size={18} /> التسجيل عبر Discord <span className="text-xs">(قريباً)</span>
        </button>

        <div className="flex items-center gap-3 mb-6 text-xs text-slate-500">
          <div className="h-px flex-1 bg-white/10" /> أو <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="relative">
            <User size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input required placeholder="اسم المستخدم" value={username} onChange={e=>setUsername(e.target.value)}
              className="w-full pr-10 pl-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 focus:bg-white/10 outline-none text-sm transition"
              data-testid="register-username-input" />
          </div>
          <div className="relative">
            <Mail size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="email" required placeholder="البريد الإلكتروني" value={email} onChange={e=>setEmail(e.target.value)}
              className="w-full pr-10 pl-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 focus:bg-white/10 outline-none text-sm transition"
              data-testid="register-email-input" />
          </div>
          <div className="relative">
            <Lock size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="password" required minLength={6} placeholder="كلمة السر (6 خانات على الأقل)" value={password} onChange={e=>setPassword(e.target.value)}
              className="w-full pr-10 pl-3 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-blue-500/50 focus:bg-white/10 outline-none text-sm transition"
              data-testid="register-password-input" />
          </div>
          {err && <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg" data-testid="register-error">{err}</div>}
          <button disabled={loading} className="w-full px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold btn-glow flex items-center justify-center gap-2" data-testid="register-submit-btn">
            {loading && <Loader2 size={16} className="animate-spin" />} إنشاء الحساب
          </button>
        </form>
        <div className="mt-6 text-sm text-slate-400 text-center">
          لديك حساب بالفعل؟ <Link to="/login" className="text-blue-400 hover:text-blue-300" data-testid="goto-login-link">سجل الدخول</Link>
        </div>
      </div>
    </div>
  );
}
