// Bản client ESM giả cho bài thử offline: cho app import/khởi động bình thường nhưng không gọi Supabase thật.
export async function mockSupabase(route) {
  return route.fulfill({ status: 200, contentType: 'application/javascript', body: `
    const empty = { data: null, error: { message: 'offline in playtest' } };
    export function createClient() {
      const channel = { on() { return this; }, subscribe() { return this; }, send: async () => empty, track: async () => empty, presenceState: () => ({}), unsubscribe: async () => 'ok' };
      const query = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : (..._args) => query });
      return {
        auth: { getSession: async () => ({ data: { session: null }, error: null }), getUser: async () => ({ data: { user: null }, error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), refreshSession: async () => ({ data: { session: null }, error: null }),
          signInWithPassword: async () => empty, signInWithOAuth: async () => empty, signOut: async () => ({ error: null }) },
        rpc: async () => empty, from: () => query, functions: { invoke: async () => empty }, storage: { from: () => query },
        channel: () => channel, removeChannel: async () => 'ok', realtime: { setAuth: async () => {} }
      };
    }
  ` });
}
