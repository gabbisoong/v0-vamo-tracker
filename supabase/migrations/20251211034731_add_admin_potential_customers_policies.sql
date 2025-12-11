-- Add RLS policies for admins (is_hermes = true) to manage potential_customers
-- This fixes the "row-level security policy" error when adding new potential customers

-- Admin INSERT policy: Admins can add new potential customers
CREATE POLICY "Admins can insert potential customers" ON public.potential_customers
  FOR INSERT WITH CHECK (public.is_admin());

-- Admin UPDATE policy: Admins can update any potential customer
CREATE POLICY "Admins can update potential customers" ON public.potential_customers
  FOR UPDATE USING (public.is_admin());

-- Admin DELETE policy: Admins can delete any potential customer
CREATE POLICY "Admins can delete potential customers" ON public.potential_customers
  FOR DELETE USING (public.is_admin());
