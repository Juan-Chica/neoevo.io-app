import { supabase } from '../../lib/supabaseClient.js';

// Use the same database and email function as /book. No new tables or writes
// to business settings, and no customer details returned by availability reads.
export async function loadBookingOptions(client = supabase) {
  const [services, availability] = await Promise.all([
    client.from('services').select('id,name').eq('active', true).order('created_at', { ascending: true }),
    client.from('availability').select('day_of_week,is_open,start_time,end_time'),
  ]);
  if (services.error || availability.error) throw new Error('Booking options could not be loaded.');
  return { services: services.data || [], availability: availability.data || [] };
}

export async function loadReservedTimes(date, client = supabase) {
  const { data, error } = await client.from('bookings')
    .select('booking_time').eq('booking_date', date).neq('status', 'cancelled');
  if (error) throw new Error('Availability could not be checked.');
  return (data || []).map(row => String(row.booking_time).slice(0, 5));
}

export async function requestConsultation(form, serviceName, client = supabase) {
  // Check again at submission, rather than trusting a previously loaded calendar.
  let reserved;
  try { reserved = await loadReservedTimes(form.booking_date, client); }
  catch { return { status: 'error', message: 'We could not verify availability. Please try again.' }; }
  if (reserved.includes(form.booking_time)) return { status: 'unavailable' };

  const payload = {
    service_id: form.service_id,
    customer_name: form.customer_name.trim(),
    customer_email: form.customer_email.trim(),
    customer_phone: form.customer_phone.trim(),
    booking_date: form.booking_date,
    booking_time: form.booking_time,
    notes: form.notes.trim(),
    status: 'pending',
  };
  // A successful insert is the booking, even if email delivery fails afterward.
  // The existing database remains responsible for enforcing write permissions
  // and any unique-slot constraint.
  let insert;
  try { insert = await client.from('bookings').insert([payload]); }
  catch { return { status: 'uncertain' }; }
  if (insert.error?.code === '23505') return { status: 'unavailable' };
  if (insert.error) {
    if (!insert.status || insert.status === 0 || insert.status >= 500) return { status: 'uncertain' };
    return { status: 'error', message: 'Your request could not be saved. Please try again or contact NeoEvo.' };
  }
  let emailSent = false;
  try {
    const result = await client.functions.invoke('send-booking-email', {
      body: {
        customerName: payload.customer_name,
        customerEmail: payload.customer_email,
        serviceName,
        bookingDate: payload.booking_date,
        bookingTime: payload.booking_time,
        notes: payload.notes,
      },
    });
    emailSent = !result.error && result.data?.success !== false && !result.data?.error;
  } catch { /* Booking has already been saved; never submit it again for email. */ }
  return { status: 'success', emailSent };
}
