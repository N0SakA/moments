import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, query, limit } from 'firebase/firestore';
import { UserProfile } from '../types';
import { clearAllReminders } from '../services/notification.service';

interface AuthContextType {
 user: User | null;
 profile: UserProfile | null;
 loading: boolean;
 refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, refreshProfile: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
 const [user, setUser] = useState<User | null>(null);
 const [profile, setProfile] = useState<UserProfile | null>(null);
 const [loading, setLoading] = useState(true);

 const refreshProfile = async (currentUser = user) => {
 if (!currentUser) {
 setProfile(null);
 return;
 }
 try {
 const docRef = doc(db, 'users', currentUser.uid);
 const docSnap = await getDoc(docRef);
 if (docSnap.exists()) {
 const data = docSnap.data();
 // Fallback for existing users before Phase 2B
 const p: UserProfile = {
 displayName: data.displayName || currentUser.displayName || 'Journaler',
 nickname: data.nickname || '',
 birthday: data.birthday || '',
 onboarded: data.onboarded !== false // Default to true if not set, so we don't block existing users
 };
 setProfile(p);
 } else {
 // Check if this is an existing user who just doesn't have a root profile doc yet
 const entriesRef = collection(db, 'users', currentUser.uid, 'entries');
 const entriesSnap = await getDocs(query(entriesRef, limit(1)));

 if (!entriesSnap.empty) {
 // Existing user with entries but no profile doc
 setProfile({
 displayName: currentUser.displayName || 'Journaler',
 onboarded: true // Treat as onboarded so we don't block their access
 });
 } else {
 // Genuinely new user
 setProfile({
 displayName: currentUser.displayName || '',
 onboarded: false
 });
 }
 }
 } catch (err) {
 console.error("Error fetching profile", err);
 }
 };

 useEffect(() => {
 const unsubscribe = onAuthStateChanged(auth, async (user) => {
 setUser(user);
 if (user) {
 await refreshProfile(user);
 } else {
 setProfile(null);
 clearAllReminders();
 }
 setLoading(false);
 });

 return () => unsubscribe();
 }, []);

 return (
 <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>
 {children}
 </AuthContext.Provider>
 );
}

export const useAuth = () => useContext(AuthContext);
