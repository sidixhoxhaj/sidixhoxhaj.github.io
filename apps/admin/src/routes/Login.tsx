import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { IntroLoader } from '../components/layout/IntroLoader';
import { Button } from '../components/ui/button';
import { FieldNote, Input, Label } from '../components/ui/input';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/utils';

const passwordSchema = z.object({
  email: z.email('Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

/** Email and password, then a code from an authenticator app (set up on the first login). */
export function LoginPage() {
  const { stage } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/overview';

  if (stage === 'admin') return <Navigate to={from} replace />;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-5 py-12">
      <IntroLoader />
      <div className="flex w-full max-w-[400px] flex-col gap-6 rounded-card border border-card-border bg-surface p-8">
        <p className="font-display text-lg font-bold tracking-[-0.02em]">
          Sidi Xhoxhaj<span className="text-accent-ink">.</span> <span className="text-ink-muted">Admin</span>
        </p>
        {stage === 'loading' && <p className="text-sm text-ink-muted">Loading…</p>}
        {stage === 'signed-out' && <PasswordStep />}
        {stage === 'enroll' && <EnrollStep />}
        {stage === 'verify' && <VerifyStep />}
        {stage === 'not-admin' && <NotAdmin />}
      </div>
    </main>
  );
}

function PasswordStep() {
  const { refresh } = useAuth();
  const [serverError, setServerError] = useState<string>();
  const form = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(undefined);
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      setServerError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
      return;
    }
    await refresh();
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4" noValidate>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Log in</h1>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          aria-invalid={Boolean(errors.email)}
          {...form.register('email')}
        />
        {errors.email && <FieldNote tone="error">{errors.email.message}</FieldNote>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...form.register('password')}
        />
        {errors.password && <FieldNote tone="error">{errors.password.message}</FieldNote>}
      </div>
      {serverError && (
        <FieldNote tone="error" role="alert">
          {serverError}
        </FieldNote>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in…' : 'Log in'}
      </Button>
    </form>
  );
}

/** Six-digit code field shared by the enroll and verify steps. */
function CodeForm({
  submitLabel,
  onSubmit,
}: {
  submitLabel: string;
  onSubmit: (code: string) => Promise<string | undefined>;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setBusy(true);
    setError(await onSubmit(code));
    setBusy(false);
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code">Code</Label>
        <Input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''));
          }}
          className="font-mono tracking-[0.3em]"
        />
        {error && (
          <FieldNote tone="error" role="alert">
            {error}
          </FieldNote>
        )}
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? 'Checking…' : submitLabel}
      </Button>
    </form>
  );
}

type Enrollment = { id: string; qr: string; secret: string } | { error: string };

/**
 * One enrollment at a time: React runs effects twice in development, and two parallel
 * enrollments with the same name make the server fail one of them.
 */
let enrollment: Promise<Enrollment> | undefined;

async function startEnrollment(): Promise<Enrollment> {
  // A factor left unverified by an earlier, abandoned setup blocks a new one with the same name.
  const { data: list } = await supabase.auth.mfa.listFactors();
  for (const old of list?.all ?? []) {
    if (old.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: old.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator app' });
  if (error) {
    enrollment = undefined;
    return { error: error.message };
  }
  return { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

function EnrollStep() {
  const { refresh, signOut } = useAuth();
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string }>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const run = { cancelled: false };
    void (enrollment ??= startEnrollment()).then((result) => {
      if (run.cancelled) return;
      if ('error' in result) setError(result.error);
      else setFactor(result);
    });
    return () => {
      run.cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Set up two-factor login</h1>
      <p className="text-sm leading-relaxed text-ink-muted">
        Scan this code with an authenticator app (1Password, Google Authenticator, Authy), then enter the 6-digit code
        it shows.
      </p>
      {error && <FieldNote tone="error">{error}</FieldNote>}
      {factor && (
        <>
          <img
            src={factor.qr}
            alt="QR code for your authenticator app"
            width={180}
            height={180}
            className="self-center rounded-card border border-card-border bg-white p-2"
          />
          <p className="text-[13px] text-ink-subtle">
            Can’t scan? Enter this key:{' '}
            <code className="break-all font-mono text-ink" data-testid="totp-secret">
              {factor.secret}
            </code>
          </p>
          <CodeForm
            submitLabel="Turn on two-factor login"
            onSubmit={async (code) => {
              const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
              if (verifyError) return 'That code did not work. Check the time on your phone and try again.';
              enrollment = undefined;
              await refresh();
              return undefined;
            }}
          />
        </>
      )}
      <Button
        variant="ghost"
        onClick={() => {
          enrollment = undefined;
          void signOut();
        }}
      >
        Use another account
      </Button>
    </div>
  );
}

function VerifyStep() {
  const { refresh, signOut } = useAuth();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Enter your code</h1>
      <p className="text-sm leading-relaxed text-ink-muted">
        Open your authenticator app and enter the 6-digit code for this admin.
      </p>
      <CodeForm
        submitLabel="Verify"
        onSubmit={async (code) => {
          try {
            const { data } = await supabase.auth.mfa.listFactors();
            const factor = data?.totp[0];
            if (!factor) return 'No authenticator app is set up for this account.';
            const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
            if (error) return 'That code did not work. Check the time on your phone and try again.';
            await refresh();
            return undefined;
          } catch (error) {
            return errorMessage(error);
          }
        }}
      />
      <Button variant="ghost" onClick={() => void signOut()}>
        Use another account
      </Button>
    </div>
  );
}

function NotAdmin() {
  const { signOut } = useAuth();
  return (
    <div className="flex flex-col gap-4" role="alert">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">No admin access</h1>
      <p className="text-sm leading-relaxed text-ink-muted">
        This account can log in but is not an admin, so it cannot read or change anything here.
      </p>
      <Button onClick={() => void signOut()}>Log out</Button>
    </div>
  );
}
