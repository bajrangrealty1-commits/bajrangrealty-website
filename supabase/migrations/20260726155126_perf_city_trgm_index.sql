-- ============================================================
-- Bajrang Realty — Performance hardening
--
-- getAllProperties's `city ILIKE '%value%'` filter (models/Property.js)
-- can't use a plain btree index because of the leading wildcard. This
-- adds a trigram GIN index so that lookup scales as the table grows.
-- ============================================================

create extension if not exists pg_trgm;

create index if not exists idx_properties_city_trgm
  on properties using gin (city gin_trgm_ops);
