// Sends Web Push notifications to household members when a note, event or chore is added.
// Called only by the database trigger notify_push(); it checks a shared secret instead of a user login.
// Already deployed to the live home-hub project (verify_jwt = false). Kept here so the repo matches.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const fmtDate = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: true });
  const { data: cfg } = await sb.from('push_config').select('*').eq('id', 1).single();
  if (!cfg || req.headers.get('x-hub-secret') !== cfg.hook_secret) return json({ error: 'forbidden' }, 403);

  const { kind, row } = await req.json();
  const { data: people } = await sb.from('profiles').select('id,name').eq('approved', true);
  const name = (id: string) => people?.find((p) => p.id === id)?.name ?? 'Someone';
  const others = (id: string | null) => (people ?? []).filter((p) => p.id !== id).map((p) => p.id);

  let to: string[] = [];
  let title = '';
  let body = '';
  let tag = '';
  if (kind === 'notes') {
    to = [row.to_user];
    title = `Note from ${name(row.from_user)}`;
    body = row.body;
    tag = 'note-' + row.id;
  } else if (kind === 'events') {
    to = others(row.created_by);
    title = `${name(row.created_by)} added an event`;
    body = `${row.title} \u00b7 ${fmtDate(row.date)}${row.time ? ' ' + row.time : ''}`;
    tag = 'event-' + row.id;
  } else if (kind === 'chores') {
    const who = (people ?? []).find((p) => p.name.toLowerCase() === String(row.who ?? '').toLowerCase());
    if (!who || who.id === row.created_by) return json({ sent: 0, tried: 0 });
    to = [who.id];
    title = `${name(row.created_by)} gave you a chore`;
    body = row.title;
    tag = 'chore-' + row.id;
  } else {
    return json({ sent: 0, tried: 0 });
  }

  webpush.setVapidDetails('https://himutblvibrjfigjmnzn.supabase.co', cfg.vapid_public, cfg.vapid_private);
  const { data: subs } = await sb.from('push_subscriptions').select('*').in('user_id', to);
  const payload = JSON.stringify({ title, body, tag });
  let sent = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } },
        payload,
        { TTL: 86400, urgency: 'normal' },
      );
      sent++;
    } catch (e) {
      // 404/410 means the device unsubscribed or the app was removed
      if (e.statusCode === 404 || e.statusCode === 410) {
        await sb.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
      } else {
        console.error('push failed', e.statusCode, e.body);
      }
    }
  }));
  return json({ sent, tried: subs?.length ?? 0 });
});
