// The tour uses the office's existing destinations, never new camera rails.
export const OFFICE_TOUR = [
  { id: 'websites', view: 'left', section: 'Home', icon: 'web', title: 'Website development', description: 'Explore our website services, designed to help businesses attract customers and turn interest into real opportunities.' },
  { id: 'systems', view: 'center', section: 'Dashboard', icon: 'systems', title: 'Business systems', description: 'See a sample dashboard for managing leads, customer requests and support. This monitor also contains our consultation booking system.' },
  { id: 'automation', view: 'right', section: 'Demo', icon: 'automation', title: 'AI automations', description: 'Try a fictional customer conversation and send the resulting record straight to the business dashboard on the center monitor.' },
  { id: 'portfolio', view: 'showroom', icon: 'work', title: 'Portfolio showroom', description: 'Explore our client work and project demonstrations on the lounge display.' },
  { id: 'about', view: 'shelf', icon: 'about', title: 'About NeoEvo', description: 'Discover NeoEvo and our approach through the interactive objects on the display shelf.' },
  { id: 'contact', view: 'phone', icon: 'phone', title: 'Contact NeoEvo', description: 'Use the desk phone to call NeoEvo when you are ready. The tour does not place a call.' },
];

export const OFFICE_WELCOME_KEY = 'neoevo-office-welcome-seen';

export function welcomeWasSeen(storage) {
  try { return storage?.getItem(OFFICE_WELCOME_KEY) === 'yes'; } catch { return false; }
}

export function rememberOfficeWelcome(storage) {
  try { storage?.setItem(OFFICE_WELCOME_KEY, 'yes'); } catch { /* Storage is optional. */ }
}

export function tourStepAt(index) {
  return Number.isInteger(index) && index >= 0 && index < OFFICE_TOUR.length ? OFFICE_TOUR[index] : null;
}

export function nextTourIndex(index, direction) {
  if (!tourStepAt(index) || ![-1, 1].includes(direction)) return null;
  const next = index + direction;
  return tourStepAt(next) ? next : null;
}

// Preview state is derived, not persisted. The dashboard's selected record and
// all monitor sections, scroll positions, drafts and automation state survive.
export function tourPreviewSessions(sessions, step) {
  if (!step?.section || !sessions[step.view]) return sessions;
  const session = sessions[step.view];
  const preview = {
    ...session,
    section: step.section,
    scroll: { ...session.scroll, [step.section]: 0 },
    tourPreview: true,
  };
  if (step.section === 'Dashboard' && session.dashboard) {
    preview.dashboard = { ...session.dashboard, selectedId: null, filter: 'all' };
  }
  return { ...sessions, [step.view]: preview };
}
