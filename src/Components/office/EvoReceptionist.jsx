import { useLayoutEffect, useRef } from 'react';
import EvoChat from './EvoChat';
import MonitorIcon from './MonitorIcon';
import { RECEPTION_TOPICS, receptionTopic } from './receptionist';
import './EvoReceptionist.css';

function EvoMark() {
  return <span className="evo-mark" aria-hidden="true"><span/><span/><span/></span>;
}

export default function EvoReceptionist({topicId,onTopic,onNavigate,onExit,compact=false,width,height,chat}) {
  const heading=useRef(null);
  const content=useRef(null);
  const dialog=useRef(null);
  const topic=receptionTopic(topicId);
  useLayoutEffect(()=>{
    const node=dialog.current;
    if(compact&&node&&!node.open)node.showModal();
    heading.current?.focus({preventScroll:true});
    return ()=>{if(node?.open)node.close();};
  },[compact]);
  useLayoutEffect(()=>{
    if(content.current)content.current.scrollTop=0;
    heading.current?.focus({preventScroll:true});
  },[topicId,chat.area]);
  const body=<section className="evo-screen" aria-label="EVO virtual receptionist"
    style={compact?undefined:{width,height}}
    onClick={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}
    onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onExit();}e.stopPropagation();}}>
    <header className="evo-screen-header">
      <EvoMark/>
      <div className="evo-identity"><strong>EVO</strong><span>NeoEvo virtual receptionist</span></div>
      <button type="button" className="evo-close" onClick={onExit} aria-label="Leave reception">×</button>
    </header>
    <nav className="evo-tabs" aria-label="Reception modes">
      <button type="button" aria-pressed={chat.area==='chat'} onClick={()=>chat.setArea('chat')}><MonitorIcon name="message"/>{chat.language==='es'?'Conversación':'Conversation'}</button>
      <button type="button" aria-pressed={chat.area==='guided'} onClick={()=>chat.setArea('guided')}><MonitorIcon name="services"/>Guided topics</button>
    </nav>
    {chat.area==='chat'?<EvoChat chat={chat} onNavigate={onNavigate} onGuided={()=>chat.setArea('guided')} headingRef={heading}/>:<>
    <div className="evo-content" ref={content}>
      {!topic?<><h2 ref={heading} tabIndex={-1}>Welcome. I’m EVO.</h2>
        <p className="evo-intro">How can I help you explore NeoEvo today?</p>
        <div className="evo-topics" aria-label="Choose a topic">
          {RECEPTION_TOPICS.map(item=><button type="button" key={item.id} onClick={()=>onTopic(item.id)}>
            <MonitorIcon name={item.icon}/><span>{item.label}</span><MonitorIcon name="chevron"/>
          </button>)}
        </div></>:<>
        <div className="evo-visitor"><span>You selected</span><strong>{topic.label}</strong></div>
        <div className="evo-answer"><div className="evo-answer-name">EVO</div><h2 ref={heading} tabIndex={-1}>{topic.label}</h2><p>{topic.message}</p></div>
        <div className="evo-actions">
          <button type="button" className="evo-primary" onClick={()=>onNavigate(topic.id,'primary')}><span>{topic.action}</span><MonitorIcon name="arrow"/></button>
          {topic.secondary&&<button type="button" className="evo-secondary" onClick={()=>onNavigate(topic.id,'secondary')}><MonitorIcon name="phone"/>{topic.secondary.label}</button>}
          <button type="button" className="evo-secondary" onClick={()=>onTopic(null)}>← Choose another topic</button>
        </div>
      </>}
    </div>
    <footer className="evo-screen-footer"><span className="evo-status-dot" aria-hidden="true"/> Guided assistant · preset responses</footer></>}
  </section>;
  return compact?<dialog ref={dialog} className="evo-compact-dialog" aria-label="EVO virtual receptionist" onCancel={e=>{e.preventDefault();onExit();}}>{body}</dialog>:body;
}
