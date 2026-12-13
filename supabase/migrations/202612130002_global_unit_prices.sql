begin;

alter table public.research_unit_prices
  add column global_price integer check (global_price between 1 and 100000000);

insert into public.research_unit_prices (room_id, global_price)
values ('toko2_arena_arkade', 2), ('toko2_toko_ponsel', 2), ('toko2_barbershop', 2),
       ('relax2_kolam_hangat', 1), ('relax3_konter_penitipan', 1), ('home3_privat', 1)
on conflict (room_id) do update set global_price = excluded.global_price;

create table public.construction_unit_prices (
  room_id text primary key check (room_id ~ '^[a-z0-9_]+$'),
  global_price integer not null check (global_price between 1 and 100000000)
);

insert into public.construction_unit_prices (room_id, global_price)
values ('toko1_kios_aksesori', 1), ('toko1_kios_kosmetik', 1),
       ('home2_tradisional', 2), ('home2_gothic', 2);

alter table public.construction_unit_prices enable row level security;
revoke all on public.construction_unit_prices from public, anon, authenticated, service_role;
grant select on public.construction_unit_prices to service_role;

create or replace function public.plaza_read_world_settings_v1()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'world', (select jsonb_build_object('revision', revision, 'state', state) from public.plaza_world_v1 where id = 1),
    'game', (select to_jsonb(g) from public.game_settings g where id = 1),
    'economy', (select to_jsonb(e) from public.economy_settings e where id = 1),
    'districts', coalesce((select jsonb_agg(d order by d.district_id) from public.district_settings d), '[]'::jsonb),
    'pricing', jsonb_build_object(
      'research', (select jsonb_object_agg(tier, to_jsonb(t) - 'tier') from public.research_tier_prices t),
      'researchUnits', (select jsonb_object_agg(room_id, to_jsonb(t) - 'room_id') from public.research_unit_prices t),
      'constructionUnits', (select coalesce(jsonb_object_agg(room_id, global_price), '{}'::jsonb) from public.construction_unit_prices),
      'landPermitFees', jsonb_build_object('17', 5, '18', 8, '19', 12, '20', 16),
      'premium', (select jsonb_object_agg(package_id, jsonb_build_object('coins', coins, 'rupiah', price_idr, 'visible', visible)) from public.premium_topup_prices),
      'effects', (select jsonb_object_agg(item_id, price_local) from public.building_effect_prices),
      'managers', (select jsonb_object_agg(rank, base_global) from public.manager_rank_prices),
      'packs', (select jsonb_object_agg(size, price_global) from public.reward_pack_prices),
      'brandCategories', (select jsonb_object_agg(category_id, to_jsonb(t) - 'category_id') from public.brand_category_terms t),
      'brands', (select jsonb_object_agg(brand_id, jsonb_strip_nulls(to_jsonb(t) - 'brand_id' - 'category_id')) from public.brand_license_terms t)
    )
  );
$$;

commit;
