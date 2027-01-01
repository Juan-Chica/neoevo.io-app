import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyticsMode,allowedEvent,codeForAnchor,createAnalyticsCollector,aggregateAnalytics,sampleAnalyticsEvents,SESSION_KEY,CONSENT_KEY,EVENTS} from '../src/Components/analytics/analyticsModel.js';

const day=new Date('2026-12-30T15:03:00Z');
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};};
function collector(options={}){
  let n=0;
  return createAnalyticsCollector({storage:memory(),now:()=>day,uuid:()=>id(++n),mode:'preview',...options});
}
test('normal production is off and even enabled preview hosts stay local',()=>{
  assert.equal(analyticsMode('neoevo.io',false),'off');
  assert.equal(analyticsMode('neoevo.io',true),'live');
  assert.equal(analyticsMode('www.neoevo.io',true),'live');
  assert.equal(analyticsMode('neoevo-io-app-git-review-team.vercel.app',true),'preview');
  assert.equal(analyticsMode('127.0.0.1',true),'preview');
  assert.equal(analyticsMode('evil.test',true),'off');
});
test('opt-in is required, preview is local only, and opt-out removes signals',()=>{
  const storage=memory(),posts=[];
  const c=collector({storage,send:payload=>posts.push(payload)});
  assert.equal(c.track('office','visit','page'),false);
  assert.equal(storage.getItem(SESSION_KEY),null);
  c.setConsent(true);
  assert.equal(c.track('office','visit','page'),true);
  assert.equal(c.track('office','location','left'),true);
  assert.equal(c.track('office','location','left'),false);
  assert.equal(posts.length,0);
  assert.equal(c.getEvents().length,2);
  c.setConsent(false);
  assert.equal(c.getEvents().length,0);assert.equal(c.track('office','visit','page'),false);
  assert.equal(storage.getItem(SESSION_KEY),null);
  assert.equal(storage.getItem(CONSENT_KEY),'no');
  c.setConsent(true);
  c.track('office','visit','page');
  assert.equal(c.getEvents()[0].session_id,id(2));
});
test('known signals deduplicate across reload and remain distinct across surfaces',()=>{
  const storage=memory();
  const c=collector({storage});c.setConsent(true);c.track('office','intent','booking');
  const reopened=collector({storage,uuid:()=>id(99)});
  assert.equal(reopened.getConsent(),true);
  assert.equal(reopened.track('office','intent','booking'),false);
  assert.equal(reopened.track('booking','intent','booking'),true);
  assert.equal(reopened.getEvents()[1].session_id,id(1));
});
test('live sends only allowed opaque fields; no payload or tracking on failure/off',()=>{
  const posts=[];
  const c=collector({mode:'live',send:payload=>{posts.push(payload);return Promise.reject(new Error('network unavailable'));}});
  c.setConsent(true);
  assert.equal(c.track('office','conversion','booking_saved'),true);
  assert.equal(c.track('office','intent','a.person@example.invalid'),false);
  assert.equal(c.track('office','__proto__','anything'),false);
  assert.equal(c.track('https://sensitive.example/path','visit','page'),false);
  assert.deepEqual(posts,[{session_id:id(1),surface:'office',event_name:'conversion',target:'booking_saved'}]);
  const off=collector({mode:'off',send:()=>assert.fail('off must not send')});
  off.setConsent(true);assert.equal(off.track('office','visit','page'),false);
});
test('storage failure is safe and telemetry never requires fingerprinting',()=>{
  const denied={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
  const c=collector({storage:denied});c.setConsent(true);assert.equal(c.track('accessible','visit','page'),true);
  const unavailable=collector({uuid:()=>undefined});unavailable.setConsent(true);assert.equal(unavailable.track('office','visit','page'),false);
});
test('link classification strips raw URLs and never serializes customer inputs',()=>{
  assert.deepEqual(codeForAnchor('mailto:info@neoevo.io?subject=Private text'),['intent','email']);
  assert.deepEqual(codeForAnchor('sms:+18647149923?body=private'),['intent','sms']);
  assert.deepEqual(codeForAnchor('https://wa.me/123?text=private'),['intent','whatsapp']);
  assert.deepEqual(codeForAnchor('https://www.nevodrive.com/?customer=private'),['outbound','nevodrive']);
  assert.deepEqual(codeForAnchor('/book'),['intent','booking']);
  assert.deepEqual(codeForAnchor('/login'),['outbound','portal']);
  assert.equal(codeForAnchor('https://unknown.example/private'),null);
  assert.equal(codeForAnchor('__proto__'),null);
});
test('session funnel does not confuse demo runs, clicks or multi-surface activity with successful conversions',()=>{
  const evt=(n,event,target,surface='office',at=day.toISOString())=>({session_id:id(n),event,target,surface,at});
  const events=[
    evt(1,'visit','page'),evt(1,'location','right'),evt(1,'engagement','automation_started'),
    evt(2,'visit','page'),evt(2,'intent','call'),
    evt(3,'visit','page'),evt(3,'intent','booking'),evt(3,'intent','booking','booking'),
    evt(3,'conversion','booking_saved','booking'),evt(3,'conversion','booking_saved','office'),
    evt(3,'conversion','message_sent','office'),evt(4,'visit','page','accessible'),
    evt(5,'visit','page','office','2026-11-25T00:00:00Z'),
  ];
  const r=aggregateAnalytics(events,7,day);
  assert.deepEqual(r.totals,{sessions:4,engaged:3,intent:2,converted:1,bookings:1,messages:1});
  assert.equal(r.categories.engagement.automation_started,1);
  assert.equal(r.categories.intent.booking,1);
  assert.equal(r.surfaces.office,3);assert.equal(r.surfaces.booking,1);
  assert.equal(r.trend.at(-1).converted,1);assert.equal(r.trend.length,7);
  assert.equal(r.from,'2026-12-24');
  assert.equal(aggregateAnalytics(events,90,day).totals.sessions,5);
});
test('empty and sample reports are valid; sample data never touches collector',()=>{
  const empty=aggregateAnalytics([],30,day);
  assert.equal(empty.totals.converted,0);assert.equal(empty.trend.length,30);
  assert.equal(empty.categories.location.shelf,0);
  const sample=sampleAnalyticsEvents(day);
  assert.ok(sample.every(e=>allowedEvent(e.surface,e.event,e.target)));
  const report=aggregateAnalytics(sample,30,day);
  assert.ok(report.totals.sessions>report.totals.converted&&report.totals.converted>0);
  assert.ok(aggregateAnalytics(sample,7,day).totals.sessions<report.totals.sessions);
});
test('schema candidate has every event code, insert-only public and owner-specific reads',()=>{
  const sql=readFileSync(new URL('../docs/phase21-analytics-schema.sql',import.meta.url),'utf8');
  for(const [event,targets] of Object.entries(EVENTS)){
    assert.ok(sql.includes("event_name='"+event+"'"),event);
    for(const target of targets)assert.ok(sql.includes("'"+target+"'"),target);
  }
  assert.match(sql,/enable row level security/i);
  assert.match(sql,/grant insert\(session_id,surface,event_name,target\).* to anon/i);
  assert.match(sql,/revoke all on public\.neoevo_visitor_events from public, anon, authenticated/i);
  assert.match(sql,/app_metadata.*neoevo_analytics_admin/);
  assert.match(sql,/security invoker set search_path/i);
  assert.doesNotMatch(sql,/grant (select|update|delete) .* to anon/i);
});
