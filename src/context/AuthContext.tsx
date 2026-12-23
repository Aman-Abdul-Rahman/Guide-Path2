import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { checkIsAdminDoc, createUserAccount, getUserAccount } from '../lib/api';
import { ADMIN_EMAIL } from '../lib/constants';
import type { UserAccount, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  account: UserAccount | null;
  isAdmin: boolean;
  authReady: boolean;
  accountLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  registerRole: (input: {
    displayName: string;
    organizationName: string;
    phone: string;
    role: Exclude<UserRole, 'admin'>;
  }) => Promise<UserAccount>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);

  const loadAccountState = async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setAccount(null);
      setIsAdmin(false);
      setAccountLoading(false);
      return;
    }

    setAccountLoading(true);
    try {
      const emailMatchesAdmin =
        firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL;
      const [acct, hasAdminDoc] = await Promise.all([
        getUserAccount(firebaseUser.uid).catch(() => null),
        emailMatchesAdmin ? Promise.resolve(true) : checkIsAdminDoc(firebaseUser.uid),
      ]);
      setAccount(acct);
      setIsAdmin(emailMatchesAdmin || hasAdminDoc);
    } finally {
      setAccountLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void loadAccountState(firebaseUser);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logOut = async () => {
    await signOut(auth);
  };

  const registerRole = async (input: {
    displayName: string;
    organizationName: string;
    phone: string;
    role: Exclude<UserRole, 'admin'>;
  }) => {
    if (!user || !user.email) {
      throw new Error('Please sign in first to complete your registration.');
    }
    const created = await createUserAccount({
      uid: user.uid,
      email: user.email,
      displayName: input.displayName,
      organizationName: input.organizationName,
      phone: input.phone,
      role: input.role,
    });
    setAccount(created);
    return created;
  };

  const refreshAccount = async () => {
    await loadAccountState(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        account,
        isAdmin,
        authReady,
        accountLoading,
        signInWithGoogle,
        logOut,
        registerRole,
        refreshAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
