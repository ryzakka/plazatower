import {moveShutter,shutterFrame,SHUTTER_LAST_FRAME,SHUTTER_TRAVEL_MS} from '../src/tower-shutters';

function check(condition:boolean,message:string){if(!condition)throw Error(message);console.log('OK '+message);}
const start=1000,half=SHUTTER_TRAVEL_MS/2;
const open=moveShutter(undefined,false,start,true);
const closed=moveShutter(undefined,true,start,true);
check(shutterFrame(open,start)===0&&shutterFrame(closed,start)===SHUTTER_LAST_FRAME,'existing shops load directly in the correct pose');

const closing=moveShutter(open,true,start,true);
const middle=shutterFrame(closing,start+half);
check(middle>0&&middle<SHUTTER_LAST_FRAME&&shutterFrame(closing,start+SHUTTER_TRAVEL_MS)===SHUTTER_LAST_FRAME,'the shutter closes by running forward through the sheet');
check(moveShutter(closing,true,start+half,true)===closing,'a redraw with the same shop status does not restart the motion');

const reversing=moveShutter(closing,false,start+half,true);
check(shutterFrame(reversing,start+half)===middle&&shutterFrame(reversing,start+SHUTTER_TRAVEL_MS)===0,'a mid-motion reopening starts from the current frame and rolls the shutter back up');

const reduced=moveShutter(closing,false,start+half,false);
check(shutterFrame(reduced,start+half)===0&&shutterFrame(moveShutter(reduced,true,start+half,false),start+half)===SHUTTER_LAST_FRAME,'reduced motion switches directly between the two poses');
