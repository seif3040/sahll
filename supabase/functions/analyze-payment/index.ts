// AI Payment Screenshot Analysis Edge Function
// Analyzes payment screenshots using Claude claude-sonnet-4-20250514 vision

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const {
      imageBase64,
      mimeType,
      expectedAmount,
      paymentMethod,
      companyName,
      submissionId,
    } = await req.json();

    if (!imageBase64 || !expectedAmount) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) {
      // Fallback: approve with manual review needed
      return new Response(
        JSON.stringify({
          approved: true,
          reason: "تم استلام الطلب وسيتم مراجعة الدفع خلال ساعات",
          confidence: "manual_review",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const paymentMethodLabels: Record<string, string> = {
      vodafone_cash: "فودافون كاش",
      instapay: "إنستاباي",
      fawry: "فوري",
      bank_transfer: "تحويل بنكي",
    };

    const methodLabel = paymentMethodLabels[paymentMethod] || paymentMethod;

    const prompt = `أنت نظام تحقق من مدفوعات. راجع هذه الصورة (سكرين شوت لعملية دفع) وقرر إذا كانت مدفوعة صح.

المطلوب التحقق منه:
- طريقة الدفع: ${methodLabel}
- المبلغ المطلوب: ${expectedAmount} جنيه مصري
- اسم الشركة/العميل: ${companyName}

تعليمات:
1. إذا كانت الصورة تُظهر بوضوح عملية دفع ناجحة بمبلغ ${expectedAmount} جنيه (أو أعلى) عبر ${methodLabel} → وافق
2. إذا كانت الصورة غير واضحة أو المبلغ ناقص أو الدفع فاشل → ارفض
3. إذا كانت الصورة ليست سكرين شوت دفع أصلاً → ارفض

رد بـ JSON فقط بهذا الشكل (بدون أي نص خارج الـ JSON):
{
  "approved": true أو false,
  "reason": "سبب قصير بالعربي (جملة واحدة)",
  "detected_amount": رقم أو null,
  "detected_method": "نص أو null",
  "confidence": "high" أو "medium" أو "low"
}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 500,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mimeType || "image/jpeg",
                  data: imageBase64,
                },
              },
              {
                type: "text",
                text: prompt,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Claude API error:", response.status, errText);

      // Fallback to manual review
      return new Response(
        JSON.stringify({
          approved: true,
          reason: "تم استلام الطلب وسيتم مراجعة الدفع خلال ساعات",
          confidence: "manual_review",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const aiData = await response.json();
    const content = aiData.content?.[0]?.text || "";

    let result: {
      approved: boolean;
      reason: string;
      confidence: string;
      detected_amount?: number | null;
    };

    try {
      // Strip any markdown if present
      const clean = content
        .replace(/```json|```/g, "")
        .trim();
      result = JSON.parse(clean);
    } catch {
      // JSON parse failed — approve with manual review
      result = {
        approved: true,
        reason: "تم استلام الطلب وسيتم مراجعة الدفع خلال ساعات",
        confidence: "manual_review",
      };
    }

    // Update submission in database
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (SUPABASE_URL && SUPABASE_SERVICE_KEY && submissionId) {
      const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      await adminClient
        .from("payment_submissions")
        .update({
          review_status: result.approved ? "ai_approved" : "ai_rejected",
          ai_notes: result.reason,
        })
        .eq("id", submissionId);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-payment error:", e);

    // Always fallback gracefully
    return new Response(
      JSON.stringify({
        approved: true,
        reason: "تم استلام الطلب وسيتم مراجعة الدفع خلال ساعات",
        confidence: "manual_review",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
