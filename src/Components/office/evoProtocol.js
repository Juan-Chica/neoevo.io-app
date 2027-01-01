import { receptionDestination, receptionTopic } from './receptionist.js';

export const EVO_LIMITS = Object.freeze({
  question: 400,
  answer: 900,
  history: 9, // At most four completed turns plus the current question.
  conversation: 12, // Maximum exchanges retained in one browser conversation.
  bodyBytes: 16000,
});
export const EVO_ACTIONS = Object.freeze({
  websites:{topic:'websites',action:'primary',en:'Explore website services',es:'Explorar servicios web'},
  systems:{topic:'systems',action:'primary',en:'Open business dashboard',es:'Abrir panel de negocios'},
  automation:{topic:'automation',action:'primary',en:'Try the automation demo',es:'Probar la automatización'},
  packages:{topic:'packages',action:'primary',en:'View service packages',es:'Ver paquetes de servicios'},
  portfolio:{topic:'portfolio',action:'primary',en:'Visit the showroom',es:'Visitar el portafolio'},
  about:{topic:'about',action:'primary',en:'Explore the display shelf',es:'Explorar la estantería'},
  booking:{topic:'booking',action:'primary',en:'Open booking calendar',es:'Abrir calendario de citas'},
  contact:{topic:'contact',action:'primary',en:'Open contact form',es:'Abrir formulario de contacto'},
  phone:{topic:'contact',action:'secondary',en:'Visit the office phone',es:'Visitar el teléfono'},
});
export const EVO_ACTION_IDS=Object.freeze(Object.keys(EVO_ACTIONS));

export function evoAction(id,language='en'){
  if(typeof id!=='string'||!Object.hasOwn(EVO_ACTIONS,id))return null;
  const {topic,action,en,es}=EVO_ACTIONS[id];
  return {topic,action,label:language==='es'?es:en,icon:receptionTopic(topic)?.icon,destination:receptionDestination(topic,action)};
}

// Catch common accidentally pasted contact details and secrets. This is not a
// guarantee of PII detection; the interface also asks users not to share them.
export function looksPrivate(text){
  return /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text)
    || /(?:\+?\d[\s().-]*){7,}/.test(text)
    || /\b(?:sk-(?:proj-)?[a-z0-9_-]{16,}|bearer\s+[a-z0-9_.-]{16,})/i.test(text)
    || /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text);
}

export function validEvoLanguage(value){return value==='en'||value==='es';}
export function validateEvoRequest(body){
  if(!body||typeof body!=='object'||Array.isArray(body)||!validEvoLanguage(body.language)||!Array.isArray(body.messages))return {error:'invalid'};
  if(Object.keys(body).some(key=>!['language','messages'].includes(key)))return {error:'invalid'};
  const {messages}=body;
  if(messages.length<1||messages.length>EVO_LIMITS.history||messages.length%2!==1)return {error:'invalid'};
  const clean=[];
  for(let i=0;i<messages.length;i++){
    const entry=messages[i],role=i%2===0?'user':'assistant';
    if(!entry||typeof entry!=='object'||Array.isArray(entry)||entry.role!==role||typeof entry.text!=='string'||Object.keys(entry).some(key=>!['role','text'].includes(key)))return {error:'invalid'};
    const text=entry.text.trim();
    if(!text||text.length>(role==='user'?EVO_LIMITS.question:EVO_LIMITS.answer))return {error:'invalid'};
    if(looksPrivate(text))return {error:'private'};
    clean.push({role,text});
  }
  return {messages:clean,language:body.language};
}

export function makeEvoRequest(messages,question,language){
  return validateEvoRequest({language,messages:[...messages.slice(-(EVO_LIMITS.history-1)).map(({role,text})=>({role,text})),{role:'user',text:question}]});
}

// Model responses are plain text plus allowlisted codes. Never accept model-made
// URLs, HTML, function names, coordinates, form values, or executable actions.
export function validateEvoReply(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.text!=='string'||!validEvoLanguage(value.language)||!Array.isArray(value.actions))return null;
  if(Object.keys(value).some(key=>!['text','language','actions'].includes(key)))return null;
  const text=value.text.trim();
  if(!text||text.length>EVO_LIMITS.answer||looksPrivate(text)||/https?:\/\/|<\/?[a-z][^>]*>/i.test(text))return null;
  if(value.actions.length>2||value.actions.some(id=>!evoAction(id,value.language)))return null;
  return {text,language:value.language,actions:[...new Set(value.actions)]};
}
