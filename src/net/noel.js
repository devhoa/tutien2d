import { supabase } from './client.js';

const pendingPurchaseKeys = new Map();

export async function noelState() {
  const { data, error } = await supabase.rpc('p2d_noel_trang_thai');
  if (error) throw error;
  return data;
}

export async function noelBuy(sku) {
  let requestKey = pendingPurchaseKeys.get(sku);
  if (!requestKey) { requestKey = crypto.randomUUID().replaceAll('-', ''); pendingPurchaseKeys.set(sku, requestKey); }
  const { data, error } = await supabase.rpc('p2d_noel_doi', { p_sku: sku, p_request_key: requestKey });
  if (error) throw error;
  pendingPurchaseKeys.delete(sku);
  return data;
}
