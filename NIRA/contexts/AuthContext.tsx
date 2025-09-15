import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebaseConfig';
import { FirebaseService, UserRole } from '@/services/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);

      // If user just signed up, create their profile in Firestore
      if (user) {
        try {
          const existingProfile = await FirebaseService.getUserByEmail(user.email!);

          if (!existingProfile) {
            // Create new user profile
            await FirebaseService.createUser({
              email: user.email!,
              name: user.displayName || user.email!.split('@')[0],
              phone: '',
              ward: '',
              isVerified: false,
              role: UserRole.CITIZEN
            });
            console.log('New user profile created');
          }
        } catch (error) {
          console.error('Error handling user profile:', error);
        }
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signOut = async () => {
    try {
      await auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}