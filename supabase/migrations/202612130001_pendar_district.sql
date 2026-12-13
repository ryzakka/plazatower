-- The new plaza-world function seeds Pendar's settings on first use.
alter table public.district_settings
  drop constraint district_settings_district_id_check,
  add constraint district_settings_district_id_check check (district_id between 0 and 5);
