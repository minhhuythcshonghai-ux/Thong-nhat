import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/src/firebase';

interface AuthContextType {
  user: FirebaseUser | null;
  role: 'admin' | 'user' | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, role: null, loading: true });

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [role, setRole] = useState<'admin' | 'user' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        
        // Ensure user document exists
        try {
          const docSnap = await getDoc(userDocRef);
          const isGlobalAdminEmail = user.email === "minhhuythcshonghai@gmail.com";
          
          if (!docSnap.exists()) {
            await setDoc(userDocRef, {
              uid: user.uid,
              email: user.email,
              role: isGlobalAdminEmail ? 'admin' : 'user'
            });
          } else if (isGlobalAdminEmail && docSnap.data().role !== 'admin') {
            // Force update to admin if it's the global admin email but role is different
            await setDoc(userDocRef, { role: 'admin' }, { merge: true });
          }
        } catch (error) {
          console.error("Error ensuring user document exists:", error);
        }

        const unsubDoc = onSnapshot(userDocRef, (doc) => {
          if (doc.exists()) {
            setRole(doc.data().role);
          } else {
            setRole('user');
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user role:", error);
          setRole('user');
          setLoading(false);
        });
        return () => unsubDoc();
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
