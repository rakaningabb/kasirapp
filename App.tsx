import { StatusBar } from 'expo-status-bar';
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Platform, ActivityIndicator } from 'react-native';

// Import Screen Auth & Utama
import LoginScreen from './auth/LoginScreen';
import RegisterScreen from './auth/RegisterScreen';
import ProfileSetupScreen from './auth/ProfileSetupScreen';
import HomeScreen from './auth/HomeScreen';

// Import Firebase Config & Library Firebase
import { auth, db } from './config/firebaseConfig';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ref, get, update } from 'firebase/database';

type UserData = {
  uid: string;
  name: string;
  email: string;
  role: string;
  namaToko?: string;
  alamat?: string;
  telepon?: string;
  isProfileComplete?: boolean;
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [initializing, setInitializing] = useState(true);

 // 1. Cek Sesi Login Firebase secara Otomatis saat aplikasi dibuka
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        const userRef = ref(db, 'users/' + user.uid);
        const snapshot = await get(userRef);
        
        if (snapshot.exists()) {
          // AMBIL DATA DARI DATABASE DAN PASTIKAN SEMUA FIELD TERMASUK isProfileComplete TERBACA
          const userData = snapshot.val();
          setCurrentUser({
            ...userData,
            uid: user.uid,
          });
        } else {
          // Fallback jika data di database belum ada
          setCurrentUser({
            uid: user.uid,
            name: 'Owner',
            email: user.email || '',
            role: 'owner',
            isProfileComplete: false
          });
        }
        setIsLoggedIn(true);
      } catch (error) {
        console.error("Gagal mengambil data user:", error);
        setIsLoggedIn(false);
      }
    } else {
      setIsLoggedIn(false);
      setCurrentUser(null);
    }
    setInitializing(false);
  });

  return unsubscribe;
}, []);

  const handleLoginSuccess = (userData: any) => {
    setCurrentUser(userData);
    setIsLoggedIn(true);
  };

  const handleProfileComplete = async (updates: Partial<UserData>) => {
    if (!currentUser) return;

    try {
      const userRef = ref(db, 'users/' + currentUser.uid);
      const updatedData = { ...updates, isProfileComplete: true };
      await update(userRef, updatedData);

      setCurrentUser((prev: any) => ({
        ...prev,
        ...updatedData
      }));
    } catch (error) {
      console.error("Gagal mengupdate profil:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsLoggedIn(false);
      setCurrentUser(null);
      setShowRegister(false);
    } catch (error) {
      console.error("Gagal logout:", error);
    }
  };

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  // A. Jika BELUM Login
  if (!isLoggedIn) {
    return (
      <View style={styles.container}>
        {showRegister ? (
          <RegisterScreen onBackToLogin={() => setShowRegister(false)} />
        ) : (
          <LoginScreen 
            onLoginSuccess={handleLoginSuccess} 
            onNavigateToRegister={() => setShowRegister(true)} 
          />
        )}
        {Platform.OS !== 'web' && <StatusBar style="dark" />}
      </View>
    );
  }

  // B. Navigasi Berdasarkan Kelengkapan Profil
  // Memastikan pengecekan isProfileComplete dilakukan setelah data currentUser dimuat sepenuhnya
  if (currentUser) {
    return currentUser.isProfileComplete === true ? (
      <HomeScreen user={currentUser} onLogout={handleLogout} />
    ) : (
      <ProfileSetupScreen
        user={currentUser}
        onComplete={handleProfileComplete}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#6366f1" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fc' }
});