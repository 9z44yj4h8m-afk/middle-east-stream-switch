CREATE TABLE public.studio_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'محادثة جديدة',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX studio_chats_owner_idx ON public.studio_chats (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.studio_chats TO authenticated;
GRANT ALL ON public.studio_chats TO service_role;
ALTER TABLE public.studio_chats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members own studio chats" ON public.studio_chats FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.ai_member_active()))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.ai_member_active()));

CREATE TABLE public.studio_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.studio_chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  number integer NOT NULL,
  title text NOT NULL DEFAULT '',
  files jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chat_id, number)
);
CREATE INDEX studio_versions_owner_idx ON public.studio_versions (user_id);
GRANT SELECT, INSERT, DELETE ON public.studio_versions TO authenticated;
GRANT ALL ON public.studio_versions TO service_role;
ALTER TABLE public.studio_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members own studio versions" ON public.studio_versions FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.ai_member_active()))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.ai_member_active())
    AND chat_id IN (SELECT id FROM public.studio_chats WHERE user_id = (select auth.uid())));

CREATE TABLE public.studio_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.studio_chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL DEFAULT '',
  file_ids uuid[] NOT NULL DEFAULT '{}',
  version_id uuid REFERENCES public.studio_versions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX studio_messages_chat_idx ON public.studio_messages (chat_id, created_at);
CREATE INDEX studio_messages_owner_idx ON public.studio_messages (user_id);
CREATE INDEX studio_messages_version_idx ON public.studio_messages (version_id);
GRANT SELECT, INSERT, DELETE ON public.studio_messages TO authenticated;
GRANT ALL ON public.studio_messages TO service_role;
ALTER TABLE public.studio_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members own studio messages" ON public.studio_messages FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.ai_member_active()))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.ai_member_active())
    AND chat_id IN (SELECT id FROM public.studio_chats WHERE user_id = (select auth.uid())));

CREATE TABLE public.studio_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  chat_id uuid REFERENCES public.studio_chats(id) ON DELETE SET NULL,
  name text NOT NULL,
  path text NOT NULL UNIQUE,
  size bigint NOT NULL DEFAULT 0,
  mime text NOT NULL DEFAULT 'application/octet-stream',
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','processing','ready','failed')),
  summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX studio_files_owner_idx ON public.studio_files (user_id, created_at DESC);
CREATE INDEX studio_files_chat_idx ON public.studio_files (chat_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.studio_files TO authenticated;
GRANT ALL ON public.studio_files TO service_role;
ALTER TABLE public.studio_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members own studio files" ON public.studio_files FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.ai_member_active()))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.ai_member_active())
    AND split_part(path, '/', 1) = (select auth.uid())::text);

CREATE POLICY "Studio files storage read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'studio-files' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.ai_member_active()));
CREATE POLICY "Studio files storage insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'studio-files' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.ai_member_active()));
CREATE POLICY "Studio files storage update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'studio-files' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.ai_member_active()))
  WITH CHECK (bucket_id = 'studio-files' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.ai_member_active()));
CREATE POLICY "Studio files storage delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'studio-files' AND (storage.foldername(name))[1] = (select auth.uid())::text AND (select public.ai_member_active()));