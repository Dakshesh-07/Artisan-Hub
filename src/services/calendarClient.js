// Google Calendar API v3 client (read-only, public calendars)
// Configure env:
// - VITE_GOOGLE_CALENDAR_API_KEY
// - VITE_GCAL_CALENDAR_ID (e.g., primary or a public calendar id like abc123@group.calendar.google.com)

const API_KEY = import.meta.env.VITE_GOOGLE_CALENDAR_API_KEY;
const CAL_ID = import.meta.env.VITE_GCAL_CALENDAR_ID;
const USE_GCAL = (import.meta.env.VITE_FESTIVE_USE_GCAL || '0') === '1';
const USE_OAUTH = (import.meta.env.VITE_FESTIVE_USE_GCAL_OAUTH || '0') === '1';

export function calendarAvailable() {
  if (!USE_GCAL) return false;
  if (USE_OAUTH) return true; // server handles auth
  return Boolean(API_KEY && CAL_ID);
}

function toISO(d) {
  if (typeof d === 'string') return new Date(d).toISOString();
  return d.toISOString();
}

function normalizeEvent(ev) {
  // start/end may be date (all-day) or dateTime
  const startRaw = ev.start?.dateTime || ev.start?.date;
  const endRaw = ev.end?.dateTime || ev.end?.date;
  const start = startRaw ? new Date(startRaw) : null;
  const end = endRaw ? new Date(endRaw) : null;
  return {
    id: ev.id,
    summary: ev.summary || '(No title)',
    description: ev.description || '',
    location: ev.location || '',
    htmlLink: ev.htmlLink || '',
    start,
    end,
    allDay: Boolean(ev.start?.date && !ev.start?.dateTime),
    raw: ev
  };
}

export async function fetchCalendarEvents({
  timeMin,
  timeMax,
  maxResults = 20,
  q
} = {}) {
  if (!calendarAvailable()) throw new Error('Calendar not enabled');
  const now = new Date();

  if (USE_OAUTH) {
    // Use backend OAuth proxy
    const params = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: String(maxResults)
    });
    params.set('timeMin', toISO(timeMin || now));
    params.set('timeMax', toISO(timeMax || new Date(now.getTime() + 1000*60*60*24*120)));
    if (q) params.set('q', q);
    const resp = await fetch(`/api/gcal/events?${params.toString()}`, { credentials: 'include' });
    if (resp.status === 401) {
      throw new Error('Not connected');
    }
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Server calendar error ${resp.status}: ${text}`);
    }
    const json = await resp.json();
    const items = (json.items || []).filter(ev => ev.status === 'confirmed');
    return items.map(normalizeEvent);
  }

  // API Key (public calendar) mode
  const params = new URLSearchParams({
    key: API_KEY,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(maxResults)
  });
  params.set('timeMin', toISO(timeMin || now));
  params.set('timeMax', toISO(timeMax || new Date(now.getTime() + 1000*60*60*24*120)));
  if (q) params.set('q', q);
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CAL_ID)}/events?${params.toString()}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Google Calendar error ${resp.status}: ${text}`);
  }
  const json = await resp.json();
  const items = (json.items || []).filter(ev => ev.status === 'confirmed');
  return items.map(normalizeEvent);
}

// Dev helpers
if (typeof window !== 'undefined') {
  window._gcalFetch = fetchCalendarEvents;
  window._gcalConnect = () => {
    const w = window.open('/api/gcal/auth/start', 'gcal_oauth', 'width=520,height=640');
    return w;
  };
}
