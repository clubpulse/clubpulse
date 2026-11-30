-- Security hardening, part E (abuse protection): a small shared counter for rate limits.
--
-- What this does (idempotent): adds the table rate_limit_hits and the function rate_limit_hit(key, limit,
-- window_seconds), a fixed-window counter used by src/lib/rate-limit. The table is deny-all (RLS on, no
-- grants) and the function can only be run with the service-role key. Old windows are removed by
-- rate_limit_prune(), called opportunistically by the function (about 1 call in 50).
--
-- Roll back:
--   DROP FUNCTION IF EXISTS public.rate_limit_hit(text, integer, integer);
--   DROP FUNCTION IF EXISTS public.rate_limit_prune();
--   DROP TABLE IF EXISTS public.rate_limit_hits;
-- Apply to production only after a fresh backup, by a human.

CREATE TABLE IF NOT EXISTS public.rate_limit_hits (
  key          text        NOT NULL,
  window_start timestamptz NOT NULL,
  hits         integer     NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);
ALTER TABLE public.rate_limit_hits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limit_hits FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE public.rate_limit_hits IS 'Server-only. Fixed-window counters for rate limiting. Deny-all for browser roles.';

CREATE OR REPLACE FUNCTION public.rate_limit_prune() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  DELETE FROM public.rate_limit_hits WHERE window_start < now() - interval '2 days';
$$;

CREATE OR REPLACE FUNCTION public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
RETURNS TABLE (allowed boolean, retry_after integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_start timestamptz;
  v_hits  integer;
BEGIN
  IF p_key IS NULL OR length(p_key) > 200 OR p_limit < 1 OR p_window_seconds < 1 THEN
    RAISE EXCEPTION 'invalid rate limit arguments';
  END IF;
  v_start := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);

  INSERT INTO public.rate_limit_hits AS r (key, window_start, hits)
  VALUES (p_key, v_start, 1)
  ON CONFLICT (key, window_start) DO UPDATE SET hits = r.hits + 1
  RETURNING r.hits INTO v_hits;

  IF random() < 0.02 THEN PERFORM public.rate_limit_prune(); END IF;

  allowed := v_hits <= p_limit;
  retry_after := CASE WHEN allowed THEN 0
                 ELSE GREATEST(1, ceil(extract(epoch FROM (v_start + make_interval(secs => p_window_seconds) - now())))::integer) END;
  RETURN NEXT;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rate_limit_hit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rate_limit_prune() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_hit(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.rate_limit_prune() TO service_role;
