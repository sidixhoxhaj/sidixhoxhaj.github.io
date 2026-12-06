#!/usr/bin/env node
/**
 * Creates an admin account on the LOCAL Supabase stack: a confirmed user plus a row in admins.
 * On first login the admin asks for an authenticator app (two-factor login).
 *
 *   pnpm admin:create you@example.com 'a long password'
 *
 * Production admins are created in the Supabase dashboard instead (see the README).
 */
import { execFileSync } from 'node:child_process';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 12) {
  console.error("Usage: pnpm admin:create <email> '<password of 12+ characters>'");
  process.exit(1);
}

const output = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'json'], { encoding: 'utf8' });
const status = JSON.parse(output.slice(output.indexOf('{')));
const url = status.API_URL;
const key = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;
if (!url?.startsWith('http://127.0.0.1') && !url?.startsWith('http://localhost')) {
  console.error('This script only runs against the local stack.');
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

const created = await fetch(`${url}/auth/v1/admin/users`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ email, password, email_confirm: true }),
});
const user = await created.json();
if (!created.ok) {
  console.error(`Could not create the user: ${user.msg ?? user.message ?? created.statusText}`);
  process.exit(1);
}

const admin = await fetch(`${url}/rest/v1/admins`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ user_id: user.id }),
});
if (!admin.ok) {
  console.error(`User created, but adding it to admins failed: ${await admin.text()}`);
  process.exit(1);
}
console.log(`Admin ${email} created. Log in at http://127.0.0.1:5173 and set up two-factor login.`);
