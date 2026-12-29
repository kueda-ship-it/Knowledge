import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({ supabase: { auth: { refreshSession: async () => ({ data: { session: null } }) } } }));
vi.mock('../lib/supabaseRealtime', () => ({ supabaseRealtime: {} }));
vi.mock('../lib/supabaseEquipment', () => ({ supabaseEquipment: {} }));

const KEY = 'sb-example-auth-token';
const store = new Map<string, string>();

beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-key');
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
    });
    store.set(KEY, JSON.stringify({ access_token: 'old', refresh_token: 'r', expires_at: Date.now() / 1000 + 3600 }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); store.clear(); });

describe('callEdgeFunction', () => {
    it('ログインした人の access token を付けて呼ぶ', async () => {
        const fetchMock = vi.fn(async (_url: string, _init: any) => new Response('{}'));
        vi.stubGlobal('fetch', fetchMock);
        const { callEdgeFunction } = await import('./client');
        const res = await callEdgeFunction('gemini-chat', { query: 'q' });
        expect(res.status).toBe(200);
        expect(fetchMock.mock.calls[0][0]).toBe('https://example.supabase.co/functions/v1/gemini-chat');
        expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer old');
        expect(fetchMock.mock.calls[0][1].body).toBe('{"query":"q"}');
    });

    it('401 なら token を更新して 1 回だけやり直す', async () => {
        const used: string[] = [];
        vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => {
            if (url.includes('/auth/v1/token')) return Response.json({ access_token: 'new', refresh_token: 'r2', expires_at: Date.now() / 1000 + 3600 });
            used.push(init.headers.Authorization);
            return new Response('{}', { status: init.headers.Authorization === 'Bearer new' ? 200 : 401 });
        }));
        const { callEdgeFunction } = await import('./client');
        expect((await callEdgeFunction('gemini-chat', {})).status).toBe(200);
        expect(used).toEqual(['Bearer old', 'Bearer new']);
    });
});
