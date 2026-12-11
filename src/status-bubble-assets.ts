export const BUBBLE_ICONS=[
 'stok-habis','antrean-penuh','unit-rusak','akses-terputus','listrik-kurang','air-kurang','tutup-sesuai-jadwal',
 'atm','tempat-duduk','toilet','belanja','kerja','mengantre','ruang-tunggu','bantuan-teknisi',
 'operator-dibutuhkan','sampah-penuh','stok-dalam-perjalanan','bongkar-muatan','sewa-diperpanjang','penghuni-pindah',
 'dinonaktifkan','nonaktif','senang','kecewa','tidak-sabar','lelah','segar-kembali','uang-tunai-habis','perlu-toilet','jalur-buntu',
 'jangkauan-satpam','jangkauan-kebersihan','kontrak-masuk','hunian-kosong',
] as const;
export type BubbleIcon=typeof BUBBLE_ICONS[number];
export const BUBBLE_FRAMES={unit:'plakat-unit',npc:'gelembung-pikiran-npc',event:'penanda-kejadian'} as const;
export type BubbleFrame=keyof typeof BUBBLE_FRAMES;
const eventIcons=new Set<BubbleIcon>(['senang','kecewa','segar-kembali','sewa-diperpanjang','penghuni-pindah']);
export const isBubbleEvent=(icon:BubbleIcon)=>eventIcons.has(icon);
export const bubbleWidth=(zoom:number)=>Math.max(14,Math.min(20,Math.round(zoom*23)));
