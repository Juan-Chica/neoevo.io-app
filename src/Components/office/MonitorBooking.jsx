import { useEffect, useRef, useState } from 'react';
import { loadBookingOptions, loadReservedTimes, requestConsultation } from '../booking/bookingApi';
import { businessNow, changeMonth, dateLabel, formatTime, getOpenSlots, monthCells, monthLabel, weekdays } from '../booking/bookingCalendar';
import {analytics} from '../analytics/analyticsClient';
import MonitorIcon from './MonitorIcon';
import './MonitorBooking.css';

const emptyDraft = {
  service_id: '', booking_date: '', booking_time: '', customer_name: '',
  customer_email: '', customer_phone: '', notes: '',
};

export default function MonitorBooking({ booking, onChange, onContact }) {
  const state = booking || {};
  const draft = state.draft || emptyDraft;
  const step = state.step || 'schedule';
  const status = state.status || 'editing';
  const now = businessNow();
  const month = state.month || draft.booking_date.slice(0, 7) || now.date.slice(0, 7);
  const [options, setOptions] = useState({ status: 'loading', services: [], availability: [] });
  const [reserved, setReserved] = useState({ date: '', status: 'idle', times: [] });
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [slotsAttempt, setSlotsAttempt] = useState(0);
  const submitLock = useRef(false);
  const stepHeading = useRef(null);
  const resultHeading = useRef(null);
  const date = draft.booking_date;
  const editable = status === 'editing';

  useEffect(() => {
    if (!editable) return;
    let active = true;
    loadBookingOptions().then(data => {
      if (active) setOptions({ status: 'ready', ...data });
    }).catch(() => {
      if (active) setOptions({ status: 'error', services: [], availability: [] });
    });
    return () => { active = false; };
  }, [optionsAttempt, editable]);

  useEffect(() => {
    if (!date || !editable) return;
    let active = true;
    loadReservedTimes(date).then(times => {
      if (active) setReserved({ date, status: 'ready', times });
    }).catch(() => {
      if (active) setReserved({ date, status: 'error', times: [] });
    });
    return () => { active = false; };
  }, [date, slotsAttempt, editable]);

  useEffect(() => {
    if (status === 'editing') return;
    const heading = resultHeading.current;
    heading?.closest('.monitor-scroll')?.scrollTo({ top: 0, behavior: 'instant' });
    heading?.focus({ preventScroll: true });
  }, [status]);

  const update = patch => onChange({ ...state, ...patch });
  const field = (name, value) => update({ draft: { ...draft, [name]: value }, error: '' });
  const selectDate = value => {
    if (value === date) return;
    setReserved({ date: value, status: 'loading', times: [] });
    update({ draft: { ...draft, booking_date: value, booking_time: '' }, error: '' });
  };
  const retryOptions = () => { setOptions({ status: 'loading', services: [], availability: [] }); setOptionsAttempt(n => n + 1); };
  const retrySlots = () => { setReserved({ date, status: 'loading', times: [] }); setSlotsAttempt(n => n + 1); };
  const service = options.services.find(item => String(item.id) === draft.service_id);
  const slotsReady = reserved.date === date && reserved.status === 'ready' && options.status === 'ready';
  const slots = slotsReady ? getOpenSlots(date, options.availability, reserved.times, now) : [];
  const canContinue = Boolean(service && date && slots.includes(draft.booking_time));

  function changeStep(next) {
    update({ step: next, error: '' });
    // Bring the new step back into the same monitor's reading area, not the page.
    requestAnimationFrame(() => {
      stepHeading.current?.closest('.monitor-scroll')?.scrollTo({ top: 0, behavior: 'instant' });
      stepHeading.current?.focus({ preventScroll: true });
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current || status !== 'editing') return;
    if (!canContinue || !getOpenSlots(date, options.availability, reserved.times).includes(draft.booking_time)) {
      update({ step: 'schedule', error: 'Choose an available appointment time before submitting.' });
      return;
    }
    if (!draft.customer_name.trim()) {
      update({ error: 'Enter your name.' });
      return;
    }
    submitLock.current = true;
    const summary = { service: service.name, date, time: draft.booking_time };
    update({ status: 'submitting', error: '' });
    let result;
    try { result = await requestConsultation({ ...draft, service_id: service.id }, service.name); }
    catch { result = { status: 'uncertain' }; }
    submitLock.current = false;

    if (result.status === 'success') {
      analytics.track('office','conversion','booking_saved');
      onChange({ status: 'success', summary, emailSent: result.emailSent });
    } else if (result.status === 'uncertain') {
      onChange({ status: 'uncertain', summary });
    } else if (result.status === 'unavailable') {
      retrySlots();
      onChange({ ...state, status: 'editing', step: 'schedule', draft: { ...draft, booking_time: '' }, error: 'That time is no longer available. Choose another time.' });
    } else {
      onChange({ ...state, status: 'editing', error: result.message });
    }
  }

  const reset = () => {
    setOptions({ status: 'loading', services: [], availability: [] });
    setReserved({ date: '', status: 'idle', times: [] });
    onChange({});
  };

  if (status === 'submitting') return <div className="booking-panel booking-result" role="status" aria-live="polite"><h3 ref={resultHeading} tabIndex={-1}>Sending your request…</h3><p>We’re saving your appointment and sending the confirmation. You can return to this monitor to view the result.</p></div>;
  if (status === 'success' || status === 'uncertain') return <div className="booking-panel booking-result" role="status">
    <span className="booking-result-icon"><MonitorIcon name={status === 'success' ? 'check' : 'calendar'}/></span>
    <h3 ref={resultHeading} tabIndex={-1}>{status === 'success' ? 'Consultation requested' : 'Request status unknown'}</h3>
    <p>{status === 'success' ? 'Your appointment request is saved and pending confirmation.' : 'We could not verify whether your request was saved. Contact NeoEvo before submitting another request.'}</p>
    {state.summary && <div className="booking-summary"><strong>{state.summary.service}</strong><span>{dateLabel(state.summary.date)}</span><span>{formatTime(state.summary.time)} Eastern time</span></div>}
    {status === 'success' && <><p className="booking-note">{state.emailSent ? 'Confirmation email sent.' : 'Your request is saved, but we could not confirm email delivery. Contact NeoEvo if you need a copy.'}</p><button type="button" className="monitor-primary-button" onClick={reset}>Book another consultation</button></>}
    {status === 'uncertain' && <button type="button" onClick={onContact}>Contact NeoEvo</button>}
  </div>;

  return <div className="booking-panel">
    <div className="booking-steps" aria-label="Booking progress"><span aria-current={step === 'schedule' ? 'step' : undefined}>1 · Date &amp; time</span><span aria-current={step === 'details' ? 'step' : undefined}>2 · Your details</span></div>
    {state.error && <p className="booking-error" role="alert">{state.error}</p>}
    {step === 'schedule' ? <>
      <h3 ref={stepHeading} tabIndex={-1}>Schedule a consultation</h3>
      <p className="booking-note">Choose a service and a time. All appointments use Eastern time.</p>
      {options.status === 'loading' ? <p role="status">Loading services and business hours…</p> : options.status === 'error' ? <><p className="booking-error" role="alert">We couldn’t load booking options.</p><button type="button" onClick={retryOptions}>Retry</button></> : options.services.length === 0 ? <p role="status">No bookable services are available right now.</p> : <>
        <div className="booking-field"><label htmlFor="office-booking-service">Service</label><select id="office-booking-service" value={draft.service_id} onChange={event => field('service_id', event.target.value)}><option value="">Choose a service</option>{options.services.map(item => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></div>
        <div className="booking-calendar">
          <div className="booking-month"><button type="button" aria-label="Previous month" disabled={month <= now.date.slice(0, 7)} onClick={() => update({ month: changeMonth(month, -1) })}>‹</button><strong aria-live="polite">{monthLabel(month)}</strong><button type="button" aria-label="Next month" onClick={() => update({ month: changeMonth(month, 1) })}>›</button></div>
          <div className="booking-days">{weekdays.map(day => <span className="booking-weekday" key={day} title={day}>{day.slice(0, 2)}</span>)}{monthCells(month).map((value, i) => value ? <button type="button" key={value} disabled={!getOpenSlots(value, options.availability, [], now).length} aria-label={dateLabel(value)} aria-pressed={date === value} onClick={() => selectDate(value)}>{Number(value.slice(-2))}</button> : <span key={'blank-'+i}/>)}</div>
          <div className="booking-calendar-note"><span><i/>Office open</span><span>Unavailable dates are disabled</span></div>
        </div>
        {date && <div className="booking-times"><h3>Available times</h3><p className="booking-note">{dateLabel(date)} · Eastern time</p>
          {reserved.date !== date || reserved.status === 'loading' ? <p role="status">Checking available times…</p> : reserved.status === 'error' ? <><p className="booking-error" role="alert">Couldn’t check availability. No times can be selected yet.</p><button type="button" onClick={retrySlots}>Retry</button></> : slots.length ? <div className="booking-time-grid">{slots.map(time => <button type="button" key={time} aria-pressed={draft.booking_time === time} onClick={() => field('booking_time', time)}>{formatTime(time)}</button>)}</div> : <p role="status">No times remain on this date. Choose another day.</p>}
        </div>}
        <button type="button" className="monitor-primary-button booking-next" disabled={!canContinue} onClick={() => changeStep('details')}>Continue <MonitorIcon name="arrow"/></button>
      </>}
    </> : <>
      <h3 ref={stepHeading} tabIndex={-1}>Your business details</h3>
      <div className="booking-summary"><strong>{service?.name || 'Selected service'}</strong><span>{dateLabel(date)}</span><span>{formatTime(draft.booking_time)} Eastern time</span><button type="button" onClick={() => changeStep('schedule')}>Edit date &amp; time</button></div>
      {options.status === 'error' || reserved.status === 'error' ? <><p className="booking-error" role="alert">Availability could not be verified. Go back to check the date and time.</p><button type="button" onClick={() => { retryOptions(); retrySlots(); changeStep('schedule'); }}>Check availability</button></> : !canContinue && <p className="booking-note" role="status">{options.status === 'loading' || !slotsReady ? 'Verifying availability…' : 'This appointment is no longer available. Edit the date and time.'}</p>}
      <form onSubmit={submit} className="booking-details">
        <label className="booking-field">Your name<input name="customer_name" autoComplete="name" value={draft.customer_name} onChange={e => field('customer_name',e.target.value)} required maxLength={120}/></label>
        <label className="booking-field">Business email<input name="customer_email" type="email" autoComplete="email" value={draft.customer_email} onChange={e => field('customer_email',e.target.value)} required maxLength={254}/></label>
        <label className="booking-field">Phone number (optional)<input name="customer_phone" type="tel" autoComplete="tel" value={draft.customer_phone} onChange={e => field('customer_phone',e.target.value)} maxLength={40}/></label>
        <label className="booking-field">Tell us about your business (optional)<textarea name="notes" value={draft.notes} onChange={e => field('notes',e.target.value)} rows={3} maxLength={2000}/></label>
        <p className="booking-note">We’ll use these details to contact you about your consultation. Your request is pending until confirmed.</p>
        <button type="submit" className="monitor-primary-button booking-next" disabled={!canContinue}>Request consultation <MonitorIcon name="arrow"/></button>
      </form>
    </>}
  </div>;
}
