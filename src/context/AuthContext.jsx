import React, { createContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();

export { AuthContext };

const googleProvider = new GoogleAuthProvider();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCompletedInitialAuth, setHasCompletedInitialAuth] = useState(false);
  // "loading" now represents an in-progress auth action (login/register/logout)
  const [loading, setLoading] = useState(false);
  // Separate flag for initial Firebase auth state resolution
  const [authInitializing, setAuthInitializing] = useState(true);
  // Mock auth mode for development/demo
  const [mockAuth, setMockAuth] = useState(false);

  // Restore mock session (sessionStorage) if present
  useEffect(() => {
    try {
      const flag = sessionStorage.getItem('mockAuth') === '1';
      if (flag) {
        const stored = sessionStorage.getItem('mockUser');
        const mUser = stored ? JSON.parse(stored) : {
          uid: 'mock-uid', email: 'mock@example.com', displayName: 'Mock User', userType: 'artisan', profileComplete: true
        };
        setMockAuth(true);
        setUser(mUser);
        setIsAuthenticated(true);
        setHasCompletedInitialAuth(true);
        setAuthInitializing(false);
      }
    } catch {/* ignore */}
  }, []);

  // Helper to build unified user object (Firebase + Firestore)
  const buildUserObject = async (firebaseUser) => {
    if (!firebaseUser) return null;
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      const userData = userDoc.exists() ? userDoc.data() : {};
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
        ...userData
      };
    } catch (e) {
      console.error('Failed to build user object:', e);
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL
      };
    }
  };

  // Listen for authentication state changes (authoritative source)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // In mock mode, ignore Firebase auth events
      if (mockAuth) {
        setAuthInitializing(false);
        return;
      }
      if (firebaseUser) {
        const fullUser = await buildUserObject(firebaseUser);
        setUser(fullUser);
        setIsAuthenticated(true);
        setHasCompletedInitialAuth(true);
      } else {
        // User is signed out
        setUser(null);
        setIsAuthenticated(false);
        setHasCompletedInitialAuth(false);
      }
  setAuthInitializing(false);
    });

    return () => unsubscribe();
  }, [mockAuth]);

  const login = async (email, password) => {
    try {
      setLoading(true);
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log('User logged in:', result.user.email);
  // Optimistic immediate state update (onAuthStateChanged will refine)
  const fullUser = await buildUserObject(result.user);
  setUser(fullUser);
  setIsAuthenticated(true);
  // Mark that user explicitly authenticated this session
  try { sessionStorage.setItem('freshLoginDone', '1'); } catch { /* ignore */ }
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, password, displayName, userType = 'buyer') => {
    try {
      setLoading(true);
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update the user's profile
      await updateProfile(result.user, {
        displayName: displayName
      });

      // Save additional user data to Firestore
      await setDoc(doc(db, 'users', result.user.uid), {
        email: email,
        displayName: displayName,
        userType: userType,
        createdAt: new Date().toISOString(),
        profileComplete: false
      });

      console.log('User registered:', result.user.email);
  const fullUser = await buildUserObject(result.user);
  setUser(fullUser);
  setIsAuthenticated(true);
  try { sessionStorage.setItem('freshLoginDone', '1'); } catch { /* ignore */ }
      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      const result = await signInWithPopup(auth, googleProvider);
      
      // Check if this is a new user
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        // Save new user data to Firestore
        await setDoc(doc(db, 'users', result.user.uid), {
          email: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
          userType: 'buyer',
          createdAt: new Date().toISOString(),
          profileComplete: false
        });
      }

      console.log('User logged in with Google:', result.user.email);
  const fullUser = await buildUserObject(result.user);
  setUser(fullUser);
  setIsAuthenticated(true);
  try { sessionStorage.setItem('freshLoginDone', '1'); } catch { /* ignore */ }
      return { success: true };
    } catch (error) {
      console.error('Google login error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (mockAuth) {
        setMockAuth(false);
        setUser(null);
        setIsAuthenticated(false);
        setHasCompletedInitialAuth(false);
        try { sessionStorage.removeItem('mockAuth'); sessionStorage.removeItem('mockUser'); } catch {/* ignore */}
        return { success: true };
      }
      await signOut(auth);
      console.log('User logged out');
  try { sessionStorage.removeItem('freshLoginDone'); } catch { /* ignore */ }
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, error: error.message };
    }
  };

  // Upgrade a buyer to artisan (professional dashboard access)
  const upgradeToArtisan = async () => {
    if(!user || user.userType === 'artisan') return { success:false, error: 'Already artisan or no user' };
    try {
      setLoading(true);
      await updateDoc(doc(db,'users', user.uid), { userType:'artisan', upgradedAt: new Date().toISOString() });
      // Rebuild user object to include new field
      const refreshed = await buildUserObject({ ...user });
      setUser(refreshed ? { ...refreshed, userType:'artisan' } : { ...user, userType:'artisan' });
      return { success:true };
    } catch(e){
      console.error('Upgrade failed', e);
      return { success:false, error:e.message };
    } finally {
      setLoading(false);
    }
  };

  // Mock login for development/demo; defaults to artisan user
  const mockLogin = async (userType = 'artisan') => {
    try {
      setLoading(true);
      const mockUser = {
        uid: 'mock-uid',
        email: 'mock@example.com',
        displayName: userType === 'artisan' ? 'Mock Artisan' : 'Mock Customer',
        photoURL: null,
        userType,
        profileComplete: true,
        createdAt: new Date().toISOString()
      };
      setMockAuth(true);
      setUser(mockUser);
      setIsAuthenticated(true);
      setHasCompletedInitialAuth(true);
      setAuthInitializing(false);
      try { sessionStorage.setItem('mockAuth', '1'); sessionStorage.setItem('mockUser', JSON.stringify(mockUser)); } catch {/* ignore */}
      return { success:true };
    } catch (e) {
      return { success:false, error: e.message };
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      hasCompletedInitialAuth,
  authInitializing,
      loading,
      login, 
      register, 
      loginWithGoogle,
  logout,
  upgradeToArtisan,
  mockLogin 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
