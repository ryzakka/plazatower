const degree=Math.PI/180;

export interface GlobePoint{latitude:number;longitude:number}
export interface GlobeCamera extends GlobePoint{zoom:number}

export const PLOT_ZOOM=2.55;
export const HOME_CAMERA:Readonly<GlobeCamera>={latitude:0,longitude:0,zoom:1};
export const DISTRICT_POINTS:readonly GlobePoint[]=[
 {latitude:31,longitude:-44},
 {latitude:36,longitude:34},
 {latitude:-7,longitude:0},
 {latitude:-32,longitude:-57},
 {latitude:-25,longitude:53},
 {latitude:56,longitude:-70},
];

export function wrapLongitude(longitude:number){return ((longitude+180)%360+360)%360-180;}
export function clampLatitude(latitude:number){return Math.min(82,Math.max(-82,latitude));}
export function clampGlobeZoom(zoom:number){return Math.min(3.5,Math.max(1,zoom));}

// Slots use the same district coordinates every time, including after a change of visitor.
export function plotPoint(district:GlobePoint,slot:number):GlobePoint{
 const east=(slot%5-2)*9*degree;
 // Keep the original two rows in place and add one row on each side.
 const north=[5,-5,15,-15][Math.floor(slot/5)]*degree;
 const latitude=district.latitude*degree;
 const x=Math.cos(north)*Math.sin(east);
 const y=Math.sin(north);
 const z=Math.cos(north)*Math.cos(east);
 return {
  latitude:Math.asin(y*Math.cos(latitude)+z*Math.sin(latitude))/degree,
  longitude:wrapLongitude(district.longitude+Math.atan2(x,z*Math.cos(latitude)-y*Math.sin(latitude))/degree),
 };
}

export function projectGlobe(point:GlobePoint,camera:GlobeCamera){
 const latitude=point.latitude*degree;
 const longitude=(point.longitude-camera.longitude)*degree;
 const pitch=camera.latitude*degree;
 const x=Math.sin(longitude)*Math.cos(latitude);
 const y=Math.sin(latitude);
 const z=Math.cos(longitude)*Math.cos(latitude);
 return {x,y:y*Math.cos(pitch)-z*Math.sin(pitch),depth:y*Math.sin(pitch)+z*Math.cos(pitch)};
}
