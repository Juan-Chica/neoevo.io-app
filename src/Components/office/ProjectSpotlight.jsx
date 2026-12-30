import { useId, useState } from 'react';
import { portfolioProjects as projects } from './portfolioProjects';
import './ProjectSpotlight.css';


export default function ProjectSpotlight({ selected, onSelect, heading = 'h3' }) {
  const Heading = heading;
  const panelId = useId();
  const titleId = useId();
  const project = projects.find(item => item.id === selected) ?? projects[0];

  return (
    <div className="office-spotlight">
      <div className="office-spotlight-selector" role="group" aria-label="Select a portfolio project">
        {projects.map(item => (
          <button key={item.id} type="button" aria-pressed={item.id === project.id}
            aria-controls={panelId} onClick={() => onSelect(item.id)}>
            {item.title}
          </button>
        ))}
      </div>
      <article className="office-spotlight-project" id={panelId} aria-labelledby={titleId}>
        <img className="office-spotlight-image" src={project.small}
          srcSet={`${project.small} 480w, ${project.large} 960w`}
          sizes="(max-width: 700px) calc(100vw - 60px), 360px"
          width={960} height={540} loading="lazy" decoding="async" alt={project.alt} />
        <div className="office-spotlight-copy">
          <span className="office-spotlight-type">{project.type}</span>
          <Heading id={titleId}>{project.title}</Heading>
          <p>{project.description}</p>
          <ul aria-label="Project features">{project.services.map(service => <li key={service}>{service}</li>)}</ul>
          <a href={project.url} target="_blank" rel="noopener noreferrer">
            {project.linkLabel} <span aria-hidden="true">↗</span><small>Opens in a new tab</small>
          </a>
        </div>
      </article>
    </div>
  );
}

export function AccessibleOfficeWork() {
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState();
  return (
    <details className="office-spotlight-disclosure" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Work portfolio</summary>
      {open && <ProjectSpotlight selected={project} onSelect={setProject} heading="h2" />}
    </details>
  );
}
