import test from 'node:test';
import assert from 'node:assert/strict';
import {handler,parse} from '../supabase/functions/buki-exams/handler.mjs';
const env={SUPABASE_URL:'https://example.org'};
const config={buki_nvidia_api_key:'mock',buki_ai_model:'mock'};
test('complete form totals',()=>{
 for(const [exam,expected] of [['TOEFL',[50,47,12,11]],['IELTS',[40,40,2,8]]]){
 const sums={};for(const [skill,n,,,groups] of BukiPlans[exam])sums[skill]=(sums[skill]||0)+n*groups;
 assert.deepEqual(Object.values(sums),expected);
 }
});
test('reject duplicate or impossible options and incomplete sets',()=>{
 for(const options of [['A','B','C','C'],['B','C','D','E']])assert.throws(()=>parse(JSON.stringify({title:'test',items:[{options,prompt:'?',answer:'A',why:'test'}]}),'mc',1,false));
 assert.throws(()=>parse('{"items":[],"title":"title"}','talk',1,false));
});

import '../listening/bank.js?v=2';
import {readFileSync} from 'node:fs';
test('recorded tasks never reach model or voice provider',async()=>{
 const run=handler(env,()=>{throw Error('unexpected network')});
 let count=0;
 for(const [exam,plan] of Object.entries(BukiPlans)){
  for(const [row,[skill,n,,kind,groups]] of plan.entries()){
   if(skill!=='Listening'&&kind!=='repeat')continue;
   for(let group=0;group<groups;group++){
    const bank=BukiRecordings[exam[0].toLowerCase()+row+group];
    assert.equal(bank.items.length,n);
    assert.ok(readFileSync(new URL('../'+bank.file,import.meta.url)).length>10000);
    if(kind==='mc')parse(JSON.stringify(bank),kind,n,true);
    const req=new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify({exam,row,group,level:'B2'})});
    assert.equal((await run(req)).status,400);count++;
   }
  }
 }
 assert.equal(count,17);
});
test('repeat feedback still reaches the configured text model after authentication',async()=>{
 const run=handler(env,async url=>{
 if(url.endsWith('/user'))return Response.json({id:'uid'});
 if(url.endsWith('runtime'))return Response.json(config);
 assert.ok(url.includes('nvidia.com'));return Response.json({choices:[{message:{content:'Good'}}]});
 });
 const res=await run(new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify({exam:'TOEFL',row:10,group:0,level:'B2',action:'review',prompt:'repeat',answer:'Hello'})}));
 assert.equal((await res.json()).feedback,'Good');
});
