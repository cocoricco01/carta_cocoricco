// The Render API is the sole source of truth. Vercel never exposes database secrets.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Método no permitido'});
 const url=process.env.BOT_API_URL||'https://wasacocoricco.onrender.com';
 try {
 const headers={'Content-Type':'application/json'};
 if(req.headers.authorization)headers.Authorization=req.headers.authorization;
 if(process.env.PROXY_SHARED_SECRET)headers['X-Proxy-Secret']=process.env.PROXY_SHARED_SECRET;
 const r=await fetch(url.replace(/\/$/,'')+'/api/catalog',{method:req.method,headers,...(req.method==='POST'?{body:typeof req.body==='string'?req.body:JSON.stringify(req.body)}:{}),signal:AbortSignal.timeout(25000)});
 const j=await r.json();return res.status(r.status).json(j);
 }catch{return res.status(503).json({error:'Servicio de pedidos no disponible temporalmente. Intenta de nuevo.'})}
}
