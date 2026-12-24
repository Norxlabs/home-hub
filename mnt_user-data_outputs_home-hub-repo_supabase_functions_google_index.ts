// Google Calendar link for Home Hub.
//  - Import (pull): copies events from the calendars you switch on into the hub.
//  - Send (push): copies events created in the hub into the Google calendar you choose.
//  - Edit/delete: changes to imported events made in the hub are written back to Google.
// Routes: /connect, /callback, /sync, /disconnect, /push-event, /update-event, /delete-event.
// Credentials live in the google_config table (server-only); nothing secret is in this file.
// Already deployed to the live home-hub project (verify_jwt = false). Kept here so the repo matches.
import { createClient } from 'npm:@supabase/supabase-js@2';

const BASE = Deno.env.get('SUPABASE_URL')!;
const sb = createClient(BASE, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const FN = `${BASE}/functions/v1/google`;
const SCOPES = 'openid email https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' };
const AUTHJ = (t: string) => ({ Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' });
const CAL = (id: string) => `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(id)}/events`;

const cfg = async () => (await sb.from('google_config').select('*').eq('id', 1).single()).data;

// Returns the signed-in household member's id, or null.
async function userFrom(req: Request): Promise<string | null> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
  if (!token) return null;
  const { data } = await sb.auth.getUser(token);
  if (!data?.user) return null;
  const { data: p } = await sb.from('profiles').select('id,approved').eq('id', data.user.id).single();
  return p?.approved ? (p.id as string) : null;
}

async function hookOk(req: Request) {
  const { data: pc } = await sb.from('push_config').select('hook_secret').eq('id', 1).single();
  const secret = req.headers.get('x-hub-secret');
  return !!(secret && pc && secret === pc.hook_secret);
}

// ---------- Import: Google -> hub ----------

// Turns Google events into rows for the events table. All-day events spanning several days become one row per day.
// canEdit says whether the hub may write changes back; multi-day rows are never editable from the hub.
function mapEvents(items: any[], canEdit: boolean) {
  const rows: any[] = [];
  const now = new Date().toISOString();
  for (const g of items) {
    if (g.status === 'cancelled') continue;
    const title = g.summary || '(no title)';
    const updated = g.updated ?? now;
    const created = g.created ?? updated;
    if (g.start?.date) {
      const start = new Date(g.start.date + 'T12:00:00Z');
      const end = new Date((g.end?.date ?? g.start.date) + 'T12:00:00Z');
      const days = Math.min(31, Math.max(1, Math.round((end.getTime() - start.getTime()) / 864e5)));
      for (let i = 0; i < days; i++) {
        const d = new Date(start.getTime() + i * 864e5).toISOString().slice(0, 10);
        rows.push({
          ext_id: days === 1 ? g.id : `${g.id}:${d}`, title, date: d, time: '', editable: canEdit && days === 1,
          created_at: created, updated_at: updated,
        });
      }
    } else if (g.start?.dateTime) {
      rows.push({
        ext_id: g.id, title, date: g.start.dateTime.slice(0, 10), time: g.start.dateTime.slice(11, 16),
        editable: canEdit, created_at: created, updated_at: updated,
      });
    }
  }
  return rows;
}

async function accessToken(a: any, c: any) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: FORM,
    body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, refresh_token: a.refresh_token, grant_type: 'refresh_token' }),
  });
  const t = await r.json();
  if (!r.ok) {
    throw new Error(t.error === 'invalid_grant'
      ? 'Access was revoked or expired. Disconnect and connect again.'
      : (t.error_description ?? t.error ?? 'token refresh failed'));
  }
  return t.access_token as string;
}

async function gget(token: string, url: string) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`Google API ${r.status}`);
  return r.json();
}

// Adds new or changed events and removes ones that disappeared from Google. Unchanged rows are left alone.
async function applyEvents(a: any, calId: string, rows: any[], minD: string) {
  const { data: ex } = await sb.from('events').select('id,ext_id,title,date,time,editable').eq('cal_id', calId).gte('date', minD).limit(5000);
  const have = new Map((ex ?? []).map((e: any) => [e.ext_id, e]));
  const seen = new Set<string>();
  const up: any[] = [];
  for (const r of rows) {
    seen.add(r.ext_id);
    const e: any = have.get(r.ext_id);
    if (!e || e.title !== r.title || e.date !== r.date || (e.time ?? '') !== r.time || e.editable !== r.editable) {
      up.push({ ...r, source: 'google', cal_id: calId, owner_id: a.user_id, created_by: a.user_id, updated_by: a.user_id });
    }
  }
  const gone = (ex ?? []).filter((e: any) => !seen.has(e.ext_id)).map((e: any) => e.id);
  for (let i = 0; i < up.length; i += 200) {
    await sb.from('events').upsert(up.slice(i, i + 200), { onConflict: 'cal_id,ext_id' });
  }
  for (let i = 0; i < gone.length; i += 200) {
    await sb.from('events').delete().in('id', gone.slice(i, i + 200));
  }
}

