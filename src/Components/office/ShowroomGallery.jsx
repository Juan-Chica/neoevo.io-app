import { useEffect, useRef } from 'react';
import { portfolioProjects } from './portfolioProjects';
import MonitorIcon from './MonitorIcon';
import './ShowroomGallery.css';

export default function ShowroomGallery({width,height,project,preview,onSelect,onBooking,onExit}) {
  const selected = portfolioProjects.find(item => item.id === project);
  const content = useRef(null);
  const title = useRef(null);
  useEffect(() => {
    content.current?.scrollTo({top:0,behavior:'instant'});
    if(!preview)title.current?.focus({preventScroll:true});
  }, [project,preview]);
  const back = () => onSelect(null);
  return <section className="showroom-content" aria-label="Lounge portfolio display"
      data-layout={width<560?'compact':'wide'} style={{width,height}}
      onPointerDown={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}
      onWheel={event=>event.stopPropagation()}
      onKeyDown={event=>{
        event.stopPropagation();
        if(event.key==='Escape'&&!event.altKey&&!event.ctrlKey&&!event.metaKey) {
          event.preventDefault();
          onExit();
        }
      }}>
    <header className="showroom-header">
      <div className="showroom-brand"><img src="/favicon.png" width="24" height="24" alt=""/><span>NeoEvo</span></div>
      {selected?<button type="button" onClick={back} className="showroom-quiet">← All projects</button>:<span className="showroom-category">Portfolio</span>}
      <button type="button" className="showroom-book" aria-label="Book consultation" onClick={event=>{event.preventDefault();event.stopPropagation();onBooking();}}><MonitorIcon name="calendar"/><span>{width<560?'Book':'Book consultation'}</span></button>
    </header>
    <div ref={content} className="showroom-scroll" tabIndex={0} aria-label="Portfolio content">
      {!selected?<>
        <div className="showroom-gallery-title"><h2 ref={title} tabIndex={-1}>Our work</h2><p>Select a project to explore.</p></div>
        <div className="showroom-grid">
          {portfolioProjects.map(item=><button key={item.id} className="showroom-project" type="button" onClick={()=>onSelect(item.id)}>
            <img src={item.small} width="480" height="270" alt="" decoding="async"/>
            <div className="showroom-card-body"><span className="showroom-type">{item.type}</span><strong>{item.title}</strong><span className="showroom-card-action">View project <MonitorIcon name="arrow"/></span></div>
          </button>)}
        </div>
      </>:<article className="showroom-detail">
        <div className="showroom-image-wrap">
          <img src={selected.small} srcSet={`${selected.small} 480w, ${selected.large} 960w`} sizes="(max-width: 680px) 90vw, 560px" alt={selected.alt} width="960" height="540" decoding="async"/>
        </div>
        <div className="showroom-detail-copy">
          <span className="showroom-type">{selected.type}</span>
          <h2 ref={title} tabIndex={-1}>{selected.title}</h2>
          <p>{selected.description}</p>
          <ul aria-label="Project features">{selected.services.map(feature=><li key={feature}>{feature}</li>)}</ul>
          <a className="showroom-website" href={selected.url} target="_blank" rel="noopener noreferrer" aria-label={`View website — ${selected.title} (opens in a new tab)`}>
            View website <MonitorIcon name="external"/>
          </a>
          <small className="showroom-website-note">Opens in a new tab</small>
        </div>
      </article>}
    </div>
  </section>;
}
