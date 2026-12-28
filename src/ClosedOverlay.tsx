import {useEffect,useState} from 'react';
export type StoreStatus={open:boolean;nextOpening:string|null;override?:string};
export default function ClosedOverlay({store,onAdmin,onCatalog,offline=false}:{store:StoreStatus;onAdmin:()=>void;onCatalog:()=>void;offline?:boolean}){
 const [now,setNow]=useState(Date.now());useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),1000);const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{clearInterval(i);document.body.style.overflow=old}},[]);
 const sec=store.nextOpening?Math.max(0,Math.floor((Date.parse(store.nextOpening)-now)/1000)):null;
 const digits=sec===null?[]:[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(v=>String(v).padStart(2,'0'));
 return <div role="dialog" aria-modal="true" aria-label="Local cerrado" className="closed-overlay"><div className="closed-center">
 <div className="closed-art"><span className="moon">☾</span>{[0,1,2,3,4,5,6,7].map((x)=><span key={x} className="closed-star" style={{left:(9+x*12)%94+'%',top:(x*37)%80+'%',animationDelay:x*.27+'s'}}>✦</span>)}<img src="/assets/corri-cerrado.png" alt="Corri con su cartel de cerrado"/></div>
 <h1>{offline?'Servicio temporalmente no disponible':'¡Volvemos pronto!'}</h1><p>{offline?'No podemos verificar el horario y el inventario. Intenta de nuevo en unos instantes.':'Nuestro local está cerrado por ahora. Te esperamos en nuestro próximo horario de atención.'}</p>
 {digits.length>0?<><h2>Próxima apertura</h2><div className="closed-timer">{digits.map((v,i)=><div key={i}><strong>{v}</strong><small>{['HORAS','MIN','SEG'][i]}</small></div>)}</div></>:<div className="closed-note">Pedidos temporalmente pausados</div>}
 <button onClick={onCatalog} className="closed-admin">Ver carta del local</button><button onClick={onAdmin} className="closed-admin">Acceso administrativo</button></div></div>
}