// ---------- Send: hub -> Google ----------

const nextDay = (d: string) => new Date(new Date(d + 'T12:00:00Z').getTime() + 864e5).toISOString().slice(0, 10);

// Google event body for a hub event. Timed events last one hour; the hub does not track length.
function toGoogle(e: any, tz: string) {
  const body: any = { summary: e.title, extendedProperties: { private: { hubEventId: e.id } } };
  if (e.time) {
    const t = String(e.time).slice(0, 5);
    const end = new Date(`${e.date}T${t}:00Z`);
    end.setUTCHours(end.getUTCHours() + 1);
    body.start = { dateTime: `${e.date}T${t}:00`, timeZone: tz };
    body.end = { dateTime: end.toISOString().slice(0, 19), timeZone: tz };
  } else {
    body.start = { date: e.date };
    body.end = { date: nextDay(e.date) };
  }
  return body;
}

// Creates the Google copy, or updates it if one is already linked. Returns the Google event id.
async function pushOne(token: string, gcal: string, tz: string, e: any, gId?: string | null) {
  const body = JSON.stringify(toGoogle(e, tz));
  if (gId) {
    const r = await fetch(`${CAL(gcal)}/${gId}`, { method: 'PUT', headers: AUTHJ(token), body });
    if (r.ok) return gId;
    if (r.status !== 404 && r.status !== 410) throw new Error(`Google API ${r.status}`);
  }
  const r = await fetch(CAL(gcal), { method: 'POST', headers: AUTHJ(token), body });
  if (!r.ok) throw new Error(`Google API ${r.status}`);
  const j = await r.json();
  await sb.from('google_pushed').upsert({ event_id: e.id, gcal, g_id: j.id }, { onConflict: 'event_id,gcal' });
  return j.id as string;
}

const tokenOf = async (a: any, cache: Map<string, string>, c: any) => {
  if (!cache.has(a.id)) cache.set(a.id, await accessToken(a, c));
  return cache.get(a.id)!;
};

// Calendars that receive hub events: one per Google calendar, even if two accounts picked the same one.
async function targets() {
  const { data } = await sb.from('google_calendars')
    .select('id,cal_id,account_id,google_accounts!inner(id,tz,refresh_token,can_push)')
    .eq('write_target', true).eq('google_accounts.can_push', true);
  const seen = new Set<string>();
  const out: { gcal: string; acct: any }[] = [];
  for (const t of (data ?? []) as any[]) {
    if (seen.has(t.cal_id)) continue;
    seen.add(t.cal_id);
    out.push({ gcal: t.cal_id, acct: t.google_accounts });
  }
  return out;
}

// Safety net run during each sync: sends hub events that never made it (a failed call, a revoked token).
async function reconcile(token: string, a: any, cal: any) {
  const today = new Date().toISOString().slice(0, 10);
  const cutoff = new Date(Date.now() - 5 * 60e3).toISOString();
  const { data: evs } = await sb.from('events').select('id,title,date,time')
    .eq('source', 'hub').gte('date', today).gte('created_at', cal.write_since ?? '1970-01-01').lt('created_at', cutoff).limit(500);
  if (!evs?.length) return;
  const { data: have } = await sb.from('google_pushed').select('event_id').eq('gcal', cal.cal_id).in('event_id', evs.map((e: any) => e.id));
  const done = new Set((have ?? []).map((h: any) => h.event_id));
  for (const e of evs) if (!done.has(e.id)) await pushOne(token, cal.cal_id, a.tz, e);
}

