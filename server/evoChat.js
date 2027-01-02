import {createHmac,randomBytes} from 'node:crypto';
import {isIP} from 'node:net';
import {EVO_ACTION_IDS,EVO_LIMITS,validateEvoRequest,validateEvoReply} from '../src/Components/office/evoProtocol.js';
import {EVO_KNOWLEDGE} from './evoKnowledge.js';

const OPENAI_URL='https://api.openai.com/v1/responses';
const DEFAULT_MODEL='gpt-6-luna';
const REVIEW_BRANCH='feature/phase22b-evo-ai';
export const SCHEMA={
  type:'object',additionalProperties:false,required:['text','language','actions'],
  properties:{
    text:{type:'string'},
    language:{type:'string',enum:['en','es']},
    actions:{type:'array',items:{type:'string',enum:EVO_ACTION_IDS}},
  },
};

export function evoMode(env){
  // Deliberately fail closed for production, including accidental merges and
  // secrets scoped to all environments. Enable only this protected review.
  if(env.VERCEL_ENV!=='preview')return 'guided';
  if(env.VERCEL_GIT_COMMIT_REF===REVIEW_BRANCH&&env.EVO_AI_ENABLED==='true'&&typeof env.OPENAI_API_KEY==='string'&&env.OPENAI_API_KEY.trim())return 'live';
  return 'demo';
}

// Defense-in-depth for the protected preview. These are per warm instance,
// not a shared or durable budget; a public launch needs distributed limits.
export function createEvoLimiter({now=Date.now,perMinute=6,perHour=30,globalPerHour=100,maxClients=500}={}){
  const salt=randomBytes(32),clients=new Map();
  let global={count:0,until:0};
  const bucket=(old,at,interval)=>!old||at>=old.until?{count:0,until:at+interval}:old;
  return ip=>{
    if(typeof ip!=='string'||!isIP(ip))return false;
    const at=now();
    global=bucket(global,at,3600000);
    if(global.count>=globalPerHour)return false;
    const key=createHmac('sha256',salt).update(ip).digest('hex');
    if(!clients.has(key)&&clients.size>=maxClients){
      for(const [id,record] of clients)if(record.hour.until<=at)clients.delete(id);
      if(clients.size>=maxClients)return false;
    }
    const previous=clients.get(key);
    const minute=bucket(previous?.minute,at,60000);
    const hour=bucket(previous?.hour,at,3600000);
    if(minute.count>=perMinute||hour.count>=perHour)return false;
    minute.count++;hour.count++;global.count++;
    clients.set(key,{minute,hour});
    return true;
  };
}

function response(status,body,extra={}){
  return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
}

export async function readBoundedJson(request){
  const length=Number(request.headers.get('content-length'));
  if(Number.isFinite(length)&&length>EVO_LIMITS.bodyBytes)return {error:'size'};
  if(!request.body)return {error:'invalid'};
  const reader=request.body.getReader();
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,text='';
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>EVO_LIMITS.bodyBytes){await reader.cancel();return {error:'size'};}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    return {body:JSON.parse(text)};
  }catch{return {error:'invalid'};}
  finally{reader.releaseLock();}
}

export function parseModelReply(value){
  if(value?.status!=='completed'||!Array.isArray(value.output))return null;
  const content=value.output.filter(item=>item.type==='message').flatMap(item=>Array.isArray(item.content)?item.content:[]);
  if(content.some(part=>part.type==='refusal'))return null;
  const raw=content.filter(part=>part.type==='output_text'&&typeof part.text==='string').map(part=>part.text).join('');
  try{return validateEvoReply(JSON.parse(raw));}catch{return null;}
}

export function createEvoHandler({env=process.env,fetchImpl=globalThis.fetch,limiter=createEvoLimiter()}={}){
  return async function handle(request){
    const mode=evoMode(env);
    if(request.method==='GET')return response(200,{mode});
    if(request.method!=='POST')return response(405,{error:'method'},{Allow:'GET, POST'});
    if(mode!=='live')return response(503,{error:'disabled'});
    // Browser requests must originate from the exact preview host. CORS is
    // never enabled; protected Vercel preview authentication remains required.
    if(request.headers.get('origin')!==new URL(request.url).origin
      || (request.headers.has('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin'))return response(403,{error:'origin'});
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return response(415,{error:'invalid'});
    const input=await readBoundedJson(request);
    if(input.error)return response(input.error==='size'?413:400,{error:input.error});
    const parsed=validateEvoRequest(input.body);
    if(parsed.error)return response(400,{error:parsed.error});
    // Trust only Vercel's edge-supplied address, never a visitor-supplied ID.
    const ip=request.headers.get('x-vercel-forwarded-for')?.trim();
    if(!limiter(ip))return response(429,{error:'limit'},{'Retry-After':'60'});
    const model=env.EVO_OPENAI_MODEL?.trim()||DEFAULT_MODEL;
    // All secrets stay on the server. No tools, persistence, retries, or
    // third-party endpoints. Responses aren't cached or logged by this code.
    try{
      const upstream=await fetchImpl(OPENAI_URL,{
        method:'POST',
        headers:{Authorization:'Bearer '+env.OPENAI_API_KEY.trim(),'Content-Type':'application/json'},
        body:JSON.stringify({
          model,store:false,reasoning:{effort:'none'},max_output_tokens:360,
          instructions:EVO_KNOWLEDGE+'\nPreferred language: '+(parsed.language==='es'?'Spanish':'English')+'.',
          input:parsed.messages.map(({role,text})=>({role,content:text})),
          text:{format:{type:'json_schema',name:'evo_reply',strict:true,schema:SCHEMA}},
        }),
        signal:AbortSignal.timeout(15000),
      });
      if(!upstream.ok)return response(upstream.status===429?429:502,{error:upstream.status===429?'limit':'upstream'});
      const result=parseModelReply(await upstream.json());
      if(!result)return response(502,{error:'reply'});
      return response(200,{mode:'live',reply:result});
    }catch{return response(502,{error:'upstream'});}
  };
}
