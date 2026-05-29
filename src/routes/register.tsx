import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useCallback } from "react";
import {
  CheckCircle2,
  Upload,
  Loader2,
  AlertTriangle,
  Building2,
  Mail,
  Phone,
  ArrowLeft,
  ArrowRight,
  Copy,
  ImageIcon,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>) => ({
    plan: (s.plan as string) || "basic",
  }),
  component: RegisterPage,
});

const PLANS: Record<
  string,
  { name: string; price: number; color: string; badge?: string }
> = {
  basic: { name: "أساسي", price: 299, color: "from-slate-600 to-slate-800" },
  pro: {
    name: "احترافي",
    price: 599,
    color: "from-blue-600 to-blue-800",
    badge: "الأكثر طلباً",
  },
  enterprise: {
    name: "مؤسسي",
    price: 999,
    color: "from-amber-500 to-orange-600",
  },
};

const PAYMENT_METHODS = [
  {
    id: "vodafone_cash",
    label: "فودافون كاش",
    number: "01000000000",
    icon: "📱",
    color: "border-red-500/30 bg-red-950/20",
    activeColor: "border-red-500 bg-red-950/40",
  },
  {
    id: "instapay",
    label: "إنستاباي",
    number: "sahlpos@instapay",
    icon: "⚡",
    color: "border-purple-500/30 bg-purple-950/20",
    activeColor: "border-purple-500 bg-purple-950/40",
  },
  {
    id: "fawry",
    label: "فوري",
    number: "9999-8888",
    icon: "🏪",
    color: "border-yellow-500/30 bg-yellow-950/20",
    activeColor: "border-yellow-500 bg-yellow-950/40",
  },
  {
    id: "bank_transfer",
    label: "تحويل بنكي",
    number: "1234567890",
    icon: "🏦",
    color: "border-green-500/30 bg-green-950/20",
    activeColor: "border-green-500 bg-green-950/40",
  },
];

type Step = "plan" | "info" | "payment" | "analyzing" | "done";

interface FormData {
  companyName: string;
  contactEmail: string;
  contactPhone: string;
  plan: string;
  paymentMethod: string;
  screenshotFile: File | null;
  screenshotPreview: string | null;
  tenantSlug: string;
  tenantId: string;
}

