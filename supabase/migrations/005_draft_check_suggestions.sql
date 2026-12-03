ALTER TABLE public.work_submissions
    ADD COLUMN validation_suggestions TEXT[] NOT NULL DEFAULT'{}';