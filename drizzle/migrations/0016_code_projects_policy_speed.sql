ALTER POLICY "Owners read their code projects" ON public.code_projects USING ((select auth.uid()) = user_id);
ALTER POLICY "Owners create their code projects" ON public.code_projects WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Owners update their code projects" ON public.code_projects USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Owners delete their code projects" ON public.code_projects USING ((select auth.uid()) = user_id);