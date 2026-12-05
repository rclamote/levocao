-- Apply before deploying the client change. No records are rewritten.
BEGIN;

CREATE UNIQUE INDEX places_unique_name_city_type_address_active
  ON public.places (
    lower(btrim(name)), lower(btrim(city)), type,
    coalesce(nullif(lower(btrim(regexp_replace(coalesce(address, ''), '[[:space:],.;]+', ' ', 'g'))), ''), lower(btrim(city)))
  ) WHERE is_active = true;

CREATE UNIQUE INDEX suggestions_unique_name_city_type_address_pending
  ON public.suggestions (
    lower(btrim(name)), lower(btrim(city)), type,
    coalesce(nullif(lower(btrim(regexp_replace(coalesce(address, ''), '[[:space:],.;]+', ' ', 'g'))), ''), lower(btrim(city)))
  ) WHERE status = 'pending';

CREATE UNIQUE INDEX places_unique_google_place_id_active
  ON public.places (btrim(google_place_id))
  WHERE is_active = true AND nullif(btrim(google_place_id), '') IS NOT NULL;

CREATE UNIQUE INDEX suggestions_unique_google_place_id_pending
  ON public.suggestions (btrim(google_place_id))
  WHERE status = 'pending' AND nullif(btrim(google_place_id), '') IS NOT NULL;

DROP INDEX public.places_unique_name_city_type_active;
DROP INDEX public.suggestions_unique_name_city_type_pending;

COMMIT;