async function syncAccount(accountId: string) {
  const c = await cfg();
  const { data: a } = await sb.from('google_accounts').select('*').eq('id', accountId).single();
  if (!a) return;
  try {
    const token = await accessToken(a, c);
    const cl = await gget(token, 'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader&maxResults=250');
    const COLS = 'id,cal_id,enabled,can_write,write_target,write_since';
    const { data: known } = await sb.from('google_calendars').select(COLS).eq('account_id', a.id);
    const byCal = new Map<string, any>((known ?? []).map((k: any) => [k.cal_id, k]));
    for (const item of cl.items ?? []) {
      const name = item.summaryOverride || item.summary || item.id;
      const color = item.backgroundColor ?? null;
      const can_write = item.accessRole === 'owner' || item.accessRole === 'writer';
      if (byCal.has(item.id)) {
        const row = byCal.get(item.id);
        await sb.from('google_calendars').update({ name, color, can_write }).eq('id', row.id);
        row.can_write = can_write;
      } else {
        // New calendars start switched off, so nothing private is shared until you pick the family calendar.
        const { data: n } = await sb.from('google_calendars')
          .insert({ account_id: a.id, cal_id: item.id, name, color, can_write, enabled: false })
          .select(COLS).single();
        if (n) byCal.set(n.cal_id, n);
      }
    }
    const min = new Date(Date.now() - 30 * 864e5);
    const max = new Date(Date.now() + 180 * 864e5);
    const minD = min.toISOString().slice(0, 10);
    for (const cal of byCal.values()) {
      // If two accounts both show the same shared calendar, only one of them imports it.
      const { data: dup } = await sb.from('google_calendars').select('id').eq('cal_id', cal.cal_id).eq('enabled', true).lt('id', cal.id).limit(1);
      if (!cal.enabled || dup?.length) {
        await sb.from('events').delete().eq('cal_id', cal.id);
        continue;
      }
      // Skip events that came from the hub in the first place, so they do not show up twice.
      const { data: pl } = await sb.from('google_pushed').select('g_id').eq('gcal', cal.cal_id);
      const mine = new Set((pl ?? []).map((x: any) => x.g_id));
      const items: any[] = [];
      let page = '';
      do {
        const q = new URLSearchParams({
          singleEvents: 'true', orderBy: 'startTime', maxResults: '2500',
          timeMin: min.toISOString(), timeMax: max.toISOString(), timeZone: a.tz,
        });
        if (page) q.set('pageToken', page);
        const j = await gget(token, `${CAL(cal.cal_id)}?${q}`);
        items.push(...(j.items ?? []));
        page = j.nextPageToken ?? '';
      } while (page);
      const canEdit = !!(a.can_push && cal.can_write);
      await applyEvents(a, cal.id, mapEvents(items.filter((i) => !mine.has(i.id)), canEdit), minD);
    }
    if (a.can_push) {
      for (const cal of byCal.values()) if (cal.write_target && cal.can_write) await reconcile(token, a, cal);
    }
    await sb.from('google_accounts').update({ last_sync: new Date().toISOString(), last_error: null }).eq('id', a.id);
  } catch (e) {
    await sb.from('google_accounts').update({ last_error: String((e as Error).message ?? e).slice(0, 200) }).eq('id', a.id);
  }
}

// ---------- Edit/delete imported events: hub -> Google ----------

// Finds the Google calendar and account behind an imported event, if the hub may change it.
async function eventContext(eventId: string) {
  const { data: ev } = await sb.from('events').select('id,title,date,time,ext_id,cal_id,source,editable').eq('id', eventId).maybeSingle();
  if (!ev || ev.source !== 'google' || !ev.editable) return null;
  const { data: cal } = await sb.from('google_calendars')
    .select('id,cal_id,can_write,google_accounts!inner(id,tz,refresh_token,can_push)').eq('id', ev.cal_id).maybeSingle();
  const acct = (cal as any)?.google_accounts;
  if (!cal || !cal.can_write || !acct?.can_push) return null;
  return { ev, gcal: cal.cal_id as string, acct };
}
const CANT = 'This event can\u2019t be changed from the hub. Change it in Google Calendar.';

