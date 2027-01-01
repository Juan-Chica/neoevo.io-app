import { test } from 'node:test';
import assert from 'node:assert/strict';
import { businessNow, changeMonth, formatTime, getOpenSlots, monthCells } from '../src/Components/booking/bookingCalendar.js';
import { loadBookingOptions, loadReservedTimes, requestConsultation } from '../src/Components/booking/bookingApi.js';

const availability = [
  { day_of_week: 'Wednesday', is_open: true, start_time: '09:00:00', end_time: '11:00:00' },
  { day_of_week: 'Thursday', is_open: false },
];
const now = {date: '2026-12-30', time: '09:12'};

test('calendar month navigation, leap year, Eastern date and time', () => {
  assert.equal(changeMonth('2026-12', 1), '2027-01');
  assert.equal(monthCells('2028-02').filter(Boolean).length,29);
  assert.deepEqual(businessNow(new Date('2026-12-31T02:15:00Z')), {date:'2026-12-30',time:'21:15'});
  assert.deepEqual(businessNow(new Date('2027-07-01T02:15:00Z')), {date:'2027-06-30',time:'22:15'});
  assert.equal(formatTime('00:30'),'12:30 AM');
  assert.equal(formatTime('13:30'),'1:30 PM');
});
test('closed dates, booked times and same-day elapsed slots are excluded', () => {
  assert.deepEqual(getOpenSlots('2026-12-30',availability,['10:00'],now),['09:30','10:30']);
  assert.deepEqual(getOpenSlots('2026-12-31',availability,[],now),[]);
  assert.deepEqual(getOpenSlots('2026-12-23',availability,[],now),[]);
  assert.deepEqual(getOpenSlots('2027-01-06',availability,[],now),['09:00','09:30','10:00','10:30']);
});

const draft = { service_id:'service-1', customer_name:' Test User ',customer_email:'test@example.invalid',
  customer_phone:'',booking_date:'2027-01-06',booking_time:'09:30',notes:'Test only' };
function fakeClient({reserved=[],readError=false,insertError=null,emailError=false,emailData={success:true},rejectInsert=false}={}) {
  const writes=[],emails=[];
  const client={
    from(table) {
      return {
        select() {return this;},eq(){return this;},order(){return Promise.resolve({data:[{id:'service-1',name:'Website'}],error:null});},
        neq(){return Promise.resolve({data:reserved.map(booking_time=>({booking_time})),error:readError?{message:'offline'}:null});},
        then(resolve){return Promise.resolve({data:availability,error:null}).then(resolve);},
        async insert(data){writes.push(data);if(rejectInsert)throw Error('offline');return insertError?{error:insertError,status:409}:{error:null,status:201};},
      };
    },
    functions:{async invoke(name, {body}) {emails.push({name,body});return {error:emailError?{}:null,data:emailData};}},
  };
  return {client,writes,emails};
}
test('booking options and public availability return only scheduling data', async()=>{
 const {client}=fakeClient({reserved:['09:00:00']});
 assert.equal((await loadBookingOptions(client)).services[0].name,'Website');
 assert.deepEqual(await loadReservedTimes('2027-01-06',client),['09:00']);
});
test('a new request uses existing pending booking and confirmation email contract',async()=>{
 const {client,writes,emails}=fakeClient();
 assert.deepEqual(await requestConsultation(draft,'Website',client),{status:'success',emailSent:true});
 assert.equal(writes.length,1);assert.equal(writes[0][0].customer_name,'Test User');
 assert.equal(writes[0][0].status,'pending');assert.equal(emails[0].name,'send-booking-email');
 assert.equal(emails[0].body.bookingTime,'09:30');
});
test('a reserved slot or failed availability check never writes or emails',async()=>{
 for(const params of [{reserved:['09:30:00']},{readError:true}]){
  const {client,writes,emails}=fakeClient(params);
  assert.ok(['unavailable','error'].includes((await requestConsultation(draft,'Website',client)).status));
  assert.equal(writes.length,0);assert.equal(emails.length,0);
 }
});
test('unique conflict and unknown insert outcome never send email',async()=>{
 for(const [params,status] of [[{insertError:{code:'23505'}},'unavailable'],[{rejectInsert:true},'uncertain']]){
  const {client,writes,emails}=fakeClient(params);
  assert.equal((await requestConsultation(draft,'Website',client)).status,status);assert.equal(writes.length,1);assert.equal(emails.length,0);
 }
});
test('email errors preserve saved booking instead of retrying the insert',async()=>{
 for(const options of [{emailError:true},{emailData:{success:false}},{emailData:{error:'delivery failed'}}]){
  const {client,writes,emails}=fakeClient(options);
  assert.deepEqual(await requestConsultation(draft,'Website',client),{status:'success',emailSent:false});
  assert.equal(writes.length,1);assert.equal(emails.length,1);
 }
});
