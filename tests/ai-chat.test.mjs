import {test} from 'node:test';import assert from 'node:assert/strict';import {chatHandler} from '../supabase/functions/buki-ai-chat/handler.mjs';
const env={SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'public',SUPABASE_SERVICE_ROLE_KEY:'private'};
const request=(body={message:'Hello',level:'A1'})=>new Request('https://example.test/chat',{method:'POST',headers:{Authorization:'Bearer user-jwt'},body:JSON.stringify(body)});
test('anonymous and invalid input never call provider',async()=>{let calls=0;const h=chatHandler(env,()=>{calls++;throw Error();});assert.equal((await h(new Request('https://example.test',{method:'POST'}))).status,401);assert.equal((await h(request({message:'x',level:'root'}))).status,400);assert.equal(calls,0);});
test('verified auth identity is used, secrets and reasoning never reach client',async()=>{const calls=[];const h=chatHandler(env,async(url,init)=>{calls.push([url,init]);if(url.endsWith('/user'))return Response.json({id:'verified-user'});if(url.includes('/rpc/')){assert.equal(JSON.parse(init.body).p_user,'verified-user');return Response.json({buki_nvidia_api_key:'provider-secret',buki_ai_model:'chosen-model'});}const body=JSON.parse(init.body);assert.equal(body.model,'chosen-model');assert.match(body.messages[0].content,/A1/);return Response.json({choices:[{message:{content:'Hello!',reasoning_content:'private thought'}}]});});const r=await h(request());assert.deepEqual(await r.json(),{answer:'Hello!'});assert.equal(calls.length,3);});
test('database quota refusal does not send prompt to provider',async()=>{let calls=0;const h=chatHandler(env,async()=>++calls===1?Response.json({id:'user'}):new Response('rate',{status:400}));const r=await h(request());assert.equal(r.status,429);assert.equal(calls,2);});
test('provider failure is sanitized',async()=>{let calls=0;const h=chatHandler(env,async()=>++calls===1?Response.json({id:'user'}):calls===2?Response.json({buki_nvidia_api_key:'secret',buki_ai_model:'model'}):new Response('sensitive diagnostic',{status:403}));assert.deepEqual(await (await h(request())).json(),{error:'unavailable'});});
test('chat streaming keeps split UTF-8 and drops hidden reasoning',async()=>{
 let calls=0;
 const h=chatHandler(env,async(url,opts)=>{
   if(++calls===1)return Response.json({id:'verified'});
   if(calls===2)return Response.json({buki_nvidia_api_key:'test',buki_ai_model:'test'});
   assert.equal(JSON.parse(opts.body).stream,true);
   const bytes=new TextEncoder().encode('data: {"choices":[{"delta":{"reasoning_content":"private","content":"ş"}}]}\r\n\ndata: [DONE]\n\n');
   return new Response(new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close()}}),{headers:{'Content-Type':'text/event-stream'}});
 });
 const res=await h(request({message:'hello',level:'B2',stream:true}));
 assert.deepEqual((await res.text()).trim().split('\n').map(JSON.parse),[{delta:'ş'},{done:true}]);
});
