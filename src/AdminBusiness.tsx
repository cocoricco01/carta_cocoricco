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
 <div className="flex justify-between items-center mb-3"><h4 className="font-bold text-amber-300">Horarios, pagos y pedidos</h4><button className={btn} onClick={()=>void load()}>Actualizar</button></div>
 {error&&<p role="alert" className="text-red-400 text-xs">{error}</p>}
 {!draft?<p className="text-xs">Cargando configuración…</p>:<>
 <p className="text-xs mb-2">Local: <b>{data?.store?.open?'Abierto':'Cerrado'}</b></p>
 <div className="flex gap-2 flex-wrap mb-3">{['open','closed','auto'].map((v,i)=><button disabled={busy} className={btn} key={v} onClick={()=>void run({action:'settings',settings:{override:v}})}>{['Abrir ahora','Cerrar ahora','Horario automático'][i]}</button>)}</div>
 <div className="grid gap-2 mb-3">{draft.schedule.map((d:any,i:number)=><div className="grid grid-cols-[70px_1fr_1fr] gap-2 items-center" key={i}><label className="text-xs"><input type="checkbox" checked={d.enabled} onChange={e=>setDraft({...draft,schedule:draft.schedule.map((x:any,j:number)=>j===i?{...x,enabled:e.target.checked}:x)})}/> {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][i]}</label>{['open','close'].map(k=><input key={k} aria-label={k+' '+i} className={inp} type="time" value={d[k]} onChange={e=>setDraft({...draft,schedule:draft.schedule.map((x:any,j:number)=>j===i?{...x,[k]:e.target.value}:x)})}/>)}</div>)}</div>
 <label className="text-xs">WhatsApp del dueño<input className={inp} value={draft.owner} onChange={e=>setDraft({...draft,owner:e.target.value})}/></label>
 <label className="text-xs">WhatsApp del repartidor (opcional)<input className={inp} value={draft.courier} onChange={e=>setDraft({...draft,courier:e.target.value})}/></label>
 <button className={btn+' mt-2'} disabled={busy} onClick={()=>void run({action:'settings',settings:{schedule:draft.schedule,owner:draft.owner,courier:draft.courier}})}>Guardar horarios y números</button>
 <div className="mt-4"><h4 className="font-bold text-amber-300">Disponibilidad de toppings y jarabes</h4>{(data.addonInventory||[]).map((a:any)=><div key={a.type+':'+a.name} className="flex items-center justify-between gap-2 mt-2 text-xs"><span>{a.name}</span><button className={btn+' '+(a.available===0?'':'bg-emerald-700')} disabled={busy} onClick={()=>void run({action:'addonAvailability',type:a.type,name:a.name,available:a.available===0})}>{a.available===0?'🔴 Agotado':'🟢 Disponible'}</button></div>)}</div>
 <div className="mt-4"><h4 className="font-bold text-amber-300">Pedidos</h4>{data.orders.length===0&&<p className="text-xs text-stone-400">Todavía no hay pedidos.</p>}
 {data.orders.map((o:any)=><article className="bg-[#120a07] border border-[#593524] rounded-xl p-3 mt-2 text-xs" key={o.id}><b>{o.id}</b> · {o.state}<p>{o.items.map((i:any)=>i.quantity+'× '+i.name).join(', ')}</p><p>Productos S/ {o.subtotal.toFixed(2)} · Envío {o.shipping===null?'cobrado por repartidor':'S/ '+o.shipping.toFixed(2)}</p><p>{o.address}</p>{o.delivery&&<p>🛵 {({queued:'En cola',submitted:'Enviado a WhatsApp',received:'Recibido',accepted:'Aceptado',failed:'No enviado / no aceptado'} as Record<string,string>)[o.delivery.status]||o.delivery.status}</p>}{['confirmed','preparing'].includes(o.state)&&(!o.delivery&&!o.dispatchedTo||o.delivery?.status==='failed')&&<button className={btn} disabled={busy} onClick={()=>void run({action:'sendCourier',id:o.id})}>Enviar al repartidor</button>}
 {o.state==='quote_pending'&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void run({action:'quote',id:o.id,fee:Number(f.get('fee'))})}}><input className={inp} name="fee" type="number" min="0" step=".01" placeholder="Tarifa de envío (S/)" required/><button className={btn}>Registrar tarifa</button></form>}
 {o.state==='review'&&<><p className="text-amber-300">Comprobante pendiente: verifica el abono.</p>{o.receipt?.media&&<img src={o.receipt.media} alt="Comprobante recibido" className="max-h-48 object-contain rounded"/>}<div className="flex gap-2"><button className={btn} disabled={busy} onClick={()=>void run({action:'payment',id:o.id,approve:true})}>Aprobar pago</button><button className={btn} disabled={busy} onClick={()=>void run({action:'payment',id:o.id,approve:false})}>Rechazar</button></div></>}
 {['confirmed','preparing','on_way'].includes(o.state)&&<button className={btn} onClick={()=>void run({action:'orderStatus',id:o.id,state:o.state==='confirmed'?'preparing':o.state==='preparing'?'on_way':'delivered'})}>Avanzar estado</button>}
 {o.reserved&&o.state!=='review'&&<button className={btn} onClick={()=>void run({action:'cancel',id:o.id})}>Cancelar reserva</button>}</article>)}</div>
 <div className="mt-4"><h4 className="font-bold text-amber-300">Conversaciones</h4>{data.chats.map((c:any)=><div className="text-xs mt-2" key={c.customer}><b>{c.customer}</b> · {c.stage}<button className={btn} onClick={()=>void run({action:'pause',customer:c.customer,paused:!c.paused})}>{c.paused?'Reanudar IA':'Pausar IA'}</button><details><summary>Historial</summary>{c.history?.slice(-12).map((m:any,i:number)=><p key={i}>{m.role==='user'?'Cliente':'Corri'}: {m.text}</p>)}</details></div>)}</div>
 </>}
 </section>
}
