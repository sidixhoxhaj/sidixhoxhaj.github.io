import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { Database } from '../../../packages/db/src/database.types.ts';

export type Db = SupabaseClient<Database>;

const DEFAULT_ORIGINS = 'http://localhost:5173,http://localhost:5174,http://localhost:5175';

function allowedOrigins(): string[] {
  return (Deno.env.get('ADMIN_ORIGINS') ?? DEFAULT_ORIGINS)
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}

/** CORS headers for an allowed origin only; any other origin gets none, so the browser blocks it. */
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin');
  if (origin === null || !allowedOrigins().includes(origin)) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** The caller's client: every query runs as the caller, under row level security. */
export function callerClient(req: Request): Db | undefined {
  const authorization = req.headers.get('Authorization');
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!authorization || !url || !anonKey) return undefined;
  return createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Wraps a handler: answers the CORS preflight, accepts only the listed methods, and returns the
 * caller's client once `is_admin()` is true (else 401/403).
 */
export function serveAdmin(
  methods: readonly string[],
  handler: (req: Request, db: Db, userId: string) => Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });
    if (!methods.includes(req.method)) return json(req, { error: 'Method not allowed' }, 405);
    try {
      const db = callerClient(req);
      if (!db) return json(req, { error: 'Not signed in' }, 401);
      const { data: isAdmin, error } = await db.rpc('is_admin');
      if (error) return json(req, { error: 'Not signed in' }, 401);
      if (isAdmin !== true) return json(req, { error: 'Admins only' }, 403);
      const { data: user } = await db.auth.getUser();
      if (!user.user) return json(req, { error: 'Not signed in' }, 401);
      return await handler(req, db, user.user.id);
    } catch (error) {
      console.error('Unhandled error', error instanceof Error ? error.message : 'unknown');
      return json(req, { error: 'Something went wrong' }, 500);
    }
  };
}
