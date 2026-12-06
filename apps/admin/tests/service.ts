import { createDbClient } from '@sx/db';
import { localEnv } from '@sx/db/testing';

/** A client with the service-role key, to arrange test data that RLS keeps from the browser. */
export function serviceClient() {
  const env = localEnv();
  return createDbClient({ url: env.url, anonKey: env.serviceRoleKey, persistSession: false });
}
