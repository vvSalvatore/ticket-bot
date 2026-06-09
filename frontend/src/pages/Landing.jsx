import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Server, Zap, Shield, Globe, Cpu, Terminal, Sparkles, Check } from "lucide-react";
import { SiPython, SiJavascript, SiOpenjdk, SiGo, SiSharp, SiDiscord } from "react-icons/si";

const features = [
  { icon: Zap,     title: "تشغيل فوري",          desc: "ابدأ بوتك في ثوانٍ على بنية تحتية محسّنة" },
  { icon: Shield,  title: "حماية عالية",          desc: "بيئات معزولة وحماية متقدمة لبوتاتك" },
  { icon: Globe,   title: "متعدد اللغات",         desc: "ادعم Python و Node.js و Java و Go و C#" },
  { icon: Terminal,title: "كونسول مباشر",         desc: "شاهد السجلات في الوقت الفعلي مباشرة" },
  { icon: Cpu,     title: "موارد ذكية",          desc: "إدارة دقيقة للذاكرة والمعالج لكل بوت" },
  { icon: Sparkles,title: "كلاود سيفنق",          desc: "ملفاتك محفوظة بأمان في السحابة" },
];

const langs = [
  { Icon: SiPython,   name: "Python",   c: "#3776AB" },
  { Icon: SiJavascript, name: "Node.js", c: "#F7DF1E" },
  { Icon: SiOpenjdk,  name: "Java",     c: "#ED8B00" },
  { Icon: SiGo,       name: "Go",       c: "#00ADD8" },
  { Icon: SiSharp,    name: "C#",       c: "#9B4F96" },
];

const plans = [
  { id: "free",    name: "Free",    price: "0",  bots: 1,  ram: "256MB" },
  { id: "basic",   name: "Basic",   price: "5",  bots: 2,  ram: "512MB" },
  { id: "premium", name: "Premium", price: "12", bots: 5,  ram: "1GB", popular: true },
  { id: "vip",     name: "VIP",     price: "25", bots: 15, ram: "2GB" },
  { id: "north_friends", name: "North Friends", price: "🔒", bots: "∞", ram: "4GB", exclusive: true },
];

export default function Landing() {
  return (
    <div dir="rtl" className="relative overflow-hidden">
      {/* Nav */}
      <nav className="sticky top-0 z-50 glass-strong border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="logo-link">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-black">D</div>
            <div className="font-bold text-lg">Draw Bot Dashboard</div>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-4 py-2 text-sm text-slate-300 hover:text-white transition" data-testid="nav-login-btn">دخول</Link>
            <Link to="/register" className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold btn-glow" data-testid="nav-register-btn">
              ابدأ مجاناً
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 grid-pattern" />
        <div className="max-w-7xl mx-auto px-6 pt-24 pb-32 relative">
          <motion.div initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:0.7}}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs mb-6">
              <Sparkles size={14} /> أفضل استضافة لبوتات ديسكورد بالعربية
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] mb-6">
              <span className="gradient-text">استضف بوتات ديسكورد</span><br/>
              <span className="text-white/90">بشكل أسطوري ✦</span>
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mb-10 leading-relaxed">
              منصة سحابية متكاملة لإدارة وتشغيل بوتات ديسكورد بجميع اللغات. كونسول مباشر، مدير ملفات، إحصائيات لحظية، وكلاود سيفنق آمن — كل ما تحتاجه في مكان واحد.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/register" className="group px-6 py-3.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-semibold btn-glow flex items-center gap-2" data-testid="hero-cta-register">
                ابدأ مجاناً الآن
                <ArrowLeft size={18} className="group-hover:-translate-x-1 transition" />
              </Link>
              <a href="#pricing" className="px-6 py-3.5 rounded-xl glass text-white font-semibold hover:bg-white/10 transition" data-testid="hero-cta-pricing">
                شاهد الباقات
              </a>
            </div>

            {/* Language badges */}
            <div className="mt-16">
              <div className="text-xs text-slate-500 mb-4">مدعومة في جميع اللغات</div>
              <div className="flex flex-wrap gap-3">
                {langs.map(({Icon, name, c}) => (
                  <div key={name} className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl hover:bg-white/10 transition" data-testid={`lang-badge-${name}`}>
                    <Icon size={18} style={{ color: c }} />
                    <span className="text-sm">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold mb-4">ميزات <span className="gradient-text">قوية</span> لاستضافة احترافية</h2>
          <p className="text-slate-400">كل ما تحتاجه لتشغيل بوتاتك بكل سهولة وسلاسة</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({icon: Icon, title, desc}, i) => (
            <motion.div
              key={title}
              initial={{opacity:0, y:20}}
              whileInView={{opacity:1, y:0}}
              viewport={{once:true}}
              transition={{delay: i*0.05}}
              className="glass rounded-2xl p-6 hover:bg-white/[0.04] transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <Icon size={22} className="text-blue-300" />
              </div>
              <div className="font-bold text-lg mb-2">{title}</div>
              <div className="text-sm text-slate-400 leading-relaxed">{desc}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold mb-4">باقات <span className="gradient-text">تناسب الجميع</span></h2>
          <p className="text-slate-400">ابدأ مجاناً وتدرج للأقوى متى أردت</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {plans.map((p) => (
            <div
              key={p.id}
              data-testid={`pricing-card-${p.id}`}
              className={`relative glass rounded-2xl p-6 ${p.popular ? "tracing-border" : ""} ${p.exclusive ? "tracing-border gold-border" : ""} flex flex-col`}
            >
              {p.popular && <div className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-blue-500 text-white text-[11px] font-bold">الأكثر شيوعاً</div>}
              {p.exclusive && <div className="absolute -top-3 right-4 px-3 py-1 rounded-full bg-amber-500 text-black text-[11px] font-bold">حصري</div>}
              <div className="font-bold text-lg mb-1">{p.name}</div>
              <div className="flex items-end gap-1 mb-4">
                <div className="text-4xl font-black">{p.price}</div>
                {p.price !== "0" && p.price !== "🔒" && <div className="text-slate-400 text-sm mb-1">$/شهر</div>}
              </div>
              <ul className="space-y-2 text-sm text-slate-300 flex-1">
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> {p.bots} {typeof p.bots === "number" ? "بوت" : "بوتات"}</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> {p.ram} رام</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> تخزين سحابي</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> كونسول مباشر</li>
              </ul>
              <Link to="/register" className="mt-6 block text-center px-4 py-2.5 rounded-xl bg-white/5 hover:bg-blue-500/20 border border-white/10 hover:border-blue-500/40 transition text-sm font-semibold">
                ابدأ الآن
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Discord CTA */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="glass-strong rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-cyan-400/15 blur-3xl" />
          <div className="relative">
            <SiDiscord size={48} className="mx-auto text-blue-400 mb-4" />
            <h3 className="text-3xl sm:text-4xl font-bold mb-3">جاهز لإطلاق بوتك؟</h3>
            <p className="text-slate-400 mb-8">انضم لمئات المطورين الذين يستضيفون بوتاتهم على Draw Bot</p>
            <Link to="/register" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-semibold btn-glow" data-testid="footer-cta-register">
              أنشئ حسابك المجاني
              <ArrowLeft size={18} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-500">
        © 2026 Draw Bot Dashboard — جميع الحقوق محفوظة
      </footer>
    </div>
  );
}
