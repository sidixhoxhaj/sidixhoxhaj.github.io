import type { Session } from '@sx/db';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from './supabase';

/**
 * Where the signed-in person is in the login flow:
 * - signed-out: no session
 * - enroll: password OK, no authenticator app set up yet
 * - verify: password OK, needs a code from the authenticator app
 * - not-admin: two-factor passed but the account is not in admins
 * - admin: may use the admin
 */
export type AuthStage = 'loading' | 'signed-out' | 'enroll' | 'verify' | 'not-admin' | 'admin';

interface AuthState {
  stage: AuthStage;
  session: Session | null;
  /** Re-reads the session, assurance level and admin flag (after each login step). */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

async function readStage(session: Session | null): Promise<AuthStage> {
  if (!session) return 'signed-out';
  const { data: level, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  if (level.currentLevel !== 'aal2') return level.nextLevel === 'aal2' ? 'verify' : 'enroll';
  // is_admin() is true only for a user in admins whose session passed two-factor (aal2).
  const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin');
  if (adminError) throw adminError;
  return isAdmin ? 'admin' : 'not-admin';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [stage, setStage] = useState<AuthStage>('loading');

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const next = await readStage(data.session).catch(() => 'signed-out' as const);
    setSession(data.session);
    setStage(next);
  }, []);

  useEffect(() => {
    // Read the stored session once on load; later changes come from onAuthStateChange.
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const next = await readStage(data.session).catch(() => 'signed-out' as const);
        setSession(data.session);
        setStage(next);
      })
      .catch(() => {
        setStage('signed-out');
      });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // Token refreshes keep the same stage; sign-in and sign-out change it.
      if (event === 'SIGNED_OUT' || event === 'MFA_CHALLENGE_VERIFIED') void refresh();
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [refresh]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setStage('signed-out');
  }, []);

  const value = useMemo(() => ({ stage, session, refresh, signOut }), [stage, session, refresh, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
