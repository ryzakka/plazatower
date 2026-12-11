import type {BuildingEffectId} from './building-effect-shop';

export const LICENSE_STAGE_ICONS={
 signed:'activity-icons/lisensi-ditandatangani.png',
 building:'activity-icons/lisensi-pembangunan.png',
 preparing:'activity-icons/lisensi-kesiapan.png',
 operating:'activity-icons/lisensi-beroperasi.png',
} as const;

export const BUILDING_EFFECT_ICONS={
 discount:'activity-icons/voucher-diskon.png',
 double:'activity-icons/multiplier-ganda.png',
 service:'activity-icons/layanan-kilat.png',
 floor:'activity-icons/jelajah-lantai.png',
 truck:'activity-icons/pasokan-ekstra.png',
 repair:'activity-icons/perawatan-cepat.png',
 expo:'activity-icons/pameran.png',
 concert:'activity-icons/konser-mini.png',
 sale:'activity-icons/obral-mal.png',
 fever:'paket_ui_apartemen_jilid2_HUD/ikon/pengunjung_toko.png',
} as const satisfies Record<BuildingEffectId,string>;

export const RESEARCH_ACTIVITY_ICON='activity-icons/riset-berjalan.png';
export const SHIPMENT_ICON='activity-icons/kiriman-biasa.png';
