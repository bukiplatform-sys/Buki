import test from 'node:test';
import assert from 'node:assert/strict';
import {handler,parse} from '../supabase/functions/buki-exams/handler.mjs';
const env={SUPABASE_URL:'https://example.org',ELEVENLABS_API_KEY:'private-test'};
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
test('auth, budget and speech fallbacks',async()=>{
 const body={exam:'TOEFL',row:10,group:0,level:'B2',quick:true,text:'untrusted input'};
 for(const cap of [false,true]){
 let calls=0;
 const run=handler(env,async(url,opt)=>{
 if(url.endsWith('/user'))return Response.json({id:'uid'});
 if(url.endsWith('runtime'))return Response.json(config);
 if(url.endsWith('voice'))return Response.json(cap);
 if(url.includes('nvidia.com'))return Response.json({choices:[{message:{content:JSON.stringify({title:'Test',text:'Repeat this.',items:Array(4).fill({prompt:'Repeat'})})}}]});
 calls++;assert.equal(JSON.parse(opt.body).text,'Repeat this.');
 return new Response('audio',{headers:{'content-type':'audio/mpeg'}});
 });
 const call=(b,auth=true)=>run(new Request('https://example.org',{method:'POST',headers:auth?{authorization:'Bearer mock'}:{},body:JSON.stringify(b)}));
 assert.equal((await call(body,false)).status,401);
 assert.equal((await call({...body,row:99})).status,400);
 const data=await (await call(body)).json();
 assert.equal(data.audio,cap?btoa('audio'):null);
 assert.equal(calls,cap?1:0);
 }
});
