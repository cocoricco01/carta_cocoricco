import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import handler from '../api/catalog.js';

test('admin login, catalog validation, shared persistence and revision protection', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'cocoricco-test-'));
  process.env.CATALOG_LOCAL_FILE = join(folder, 'catalog.json');
  process.env.ADMIN_PASSWORD = 'test-password-not-production';
  const call = async (method, body, token) => {
    let result;
    const req = { method, body, headers: token ? { authorization: `Bearer ${token}` } : {} };
    const res = { statusCode: 200, setHeader() {}, end(raw) { result = JSON.parse(raw); } };
    await handler(req, res);
    return { status: res.statusCode, ...result };
  };
  try {
    assert.deepEqual(await call('GET'), {status:200,catalog:null,revision:null});
    assert.equal((await call('POST',{action:'login',password:'incorrecta'})).status,401);
    const login = await call('POST',{action:'login',password:process.env.ADMIN_PASSWORD});
    assert.equal(login.status,200);
    const data = {
      categories:[{id:'raspadillas',label:'Raspadillas'}],
      products:[{id:'nuevo',category:'raspadillas',name:'Raspadilla de fresa',description:'',sizeDetail:'',price:5.5,image:'./assets/fresas-5oz.jpg',inStock:true,toppings:[]}]
    };
    assert.equal((await call('POST',{action:'save',catalog:data,revision:null})).status,401);
    const bad = await call('POST',{action:'save',catalog:{...data,products:[{...data.products[0],price:-1}]},revision:null},login.token);
    assert.equal(bad.status,400);
    const save = await call('POST',{action:'save',catalog:data,revision:null},login.token);
    assert.equal(save.status,200);
    assert.ok(save.revision);
    const read = await call('GET');
    assert.deepEqual(read.catalog,data);
    assert.equal(read.revision,save.revision);
    assert.equal((await call('POST',{action:'save',catalog:data,revision:null},login.token)).status,409);
    const changed = {...data,products:[{...data.products[0],price:7.25,inStock:false}]};
    const update = await call('POST',{action:'save',catalog:changed,revision:save.revision},login.token);
    assert.equal(update.status,200);
    assert.deepEqual((await call('GET')).catalog,changed);
  } finally { await rm(folder,{recursive:true,force:true}); }
});

test('GitHub adapter uses repository-only token, SHA and preserves Unicode', async () => {
  delete process.env.CATALOG_LOCAL_FILE;
  process.env.GITHUB_CATALOG_REPO = 'example/carta';
  process.env.GITHUB_CATALOG_TOKEN = 'mock-test-token';
  process.env.GITHUB_CATALOG_BRANCH = 'main';
  process.env.ADMIN_PASSWORD = 'mock-admin';
  const originalFetch = globalThis.fetch;
  let raw = null, sha = null, writes = 0;
  globalThis.fetch = async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer mock-test-token');
    const json = (status, object) => new Response(JSON.stringify(object), {status});
    if (url.includes('/branches/')) return json(200, {name:'main'});
    assert.ok(url.startsWith('https://api.github.com/repos/example/carta/contents/catalogo-datos.json'));
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body);
      assert.equal(body.branch,'main');
      if (sha) assert.equal(body.sha,sha);
      raw = Buffer.from(body.content,'base64').toString('utf8');
      sha = `test-sha-${++writes}`;
      return json(200,{content:{sha}});
    }
    if (!raw) return json(404,{message:'Not Found'});
    return json(200,{sha,encoding:'base64',content:Buffer.from(raw).toString('base64')});
  };
  const call = async (method, body, token) => {
    let result;
    const req = {method,body,headers: token?{authorization:`Bearer ${token}`}:{}};
    const res = {statusCode:200,setHeader(){},end(value){result=JSON.parse(value)}};
    await handler(req,res);
    return {status:res.statusCode,...result};
  };
  try {
    const login = await call('POST',{action:'login',password:'mock-admin'});
    assert.equal(login.status,200);
    const catalog = {categories:[{id:'coco',label:'Cocó'}],products:[{id:'p',name:'Helado de lúcuma',category:'coco',price:6,image:'./assets/logo.png',description:'Descripción',sizeDetail:'',inStock:true,toppings:[]}]};
    const created = await call('POST',{action:'save',catalog,revision:null},login.token);
    assert.equal(created.status,200);
    assert.deepEqual((await call('GET')).catalog,catalog);
    const updated = await call('POST',{action:'save',catalog,revision:created.revision},login.token);
    assert.equal(updated.status,200);
    assert.equal(writes,2);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.GITHUB_CATALOG_REPO;
    delete process.env.GITHUB_CATALOG_TOKEN;
    delete process.env.GITHUB_CATALOG_BRANCH;
  }
});
