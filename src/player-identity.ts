/** Account cosmetics only; no gameplay effect and no custom uploads. */
export const PORTRAITS=['arsitek-lk','arsitek-pr','dokter-lk','dokter-pr','koki-lk','koki-pr','polisi-lk','polisi-pr','profesor-lk','profesor-pr'] as const;
export const BACKGROUNDS=['01','02','03','04','05','06','07','08','09','10'] as const;
export type PlayerIdentity={avatarId:typeof PORTRAITS[number];avatarBackgroundId:typeof BACKGROUNDS[number]};
export const DEFAULT_PLAYER:PlayerIdentity={avatarId:'arsitek-lk',avatarBackgroundId:'01'};
export function validPlayerIdentity(value:unknown):value is PlayerIdentity{if(!value||typeof value!=='object')return false;const p=value as Record<string,unknown>;return PORTRAITS.some(x=>x===p.avatarId)&&BACKGROUNDS.some(x=>x===p.avatarBackgroundId);}
export function playerIdentity(value:unknown):PlayerIdentity{return validPlayerIdentity(value)?{avatarId:value.avatarId,avatarBackgroundId:value.avatarBackgroundId}:{...DEFAULT_PLAYER};}
export function portraitPath(id:PlayerIdentity['avatarId']){return `player/portrait/avatar-${id}.webp`;}
export function backgroundPath(id:PlayerIdentity['avatarBackgroundId']){return `player/background/avatarbg-${id}.webp`;}
