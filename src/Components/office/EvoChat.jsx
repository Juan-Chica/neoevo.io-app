import {useLayoutEffect,useRef} from 'react';
import MonitorIcon from './MonitorIcon';
import {EVO_LIMITS,evoAction} from './evoProtocol';

const COPY={
  en:{
    heading:'Talk to EVO',greeting:'Hi, I’m EVO. Tell me about your business, or ask about NeoEvo’s services.',
    local:'Local AI · PC-0 · Qwen3',
    localPrivacy:'Messages go to PC-0 through your SSH tunnel. Avoid sensitive details.',
    offline:'Could not reach PC-0. Check Ollama and the SSH tunnel, then retry.',
    demo:'Practice mode — sample replies, not connected to AI.',
    live:'AI assistant · powered by OpenAI',
    checking:'Checking the AI connection…',
    guided:'Live AI is not enabled. Guided topics are always available.',
    unavailable:'The chat connection is unavailable. You can still use guided topics.',
    practice:'Try practice chat',retry:'Check connection',reset:'New chat',send:'Send',label:'Your question',
    placeholder:'How can NeoEvo help my business?',
    privacy:'Messages are sent to OpenAI when you send. NeoEvo does not save this conversation; provider retention may apply. Avoid personal or confidential details.',
    samplePrivacy:'Practice replies are generated locally. Avoid personal or confidential details.',
    thinking:'EVO is thinking…',
    suggestions:['I own a painting business.','What are your service packages?','How can automation help me?'],
    errors:{
      private:'Please remove emails, phone numbers and confidential details. Use our contact form for personal information.',
      limit:'EVO is temporarily at its usage limit. Try again later, or use guided topics.',
      disabled:'Live AI is disabled. You can still explore the guided topics.',
      conversation:'This conversation is full. Start a new chat to continue.',
      invalid:'Please enter a shorter question.',size:'The message is too long.',
      upstream:'EVO could not respond just now. Your question is still here; try again or use guided topics.',
      reply:'EVO did not return a usable reply. Please try again or use guided topics.',
    },
  },
  es:{
    heading:'Habla con EVO',greeting:'Hola, soy EVO. Cuéntame sobre tu negocio o pregunta por los servicios de NeoEvo.',
    local:'IA local · PC-0 · Qwen3',
    localPrivacy:'Los mensajes van a PC-0 por el túnel SSH. Evita datos sensibles.',
    offline:'No se pudo conectar con PC-0. Revisa Ollama y el túnel SSH e inténtalo de nuevo.',
    demo:'Modo de práctica — respuestas de ejemplo, sin conexión a IA.',
    live:'Asistente de IA · con tecnología de OpenAI',
    checking:'Comprobando la conexión de IA…',
    guided:'La IA no está activada. Los temas guiados siguen disponibles.',
    unavailable:'La conexión no está disponible. Puedes usar los temas guiados.',
    practice:'Probar el chat',retry:'Comprobar conexión',reset:'Nuevo chat',send:'Enviar',label:'Tu pregunta',
    placeholder:'¿Cómo puede NeoEvo ayudar a mi negocio?',
    privacy:'Al enviar, los mensajes se comparten con OpenAI. NeoEvo no guarda esta conversación; el proveedor puede retener datos. Evita información personal o confidencial.',
    samplePrivacy:'Las respuestas de práctica se generan localmente. Evita información personal o confidencial.',
    thinking:'EVO está pensando…',
    suggestions:['Tengo una empresa de pintura.','¿Qué paquetes ofrecen?','¿Cómo me ayuda la automatización?'],
    errors:{
      private:'Quita correos, teléfonos y datos confidenciales. Usa el formulario de contacto para datos personales.',
      limit:'EVO alcanzó temporalmente su límite de uso. Inténtalo más tarde o usa los temas guiados.',
      disabled:'La IA no está activada. Puedes explorar los temas guiados.',
      conversation:'Esta conversación está llena. Inicia un nuevo chat.',
      invalid:'Escribe una pregunta más corta.',size:'El mensaje es demasiado largo.',
      upstream:'EVO no pudo responder. Tu pregunta sigue aquí; inténtalo otra vez o usa los temas guiados.',
      reply:'EVO no devolvió una respuesta válida. Inténtalo otra vez o usa los temas guiados.',
    },
  },
};

