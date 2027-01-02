import { useEffect, useRef, useState } from 'react';
import { EVO_LIMITS,makeEvoRequest,validateEvoReply } from './evoProtocol';
import { practiceReply } from './evoPractice';

function initialMode(){
  return !import.meta.env.DEV && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)?'demo':'checking';
}
const modes=import.meta.env.DEV?['local']:['live','demo','guided'];

export default function useEvoConversation(active){
  const [mode,setMode]=useState(initialMode);
  const [area,setArea]=useState('chat');
  const [language,setLanguage]=useState('en');
  const [messages,setMessages]=useState([]);
  const [draft,setDraft]=useState('');
  const [pending,setPending]=useState(null);
  const [error,setError]=useState(null);
  const inFlight=useRef(null);
  useEffect(()=>{
    if(!active||mode!=='checking')return;
    const controller=new AbortController();
    fetch('/api/evo-chat',{signal:controller.signal,cache:'no-store',credentials:'same-origin'})
      .then(async response=>{if(!response.ok)throw Error('status');return response.json();})
      .then(body=>{if(!controller.signal.aborted)setMode(modes.includes(body.mode)?body.mode:'unavailable');})
      .catch(()=>{if(!controller.signal.aborted)setMode('unavailable');});
    return()=>controller.abort();
  },[active,mode]);
  useEffect(()=>()=>{inFlight.current?.abort();inFlight.current=null;},[]);

  const send=async()=>{
    if(inFlight.current||pending||!['local','live','demo'].includes(mode))return;
    if(messages.length>=EVO_LIMITS.conversation*2){setError('conversation');return;}
    const question=draft.trim();
    if(!question)return;
    const request=makeEvoRequest(messages,question,language);
    if(request.error){setError(request.error);return;}
    setError(null);
    const user={role:'user',text:question};
    const append=reply=>{
      setMessages(old=>[...old,user,{role:'assistant',...reply}]);
      setDraft('');
    };
    if(mode==='demo'){
      const reply=practiceReply(request.messages,language);
      if(reply)append(reply);else setError('reply');
      return;
    }
    const controller=new AbortController();
    inFlight.current=controller;
    setPending(user);
    const timer=setTimeout(()=>controller.abort(),mode==='local'?65000:22000);
    try{
      const response=await fetch('/api/evo-chat',{
        method:'POST',headers:{'Content-Type':'application/json'},
        credentials:'same-origin',cache:'no-store',signal:controller.signal,
        body:JSON.stringify(request),
      });
      const data=await response.json();
      if(inFlight.current!==controller)return;
      if(!response.ok){
        setError(['private','limit','disabled','invalid','size','reply','upstream'].includes(data.error)?data.error:'upstream');
        if(data.error==='disabled')setMode('guided');
        return;
      }
      const reply=data.mode===mode&&validateEvoReply(data.reply);
      if(!reply){setError('reply');return;}
      append(reply);
    }catch{if(inFlight.current===controller)setError('upstream');}
    finally{
      clearTimeout(timer);
      if(inFlight.current===controller){inFlight.current=null;setPending(null);}
    }
  };
  const clear=()=>{
    inFlight.current?.abort();inFlight.current=null;
    setPending(null);setMessages([]);setDraft('');setError(null);
  };
  const practice=()=>{
    clear();setMode('demo');setArea('chat');
  };
  const refresh=()=>{
    clear();setMode('checking');
  };
  const changeDraft=value=>{setDraft(value.slice(0,EVO_LIMITS.question));setError(null);};
  return {mode,area,setArea,language,setLanguage,messages,draft,changeDraft,pending,error,send,clear,practice,refresh};
}
