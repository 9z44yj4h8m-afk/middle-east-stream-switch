CREATE TABLE public.private_call_rooms (id uuid PRIMARY KEY, invite_hash text NOT NULL, host_hash text NOT NULL, guest_hash text, creator_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now() + interval '2 hours', ended boolean NOT NULL DEFAULT false, signals jsonb NOT NULL DEFAULT '[]'::jsonb, sequence integer NOT NULL DEFAULT 0);
CREATE INDEX private_call_creator_idx ON public.private_call_rooms(creator_hash,created_at);
CREATE INDEX private_call_expiry_idx ON public.private_call_rooms(expires_at);
GRANT ALL ON public.private_call_rooms TO service_role;
ALTER TABLE public.private_call_rooms ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.private_call_exchange(p_id uuid,p_invite text,p_token text,p_creator text,p_action text,p_payload jsonb DEFAULT NULL,p_after integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.private_call_rooms; role_name text; result_signals jsonb;
BEGIN
IF p_action='create' THEN
 DELETE FROM public.private_call_rooms WHERE expires_at < now();
 PERFORM pg_advisory_xact_lock(hashtextextended(p_creator,0));
 IF (SELECT count(*) FROM public.private_call_rooms WHERE creator_hash=p_creator AND created_at>now()-interval '1 hour')>=6 THEN RAISE EXCEPTION 'CREATE_LIMIT'; END IF;
 INSERT INTO public.private_call_rooms(id,invite_hash,host_hash,creator_hash) VALUES(p_id,p_invite,p_token,p_creator) RETURNING * INTO r;
 role_name := 'host';
ELSE
 SELECT * INTO r FROM public.private_call_rooms WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR r.expires_at<now() THEN RAISE EXCEPTION 'ROOM_EXPIRED'; END IF;
 IF p_action='join' THEN
  IF r.ended THEN RAISE EXCEPTION 'ROOM_ENDED'; END IF;
  IF r.invite_hash<>p_invite THEN RAISE EXCEPTION 'INVALID_INVITE'; END IF;
  IF r.guest_hash IS NOT NULL AND r.guest_hash<>p_token THEN RAISE EXCEPTION 'ROOM_FULL'; END IF;
  UPDATE public.private_call_rooms SET guest_hash=p_token WHERE id=p_id RETURNING * INTO r;
  role_name := 'guest';
 ELSE
  IF r.host_hash=p_token THEN role_name:='host'; ELSIF r.guest_hash=p_token THEN role_name:='guest'; ELSE RAISE EXCEPTION 'INVALID_PARTICIPANT'; END IF;
  IF p_action='end' THEN
   UPDATE public.private_call_rooms SET ended=true, signals='[]'::jsonb WHERE id=p_id RETURNING * INTO r;
  ELSIF p_action='signal' THEN
   IF r.ended THEN RAISE EXCEPTION 'ROOM_ENDED'; END IF;
   IF r.sequence>=256 THEN RAISE EXCEPTION 'SIGNAL_LIMIT'; END IF;
   IF p_payload IS NULL OR octet_length(p_payload::text)>20000 OR p_payload->>'type' NOT IN ('offer','answer','ice') THEN RAISE EXCEPTION 'INVALID_SIGNAL'; END IF;
   UPDATE public.private_call_rooms SET sequence=sequence+1,signals=signals || jsonb_build_array(jsonb_build_object('seq',sequence+1,'sender',role_name,'payload',p_payload)) WHERE id=p_id RETURNING * INTO r;
  ELSIF p_action<>'poll' THEN RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 END IF;
END IF;
SELECT coalesce(jsonb_agg(s ORDER BY (s->>'seq')::integer),'[]'::jsonb) INTO result_signals FROM jsonb_array_elements(r.signals) s WHERE (s->>'seq')::integer>p_after AND s->>'sender'<>role_name;
RETURN jsonb_build_object('role',role_name,'joined',r.guest_hash IS NOT NULL,'ended',r.ended,'signals',result_signals,'sequence',r.sequence);
END $$;
REVOKE ALL ON FUNCTION public.private_call_exchange(uuid,text,text,text,text,jsonb,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.private_call_exchange(uuid,text,text,text,text,jsonb,integer) TO service_role;