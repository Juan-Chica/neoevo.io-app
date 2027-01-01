// Phase 22A is an entirely local, curated guide. No AI calls, form fields,
// personal data, telemetry additions, or new database writes.
// Destination codes reuse the public office routing contract.
import { officeDestination } from './officeHomeRoute.js';

export const RECEPTION_TOPICS = Object.freeze([
  {id:'websites',label:'Build a website',icon:'web',message:'NeoEvo builds modern, mobile-friendly websites designed to help businesses attract customers and generate leads.',action:'Explore website services',route:'services'},
  {id:'systems',label:'Business systems',icon:'systems',message:'Explore a sample dashboard for managing leads, requests and business workflows. The dashboard uses demonstration data.',action:'Open business dashboard',route:'dashboard'},
  {id:'automation',label:'AI automations',icon:'automation',message:'See how an automated conversation can capture a sample inquiry and send it to the business dashboard. You can try the demo yourself.',action:'Try the automation demo',route:'automation'},
  {id:'packages',label:'Service packages',icon:'services',message:'NeoEvo offers Starter, Pro and Premium packages. Pricing depends on the project; you can explore what each package includes.',action:'View packages',route:'offers'},
  {id:'portfolio',label:'See our work',icon:'work',message:'Visit the lounge showroom to explore NeoEvo’s client work and project demonstrations.',action:'Visit the showroom',route:'work'},
  {id:'about',label:'About NeoEvo',icon:'about',message:'NeoEvo helps growing businesses with websites, business systems, lead management and automation. Our interactive shelf introduces the company and its approach.',action:'Explore the display shelf',route:'about'},
  {id:'booking',label:'Book a consultation',icon:'calendar',message:'A consultation is a chance to discuss your business and what you would like to build. I can take you to the booking calendar on the center monitor.',action:'Open booking calendar',route:'booking'},
  {id:'contact',label:'Contact NeoEvo',icon:'message',message:'Send your own message through the contact form, or visit the office phone to call NeoEvo. I won’t send anything or start a call for you.',action:'Open contact form',route:'contact',secondary:{label:'Visit office phone',route:'phone'}},
]);

export function receptionTopic(id) {
  return RECEPTION_TOPICS.find(topic=>topic.id===id) || null;
}

// A visitor must select an explicit action before the camera moves.
export function receptionDestination(topicId, action='primary') {
  const topic=receptionTopic(topicId);
  const route=action==='primary'?topic?.route:action==='secondary'?topic?.secondary?.route:null;
  return route ? officeDestination('#'+route) : null;
}
