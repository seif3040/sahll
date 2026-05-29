-- =====================================================
-- Add ai_notes to payment_submissions if not exists
-- Add tenant slug support for POS login
-- =====================================================

-- Add ai_notes column to payment_submissions
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='payment_submissions' AND column_name='ai_notes'
  ) THEN
    ALTER TABLE public.payment_submissions ADD COLUMN ai_notes text;
  END IF;
END $$;

-- Ensure platform_settings has all needed columns
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='platform_settings' AND column_name='fawry_code'
  ) THEN
    ALTER TABLE public.platform_settings 
      ADD COLUMN fawry_code text DEFAULT '9999-8888',
      ADD COLUMN bank_account_name text DEFAULT 'سهل للتكنولوجيا',
      ADD COLUMN bank_account_number text DEFAULT '1234567890',
      ADD COLUMN bank_name text DEFAULT 'البنك الأهلي';
  END IF;
END $$;

-- Create onboarding_sessions table to track registration flow
CREATE TABLE IF NOT EXISTS public.onboarding_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id uuid REFERENCES public.payment_submissions(id) ON DELETE SET NULL,
  step text NOT NULL DEFAULT 'plan',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.onboarding_sessions TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.onboarding_sessions TO authenticated, anon;
ALTER TABLE public.onboarding_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone insert onboarding" ON public.onboarding_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "anyone read own onboarding" ON public.onboarding_sessions FOR SELECT TO anon, authenticated USING (true);

-- Function: get_tenant_by_slug — safe public lookup
CREATE OR REPLACE FUNCTION public.get_tenant_by_slug(p_slug text)
RETURNS TABLE(
  id uuid,
  name text,
  plan public.plan_tier,
  status public.tenant_status
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT t.id, t.name, t.plan, t.status
  FROM public.tenants t
  WHERE t.slug = p_slug
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_tenant_by_slug TO anon, authenticated;

-- Function: find_employee_by_pin_and_tenant — for tenant-scoped login
CREATE OR REPLACE FUNCTION public.find_employee_by_pin_and_tenant(
  p_pin text,
  p_tenant_id uuid
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  name text,
  role text,
  must_reset_pin boolean
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id, e.user_id, e.name, e.role, e.must_reset_pin
  FROM public.employees e
  WHERE e.pin = p_pin
    AND e.tenant_id = p_tenant_id
    AND e.active = true
    AND e.user_id IS NOT NULL
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.find_employee_by_pin_and_tenant TO anon, authenticated;
