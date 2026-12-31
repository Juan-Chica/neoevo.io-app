import {useEffect,useSyncExternalStore} from 'react';
import {analyticsMode,codeForAnchor,createAnalyticsCollector} from './analyticsModel';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from '../../lib/supabaseConfig';

const host = typeof window === 'undefined' ? '' : window.location.hostname;
const mode = analyticsMode(host, import.meta.env.VITE_NEOEVO_ANALYTICS_ENABLED === 'true');
let storage;
try { storage=window.sessionStorage; } catch { /* Optional. */ }
export const analytics = createAnalyticsCollector({
  storage, mode, uuid:()=>globalThis.crypto?.randomUUID?.(),
  // Only allowed codes and random tab ID, with no auth token, credentials,
  // or referrer URL. The database supplies the receipt timestamp.
  send:payload=>fetch(SUPABASE_URL+'/rest/v1/neoevo_visitor_events',{
    method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},
    credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify(payload),
  }),
});
export function useAnalyticsConsent() {
  return useSyncExternalStore(analytics.subscribe,analytics.getConsent,()=>false);
}
export function useAnalyticsSignal(surface,event,target,active=true) {
  const consent=useAnalyticsConsent();
  useEffect(()=>{if(consent&&active&&target)analytics.track(surface,event,target);},[consent,surface,event,target,active]);
}
export function usePublicAnalytics(surface,active=true) {
  useAnalyticsSignal(surface,'visit','page',active);
  useEffect(()=>{
    if(!active||analytics.mode==='off')return;
    const click=event=>{
      if(!analytics.getConsent()||event.button!==0)return;
      const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
      // Tour overlays contain demonstration links which must not become leads.
      if(!anchor||anchor.closest('[data-tour-preview="true"],[inert]'))return;
      const code=codeForAnchor(anchor.getAttribute('href'));
      if(code)analytics.track(surface,...code);
    };
    document.addEventListener('click',click,true);
    return()=>document.removeEventListener('click',click,true);
  },[surface,active]);
}
