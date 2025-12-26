-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Sites table
CREATE TABLE public.sites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  center_lat NUMERIC NOT NULL,
  center_lng NUMERIC NOT NULL,
  zoom INT NOT NULL DEFAULT 12,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Plans table
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  plan_json JSONB DEFAULT '{}'::jsonb,
  version INT DEFAULT 1 NOT NULL,
  updated_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Share links table
CREATE TABLE public.share_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_sites_created_by ON public.sites(created_by);
CREATE INDEX idx_plans_site_id ON public.plans(site_id);
CREATE INDEX idx_plans_updated_by ON public.plans(updated_by);
CREATE INDEX idx_share_links_plan_id ON public.share_links(plan_id);
CREATE INDEX idx_share_links_token ON public.share_links(token);

-- Enable RLS
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sites
CREATE POLICY "Users can view their own sites"
  ON public.sites
  FOR SELECT
  USING (created_by = auth.uid());

CREATE POLICY "Users can create sites"
  ON public.sites
  FOR INSERT
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own sites"
  ON public.sites
  FOR UPDATE
  USING (created_by = auth.uid());

CREATE POLICY "Users can delete their own sites"
  ON public.sites
  FOR DELETE
  USING (created_by = auth.uid());

-- RLS Policies for plans
CREATE POLICY "Users can view plans from their sites"
  ON public.plans
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sites 
      WHERE sites.id = plans.site_id 
      AND sites.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can create plans in their sites"
  ON public.plans
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.sites 
      WHERE sites.id = site_id 
      AND sites.created_by = auth.uid()
    )
    AND updated_by = auth.uid()
  );

CREATE POLICY "Users can update plans in their sites"
  ON public.plans
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.sites 
      WHERE sites.id = plans.site_id 
      AND sites.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can delete plans in their sites"
  ON public.plans
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.sites 
      WHERE sites.id = plans.site_id 
      AND sites.created_by = auth.uid()
    )
  );

-- RLS Policies for share links (more permissive for public sharing)
CREATE POLICY "Anyone can view active share links"
  ON public.share_links
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Users can create share links for their plans"
  ON public.share_links
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.plans
      JOIN public.sites ON sites.id = plans.site_id
      WHERE plans.id = share_links.plan_id
      AND sites.created_by = auth.uid()
    )
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can manage their share links"
  ON public.share_links
  FOR UPDATE
  USING (created_by = auth.uid());

CREATE POLICY "Users can delete their share links"
  ON public.share_links
  FOR DELETE
  USING (created_by = auth.uid());
