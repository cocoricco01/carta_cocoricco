import {initial,action,receipt,command,claimOutbox,completeOutbox} from './domain.mjs';
import {customerTurn} from './conversation.mjs';
import seed from './seed.json';
export const DEMO=import.meta.env.VITE_DEMO==='1';
const STORAGE='cocoricco-v2-demo-3';
let state:any;
function read(){try{const s=localStorage.getItem(STORAGE);if(s)state=JSON.parse(s)}catch{}if(!state){state=initial(seed,true);state.settings.courier='51911111111';state.settings.owner='51938955940'}return state}
function commit(s:any){state=s;try{localStorage.setItem(STORAGE,JSON.stringify(s))}catch{}window.dispatchEvent(new Event('coco-demo-change'))}
export function demoRequest(body?:any,token?:string){let s=structuredClone(read());let result;if(!body){result=action(s,{action:'get'});state=s;return result}else if(body.action==='login'){if(body.password!=='demo2026')throw Error('Contraseña de prueba: demo2026');result={...action(s,{action:'dashboard'},true),token:'demo-token'}}else result=action(s,body,token==='demo-token');commit(s);return result}
export function demoChat(text:string,role='customer'){let s=structuredClone(read());let who=role==='owner'?'51938955940':role==='courier'?'51911111111':'DEMO-CLIENTE';let r=role==='customer'?customerTurn(s,who,text):command(s,who,text,role);commit(s);return r}
export function demoReceipt(){let s=structuredClone(read());let r=receipt(s,'DEMO-CLIENTE','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=',crypto.randomUUID(),{nota:'Comprobante ilustrativo; no es pago real'});const job=claimOutbox(s);if(job?.proofOrder)completeOutbox(s,job,true);commit(s);return r}
export function demoReset(){state=initial(seed,true);state.settings.courier='51911111111';commit(state)}
export function demoCheckout(id:string){return demoChat(id)}
export function demoState(){return read()}
