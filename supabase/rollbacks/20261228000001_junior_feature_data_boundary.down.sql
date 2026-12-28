-- Rolls back 20261228000001_junior_feature_data_boundary.sql. No data is touched; only the extra policies and the helper go.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'wellness_readiness', 'wellness_checklist_ticks', 'wellness_routines', 'wellness_recovery',
    'wellness_share_consent', 'wellbeing_checkins', 'ai_conversations'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ': adults only', t);
    END IF;
  END LOOP;
END $$;
DROP FUNCTION IF EXISTS public.is_adult_for_features(uuid);
