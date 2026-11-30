-- rate_limit_hit: counts in a fixed window, says how long to wait, and is service-role only.
RESET ROLE;
DO $$
DECLARE r record; i integer;
BEGIN
  FOR i IN 1..3 LOOP
    SELECT * INTO r FROM public.rate_limit_hit('test:ip:a', 3, 3600);
    IF NOT r.allowed THEN RAISE EXCEPTION 'hit % should be allowed', i; END IF;
  END LOOP;
  SELECT * INTO r FROM public.rate_limit_hit('test:ip:a', 3, 3600);
  IF r.allowed OR r.retry_after < 1 OR r.retry_after > 3600 THEN RAISE EXCEPTION 'the 4th hit should be refused with a wait, got % %', r.allowed, r.retry_after; END IF;
  SELECT * INTO r FROM public.rate_limit_hit('test:ip:b', 3, 3600);
  IF NOT r.allowed THEN RAISE EXCEPTION 'another key must have its own count'; END IF;
  BEGIN
    PERFORM * FROM public.rate_limit_hit('x', 0, 60);
    RAISE EXCEPTION 'a limit of 0 should be refused';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'invalid rate limit arguments' THEN RAISE; END IF;
  END;
  IF has_function_privilege('anon', 'public.rate_limit_hit(text,integer,integer)', 'EXECUTE') THEN RAISE EXCEPTION 'anon can run rate_limit_hit'; END IF;
  IF has_function_privilege('authenticated', 'public.rate_limit_hit(text,integer,integer)', 'EXECUTE') THEN RAISE EXCEPTION 'authenticated can run rate_limit_hit'; END IF;
  IF NOT has_function_privilege('service_role', 'public.rate_limit_hit(text,integer,integer)', 'EXECUTE') THEN RAISE EXCEPTION 'service role cannot run rate_limit_hit'; END IF;
  IF has_table_privilege('authenticated', 'public.rate_limit_hits', 'SELECT') OR has_table_privilege('anon', 'public.rate_limit_hits', 'SELECT') THEN RAISE EXCEPTION 'rate_limit_hits is readable'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.rate_limit_hits'::regclass) THEN RAISE EXCEPTION 'rate_limit_hits has RLS off'; END IF;
END $$;
