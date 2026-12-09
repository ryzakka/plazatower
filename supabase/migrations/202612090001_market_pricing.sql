begin;

create table public.research_tier_prices (
  tier text primary key check (tier in ('basic', 'intermediate', 'renowned', 'exclusive')),
  local_per_tile integer not null default 0 check (local_per_tile between 0 and 100000000),
  upgrade_local_per_level integer not null default 0 check (upgrade_local_per_level between 0 and 100000000),
  ordinary_count integer not null default 0 check (ordinary_count between 0 and 10000),
  ordinary_width3 integer check (ordinary_width3 between 5 and 10000),
  ordinary_width4 integer check (ordinary_width4 between 5 and 10000),
  legendary_count integer not null default 0 check (legendary_count between 0 and 10000),
  check (case when tier = 'basic' then local_per_tile > 0 and upgrade_local_per_level > 0
              else local_per_tile = 0 and upgrade_local_per_level = 0 end),
  check (case when tier in ('intermediate', 'renowned') then ordinary_count >= 5
              else ordinary_count = 0 and ordinary_width3 is null and ordinary_width4 is null end),
  check (case when tier in ('renowned', 'exclusive') then legendary_count >= 1 else legendary_count = 0 end)
);

create table public.research_unit_prices (
  room_id text primary key check (room_id ~ '^[a-z0-9_]+$'),
  tier text references public.research_tier_prices(tier),
  local_price integer check (local_price between 1 and 100000000),
  ordinary_count integer check (ordinary_count between 5 and 10000),
  legendary_count integer check (legendary_count between 1 and 10000)
);

create table public.premium_topup_prices (
  package_id text primary key check (package_id ~ '^tier-[1-6]$'),
  coins integer not null check (coins between 1 and 1000000000),
  price_idr integer not null check (price_idr between 1 and 1000000000),
  visible boolean not null default true
);

create table public.building_effect_prices (
  item_id text primary key check (item_id in ('discount', 'double', 'service', 'floor', 'truck', 'repair')),
  price_local integer not null check (price_local between 1 and 100000000)
);

create table public.manager_rank_prices (
  rank text primary key check (rank in ('uncertified', 'junior', 'senior', 'expert')),
  base_global integer not null check (base_global between 1 and 100000000)
);

create table public.reward_pack_prices (
  size text primary key check (size in ('small', 'medium', 'large')),
  price_global integer not null check (price_global between 1 and 100000000)
);

create table public.brand_category_terms (
  category_id text primary key check (category_id in ('computers', 'fashion', 'sports')),
  deposit_g integer not null check (deposit_g between 0 and 100000000),
  missed_build_g integer not null check (missed_build_g between 0 and deposit_g),
  support_percent integer not null check (support_percent between 0 and 100),
  bonus_percent integer not null check (bonus_percent between 0 and 100),
  bonus_local integer check (bonus_local between 0 and 100000000)
);

create table public.brand_license_terms (
  brand_id text primary key check (brand_id ~ '^license_[a-z0-9_]+$'),
  category_id text not null references public.brand_category_terms(category_id),
  deposit_g integer check (deposit_g between 0 and 100000000),
  missed_build_g integer check (missed_build_g between 0 and 100000000),
  support_percent integer check (support_percent between 0 and 100),
  bonus_percent integer check (bonus_percent between 0 and 100),
  bonus_local integer check (bonus_local between 0 and 100000000),
  check (deposit_g is null or missed_build_g is null or missed_build_g <= deposit_g)
);

comment on table public.research_tier_prices is 'Harga dasar per tingkat. basic = Biasa, intermediate = Menengah, renowned = Terkenal, exclusive = Eksklusif.';
comment on table public.research_unit_prices is 'Pengecualian per unit. NULL mengikuti harga atau tingkat default. Gunakan ID katalog tanpa awalan room:.';
comment on table public.premium_topup_prices is 'Enam paket Koin Premium. Harga dalam rupiah. visible mengatur tampilan katalog.';
comment on table public.building_effect_prices is 'Harga per item efek dalam mata uang Lokal distrik.';
comment on table public.manager_rank_prices is 'Harga dasar rekrut dalam G. Selisih harga per kandidat dipertahankan dari katalog awal.';
comment on table public.reward_pack_prices is 'Harga beli paket sobek dalam G.';
comment on table public.brand_category_terms is 'Nilai bawaan bisnis lisensi per kategori. Deposit dan potongan dalam G. Bonus dan bantuan dalam Lokal.';
comment on table public.brand_license_terms is 'Nilai khusus per jenama. Kolom NULL mengikuti kategori. Bonus nominal mengungguli bonus persentase.';
comment on column public.brand_category_terms.bonus_local is 'Bonus Lokal nominal saat target tercapai. NULL memakai persentase biaya material.';
comment on column public.brand_license_terms.bonus_percent is 'Jika diisi tanpa bonus_local, persentase ini menggantikan skema bonus kategori.';

