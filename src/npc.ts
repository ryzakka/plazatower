import type {RoomType} from './catalog';
import {personSeed} from './people';
import {roomProfile} from './room-profile';

// Characters are packed in filename order from the supplied PNGs. The ten
// poses occupy consecutive frames, with two characters in each atlas row.
const characters = {
 boy:0, girl:1, barista:2, doctor:3, shopper:4, cafeWorker:5, seniorMan:6,
 officeMan:7, officeWoman:8, baker:9, courierMan:10, courierWoman:11,
 bluePolo:12, beigeHoodie:13, backpackTeen:14, student:15, pharmacist:16,
 seniorWoman:17, officeBriefcaseWoman:18, officeSatchelMan:19, officeBriefcaseMan:20,
 tourist:21, nurse:22, greenHoodie:23, pinkSkirt:24, greenSkirt:25,
 cleanerMan:26, cleanerWoman:27, cleanerGreen:28, police:29, concierge:30,
 florist:31, operator:32, retailWorker:33, electronicsWorker:34, toyShopWorker:35,
 guardMan:36, guardWoman:37, technicianMan:38, technicianWoman:39,
} as const;

export const NPC_TEXTURE = 'npc-professions';
export const NPC_ASSET = 'plaza05/npc-professions.webp';
export const NPC_FRAME_SIZE = 96;
const atlasColumns = 20;
const framesPerCharacter = 10;
const walkFrames = 4;

const civilians = [
 characters.shopper, characters.bluePolo, characters.greenHoodie, characters.seniorMan,
 characters.beigeHoodie, characters.pinkSkirt, characters.backpackTeen, characters.seniorWoman,
 characters.greenSkirt, characters.student, characters.boy, characters.girl, characters.tourist,
];
const officeStaff = [
 characters.officeMan, characters.officeWoman, characters.officeBriefcaseWoman,
 characters.officeSatchelMan, characters.officeBriefcaseMan,
];
const clinicStaff = [characters.doctor, characters.nurse];
const cafeStaff = [characters.barista, characters.cafeWorker];

const dutyStaff = {
 technician:[characters.technicianMan, characters.technicianWoman],
 operator:[characters.operator],
 guard:[characters.guardMan, characters.guardWoman, characters.police],
 cleaner:[characters.cleanerMan, characters.cleanerWoman, characters.cleanerGreen],
 logistics:[characters.courierMan, characters.courierWoman],
};

const choose = (choices:readonly number[], seed:number) => choices[seed%choices.length];
export const npcSeed = ({x, f}:{x:number; f:number}) => x + Math.abs(f)*3;
export const dutyNpc = (duty:keyof typeof dutyStaff, seed:number) => choose(dutyStaff[duty],seed);
export const civilianNpc = (seed:number) => choose(civilians,seed);

export const residentNpc=(id:string)=>choose([characters.bluePolo,characters.beigeHoodie,characters.greenHoodie,characters.greenSkirt,characters.pinkSkirt,characters.seniorWoman,characters.officeSatchelMan,characters.officeWoman],personSeed(id));

export function staffNpc(room:RoomType, seed:number){
 const {id} = room;
 const profile = roomProfile(room);
 if(id.includes('_jasa_reparasi'))return dutyNpc('technician',seed);
 if(id.includes('_kantor_pos'))return dutyNpc('logistics',seed);
 if(id.includes('_mainan'))return characters.toyShopWorker;
 if(id.endsWith('_bunga'))return characters.florist;
 if(profile.key==='electronics')return characters.electronicsWorker;
 if(profile.key==='clinic')return choose(clinicStaff,seed);
 if(profile.key==='pharmacy')return characters.pharmacist;
 if(profile.key==='bakery')return characters.baker;
 if(profile.key==='drink')return choose(cafeStaff,seed);
 if(profile.group==='food')return characters.cafeWorker;
 if(profile.group==='daily'||profile.key==='retail')return characters.retailWorker;
 if(profile.group==='luxury'||profile.group==='leisure'||profile.key==='fashion'||id.endsWith('_informasi'))return characters.concierge;
 return choose(officeStaff,seed);
}

export function npcFrame(character:number, pose:'front'|'back'|'right'|'left', step=0){
 const frame = pose==='front'?9:pose==='back'?4:(pose==='left'?5:0)+step%walkFrames;
 return character*framesPerCharacter+frame;
}

export function npcBackgroundPosition(character:number, pose:'front'|'back'|'right'|'left', size:number, step=0){
 const frame = npcFrame(character,pose,step);
 return `${-(frame%atlasColumns)*size}px ${-Math.floor(frame/atlasColumns)*size}px`;
}