export default function EvoChat({chat,onNavigate,onGuided,headingRef}){
  const scroll=useRef(null),input=useRef(null);
  const copy=COPY[chat.language];
  const ready=chat.mode==='local'||chat.mode==='demo'||chat.mode==='live';
  const full=chat.messages.length>=EVO_LIMITS.conversation*2;
  useLayoutEffect(()=>{if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;},[chat.messages,chat.pending,chat.error]);
  const actions=message=>message.actions?.map(id=>{
    const action=evoAction(id,message.language);
    return action&&<button type="button" key={id} className="evo-chat-action" onClick={()=>onNavigate(action.topic,action.action)}>
      <MonitorIcon name={action.icon}/><span>{action.label}</span><MonitorIcon name="arrow"/>
    </button>;
  });
  const choose=value=>{chat.changeDraft(value);input.current?.focus({preventScroll:true});};
  return <>
    <div className="evo-chat-toolbar" lang={chat.language}>
      <h2 ref={headingRef} tabIndex={-1}>{copy.heading}</h2>
      <button type="button" className="evo-chat-reset" onClick={()=>{chat.clear();input.current?.focus({preventScroll:true});}} disabled={!chat.messages.length&&!chat.draft&&!chat.pending}>{copy.reset}</button>
      <select aria-label="Conversation language" value={chat.language} onChange={e=>chat.setLanguage(e.target.value)} disabled={Boolean(chat.pending)}>
        <option value="en">EN</option><option value="es">ES</option>
      </select>
    </div>
    <div className="evo-chat-mode" data-mode={chat.mode} role="status" lang={chat.language}>
      <span className="evo-status-dot" aria-hidden="true"/>{copy[chat.mode]||copy.unavailable}
    </div>
    <div className="evo-content evo-chat-scroll" ref={scroll} role="log" aria-label={chat.language==='es'?'Conversación':'Conversation'} aria-live="polite" aria-relevant="additions text">
      <div className="evo-chat-bubble evo-chat-assistant" lang={chat.language}><span className="evo-answer-name">EVO</span><p>{copy.greeting}</p></div>
      {ready&&!chat.messages.length&&!chat.pending&&<div className="evo-starters" aria-label={chat.language==='es'?'Preguntas de ejemplo':'Example questions'}>{copy.suggestions.map(value=><button key={value} type="button" onClick={()=>choose(value)}>{value}</button>)}</div>}
      {!ready&&chat.mode!=='checking'&&<div className="evo-actions">
        <button type="button" className="evo-primary" onClick={onGuided}>{chat.language==='es'?'Explorar temas guiados':'Explore guided topics'}<MonitorIcon name="arrow"/></button>
        <button type="button" className="evo-secondary" onClick={chat.practice}>{copy.practice}</button>
        <button type="button" className="evo-secondary" onClick={chat.refresh}>{copy.retry}</button>
      </div>}
      {chat.messages.map((message,index)=><div key={index} className={'evo-chat-bubble '+(message.role==='user'?'evo-chat-user':'evo-chat-assistant')} lang={message.language||undefined}>
        <span className="evo-answer-name">{message.role==='user'?(chat.language==='es'?'Tú':'You'):'EVO'}</span><p>{message.text}</p>
        {message.role==='assistant'&&message.actions?.length>0&&<div className="evo-chat-actions">{actions(message)}</div>}
      </div>)}
      {chat.pending&&<><div className="evo-chat-bubble evo-chat-user"><span className="evo-answer-name">{chat.language==='es'?'Tú':'You'}</span><p>{chat.pending.text}</p></div><p className="evo-thinking" role="status">{copy.thinking}</p></>}
      {chat.error&&<p className="evo-chat-error" role="alert">{chat.mode==='local'&&chat.error==='upstream'?copy.offline:copy.errors[chat.error]||copy.errors.upstream}</p>}
      {full&&<p className="evo-chat-error">{copy.errors.conversation}</p>}
    </div>
    {ready&&<form className="evo-composer" lang={chat.language} onSubmit={e=>{e.preventDefault();chat.send();}}>
      <label htmlFor="evo-question">{copy.label}</label>
      <div className="evo-composer-row">
        <input id="evo-question" ref={input} value={chat.draft} onChange={e=>chat.changeDraft(e.target.value)} maxLength={EVO_LIMITS.question} placeholder={copy.placeholder} autoComplete="off" disabled={Boolean(chat.pending)||full} aria-describedby="evo-privacy"/>
        <button type="submit" className="evo-primary" disabled={!chat.draft.trim()||Boolean(chat.pending)||full}>{copy.send}<MonitorIcon name="arrow"/></button>
      </div>
      <p id="evo-privacy">{chat.mode==='local'?copy.localPrivacy:chat.mode==='live'?copy.privacy:copy.samplePrivacy}</p>
    </form>}
  </>;
}
