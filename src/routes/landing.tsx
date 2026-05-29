import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CheckCircle2,
  Zap,
  ShieldCheck,
  BarChart3,
  Smartphone,
  Users,
  ArrowLeft,
  Star,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/landing")({
  component: LandingPage,
});

const PLANS = [
  {
    id: "basic",
    name: "أساسي",
    price: 299,
    period: "شهرياً",
    description: "مثالي للمحلات الصغيرة والناشئة",
    color: "from-slate-600 to-slate-800",
    badge: null,
    features: [
      "نقطة بيع واحدة",
      "حتى 3 موظفين",
      "إدارة المنتجات والمخزون",
      "تقارير يومية",
      "دعم واتساب",
    ],
  },
  {
    id: "pro",
    name: "احترافي",
    price: 599,
    period: "شهرياً",
    description: "للمحلات المتنامية التي تحتاج أدوات متقدمة",
    color: "from-blue-600 to-blue-800",
    badge: "الأكثر طلباً",
    features: [
      "نقطتا بيع",
      "حتى 10 موظفين",
      "تحليل AI للأداء",
      "تقارير متقدمة ومفصلة",
      "إدارة الموردين والمشتريات",
      "دعم أولوية 24/7",
    ],
  },
  {
    id: "enterprise",
    name: "مؤسسي",
    price: 999,
    period: "شهرياً",
    description: "للسلاسل والمحلات الكبيرة",
    color: "from-amber-500 to-orange-600",
    badge: null,
    features: [
      "نقاط بيع غير محدودة",
      "موظفون غير محدودون",
      "تقارير AI متقدمة",
      "تكامل مع أنظمة المحاسبة",
      "مدير حساب مخصص",
      "تدريب وإعداد مجاني",
    ],
  },
];

