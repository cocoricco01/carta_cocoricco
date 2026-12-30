import {useEffect,useState} from 'react';
import {catalogRequest} from './catalog';
type Props={token:string;onChange:(d:any)=>void};
export default function AdminBusiness({token,onChange}:Props){
 const [data,setData]=useState<any>(null),[draft,setDraft]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{try{let d=await catalogRequest<any>({action:'dashboard'},token);setData(d);setDraft(d.settings);onChange(d)}catch(e){setError(String((e as Error).message))}};
 useEffect(()=>{void load()},[]);
 const run=async(b:any)=>{setBusy(true);setError('');try{let d=await catalogRequest<any>(b,token);setData(d);setDraft(d.settings);onChange(d)}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
 const inp='bg-[#120a07] border border-[#5c3625] rounded-lg p-2 text-xs text-[#fff5eb] w-full';
 const btn='rounded-lg px-3 py-2 text-xs font-bold bg-[#e84a5f] text-white disabled:opacity-50';
 return <section className="border border-[#593524] rounded-2xl p-4 mb-4">
 <div className="flex justify-between items-center mb-3"><h4 className="font-bold text-amber-300">Horarios, pagos y reparto</h4><button className={btn} onClick={()=>void load()}>Actualizar</button></div>
 {error&&<p role="alert" className="text-red-400 text-xs">{error}</p>}
 {!draft?<p className="text-xs">Cargando configuración…</p>:<>
 <p className="text-xs mb-2">Local: <b>{data?.store?.open?'Abierto':'Cerrado'}</b></p>
 <div className="flex gap-2 flex-wrap mb-3">{['open','closed','auto'].map((v,i)=><button disabled={busy} className={btn} key={v} onClick={()=>void run({action:'settings',settings:{override:v}})}>{['Abrir ahora','Cerrar ahora','Horario automático'][i]}</button>)}</div>
 <div className="grid gap-2 mb-3">{draft.schedule.map((d:any,i:number)=><div className="grid grid-cols-[70px_1fr_1fr] gap-2 items-center" key={i}><label className="text-xs"><input type="checkbox" checked={d.enabled} onChange={e=>setDraft({...draft,schedule:draft.schedule.map((x:any,j:number)=>j===i?{...x,enabled:e.target.checked}:x)})}/> {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][i]}</label>{['open','close'].map(k=><input key={k} aria-label={k+' '+i} className={inp} type="time" value={d[k]} onChange={e=>setDraft({...draft,schedule:draft.schedule.map((x:any,j:number)=>j===i?{...x,[k]:e.target.value}:x)})}/>)}</div>)}</div>
 <label className="text-xs">WhatsApp del dueño<input className={inp} value={draft.owner} onChange={e=>setDraft({...draft,owner:e.target.value})}/></label>
 <label className="text-xs">WhatsApp del repartidor (opcional)<input className={inp} type="tel" placeholder="+51 9XX XXX XXX" value={draft.courier} onChange={e=>setDraft({...draft,courier:e.target.value})}/></label>
 <button className={btn+' mt-2'} disabled={busy} onClick={()=>void run({action:'settings',settings:{schedule:draft.schedule,owner:draft.owner,courier:draft.courier}})}>Guardar horarios y números</button>
 <div className="mt-4 rounded-xl border border-[#593524] p-3">
  <h4 className="text-sm font-bold text-amber-300">Cuenta de Yape para pedidos</h4>
  <form className="grid gap-2 mt-2" onSubmit={e=>{e.preventDefault();if(window.confirm('¿Confirmas que '+draft.yapeNumber+' pertenece a '+draft.yapeName+' y debe recibir los pagos nuevos?'))void run({action:'settings',settings:{yapeNumber:draft.yapeNumber,yapeName:draft.yapeName}})}}>
   <label className="text-xs">Número de Yape<input className={inp} required type="tel" value={draft.yapeNumber||''} placeholder="9XX XXX XXX" onChange={e=>setDraft({...draft,yapeNumber:e.target.value})}/></label>
   <label className="text-xs">Nombre exacto del titular<input className={inp} required maxLength={100} value={draft.yapeName||''} placeholder="Nombre que aparece al yapear" onChange={e=>setDraft({...draft,yapeName:e.target.value})}/></label>
   <p className="text-xs text-stone-300">Corri indicará estos datos al cliente y comparará el comprobante. Los pedidos ya reservados mantienen su cuenta de pago anterior.</p>
   <button type="submit" disabled={busy||!draft.yapeName?.trim()||!draft.yapeNumber?.trim()} className={btn}>Guardar cuenta de Yape</button>
  </form>
 </div>
 <div className="mt-3 text-xs"><p>Prueba del repartidor: {data.courierTest?({queued:'En cola',submitted:'Sin recepción confirmada',received:'Recibido',failed:'Fallido'} as Record<string,string>)[data.courierTest.status]:'Sin verificar'}</p>{data.courierTest?.error&&<p className="text-red-400">{data.courierTest.error}</p>}<button className={btn+' mt-2'} disabled={busy||!data.settings.courier||draft.courier!==data.settings.courier||data.courierTest?.status==='queued'} onClick={()=>void run({action:'testCourier'})}>Enviar mensaje de prueba (sin pedido)</button></div>
 <div className="mt-4"><h4 className="font-bold text-amber-300">Disponibilidad de toppings y jarabes · Fresas con crema</h4>{(data.addonInventory||[]).map((a:any)=><div key={a.type+':'+a.name} className="flex items-center justify-between gap-2 mt-2 text-xs"><span>{a.name}</span><button className={btn+' '+(a.available===0?'':'bg-emerald-700')} disabled={busy} onClick={()=>void run({action:'addonAvailability',type:a.type,name:a.name,available:a.available===0})}>{a.available===0?'🔴 Agotado':'🟢 Disponible'}</button></div>)}</div>
 </>}
 </section>
}
