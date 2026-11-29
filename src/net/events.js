// Trạng thái sự kiện công khai do chủ dự án quản lý trong Supabase → public.p2d_event.
import { supabase } from './client.js';

let rows = new Map();
let loaded = false;
let pending = null;

export function managedEvent(id) { return rows.get(String(id)) || null; }

export function managedEventActive(id, now = new Date()) {
  if (!loaded) return undefined;
  const e = managedEvent(id);
  if (!e?.enabled) return false;
  const from = e.starts_at ? Date.parse(e.starts_at) : -Infinity;
  const to = e.ends_at ? Date.parse(e.ends_at) : Infinity;
  return now.getTime() >= from && now.getTime() < to;
}

export async function refreshManagedEvents() {
  if (pending) return pending;
  pending = (async () => {
    const { data, error } = await supabase.from('p2d_event')
      .select('event_id,name,enabled,starts_at,ends_at,config');
    if (error) return false; // lỗi mạng/DB: giữ bản cache gần nhất
    rows = new Map((data || []).map(e => [e.event_id, e]));
    loaded = true;
    dispatchEvent(new Event('p2d-events-updated'));
    return true;
  })().finally(() => { pending = null; });
  return pending;
}
