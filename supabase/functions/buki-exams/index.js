import {handler} from './handler.mjs';
Deno.serve(handler(Object.fromEntries(['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_ANON_KEY'].map(k=>[k,Deno.env.get(k)]))));
