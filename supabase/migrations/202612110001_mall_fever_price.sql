begin;

alter table public.building_effect_prices
  drop constraint if exists building_effect_prices_item_id_check,
  add constraint building_effect_prices_item_id_check
    check (item_id in ('discount', 'double', 'service', 'floor', 'truck', 'repair', 'fever'));

insert into public.building_effect_prices (item_id, price_local)
values ('fever', 100)
on conflict (item_id) do nothing;

commit;