async function updateEventRoute(req: Request) {
  const uid = await userFrom(req);
  if (!uid) return json({ error: 'unauthorized' }, 401);
  const { event_id, title, date, time } = await req.json().catch(() => ({}));
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || (time && !/^\d{2}:\d{2}/.test(time))) {
    return json({ error: 'Check the title, date and time.' }, 400);
  }
  const ctx = await eventContext(event_id);
  if (!ctx) return json({ error: CANT }, 400);
  const token = await accessToken(ctx.acct, await cfg());
  const url = `${CAL(ctx.gcal)}/${ctx.ev.ext_id}`;
  const cur = await gget(token, url);
  const tz = cur.start?.timeZone ?? ctx.acct.tz;
  const body: any = { summary: title };
  if (time) {
    // Moving a timed event keeps its original length.
    const t = String(time).slice(0, 5);
    let dur = 36e5;
    if (cur.start?.dateTime && cur.end?.dateTime) dur = Math.max(5 * 60e3, Date.parse(cur.end.dateTime) - Date.parse(cur.start.dateTime));
    const end = new Date(new Date(`${date}T${t}:00Z`).getTime() + dur);
    body.start = { dateTime: `${date}T${t}:00`, timeZone: tz, date: null };
    body.end = { dateTime: end.toISOString().slice(0, 19), timeZone: tz, date: null };
  } else {
    body.start = { date, dateTime: null, timeZone: null };
    body.end = { date: nextDay(date), dateTime: null, timeZone: null };
  }
  const r = await fetch(url, { method: 'PATCH', headers: AUTHJ(token), body: JSON.stringify(body) });
  if (!r.ok) return json({ error: `Google said no (${r.status}). Try again, or change it in Google Calendar.` }, 502);
  const g = await r.json();
  // Record who made the change so the other person sees it under "what's new".
  await sb.from('events').update({
    title, date, time: time ? String(time).slice(0, 5) : '',
    updated_at: g.updated ?? new Date().toISOString(), updated_by: uid,
  }).eq('id', ctx.ev.id);
  return json({ ok: true });
}

