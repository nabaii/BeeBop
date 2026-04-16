-- Adds a distinct "beds" count to housing_properties.
-- Bedrooms counts rooms; beds counts sleeping surfaces (Airbnb-style),
-- which matters for short-let capacity.

alter table housing_properties
  add column if not exists beds int check (beds is null or beds >= 0);
