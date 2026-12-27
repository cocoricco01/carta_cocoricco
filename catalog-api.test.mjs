import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/catalog.js';
function response(){return {code:0,body:null,setHeader(){},status(n){this.code=n;return this},json(x){this.body=x;return this}}}
test('proxy forwards admin authorization and JSON',async()=>{const old=global.fetch;try{global.fetch=async(url,opt)=>{assert.match(url,/api\/catalog$/);assert.equal(opt.headers.Authorization,'Bearer dummy');assert.equal(JSON.parse(opt.body).action,'save');return {status:200,json:async()=>({revision:'1'})}};let res=response();await handler({method:'POST',headers:{authorization:'Bearer dummy'},body:{action:'save'}},res);assert.equal(res.code,200);assert.equal(res.body.revision,'1')}finally{global.fetch=old}});
test('fail closed when shared API unavailable, rejects unsupported methods',async()=>{const old=global.fetch;try{global.fetch=async()=>{throw Error('offline')};let res=response();await handler({method:'GET',headers:{}},res);assert.equal(res.code,503);res=response();await handler({method:'PUT',headers:{}},res);assert.equal(res.code,405)}finally{global.fetch=old}});
