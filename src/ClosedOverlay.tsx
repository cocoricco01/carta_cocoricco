import {useEffect,useState} from 'react';
import {Sliders} from 'lucide-react';
export type StoreStatus={open:boolean;nextOpening:string|null;override?:string};
export default function ClosedOverlay({store,onAdmin,onCatalog,offline=false}:{store:StoreStatus;onAdmin:()=>void;onCatalog:()=>void;offline?:boolean}){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),1000);const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{clearInterval(i);document.body.style.overflow=old}},[]);
 const opening=store.nextOpening?Date.parse(store.nextOpening):NaN;
 const sec=Number.isFinite(opening)?Math.max(0,Math.floor((opening-now)/1000)):null;
 const digits=sec===null?[]:[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(v=>String(v).padStart(2,'0'));
 return <div role="dialog" aria-modal="true" aria-labelledby="closed-title" className="closed-overlay">
  <div className="closed-layout">
   <header className="coco-header-inner closed-header">
    <button onClick={onAdmin} className="coco-icon-button" aria-label="Acceso administrativo"><Sliders size={21} strokeWidth={1.7}/></button>
    <button onClick={onCatalog} className="coco-brand" aria-label="Coco Ricco — ver carta"><img src="/assets/logo.png" alt="Coco Ricco"/></button>
    <span className="coco-header-spacer" aria-hidden="true"/>
   </header>
   <div className="closed-center">
    <div className="closed-art"><img src="/assets/corri-cerrado.png" alt="Corri con su cartel de cerrado"/></div>
    <h1 id="closed-title">{offline?'Servicio temporalmente no disponible':'Por ahora estamos cerrados'}</h1>
    <p>{offline?'No pudimos verificar el horario ni el inventario. Puedes consultar nuestra carta mientras tanto.':'Puedes consultar nuestra carta mientras tanto.'}</p>
    {!offline&&digits.length>0&&sec!==0&&<div className="closed-opening"><h2>Próxima apertura en</h2><div className="closed-timer" aria-label="Tiempo hasta la próxima apertura">{digits.map((v,i)=><div key={i}><strong>{v}</strong><small>{['horas','min','seg'][i]}</small></div>)}</div></div>}
    <p className="closed-note">El delivery no está disponible.</p>
    <button onClick={onCatalog} className="coco-primary closed-cta">Ver carta</button>
   </div>
  </div>
 </div>
}
