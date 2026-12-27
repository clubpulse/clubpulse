-- Rewards V1: UK Gift Card prices at the canonical 500 Scores = £1 rate (27 December 2026).
--
-- DO NOT APPLY TO PRODUCTION until a backup is taken. Idempotent: safe to run twice.
-- Does not edit 20261227000002_rewards_v1_earning_redeeming.sql, which is already applied.
-- Updates the three active Tremendous rows only. Nothing is deleted.
--
--   £5  UK Gift Card:  2,500 Scores (was 500)
--   £10 UK Gift Card:  5,000 Scores (was 950)
--   £25 UK Gift Card: 12,500 Scores (was 2,200)
--
-- Rollback:
--   UPDATE rewards_catalogue SET creds_cost = 500  WHERE slug = 'gift-5'  AND channel = 'tremendous';
--   UPDATE rewards_catalogue SET creds_cost = 950  WHERE slug = 'gift-10' AND channel = 'tremendous';
--   UPDATE rewards_catalogue SET creds_cost = 2200 WHERE slug = 'gift-25' AND channel = 'tremendous';

UPDATE rewards_catalogue
   SET creds_cost = 2500
 WHERE slug = 'gift-5'
   AND channel = 'tremendous'
   AND is_active = TRUE
   AND creds_cost IS DISTINCT FROM 2500;

UPDATE rewards_catalogue
   SET creds_cost = 5000
 WHERE slug = 'gift-10'
   AND channel = 'tremendous'
   AND is_active = TRUE
   AND creds_cost IS DISTINCT FROM 5000;

UPDATE rewards_catalogue
   SET creds_cost = 12500
 WHERE slug = 'gift-25'
   AND channel = 'tremendous'
   AND is_active = TRUE
   AND creds_cost IS DISTINCT FROM 12500;
