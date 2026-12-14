import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setMockCurrentUser } from './store';

interface ClerkEmail {
  id: string;
  emailAddress: string;
}

export interface MockClerkUser {
  id: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  primaryEmailAddress: ClerkEmail;
  emailAddresses: ClerkEmail[];
  primaryEmailAddressId: string;
  primaryPhoneNumber: { phoneNumber: string } | null;
  phoneNumbers: Array<{ phoneNumber: string }>;
  publicMetadata: Record<string, unknown>;
  unsafeMetadata: Record<string, unknown>;
  setProfileImage: (opts: { file: File }) => Promise<void>;
  reload: () => Promise<void>;
  delete: () => Promise<void>;
}

interface StoredMockAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

const CLERK_STORAGE_KEY = 'r8_mock_clerk_user';

interface ClerkContextValue {
  isLoaded: boolean;
  user: MockClerkUser | null;
  signInAs: (account: StoredMockAccount) => void;
  signOut: (opts?: { redirectUrl?: string }) => Promise<void>;
  openUserProfile: () => void;
}

const ClerkMockContext = createContext<ClerkContextValue>({
  isLoaded: true,
  user: null,
  signInAs: () => {},
  signOut: async () => {},
  openUserProfile: () => {},
});

function buildMockUser(
  account: StoredMockAccount,
  onUpdate: (next: StoredMockAccount | null) => void,
): MockClerkUser {
  const parts = account.name.trim().split(/\s+/);
  const firstName = parts[0] || account.name;
  const lastName = parts.slice(1).join(' ');
  const emailObj = { id: 'email_1', emailAddress: account.email };
  return {
    id: account.id,
    fullName: account.name,
    firstName,
    lastName,
    imageUrl: account.avatar || '',
    primaryEmailAddress: emailObj,
    emailAddresses: [emailObj],
    primaryEmailAddressId: emailObj.id,
    primaryPhoneNumber: null,
    phoneNumbers: [],
    publicMetadata: { role: account.role, isVerified: true },
    unsafeMetadata: {},
    setProfileImage: async ({ file }) => {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      onUpdate({ ...account, avatar: dataUrl });
    },
    reload: async () => {},
    delete: async () => {
      onUpdate(null);
    },
  };
}

export const ClerkProvider: React.FC<{
  children: React.ReactNode;
  publishableKey?: string;
  afterSignOutUrl?: string;
}> = ({ children }) => {
  const [account, setAccount] = useState<StoredMockAccount | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(CLERK_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as StoredMockAccount) : null;
    } catch {
      return null;
    }
  });

  const updateAccount = useCallback((next: StoredMockAccount | null) => {
    setAccount(next);
    if (typeof window !== 'undefined') {
      try {
        if (next) window.localStorage.setItem(CLERK_STORAGE_KEY, JSON.stringify(next));
        else window.localStorage.removeItem(CLERK_STORAGE_KEY);
      } catch {}
    }
  }, []);

  const user = account ? buildMockUser(account, updateAccount) : null;

  useEffect(() => {
    setMockCurrentUser(
      account
        ? {
            id: account.id,
            name: account.name,
            email: account.email,
            avatar: account.avatar,
            role: account.role,
            isVerified: true,
          }
        : null,
    );
  }, [account]);

  const signOut = useCallback(async (opts?: { redirectUrl?: string }) => {
    updateAccount(null);
    if (opts?.redirectUrl && typeof window !== 'undefined') {
      window.history.pushState({}, '', opts.redirectUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [updateAccount]);

  const openUserProfile = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/account');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, []);

  return (
    <ClerkMockContext.Provider
      value={{
        isLoaded: true,
        user,
        signInAs: updateAccount,
        signOut,
        openUserProfile,
      }}
    >
      {children}
    </ClerkMockContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(ClerkMockContext);
  return {
    isLoaded: ctx.isLoaded,
    isSignedIn: Boolean(ctx.user),
    userId: ctx.user?.id ?? null,
    getToken: async () => (ctx.user ? 'mock-clerk-jwt' : null),
  };
}

export function useUser() {
  const ctx = useContext(ClerkMockContext);
  return {
    isLoaded: ctx.isLoaded,
    isSignedIn: Boolean(ctx.user),
    user: ctx.user,
  };
}

export function useClerk() {
  const ctx = useContext(ClerkMockContext);
  return {
    signOut: ctx.signOut,
    openUserProfile: ctx.openUserProfile,
    user: ctx.user,
  };
}

const AuthCard: React.FC<{
  mode: 'signin' | 'signup';
  forceRedirectUrl?: string;
}> = ({ mode }) => {
  const { signInAs } = useContext(ClerkMockContext);
  const [name, setName] = useState(mode === 'signup' ? '' : 'Anna Nowak');
  const [email, setEmail] = useState(mode === 'signup' ? '' : 'anna.nowak@student.uw.edu.pl');
  const [role, setRole] = useState<'student' | 'landlord'>('student');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim() || 'demo@relok8.online';
    const cleanName = name.trim() || cleanEmail.split('@')[0];
    signInAs({
      id: role === 'landlord' ? 'user_seed_landlord_1' : `user_${cleanEmail.replace(/[^a-z0-9]/gi, '_').slice(0, 24)}`,
      name: cleanName,
      email: cleanEmail,
      role,
    });
  };

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 text-left">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          {mode === 'signup' ? 'Create your Relok8 account' : 'Sign in to Relok8'}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Local preview mode — sign in immediately with a demo account or enter your details.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === 'signup' && (
          <label className="block text-xs font-semibold text-slate-700">
            Full name
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Anna Nowak"
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </label>
        )}
        <label className="block text-xs font-semibold text-slate-700">
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu.pl"
            className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Account role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'student' | 'landlord')}
            className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            <option value="student">Tenant / Renter</option>
            <option value="landlord">Landlord</option>
          </select>
        </label>
        <button
          type="submit"
          className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer transition-colors"
        >
          {mode === 'signup' ? 'Create account' : 'Continue'}
        </button>
      </form>

      <div className="pt-2 border-t border-slate-100 space-y-2">
        <p className="text-[11px] font-semibold text-slate-500">Quick demo sign-in</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              signInAs({
                id: 'user_demo_tenant',
                name: 'Anna Nowak',
                email: 'anna.nowak@student.uw.edu.pl',
                role: 'student',
              })
            }
            className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Tenant demo
          </button>
          <button
            type="button"
            onClick={() =>
              signInAs({
                id: 'user_seed_landlord_1',
                name: 'Marek Kowalski',
                email: 'marek.kowalski@relok8.online',
                role: 'landlord',
              })
            }
            className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Landlord demo
          </button>
        </div>
      </div>
    </div>
  );
};

export const SignIn: React.FC<{
  routing?: string;
  signUpUrl?: string;
  forceRedirectUrl?: string;
  signUpForceRedirectUrl?: string;
}> = ({ forceRedirectUrl }) => <AuthCard mode="signin" forceRedirectUrl={forceRedirectUrl} />;

export const SignUp: React.FC<{
  routing?: string;
  signInUrl?: string;
  forceRedirectUrl?: string;
  signInForceRedirectUrl?: string;
}> = ({ forceRedirectUrl }) => <AuthCard mode="signup" forceRedirectUrl={forceRedirectUrl} />;