const FEATURES = [
  {
    icon: Zap,
    title: "سريع وبسيط",
    desc: "واجهة مصممة للسرعة - إتمام فاتورة في ثوانٍ",
  },
  {
    icon: ShieldCheck,
    title: "آمن ومحمي",
    desc: "كل بيانات محلك محمية بأعلى معايير التشفير",
  },
  {
    icon: BarChart3,
    title: "تقارير ذكية",
    desc: "تحليل AI يفهم محلك ويقترح تحسينات حقيقية",
  },
  {
    icon: Smartphone,
    title: "يعمل على كل جهاز",
    desc: "موبايل أو تابلت أو كمبيوتر - بدون تنزيل",
  },
  {
    icon: Users,
    title: "إدارة الموظفين",
    desc: "صلاحيات مختلفة لكل موظف بـ PIN خاص",
  },
  {
    icon: CheckCircle2,
    title: "دفع مصري سهل",
    desc: "فودافون كاش، إنستاباي، فوري، تحويل بنكي",
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className="min-h-screen bg-[#0a0a0f] text-white"
      style={{
        fontFamily: "'Cairo', 'Tajawal', sans-serif",
      }}
      dir="rtl"
    >
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#0a0a0f]/90 backdrop-blur border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-black text-sm">
              S
            </div>
            <span className="font-black text-lg tracking-tight">سهل POS</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-white/60">
            <a href="#features" className="hover:text-white transition-colors">
              المميزات
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              الأسعار
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              الأسئلة الشائعة
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                className="text-white/70 hover:text-white hidden md:flex"
              >
                تسجيل الدخول
              </Button>
            </Link>
            <Link to="/register">
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                ابدأ الآن
              </Button>
            </Link>
            <button
              className="md:hidden text-white/70"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0f0f1a] border-t border-white/5 px-4 py-4 space-y-3">
            <a
              href="#features"
              className="block text-white/60 hover:text-white"
              onClick={() => setMobileMenuOpen(false)}
            >
              المميزات
            </a>
            <a
              href="#pricing"
              className="block text-white/60 hover:text-white"
              onClick={() => setMobileMenuOpen(false)}
            >
              الأسعار
            </a>
            <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
              <div className="text-white/60 hover:text-white mt-2">
                تسجيل الدخول
              </div>
            </Link>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <Badge className="bg-blue-600/20 text-blue-400 border-blue-600/30 mb-6 text-sm py-1 px-4">
            ✦ نظام كاشير ذكي للمحلات المصرية
          </Badge>
          <h1 className="text-5xl md:text-7xl font-black leading-tight mb-6 tracking-tight">
            إدارة محلك
            <br />
            <span className="bg-gradient-to-l from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              أسهل من أي وقت
            </span>
          </h1>
          <p className="text-xl text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
            نظام POS متكامل — مبيعات، مخزون، تقارير AI، وإدارة موظفين. يعمل
            على أي جهاز بدون تنزيل.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#pricing">
              <Button
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white text-base h-12 px-8 gap-2"
              >
                ابدأ الآن
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </a>
            <Link to="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-white/10 text-white/70 hover:text-white hover:bg-white/5 text-base h-12 px-8"
              >
                لديك حساب؟ سجل دخول
              </Button>
            </Link>
          </div>
          <div className="mt-10 flex items-center justify-center gap-6 text-sm text-white/40">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              بدون عقود
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              إلغاء في أي وقت
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              دعم عربي
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              كل اللي محلك محتاجه
            </h2>
            <p className="text-white/40 text-lg">
              في نظام واحد بسيط وقوي
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 hover:bg-white/[0.05] transition-colors group"
              >
                <div className="h-11 w-11 rounded-xl bg-blue-600/20 flex items-center justify-center mb-4 group-hover:bg-blue-600/30 transition-colors">
                  <f.icon className="h-5 w-5 text-blue-400" />
                </div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              اختر البلان المناسب
            </h2>
            <p className="text-white/40 text-lg">
              ادفع بالطريقة الأنسبلك — فودافون كاش، إنستاباي، فوري
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl border overflow-hidden ${
                  plan.badge
                    ? "border-blue-500/40 bg-blue-950/20"
                    : "border-white/[0.06] bg-white/[0.02]"
                }`}
              >
                {plan.badge && (
                  <div className="bg-blue-600 text-white text-xs font-bold py-1.5 text-center">
                    ⭐ {plan.badge}
                  </div>
                )}
                <div className="p-7">
                  <div
                    className={`inline-flex items-center gap-2 bg-gradient-to-l ${plan.color} text-white text-xs font-bold px-3 py-1 rounded-full mb-4`}
                  >
                    {plan.name}
                  </div>
                  <div className="mb-2">
                    <span className="text-4xl font-black">{plan.price}</span>
                    <span className="text-white/40 text-sm mr-1">
                      جنيه / {plan.period}
                    </span>
                  </div>
                  <p className="text-white/40 text-sm mb-6">
                    {plan.description}
                  </p>
                  <Link to="/register" search={{ plan: plan.id }}>
                    <Button
                      className={`w-full h-11 font-bold ${
                        plan.badge
                          ? "bg-blue-600 hover:bg-blue-700 text-white"
                          : "bg-white/10 hover:bg-white/15 text-white border border-white/10"
                      }`}
                    >
                      اشترك الآن
                    </Button>
                  </Link>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                        <span className="text-white/70">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 bg-white/[0.01]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-black mb-12">
            محلات حقيقية بتستخدمه
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                name: "أحمد محمد",
                shop: "محل بقالة — المنيا",
                text: "من أول يوم حسيت إن المحل اتنظم. التقارير بتساعدني أعرف إيه اللي بيتباع أكتر.",
              },
              {
                name: "سمر علي",
                shop: "محل عطور — القاهرة",
                text: "سهل الاسم مش بس على الحاجة. فعلاً سهل ومش محتاجة خبرة تقنية.",
              },
              {
                name: "خالد إبراهيم",
                shop: "محل إلكترونيات — الإسكندرية",
                text: "تحليل الـ AI كشف إن في منتجات بتخسر عليها من غير ما أعرف. وفّر عليا كتير.",
              },
            ].map((t, i) => (
              <div
                key={i}
                className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 text-right"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star
                      key={j}
                      className="h-4 w-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
                <p className="text-white/60 text-sm leading-relaxed mb-5">
                  "{t.text}"
                </p>
                <div>
                  <div className="font-bold text-sm">{t.name}</div>
                  <div className="text-white/30 text-xs">{t.shop}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-black text-center mb-12">
            أسئلة شائعة
          </h2>
          <div className="space-y-4">
            {[
              {
                q: "إزاي بدفع؟",
                a: "بترفع سكرين شوت الدفع من فودافون كاش أو إنستاباي أو فوري. الـ AI بيراجعه خلال دقيقة وبيفعّل حسابك تلقائياً.",
              },
              {
                q: "ممكن أغير البلان بعدين؟",
                a: "أكيد. تقدر ترفع أو تخفض البلان في أي وقت من الإعدادات.",
              },
              {
                q: "الداتا بتاعتي آمنة فين؟",
                a: "على سيرفرات Supabase المشفرة في أوروبا. محدش بيشوف بيانات محلك غيرك.",
              },
              {
                q: "هل محتاج تدريب؟",
                a: "لأ، الواجهة مصممة عشان أي حد يستخدمها من غير تدريب. ولو احتجت مساعدة، الدعم موجود.",
              },
              {
                q: "البلان بيتجدد أوتوماتيك؟",
                a: "لأ. بتدفع كل شهر بنفسك. بنبعتلك تنبيه قبل الانتهاء بـ 5 أيام.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5"
              >
                <h3 className="font-bold mb-2">{item.q}</h3>
                <p className="text-white/40 text-sm leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="bg-gradient-to-br from-blue-950/60 to-slate-900/60 border border-blue-500/20 rounded-3xl p-12">
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              جاهز تبدأ؟
            </h2>
            <p className="text-white/40 mb-8">
              آلاف المحلات بتستخدم سهل POS دلوقتي
            </p>
            <a href="#pricing">
              <Button
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-10 text-base font-bold gap-2"
              >
                اشترك الآن
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-white/20">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-blue-600 flex items-center justify-center font-black text-xs">
              S
            </div>
            <span>سهل POS</span>
          </div>
          <div>© 2026 جميع الحقوق محفوظة</div>
        </div>
      </footer>
    </div>
  );
}
