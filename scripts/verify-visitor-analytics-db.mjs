import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
try{
 await db.exec(`
 create role anon nologin;
 create role authenticated nologin;
 create schema auth;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema auth to anon,authenticated;
 grant execute on function auth.jwt() to anon,authenticated;
 `);
 const schema=await readFile(new URL('../docs/phase21-analytics-schema.sql',import.meta.url),'utf8');
 await db.exec(schema);
 const id='aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
 const id2='aaaaaaaa-aaaa-4aaa-8aaa-000000000002';
 await db.exec('set role anon');
 await db.exec(`insert into public.neoevo_visitor_events(session_id,surface,event_name,target) values ('${id}','office','visit','page'),('${id}','office','location','left'),('${id}','office','intent','booking'),('${id}','office','conversion','booking_saved'),('${id}','booking','conversion','booking_saved'),('${id2}','office','visit','page'),('${id2}','office','engagement','automation_started');`);
 await assert.rejects(db.exec(`insert into public.neoevo_visitor_events(session_id,surface,event_name,target) values ('${id}','office','visit','page')`),/duplicate key/i);
 await assert.rejects(db.exec(`insert into public.neoevo_visitor_events(session_id,surface,event_name,target) values ('${id}','office','intent','private@email.invalid')`),/check constraint/i);
 await assert.rejects(db.exec(`insert into public.neoevo_visitor_events(session_id,surface,event_name,target,received_at) values ('${id}','office','intent','call','2020-01-01')`),/permission denied/i);
 await assert.rejects(db.exec('select * from public.neoevo_visitor_events'),/permission denied/i);
 await assert.rejects(db.exec('delete from public.neoevo_visitor_events'),/permission denied/i);
 await assert.rejects(db.exec("update public.neoevo_visitor_events set target='page'"),/permission denied/i);
 await assert.rejects(db.exec('select public.neoevo_visitor_report(7)'),/permission denied/i);
 console.log('Anon insert-only, finite allowlist, server timestamp, duplicates and no read/delete/update/report PASS');
 await db.exec('reset role; set role authenticated');
 await db.exec(`set request.jwt.claims='{"app_metadata":{},"user_metadata":{"neoevo_analytics_admin":true}}'`);
 assert.equal((await db.query('select count(*)::int as n from public.neoevo_visitor_events')).rows[0].n,0);
 await assert.rejects(db.exec('select public.neoevo_visitor_report(7)'),/owner access required/i);
 await assert.rejects(db.exec(`insert into public.neoevo_visitor_events(session_id,surface,event_name,target) values ('${id}','office','intent','call')`),/permission denied/i);
 console.log('Non-owner authenticated cannot read/insert/report; user_metadata cannot escalate PASS');
 await db.exec(`set request.jwt.claims='{"app_metadata":{"neoevo_analytics_admin":true}}'`);
 for(const days of [7,30,90]){
   const report=(await db.query('select public.neoevo_visitor_report($1) as report',[days])).rows[0].report;
   assert.equal(report.days,days);assert.equal(report.trend.length,days);
   assert.deepEqual(report.totals,{sessions:2,engaged:2,intent:1,converted:1,bookings:1,messages:0});
   assert.equal(report.categories.location.left,1);
   assert.equal(report.categories.conversion.booking_saved,1);
   assert.equal(report.categories.engagement.automation_started,1);
   assert.equal(report.surfaces.booking,1);
 }
 await assert.rejects(db.exec('select public.neoevo_visitor_report(400)'),/unsupported date range/i);
 console.log('Owner-specific permission and 7/30/90-day unique-session rollups PASS');
 await db.exec('reset role; delete from public.neoevo_visitor_events; set role authenticated');
 const empty=(await db.query('select public.neoevo_visitor_report(7) as report')).rows[0].report;
 assert.equal(empty.totals.sessions,0);assert.equal(empty.categories.location.left,0);assert.equal(empty.trend.length,7);
 console.log('Empty result structure PASS. PostgreSQL-compatible local emulator only; no remote writes.');
}finally{await db.close();}
