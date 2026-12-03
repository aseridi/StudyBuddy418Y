ALTER TABLE public.work_submissions
    ADD COLUMN requirements_met TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN requirements_missing TEXT[] NOT NULL DEFAULT '{}';