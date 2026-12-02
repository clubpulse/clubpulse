-- award_badge, calculate_pulse_score and recalculate_form: authenticated cannot execute them.
-- The service role can. Runs after the migrations, including 20261201000001_definer_execute_service_role.sql.
RESET ROLE;
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.award_badge(uuid,text,uuid,text)',
    'public.calculate_pulse_score(uuid)',
    'public.recalculate_form(uuid,uuid)'
  ]
  LOOP
    IF has_function_privilege('public', fn, 'EXECUTE') THEN RAISE EXCEPTION 'PUBLIC can execute %', fn; END IF;
    IF has_function_privilege('anon', fn, 'EXECUTE') THEN RAISE EXCEPTION 'anon can execute %', fn; END IF;
    IF has_function_privilege('authenticated', fn, 'EXECUTE') THEN RAISE EXCEPTION 'authenticated can execute %', fn; END IF;
    IF NOT has_function_privilege('service_role', fn, 'EXECUTE') THEN RAISE EXCEPTION 'service role cannot execute %', fn; END IF;
  END LOOP;
END $$;

SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    PERFORM public.award_badge('11111111-1111-1111-1111-111111111111'::uuid, 'century-scores', '11111111-1111-1111-1111-111111111111'::uuid, 'no');
    RAISE EXCEPTION 'authenticated executed award_badge';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.calculate_pulse_score('11111111-1111-1111-1111-111111111111'::uuid);
    RAISE EXCEPTION 'authenticated executed calculate_pulse_score';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.recalculate_form('11111111-1111-1111-1111-111111111111'::uuid, '11111111-1111-1111-1111-111111111111'::uuid);
    RAISE EXCEPTION 'authenticated executed recalculate_form';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