insert into public.research_tier_prices
  (tier, local_per_tile, upgrade_local_per_level, ordinary_count, ordinary_width3, ordinary_width4, legendary_count)
values ('basic', 1500, 3000, 0, null, null, 0), ('intermediate', 0, 0, 5, 8, null, 0),
       ('renowned', 0, 0, 5, null, 10, 1), ('exclusive', 0, 0, 0, null, null, 1);

insert into public.research_unit_prices (room_id)
select 'restoran_spesialis_' || country || '_' || size
from unnest(array['indonesia', 'jepang', 'prancis', 'thailand', 'tiongkok']) as countries(country)
cross join unnest(array['kecil', 'besar']) as sizes(size);

insert into public.premium_topup_prices (package_id, coins, price_idr)
values ('tier-1', 1000, 3000), ('tier-2', 2000, 5000), ('tier-3', 5000, 8000),
       ('tier-4', 10000, 12500), ('tier-5', 50000, 50000), ('tier-6', 500000, 250000);

insert into public.building_effect_prices (item_id, price_local)
values ('discount', 60), ('double', 120), ('service', 100), ('floor', 70), ('truck', 80), ('repair', 140);

insert into public.manager_rank_prices (rank, base_global)
values ('uncertified', 10), ('junior', 12), ('senior', 14), ('expert', 18);

insert into public.reward_pack_prices (size, price_global)
values ('small', 5), ('medium', 12), ('large', 35);

insert into public.brand_category_terms (category_id, deposit_g, missed_build_g, support_percent, bonus_percent)
select category_id, 2, 1, 25, 15
from unnest(array['computers', 'fashion', 'sports']) as categories(category_id);

insert into public.brand_license_terms (brand_id, category_id)
values ('license_asus_rog', 'computers'), ('license_acer', 'computers'), ('license_lenovo', 'computers'),
       ('license_msi', 'computers'), ('license_hp', 'computers'), ('license_dell', 'computers'),
       ('license_chanel', 'fashion'), ('license_gucci', 'fashion'), ('license_hm', 'fashion'),
       ('license_louis_vuitton', 'fashion'), ('license_uniqlo', 'fashion'), ('license_zara', 'fashion'),
       ('license_adidas', 'sports'), ('license_asics', 'sports'), ('license_new_balance', 'sports'),
       ('license_nike', 'sports'), ('license_puma', 'sports'), ('license_under_armour', 'sports');

alter table public.research_tier_prices enable row level security;
alter table public.research_unit_prices enable row level security;
alter table public.premium_topup_prices enable row level security;
alter table public.building_effect_prices enable row level security;
alter table public.manager_rank_prices enable row level security;
alter table public.reward_pack_prices enable row level security;
alter table public.brand_category_terms enable row level security;
alter table public.brand_license_terms enable row level security;

revoke all on public.research_tier_prices, public.research_unit_prices, public.premium_topup_prices,
  public.building_effect_prices, public.manager_rank_prices, public.reward_pack_prices,
  public.brand_category_terms, public.brand_license_terms from public, anon, authenticated, service_role;
grant select on public.research_tier_prices, public.research_unit_prices, public.premium_topup_prices,
  public.building_effect_prices, public.manager_rank_prices, public.reward_pack_prices,
  public.brand_category_terms, public.brand_license_terms to service_role;

-- The Top Up preview can show the public catalog without a player session.
grant select on public.premium_topup_prices to anon, authenticated;
create policy plaza_visible_premium_packages on public.premium_topup_prices
  for select to anon, authenticated using (visible);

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
      'premium', (select jsonb_object_agg(package_id, jsonb_build_object('coins', coins, 'rupiah', price_idr, 'visible', visible)) from public.premium_topup_prices),
      'effects', (select jsonb_object_agg(item_id, price_local) from public.building_effect_prices),
      'managers', (select jsonb_object_agg(rank, base_global) from public.manager_rank_prices),
      'packs', (select jsonb_object_agg(size, price_global) from public.reward_pack_prices),
      'brandCategories', (select jsonb_object_agg(category_id, to_jsonb(t) - 'category_id') from public.brand_category_terms t),
      'brands', (select jsonb_object_agg(brand_id, jsonb_strip_nulls(to_jsonb(t) - 'brand_id' - 'category_id')) from public.brand_license_terms t)
    )
  );
$$;

revoke all on function public.plaza_read_world_settings_v1() from public, anon, authenticated;
grant execute on function public.plaza_read_world_settings_v1() to service_role;

commit;
