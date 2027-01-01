// Only finite, product-defined labels may become telemetry. No form fields,
// messages, URLs, query strings, auth IDs, browser fingerprints or demo records.
export const SURFACES = ['office', 'accessible', 'booking'];
export const EVENTS = Object.freeze({
  visit: ['page'],
  location: ['left', 'center', 'right', 'shelf', 'phone', 'showroom'],
  section: ['home', 'services', 'packages', 'work', 'about', 'contact', 'booking', 'dashboard', 'demo'],
  tour: ['started', 'completed', 'exited'],
  engagement: ['automation_started'],
  intent: ['booking', 'contact', 'call', 'sms', 'email', 'whatsapp', 'messenger'],
  outbound: ['portal', 'paintwork', 'nevodrive', 'instagram'],
  conversion: ['booking_saved', 'message_sent'],
});
export const CONSENT_KEY = 'neoevo-analytics-consent-v1';
export const SESSION_KEY = 'neoevo-analytics-tab-v1';
const MAX_EVENTS = 150;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function allowedEvent(surface, event, target) {
  return SURFACES.includes(surface) && Object.hasOwn(EVENTS, event) && EVENTS[event].includes(target);
}
export function codeForAnchor(href) {
  // Classify known public links only. Do not record href itself.
  if (typeof href !== 'string') return null;
  if (href === '/book') return ['intent', 'booking'];
  if (href === '/login') return ['outbound', 'portal'];
  if (href === '#contact') return ['intent', 'contact'];
  const sections = { '#services':'services', '#offers':'packages', '#work':'work', '#about':'about' };
  if (Object.hasOwn(sections,href)) return ['section', sections[href]];
  if (href.startsWith('tel:')) return ['intent', 'call'];
  if (href.startsWith('sms:')) return ['intent', 'sms'];
  if (href.startsWith('mailto:')) return ['intent', 'email'];
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '');
    const known = { 'wa.me':['intent','whatsapp'], 'm.me':['intent','messenger'],
      'instagram.com':['outbound','instagram'], 'nevodrive.com':['outbound','nevodrive'],
      'nextlevelpaintwork.com':['outbound','paintwork'], 'next-level-paintwork.vercel.app':['outbound','paintwork'] };
    return Object.hasOwn(known, host) ? known[host] : null;
  } catch { return null; }
}
export function isReviewHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' ||
    (hostname.endsWith('.vercel.app') && hostname.includes('-git-'));
}
export function analyticsMode(hostname, enabled) {
  if (isReviewHost(hostname)) return 'preview';
  if (enabled && ['neoevo.io', 'www.neoevo.io'].includes(hostname)) return 'live';
  return 'off';
}

export function createAnalyticsCollector({ storage, now = () => new Date(), uuid, send = () => {}, mode = 'off' }) {
  const read = key => { try { return storage?.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { storage?.setItem(key, value); } catch { /* In-memory mode. */ } };
  const remove = key => { try { storage?.removeItem(key); } catch { /* Optional storage. */ } };
  let consent = mode !== 'off' && read(CONSENT_KEY) === 'yes';
  let session = null;
  if (consent) {
    try {
      const saved = JSON.parse(read(SESSION_KEY));
      if (UUID.test(saved?.id) && Array.isArray(saved.events)) {
        session = { id: saved.id, events: saved.events.filter(e => e && allowedEvent(e.surface,e.event,e.target) && e.session_id === saved.id && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at))).slice(0,MAX_EVENTS).map(({session_id,surface,event,target,at})=>({session_id,surface,event,target,at})) };
      }
    } catch { /* Ignore malformed storage. */ }
  }
  const listeners = new Set();
  const notify = () => listeners.forEach(listener => listener());
  function setConsent(enabled) {
    if (mode === 'off') return;
    consent = Boolean(enabled);
    write(CONSENT_KEY, consent ? 'yes' : 'no');
    if (!consent) { session = null; remove(SESSION_KEY); }
    notify();
  }
  function track(surface, event, target) {
    if (!consent || mode === 'off' || !allowedEvent(surface,event,target)) return false;
    if (!session) {
      const id = uuid?.();
      if (!UUID.test(id ?? '')) return false;
      session = { id, events: [] };
    }
    // One signal per surface/event/target per tab, including reloads and
    // React remounts. Count converting sessions, not numbers of orders.
    if (session.events.length >= MAX_EVENTS || session.events.some(e => e.surface===surface && e.event===event && e.target===target)) return false;
    const entry = { session_id:session.id, surface,event,target,at:now().toISOString() };
    session.events.push(entry);
    write(SESSION_KEY,JSON.stringify(session));
    if (mode === 'live') {
      // Don't allow telemetry problems to delay a call, booking, or message.
      try { Promise.resolve(send({ session_id:entry.session_id, surface,event_name:event,target })).catch(()=>{}); } catch { /* Best-effort only. */ }
    }
    notify();
    return true;
  }
  return { mode, getConsent:()=>consent, getEvents:()=>session?.events.slice()??[], setConsent, track,
    subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);} };
}

