alter table public.brand_category_terms
  add column warn_virtual_days integer not null default 3 check (warn_virtual_days between 1 and 30),
  add column build_virtual_days integer not null default 12 check (build_virtual_days between 2 and 60),
  add column ready_virtual_days integer not null default 3 check (ready_virtual_days between 1 and 30),
  add constraint brand_category_timing check (warn_virtual_days < build_virtual_days);

alter table public.brand_license_terms
  add column warn_virtual_days integer check (warn_virtual_days between 1 and 30),
  add column build_virtual_days integer check (build_virtual_days between 2 and 60),
  add column ready_virtual_days integer check (ready_virtual_days between 1 and 30),
  add constraint brand_license_timing check (warn_virtual_days < build_virtual_days);
