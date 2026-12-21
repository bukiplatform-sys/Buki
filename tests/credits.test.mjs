import test from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/buki-exams/handler.mjs';
import {chatHandler} from '../supabase/functions/buki-ai-chat/handler.mjs';

async function simulate(input,replies,empty=false){
 const charges=[],calls=[];
 const run=(input.exam?handler:chatHandler)({SUPABASE_URL:'https://example.test'},async (url,opts)=>{
  if(url.endsWith('/user'))return Response.json({id:'test'});
  if(url.endsWith('/buki_credit_runtime'))return empty?new Response('no_tokens',{status:400}):Response.json({ticket:'hold',buki_nvidia_api_key:'mock',buki_ai_model:'mock'});
  if(url.endsWith('/buki_settle')){charges.push(JSON.parse(opts.body));return Response.json(true)}
  calls.push(JSON.parse(opts.body));
  const value=replies.shift();
  if(value instanceof Response)return value;
  if(typeof value==='number')return new Response('',{status:value});
  return Response.json({choices:[{message:{content:value}}]});
 });
 const r=await run(new Request('https://example.test',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify({level:'B2',group:0,quick:true,...input})}));
 return {status:r.status,body:await r.text(),charges,calls};
}
for(const [exam,row] of [['IELTS',1],['TOEFL',1],['PAE',0]])test(exam+' retries malformed set only once, bills once',async()=>{
 const items=Array.from({length:4},(_,i)=>({prompt:'Question '+i,options:['Red','Blue','Green','Pink'],answer:'B',why:'Blue'}));
 const r=await simulate({exam,row},['invalid',JSON.stringify({title:exam,text:'A passage',items})]);
 assert.equal(r.status,200);assert.equal(JSON.parse(r.body).items[0].answer,'Blue');
 assert.equal(r.calls.length,2);assert.deepEqual(r.charges,[{p_ticket:'hold',p_success:true}]);
});
for(const input of [{exam:'PAE',row:0},{message:'hello'}]){
 test(JSON.stringify(input)+' wallet and provider errors are distinct',async()=>{
 const empty=await simulate(input,[],true);assert.equal(empty.calls.length,0);assert.equal(JSON.parse(empty.body).error,'no_tokens');
 const busy=await simulate(input,[429]);assert.equal(JSON.parse(busy.body).error,'provider_rate');assert.deepEqual(busy.charges,[{p_ticket:'hold',p_success:false}]);
 });
}
test('incomplete streams and rejected exam outputs release holds',async()=>{
 for(const res of [await simulate({message:'Hi',stream:true},[new Response('data: {}\n',{headers:{'Content-Type':'text/event-stream'}})]),await simulate({exam:'IELTS',row:1},['bad','bad'])])assert.deepEqual(res.charges,[{p_ticket:'hold',p_success:false}]);
});
for(const input of [{exam:'IELTS',row:3},{message:'hello'}]){
 test(JSON.stringify(input)+' degraded model uses Lightning for one credit',async()=>{
 const r=await simulate(input,[400,input.exam?'{"title":"Task","items":[{"prompt":"Explain this."}]}':'Hello']);
 assert.equal(r.status,200);assert.equal(r.calls[1].model,'nvidia/nemotron-3.5-lightning-30b-a3b');
 assert.deepEqual(r.charges,[{p_ticket:'hold',p_success:true}]);
 });
}
test('PAE Reading can repair a malformed fallback without double charging',async()=>{
 const options=['Pine','Oak','Elm','Birch'];
 const items=options.map((word,i)=>({prompt:'Question '+i,options,correct:'ABCD'[i],why:word}));
 const packet={title:'Trees',text:'Trees in the park.',items};
 const r=await simulate({exam:'PAE',row:0},[400,'invalid',JSON.stringify(packet)]);
 assert.equal(r.status,200);
 assert.deepEqual(JSON.parse(r.body).items.map(x=>x.answer),options);
 assert.equal(r.calls.length,3);
 assert.equal(r.calls[2].model,r.calls[1].model);
 assert.equal(r.calls[2].response_format.json_schema.schema.properties.items.minItems,4);
 assert.deepEqual(r.charges,[{p_ticket:'hold',p_success:true}]);
 items[1].correct='Z';
 const bad=await simulate({exam:'PAE',row:0},[400,'invalid',JSON.stringify(packet)]);
 assert.equal(bad.status,502);
 assert.deepEqual(bad.charges,[{p_ticket:'hold',p_success:false}]);
});
