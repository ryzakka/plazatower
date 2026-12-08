import {INVENTORY_ICON_GROUPS} from './inventory-icon-catalog';

type IconId=typeof INVENTORY_ICON_GROUPS[keyof typeof INVENTORY_ICON_GROUPS][number];

export const INVENTORY_ICON_PATHS=new Map<string,string>();
for(const [group,ids] of Object.entries(INVENTORY_ICON_GROUPS)){
 for(const id of ids)INVENTORY_ICON_PATHS.set(id,`inventory-items/${group}/${id}.webp`);
}

const aliases=new Map<string,IconId>(Object.entries({
 // Existing stock IDs are kept for saved inventories and deliveries.
 biji_kopi:'kopi_biji',
 teh:'teh_daun',
 minyak_goreng:'minyak_masak',
 protein:'daging',
 gula:'gula_kubus',
 obat:'obat_kemasan',
 perlengkapan_medis:'kotak_persediaan_medis',
 minuman_kemasan:'minuman_botol',
 camilan:'keripik',
 kabel:'kabel_usb',
 komponen_elektronik:'motherboard',
 komponen_ponsel:'camera_module',
 aksesori_ponsel:'power_bank',
 pakaian:'gantungan_baju',
 aksesori_busana:'tas_mewah',
 // Different names in the supplied packs resolve to the same artwork.
 apel_merah:'apel',
 pisang_kuning:'pisang',
 battery:'baterai',
 usb_cable:'kabel_usb',
 boba:'bubble_tea',
 beras_mentah:'beras',
 kapsul_blister:'blister_kapsul',
 pembersih_jendela:'pembersih_kaca',
 // Earlier saves store these broad stock categories instead of individual items.
 legacy_food:'keranjang_barang',
 legacy_daily:'karung_komoditas',
 legacy_health:'kotak_persediaan_medis',
 legacy_shopping:'paket_kiriman',
 legacy_luxury:'kotak_hadiah',
} satisfies Record<string,IconId>));

const shopStock=new Map<string,IconId>(Object.entries({
 alat_musik:'gramofon',
 alat_tulis:'alat_tulis',
 buku:'buku',
 buku_dan_alat_tulis:'buku_dan_alat_tulis',
 bunga:'buket_bunga',
 department_store:'keranjang_barang',
 furnitur:'furnitur',
 hadiah:'kotak_hadiah',
 hewan_peliharaan:'pakan_hewan',
 hobi:'perlengkapan_hobi',
 hobi_dan_koleksi:'globe_dekoratif',
 kerajinan:'perlengkapan_kerajinan',
 keramik:'vas_antik',
 koleksi:'jam_pasir',
 komik:'komik',
 koran:'koran',
 mainan:'mainan',
 mainan_dan_hobi:'perlengkapan_hobi',
 mesin_capit_boneka:'boneka_capit',
 musik:'gramofon',
 perhiasan:'cincin_rubi',
 tanaman:'lidah_buaya',
 teh:'teh_daun',
} satisfies Record<string,IconId>));

const fallback=INVENTORY_ICON_PATHS.get('kardus_kecil')!;

export function inventoryItemIcon(sku:string){
 const outlet=sku.match(/^toko[1-4]_(?:(?:toko|kios)_)?(.+)$/);
 const item=aliases.get(sku)??(outlet?shopStock.get(outlet[1]):sku);
 return INVENTORY_ICON_PATHS.get(item??'')??fallback;
}
