import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Delete, ShoppingBag, AlertTriangle, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pos/$slug")({
  component: TenantLoginPage,
});

interface TenantInfo {
  id: string;
  name: string;
  plan: string;
  status: string;
}

function TenantLoginPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const { employee, refresh } = useAuth();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loadingTenant, setLoadingTenant] = useState(true);
  const [hasOwner, setHasOwner] = useState(true);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [showOwnerWarning, setShowOwnerWarning] = useState(false);

  useEffect(() => {
    void loadTenant();
  }, [slug]);

  useEffect(() => {
    if (employee) {
      navigate({ to: "/" });
    }
  }, [employee, navigate]);

  const loadTenant = async () => {
    setLoadingTenant(true);
    try {
      const { data: t } = await supabase
        .from("tenants")
        .select("id,name,plan,status")
        .eq("slug", slug)
        .maybeSingle();

      if (!t) {
        setLoadingTenant(false);
        return;
      }

      setTenant(t);

      // Check if tenant has any owner employee besides default
      const { data: ownerEmps } = await supabase
        .from("employees")
        .select("id,role,pin,must_reset_pin")
        .eq("tenant_id", t.id)
        .eq("active", true)
        .eq("role", "owner");

      const ownerCount = ownerEmps?.length ?? 0;
      const defaultOwner = ownerEmps?.find((e) => e.pin === "0000");
      const hasRealOwner = ownerEmps?.some((e) => e.pin !== "0000") ?? false;

      setHasOwner(hasRealOwner);

      if (defaultOwner && !hasRealOwner) {
        setIsFirstLogin(true);
        setShowOwnerWarning(true);
      }

      // Ensure default owner exists for this tenant
      if (ownerCount === 0) {
        await ensureTenantDefaultOwner(t.id);
        setIsFirstLogin(true);
        setShowOwnerWarning(true);
      }
    } catch (e) {
      console.error("Error loading tenant:", e);
    } finally {
      setLoadingTenant(false);
    }
  };

  const ensureTenantDefaultOwner = async (tenantId: string) => {
    // Create default owner with PIN 0000 for new tenant
    const { data: emp } = await supabase
      .from("employees")
      .insert({
        name: "صاحب المحل",
        pin: "0000",
        role: "owner",
        active: true,
        tenant_id: tenantId,
        must_reset_pin: true,
      })
      .select("id")
      .single();

    if (!emp) return;

    const email = `pin-${emp.id}@shop.local`;
    const { data: authUser } = await supabase.auth.admin
      ? (null as never) // client-side can't use admin
      : { data: null };

    // We handle this server-side normally, but for now just ensure the record exists
  };

  const submitPin = async (fullPin: string) => {
    if (!tenant) return;
    setBusy(true);
    try {
      // Find employee by PIN and tenant
      const { data: emps } = await supabase
        .from("employees")
        .select("id,user_id,name,role,pin,active,must_reset_pin")
        .eq("pin", fullPin)
        .eq("tenant_id", tenant.id)
        .eq("active", true)
        .not("user_id", "is", null)
        .limit(1);

      const emp = emps?.[0];
      if (!emp || !emp.user_id) {
        toast.error("رقم سري غير صحيح");
        setPin("");
        return;
      }

      const email = `pin-${emp.id}@shop.local`;
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: emp.pin,
      });

      if (error) {
        toast.error("فشل تسجيل الدخول");
        setPin("");
        return;
      }

      toast.success(`أهلاً ${emp.name}`);
      await refresh();

      // If must_reset_pin, redirect to settings
      if (emp.must_reset_pin) {
        navigate({ to: "/settings" });
      } else {
        navigate({ to: "/" });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "حدث خطأ");
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  const press = (d: string) => {
    if (busy) return;
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) void submitPin(next);
  };

  const back = () => setPin((p) => p.slice(0, -1));

  if (loadingTenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]" dir="rtl">
        <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0f] text-white"
        style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
        dir="rtl"
      >
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h1 className="text-2xl font-black mb-2">الحساب غير موجود</h1>
          <p className="text-white/40 mb-6">
            لم يتم العثور على حساب بهذا الرابط
          </p>
          <Button
            onClick={() => navigate({ to: "/register" })}
            className="bg-blue-600 hover:bg-blue-700"
          >
            إنشاء حساب جديد
          </Button>
        </div>
      </div>
    );
  }

  if (tenant.status === "suspended") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0f] text-white"
        style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
        dir="rtl"
      >
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-black mb-2 text-amber-400">
            الحساب موقوف مؤقتاً
          </h1>
          <p className="text-white/40 mb-6">
            يرجى التواصل مع الدعم لتجديد الاشتراك
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0a0a0f] via-[#0f1020] to-[#0a0a0f]"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
      dir="rtl"
    >
      <div className="w-full max-w-sm">
        {/* Company header */}
        <div className="text-center mb-6">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 mb-3">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black text-white">{tenant.name}</h1>
          <p className="text-sm text-white/30 mt-1">نظام سهل POS</p>
        </div>

        {/* Owner warning — first time */}
        {showOwnerWarning && (
          <div className="mb-5 bg-amber-950/60 border-2 border-amber-500/60 rounded-2xl p-4">
            <div className="flex gap-2 items-start">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-black text-amber-400 text-sm mb-1">
                  أول مرة تدخل؟
                </div>
                <div className="text-amber-200/70 text-xs leading-relaxed">
                  الباسوورد الافتراضي:{" "}
                  <span className="font-mono font-black text-amber-400">
                    0000
                  </span>
                  <br />
                  <span className="text-red-400 font-bold">⚠️ مهم جداً:</span>{" "}
                  بعد الدخول روح فوراً لـ{" "}
                  <span className="font-bold">الإعدادات ← الموظفون</span> وأضف
                  نفسك كـ{" "}
                  <span className="font-bold text-amber-300">
                    "صاحب محل"
                  </span>{" "}
                  بباسوورد جديد. لو خرجت من غير ما تعمل ده{" "}
                  <span className="font-bold text-red-400">
                    مش هتقدر تدخل تاني!
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PIN pad */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6 shadow-2xl">
          <p className="text-center text-sm text-white/40 mb-5">
            أدخل الرقم السري للدخول
          </p>

          {/* PIN dots */}
          <div className="flex justify-center gap-4 mb-7 h-12 items-center">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={cn(
                  "h-4 w-4 rounded-full border-2 transition-all duration-150",
                  pin.length > i
                    ? "bg-blue-500 border-blue-500 scale-110 shadow-lg shadow-blue-500/50"
                    : "border-white/20"
                )}
              />
            ))}
          </div>

          {/* Number grid */}
          <div className="grid grid-cols-3 gap-2.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button
                key={d}
                className={cn(
                  "h-14 rounded-xl text-2xl font-bold border transition-all",
                  "border-white/[0.06] bg-white/[0.04] text-white",
                  "hover:bg-white/[0.08] hover:border-white/[0.12] active:scale-95",
                  busy && "opacity-50 cursor-not-allowed"
                )}
                onClick={() => press(d)}
                disabled={busy}
              >
                {d}
              </button>
            ))}
            <div />
            <button
              className={cn(
                "h-14 rounded-xl text-2xl font-bold border transition-all",
                "border-white/[0.06] bg-white/[0.04] text-white",
                "hover:bg-white/[0.08] hover:border-white/[0.12] active:scale-95",
                busy && "opacity-50 cursor-not-allowed"
              )}
              onClick={() => press("0")}
              disabled={busy}
            >
              0
            </button>
            <button
              className={cn(
                "h-14 rounded-xl border transition-all",
                "border-white/[0.06] bg-white/[0.04] text-white/50",
                "hover:bg-white/[0.08] hover:text-white",
                (busy || pin.length === 0) && "opacity-30 cursor-not-allowed"
              )}
              onClick={back}
              disabled={busy || pin.length === 0}
            >
              <Delete className="h-5 w-5 mx-auto" />
            </button>
          </div>
        </div>

        {/* Add employees hint after first login */}
        {isFirstLogin && (
          <div className="mt-4 text-center">
            <button
              onClick={() => navigate({ to: "/register" })}
              className="text-white/20 text-xs hover:text-white/40 transition-colors flex items-center gap-1 mx-auto"
            >
              <UserPlus className="h-3 w-3" />
              إنشاء حساب جديد
            </button>
          </div>
        )}

        <p className="text-center text-white/10 text-xs mt-6">
          {tenant.name} · سهل POS
        </p>
      </div>
    </div>
  );
}