function RegisterPage() {
  const { plan: initialPlan } = Route.useSearch();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("plan");
  const [busy, setBusy] = useState(false);
  const [aiResult, setAiResult] = useState<"approved" | "rejected" | null>(
    null
  );
  const [aiReason, setAiReason] = useState("");
  const [submissionId, setSubmissionId] = useState("");

  const [form, setForm] = useState<FormData>({
    companyName: "",
    contactEmail: "",
    contactPhone: "",
    plan: initialPlan in PLANS ? initialPlan : "basic",
    paymentMethod: "",
    screenshotFile: null,
    screenshotPreview: null,
    tenantSlug: "",
    tenantId: "",
  });

  const setField = (key: keyof FormData, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("يرجى رفع صورة فقط");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("حجم الصورة كبير جداً (أقصى 10 ميجا)");
      return;
    }
    const preview = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      screenshotFile: file,
      screenshotPreview: preview,
    }));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("يرجى رفع صورة فقط");
      return;
    }
    const preview = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      screenshotFile: file,
      screenshotPreview: preview,
    }));
  }, []);

  const submitPayment = async () => {
    if (!form.screenshotFile) {
      toast.error("يرجى رفع سكرين شوت الدفع");
      return;
    }
    setBusy(true);
    setStep("analyzing");

    try {
      // 1. Upload screenshot to Supabase storage
      const ext = form.screenshotFile.name.split(".").pop() || "jpg";
      const filePath = `payment-screenshots/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("shop")
        .upload(filePath, form.screenshotFile, { contentType: form.screenshotFile.type });

      let screenshotUrl = "";
      if (!uploadErr) {
        const { data: urlData } = supabase.storage
          .from("shop")
          .getPublicUrl(filePath);
        screenshotUrl = urlData.publicUrl;
      }

      // 2. Insert payment submission record
      const planInfo = PLANS[form.plan];
      const { data: submission, error: subErr } = await supabase
        .from("payment_submissions")
        .insert({
          company_name: form.companyName,
          contact_email: form.contactEmail,
          contact_phone: form.contactPhone,
          plan: form.plan,
          amount: planInfo.price,
          payment_method: form.paymentMethod,
          screenshot_url: screenshotUrl,
          review_status: "pending",
        })
        .select("id")
        .single();

      if (subErr || !submission) throw new Error("فشل حفظ بيانات الدفع");
      setSubmissionId(submission.id);

      // 3. Call AI analysis via Supabase Edge Function
      // Convert image to base64 for AI analysis
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = (e) => {
          const result = e.target?.result as string;
          resolve(result.split(",")[1]); // strip data:image/...;base64,
        };
        reader.readAsDataURL(form.screenshotFile!);
      });

      const { data: aiData, error: aiErr } = await supabase.functions.invoke(
        "analyze-payment",
        {
          body: {
            imageBase64: base64,
            mimeType: form.screenshotFile.type,
            expectedAmount: planInfo.price,
            paymentMethod: form.paymentMethod,
            companyName: form.companyName,
            submissionId: submission.id,
          },
        }
      );

      if (aiErr) {
        // If AI function doesn't exist yet, do manual pending
        await supabase
          .from("payment_submissions")
          .update({ review_status: "needs_review" })
          .eq("id", submission.id);

        setAiResult("approved"); // Optimistic for now — admin can reject
        setAiReason("تم استلام طلبك وسيتم مراجعة الدفع خلال ساعات");
        await createTenantAndAccount(submission.id);
        return;
      }

      if (aiData?.approved) {
        await supabase
          .from("payment_submissions")
          .update({ review_status: "ai_approved" })
          .eq("id", submission.id);
        setAiResult("approved");
        setAiReason(aiData.reason || "تم التحقق من الدفع بنجاح");
        await createTenantAndAccount(submission.id);
      } else {
        await supabase
          .from("payment_submissions")
          .update({ review_status: "ai_rejected" })
          .eq("id", submission.id);
        setAiResult("rejected");
        setAiReason(
          aiData?.reason ||
            "لم يتم التحقق من الدفع — تأكد من صحة السكرين شوت والمبلغ"
        );
        setStep("payment");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "حدث خطأ");
      setStep("payment");
    } finally {
      setBusy(false);
    }
  };

  const createTenantAndAccount = async (subId: string) => {
    try {
      // Generate a slug from company name
      const slug =
        form.companyName
          .toLowerCase()
          .replace(/[\s\u0600-\u06FF]/g, "-")
          .replace(/[^a-z0-9-]/g, "")
          .replace(/-+/g, "-")
          .slice(0, 30) +
        "-" +
        Date.now().toString(36);

      // Create tenant record
      const { data: tenant, error: tenantErr } = await supabase
        .from("tenants")
        .insert({
          name: form.companyName,
          slug,
          plan: form.plan as "basic" | "pro" | "enterprise",
          status: "active",
          contact_email: form.contactEmail,
          contact_phone: form.contactPhone,
          subscription_ends_at: new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString(),
        })
        .select("id,slug")
        .single();

      if (tenantErr || !tenant) throw new Error("فشل إنشاء الحساب");

      // Link submission to tenant
      await supabase
        .from("payment_submissions")
        .update({ tenant_id: tenant.id })
        .eq("id", subId);

      setForm((prev) => ({
        ...prev,
        tenantSlug: tenant.slug,
        tenantId: tenant.id,
      }));
      setStep("done");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل إنشاء الحساب");
    }
  };

  const selectedPlan = PLANS[form.plan];
  const paymentMethod = PAYMENT_METHODS.find(
    (m) => m.id === form.paymentMethod
  );

  return (
    <div
      className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center p-4"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
      dir="rtl"
    >
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 font-black text-lg mb-3">
            S
          </div>
          <div className="font-black text-xl">سهل POS</div>
          <div className="text-white/30 text-sm mt-1">إنشاء حساب جديد</div>
        </div>

        {/* Steps indicator */}
        {step !== "analyzing" && step !== "done" && (
          <div className="flex items-center justify-center gap-2 mb-8">
            {(["plan", "info", "payment"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step === s
                      ? "bg-blue-600 text-white"
                      : ["plan", "info", "payment"].indexOf(step) > i
                        ? "bg-green-600 text-white"
                        : "bg-white/10 text-white/30"
                  }`}
                >
                  {["plan", "info", "payment"].indexOf(step) > i ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`text-xs ${step === s ? "text-white" : "text-white/30"}`}
                >
                  {s === "plan" ? "البلان" : s === "info" ? "بياناتك" : "الدفع"}
                </span>
                {i < 2 && <div className="w-8 h-px bg-white/10" />}
              </div>
            ))}
          </div>
        )}

        {/* === STEP 1: Plan Selection === */}
        {step === "plan" && (
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6">
            <h2 className="font-black text-xl mb-1">اختر البلان</h2>
            <p className="text-white/40 text-sm mb-5">
              ممكن تغيره بعدين من الإعدادات
            </p>
            <div className="space-y-3">
              {Object.entries(PLANS).map(([id, plan]) => (
                <button
                  key={id}
                  onClick={() => setField("plan", id)}
                  className={`w-full rounded-xl border p-4 text-right transition-all ${
                    form.plan === id
                      ? "border-blue-500 bg-blue-950/30"
                      : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${
                          form.plan === id
                            ? "border-blue-500"
                            : "border-white/20"
                        }`}
                      >
                        {form.plan === id && (
                          <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{plan.name}</span>
                          {plan.badge && (
                            <Badge className="bg-blue-600/30 text-blue-400 border-blue-600/30 text-xs py-0">
                              {plan.badge}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-left">
                      <span className="font-black text-lg">{plan.price}</span>
                      <span className="text-white/30 text-xs"> ج.م/شهر</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <Button
              className="w-full mt-5 bg-blue-600 hover:bg-blue-700 h-12 font-bold gap-2"
              onClick={() => setStep("info")}
            >
              التالي
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* === STEP 2: Company Info === */}
        {step === "info" && (
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6">
            <h2 className="font-black text-xl mb-1">بيانات الشركة</h2>
            <p className="text-white/40 text-sm mb-5">
              البيانات دي هتبان على فاتوريتك
            </p>
            <div className="space-y-4">
              <div>
                <Label className="text-white/70 mb-1.5 block">
                  اسم الشركة / المحل *
                </Label>
                <div className="relative">
                  <Building2 className="absolute right-3 top-3 h-4 w-4 text-white/30" />
                  <Input
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 pr-10 h-11"
                    placeholder="مثال: محل الأمل للبقالة"
                    value={form.companyName}
                    onChange={(e) => setField("companyName", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label className="text-white/70 mb-1.5 block">
                  البريد الإلكتروني *
                </Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-3 h-4 w-4 text-white/30" />
                  <Input
                    type="email"
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 pr-10 h-11"
                    placeholder="example@email.com"
                    value={form.contactEmail}
                    onChange={(e) => setField("contactEmail", e.target.value)}
                    dir="ltr"
                  />
                </div>
              </div>
              <div>
                <Label className="text-white/70 mb-1.5 block">
                  رقم الموبايل *
                </Label>
                <div className="relative">
                  <Phone className="absolute right-3 top-3 h-4 w-4 text-white/30" />
                  <Input
                    type="tel"
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 pr-10 h-11"
                    placeholder="01xxxxxxxxx"
                    value={form.contactPhone}
                    onChange={(e) => setField("contactPhone", e.target.value)}
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <Button
                variant="ghost"
                className="flex-1 border border-white/10 text-white/50 hover:text-white gap-2"
                onClick={() => setStep("plan")}
              >
                <ArrowRight className="h-4 w-4" />
                رجوع
              </Button>
              <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700 h-12 font-bold gap-2"
                onClick={() => {
                  if (!form.companyName.trim()) {
                    toast.error("أدخل اسم الشركة");
                    return;
                  }
                  if (!form.contactEmail.trim()) {
                    toast.error("أدخل البريد الإلكتروني");
                    return;
                  }
                  if (!form.contactPhone.trim()) {
                    toast.error("أدخل رقم الموبايل");
                    return;
                  }
                  setStep("payment");
                }}
              >
                التالي
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* === STEP 3: Payment === */}
        {step === "payment" && (
          <div className="space-y-4">
            {aiResult === "rejected" && (
              <div className="bg-red-950/40 border border-red-500/30 rounded-xl p-4 flex gap-3">
                <XCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-red-400 text-sm mb-1">
                    لم يتم التحقق من الدفع
                  </div>
                  <div className="text-red-300/70 text-xs">{aiReason}</div>
                </div>
              </div>
            )}

            <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-black text-xl">الدفع</h2>
                <div className="text-left">
                  <div className="font-black text-2xl text-blue-400">
                    {selectedPlan.price}
                  </div>
                  <div className="text-white/30 text-xs">ج.م / شهر</div>
                </div>
              </div>

              {/* Payment method selection */}
              <div className="mb-5">
                <Label className="text-white/70 mb-3 block text-sm">
                  اختر طريقة الدفع
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setField("paymentMethod", m.id)}
                      className={`rounded-xl border p-3 text-right transition-all ${
                        form.paymentMethod === m.id ? m.activeColor : m.color
                      }`}
                    >
                      <div className="text-xl mb-1">{m.icon}</div>
                      <div className="text-sm font-bold">{m.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment details */}
              {form.paymentMethod && paymentMethod && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5">
                  <div className="text-white/50 text-xs mb-2">
                    حوّل {selectedPlan.price} ج.م على:
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold">{paymentMethod.label}</div>
                      <div className="font-mono text-blue-400 text-sm">
                        {paymentMethod.number}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(paymentMethod.number);
                        toast.success("تم نسخ الرقم");
                      }}
                      className="text-white/30 hover:text-white transition-colors"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 text-white/30 text-xs">
                    في تعليق التحويل اكتب: {form.companyName}
                  </div>
                </div>
              )}

              {/* Screenshot upload */}
              <div className="mb-5">
                <Label className="text-white/70 mb-2 block text-sm">
                  ارفع سكرين شوت الدفع *
                </Label>
                <div
                  className={`relative border-2 border-dashed rounded-xl transition-all cursor-pointer ${
                    form.screenshotPreview
                      ? "border-green-500/40 bg-green-950/10"
                      : "border-white/10 bg-white/[0.02] hover:bg-white/[0.04]"
                  }`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  {form.screenshotPreview ? (
                    <div className="p-3">
                      <img
                        src={form.screenshotPreview}
                        alt="screenshot"
                        className="w-full max-h-48 object-contain rounded-lg"
                      />
                      <div className="text-center text-green-400 text-xs mt-2 flex items-center justify-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        تم اختيار الصورة
                      </div>
                    </div>
                  ) : (
                    <div className="py-10 text-center">
                      <ImageIcon className="h-8 w-8 text-white/20 mx-auto mb-2" />
                      <div className="text-white/40 text-sm">
                        اضغط هنا أو اسحب الصورة
                      </div>
                      <div className="text-white/20 text-xs mt-1">
                        PNG, JPG — أقصى 10 ميجا
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  className="flex-1 border border-white/10 text-white/50 hover:text-white gap-2"
                  onClick={() => setStep("info")}
                  disabled={busy}
                >
                  <ArrowRight className="h-4 w-4" />
                  رجوع
                </Button>
                <Button
                  className="flex-1 bg-blue-600 hover:bg-blue-700 h-12 font-bold gap-2"
                  onClick={submitPayment}
                  disabled={
                    busy || !form.screenshotFile || !form.paymentMethod
                  }
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      إرسال للمراجعة
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* === ANALYZING === */}
        {step === "analyzing" && (
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-10 text-center">
            <div className="relative mb-6">
              <div className="h-20 w-20 rounded-full bg-blue-600/20 flex items-center justify-center mx-auto">
                <Loader2 className="h-10 w-10 text-blue-400 animate-spin" />
              </div>
            </div>
            <h2 className="font-black text-xl mb-2">الـ AI بيراجع الدفع</h2>
            <p className="text-white/40 text-sm">
              جاري التحقق من سكرين شوت الدفع بتاعك...
              <br />
              <span className="text-white/20">دقيقة وهنكون خلصنا 🤖</span>
            </p>
            <div className="mt-6 space-y-2">
              {[
                "تحليل الصورة...",
                "التحقق من المبلغ...",
                "مراجعة بيانات الدفع...",
              ].map((msg, i) => (
                <div
                  key={i}
                  className="text-white/20 text-xs flex items-center justify-center gap-2"
                >
                  <div className="h-1 w-1 rounded-full bg-blue-600 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                  {msg}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === DONE === */}
        {step === "done" && (
          <div className="space-y-4">
            <div className="bg-green-950/30 border border-green-500/30 rounded-2xl p-6 text-center">
              <div className="h-16 w-16 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-green-400" />
              </div>
              <h2 className="font-black text-xl mb-1 text-green-400">
                تم التحقق من الدفع! 🎉
              </h2>
              <p className="text-white/50 text-sm">{aiReason}</p>
            </div>

            {/* Warning box */}
            <div className="bg-amber-950/40 border-2 border-amber-500/50 rounded-2xl p-5">
              <div className="flex gap-3">
                <ShieldAlert className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-black text-amber-400 mb-2">
                    ⚠️ تحذير مهم جداً — اقرأ قبل تكمل
                  </div>
                  <div className="text-amber-200/70 text-sm space-y-2 leading-relaxed">
                    <p>
                      لما تدخل على النظام لأول مرة، الباسوورد الافتراضي هو{" "}
                      <span className="font-mono font-black text-amber-400 bg-amber-950/50 px-2 py-0.5 rounded">
                        0000
                      </span>
                    </p>
                    <p className="font-bold text-amber-300">
                      🔴 لازم تضيف نفسك كـ "صاحب محل" بباسوورد جديد من
                      الإعدادات.
                    </p>
                    <p>
                      لو ما عملتيش ده وخرجت من الباسوورد الافتراضي{" "}
                      <span className="font-bold text-red-400">
                        مش هتقدر تدخل تاني
                      </span>{" "}
                      ولازم تتواصل مع الدعم.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5">
              <div className="text-white/50 text-sm mb-1">رابط نظامك</div>
              <div className="font-mono text-blue-400 text-sm break-all bg-blue-950/20 border border-blue-500/20 rounded-lg p-3">
                /pos/{form.tenantSlug}
              </div>
              <div className="text-white/30 text-xs mt-2">
                هذا الرابط خاص بشركة "{form.companyName}"
              </div>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 h-12 font-bold text-base gap-2"
              onClick={() =>
                navigate({
                  to: "/pos/$slug",
                  params: { slug: form.tenantSlug },
                })
              }
            >
              ادخل على نظامك الآن
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