async function deleteEventRoute(req: Request) {
  const uid = await userFrom(req);
  if (!uid) return json({ error: 'unauthorized' }, 401);
  const { event_id } = await req.json().catch(() => ({}));
  const ctx = await eventContext(event_id);
  if (!ctx) return json({ error: CANT }, 400);
  const token = await accessToken(ctx.acct, await cfg());
  const r = await fetch(`${CAL(ctx.gcal)}/${ctx.ev.ext_id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok && r.status !== 404 && r.status !== 410) {
    return json({ error: `Google said no (${r.status}). Try again, or delete it in Google Calendar.` }, 502);
  }
  await sb.from('events').delete().eq('id', ctx.ev.id);
  return json({ ok: true });
}

// ---------- Routes ----------

async function connect(req: Request) {
  const uid = await userFrom(req);
  if (!uid) return json({ error: 'unauthorized' }, 401);
  const c = await cfg();
  if (!c?.client_id || !c?.client_secret) return json({ error: 'not_configured' }, 400);
  const { tz } = await req.json().catch(() => ({}));
  const nonce = crypto.randomUUID() + crypto.randomUUID();
  await sb.from('google_oauth_state').delete().lt('created_at', new Date(Date.now() - 3600e3).toISOString());
  await sb.from('google_oauth_state').insert({ nonce, user_id: uid, tz: typeof tz === 'string' && tz ? tz : 'UTC' });
  const q = new URLSearchParams({
    client_id: c.client_id, redirect_uri: `${FN}/callback`, response_type: 'code', scope: SCOPES,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state: nonce,
  });
  return json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q });
}

async function callback(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const err = u.searchParams.get('error');
  const c = await cfg();
  const back = (ok: boolean, msg = '') => c?.app_url
    ? Response.redirect(`${c.app_url}${c.app_url.includes('?') ? '&' : '?'}google=${ok ? 'connected' : 'error'}${msg ? '&msg=' + encodeURIComponent(msg) : ''}`, 302)
    : json({ ok, msg });
  if (err || !code || !state) return back(false, err ?? 'missing code');
  const { data: st } = await sb.from('google_oauth_state').select('*').eq('nonce', state).maybeSingle();
  if (!st || Date.now() - Date.parse(st.created_at) > 15 * 60e3) return back(false, 'That link expired. Try again.');
  await sb.from('google_oauth_state').delete().eq('nonce', state);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: FORM,
    body: new URLSearchParams({ code, client_id: c.client_id, client_secret: c.client_secret, redirect_uri: `${FN}/callback`, grant_type: 'authorization_code' }),
  });
  const t = await r.json();
  if (!r.ok || !t.id_token) return back(false, t.error_description ?? t.error ?? 'token exchange failed');
  const email = JSON.parse(atob(t.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email;
  const { data: ex } = await sb.from('google_accounts').select('id,refresh_token').eq('user_id', st.user_id).eq('email', email).maybeSingle();
  const refresh = t.refresh_token ?? ex?.refresh_token;
  if (!refresh) return back(false, 'Google did not return a refresh token. Remove Home Hub at myaccount.google.com/permissions and try again.');
  const can_push = String(t.scope ?? '').includes('auth/calendar.events');
  const { data: acct, error } = await sb.from('google_accounts')
    .upsert({ user_id: st.user_id, email, refresh_token: refresh, tz: st.tz, can_push, last_error: null }, { onConflict: 'user_id,email' })
    .select('id').single();
  if (error) return back(false, 'Could not save the account.');
  await syncAccount(acct.id);
  return back(true);
}

async function syncRoute(req: Request) {
  const c = await cfg();
  let q = sb.from('google_accounts').select('id');
  if (!(await hookOk(req))) {
    const uid = await userFrom(req);
    if (!uid) return json({ error: 'forbidden' }, 403);
    q = q.eq('user_id', uid);
  }
  if (!c?.client_id) return json({ synced: 0, note: 'not configured' });
  const ids = ((await q).data ?? []).map((x: any) => x.id);
  for (const id of ids) await syncAccount(id);
  return json({ synced: ids.length });
}

// Called by database triggers when a hub event is created, edited or deleted.
async function pushEventRoute(req: Request) {
  if (!(await hookOk(req))) return json({ error: 'forbidden' }, 403);
  const c = await cfg();
  if (!c?.client_id) return json({ pushed: 0 });
  const { op, row } = await req.json();
  const cache = new Map<string, string>();
  let n = 0;
  if (op === 'DELETE') {
    const { data: links } = await sb.from('google_pushed').select('gcal,g_id').eq('event_id', row.id);
    for (const l of links ?? []) {
      try {
        const { data: cals } = await sb.from('google_calendars')
          .select('google_accounts!inner(id,tz,refresh_token,can_push)')
          .eq('cal_id', l.gcal).eq('can_write', true).eq('google_accounts.can_push', true).limit(1);
        const a = (cals?.[0] as any)?.google_accounts;
        if (!a) continue;
        const r = await fetch(`${CAL(l.gcal)}/${l.g_id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${await tokenOf(a, cache, c)}` } });
        if (r.ok || r.status === 404 || r.status === 410) n++;
      } catch (e) {
        console.error('delete failed', (e as Error).message);
      }
    }
    await sb.from('google_pushed').delete().eq('event_id', row.id);
    return json({ deleted: n });
  }
  for (const t of await targets()) {
    try {
      const { data: m } = await sb.from('google_pushed').select('g_id').eq('event_id', row.id).eq('gcal', t.gcal).maybeSingle();
      await pushOne(await tokenOf(t.acct, cache, c), t.gcal, t.acct.tz, row, m?.g_id);
      n++;
    } catch (e) {
      console.error('push failed', (e as Error).message);
      await sb.from('google_accounts')
        .update({ last_error: ('Could not send an event: ' + (e as Error).message).slice(0, 200) }).eq('id', t.acct.id);
    }
  }
  return json({ pushed: n });
}

async function disconnect(req: Request) {
  const uid = await userFrom(req);
  if (!uid) return json({ error: 'unauthorized' }, 401);
  const { account_id } = await req.json().catch(() => ({}));
  const { data: a } = await sb.from('google_accounts').select('id,refresh_token').eq('id', account_id).eq('user_id', uid).maybeSingle();
  if (!a) return json({ error: 'not found' }, 404);
  await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: FORM, body: new URLSearchParams({ token: a.refresh_token }) }).catch(() => {});
  await sb.from('google_accounts').delete().eq('id', a.id); // also removes its calendars and imported events
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const route = new URL(req.url).pathname.replace(/\/+$/, '').split('/').pop();
  try {
    if (route === 'callback') return await callback(req);
    if (route === 'connect') return await connect(req);
    if (route === 'sync') return await syncRoute(req);
    if (route === 'push-event') return await pushEventRoute(req);
    if (route === 'update-event') return await updateEventRoute(req);
    if (route === 'delete-event') return await deleteEventRoute(req);
    if (route === 'disconnect') return await disconnect(req);
    return json({ error: 'not found' }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: 'server error' }, 500);
  }
});