const dayString = date => date.toISOString().slice(0,10);
export const RANGE_OPTIONS = [7, 30, 90];
export const LABELS = {
  left:'Websites monitor',center:'Business systems monitor',right:'AI automation monitor',shelf:'About shelf',phone:'Desk phone',showroom:'Portfolio showroom',
  office:'3D office',accessible:'Accessible website',booking:'Consultation booking',contact:'Message form',call:'Phone call',sms:'Text message',email:'Email',whatsapp:'WhatsApp',messenger:'Messenger',
  portal:'Client portal',paintwork:'Next Level Paintwork',nevodrive:'NevoDrive',instagram:'Instagram',
  home:'Monitor home',services:'Services',packages:'Packages',work:'Work',about:'About',dashboard:'Business dashboard demo',demo:'Automation demo',
  automation_started:'Automation demo started',started:'Tour started',completed:'Tour completed',exited:'Tour exited',
  booking_saved:'Consultation saved',message_sent:'Message sent',
};
export function aggregateAnalytics(events, days = 30, now = new Date()) {
  days = RANGE_OPTIONS.includes(days) ? days : 30;
  const date = new Date(now);
  const today = dayString(date);
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - days + 1));
  const begin = dayString(start);
  const rows = events.filter(e => e && allowedEvent(e.surface,e.event,e.target) && UUID.test(e.session_id) && typeof e.at==='string' && Number.isFinite(Date.parse(e.at)) &&
    e.at.slice(0,10)>=begin && e.at.slice(0,10)<=today);
  const count = filter => new Set(rows.filter(filter).map(e=>e.session_id)).size;
  const categories = Object.fromEntries(Object.entries(EVENTS).filter(([event])=>event!=='visit').map(([event,targets])=>[event,Object.fromEntries(targets.map(target=>[target,count(e=>e.event===event&&e.target===target)]))]));
  const trend = Array.from({length:days},(_,i)=>{
    const day=dayString(new Date(start.getTime()+i*86400000));
    return { day,sessions:count(e=>e.at.slice(0,10)===day),converted: count(e=>e.at.slice(0,10)===day&&e.event==='conversion') };
  });
  return { days,from:begin,to:today,
    totals:{ sessions:count(()=>true),engaged:count(e=>e.event!=='visit'),intent:count(e=>['intent','conversion'].includes(e.event)),converted:count(e=>e.event==='conversion'), bookings:categories.conversion.booking_saved,messages:categories.conversion.message_sent },
    surfaces:Object.fromEntries(SURFACES.map(surface=>[surface,count(e=>e.surface===surface)])),categories,trend };
}

// Deterministic fictional traffic; never mixed into actual visitor metrics.
export function sampleAnalyticsEvents(now = new Date()) {
  const events = [];
  for (let i=0;i<160;i++) {
    const day = new Date(now);day.setUTCDate(day.getUTCDate()-Math.max(0,Math.floor(i/3)+(i%7===0?2:i%4===0?-1:0)));day.setUTCHours(12,0,0,0);
    if (day>now) day.setUTCHours(0);
    const id = '00000000-0000-4000-8000-'+String(i+1).padStart(12,'0');
    const surface = i%7===0?'accessible':i%11===0?'booking':'office';
    const push=(event,target,s=surface)=>events.push({session_id:id,surface:s,event,target,at:day.toISOString()});
    push('visit','page');
    if (i%5!==0) {
      if (surface==='office') {
        push('location', ['left','center','right','showroom','left','shelf','center','phone'][i%8]);
        if (i%3===0) push('section','services');
        if (i%6===0) {push('tour','started');if(i%12===0)push('tour','completed');}
        if (i%7===0) {push('section','demo');push('engagement','automation_started');}
      } else if(surface==='accessible') push('section','services');
      if (i%4===0) push('intent','booking');
      if (i%5===1) push('intent','contact');
      if (i%8===3) push('intent','call');
      if (i%9===2) push('intent','sms');
      if (i%14===0) {push('intent','booking');push('conversion','booking_saved',surface==='office'?'office':'booking');}
      if (i%13===2) {push('intent','contact');push('conversion','message_sent');}
      if (i%17===3) push('outbound','paintwork');
      if (i%19===4) push('outbound','nevodrive');
    }
  }
  return events;
}
