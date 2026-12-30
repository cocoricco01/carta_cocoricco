import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/catalog.js';

const base='https://backend.invalid';
const json=(status,body)=>new Response(JSON.stringify(body),{status});
function call(method,body,authorization){
  const result={headers:{}};
  const req={method,body,headers:authorization?{authorization}:{}};
  const res={setHeader(k,v){result.headers[k]=v},status(n){result.status=n;return this},json(body){result.body=body;return this}};
  return handler(req,res).then(()=>result);
}
async function isolated(mock,fn){
  const previousFetch=globalThis.fetch;
  const oldUrl=process.env.BOT_API_URL,oldSecret=process.env.PROXY_SHARED_SECRET;
  process.env.BOT_API_URL=base+'/';
  process.env.PROXY_SHARED_SECRET='mock-proxy-secret';
  const requests=[];
  globalThis.fetch=async (url,options)=>{requests.push({url,options});assert.equal(url,base+'/api/catalog');return mock(options)};
  try{await fn(requests)}finally{
    globalThis.fetch=previousFetch;
    if(oldUrl===undefined)delete process.env.BOT_API_URL;else process.env.BOT_API_URL=oldUrl;
    if(oldSecret===undefined)delete process.env.PROXY_SHARED_SECRET;else process.env.PROXY_SHARED_SECRET=oldSecret;
  }
}
test('catálogo público: proxy GET conserva datos compartidos, disponibilidad y Unicode',async()=>{
  const catalog={products:[{id:'fresas',name:'Fresas con crema',inventoryMode:'availability',available:true,availableStock:null},{id:'paleta',name:'Paleta de lúcuma',inventoryMode:'quantity',availableStock:3}]};
  await isolated(async options=>{assert.equal(options.method,'GET');assert.equal(options.body,undefined);assert.equal(options.headers.Authorization,undefined);assert.equal(options.headers['X-Proxy-Secret'],'mock-proxy-secret');return json(200,{catalog,revision:'9'})},async requests=>{
    const res=await call('GET');assert.equal(res.status,200);assert.deepEqual(res.body,{catalog,revision:'9'});assert.equal(res.headers['Cache-Control'],'no-store');assert.equal(requests.length,1);
  });
});
test('proxy POST: autorización, cuerpo y mensaje de conflicto se conservan',async()=>{
  const body={action:'save',revision:'5',catalog:{products:[]}};
  await isolated(async options=>{assert.equal(options.method,'POST');assert.equal(options.headers.Authorization,'Bearer test-token');assert.deepEqual(JSON.parse(options.body),body);return json(409,{error:'El inventario cambió'})},async requests=>{
    const res=await call('POST',body,'Bearer test-token');assert.equal(res.status,409);assert.deepEqual(res.body,{error:'El inventario cambió'});assert.equal(requests.length,1);
  });
});
test('checkout aislado: retransmite pedido y código del motor, no inventa confirmación',async()=>{
  const body={action:'checkout',items:[{productId:'fresas',quantity:2}],payment:'Yape',address:'Calle de prueba'};
  await isolated(async options=>{assert.deepEqual(JSON.parse(options.body),body);return json(200,{id:'CR-ABCDEF123456',subtotal:24,whatsapp:'51900000003'})},async requests=>{
    const res=await call('POST',body);assert.equal(res.status,200);assert.deepEqual(res.body,{id:'CR-ABCDEF123456',subtotal:24,whatsapp:'51900000003'});assert.equal(requests.length,1);
  });
});
test('sin conexión a Render devuelve 503, sin pedido simulado',async()=>{
  await isolated(async()=>{throw new Error('offline')},async()=>{
    const res=await call('GET');assert.equal(res.status,503);assert.match(res.body.error,/no disponible/);
  });
});
test('método no admitido se rechaza sin llamar al bot',async()=>{
  await isolated(async()=>{throw new Error('No se debe llamar')},async requests=>{
    const res=await call('DELETE');assert.equal(res.status,405);assert.equal(requests.length,0);
  });
});

test('checkout sin cuenta vinculada conserva el error y no inventa otro destino',async()=>{
 const body={action:'checkout',items:[{productId:'fresas',quantity:1}],payment:'Yape',address:'Calle de prueba'};
 await isolated(async()=>json(503,{error:'El WhatsApp del local no está conectado'}),async requests=>{
  const res=await call('POST',body);assert.equal(res.status,503);assert.equal(res.body.whatsapp,undefined);assert.match(res.body.error,/no está conectado/);assert.equal(requests.length,1);
 });
});
