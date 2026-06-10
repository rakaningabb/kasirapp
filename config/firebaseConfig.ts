import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyC9pP0ZaGdFMyV7wMZUQHbwPivhiM70wjo",
  authDomain: "kasirapp-a5b20.firebaseapp.com",
  databaseURL: "https://kasirapp-a5b20-default-rtdb.firebaseio.com",
  projectId: "kasirapp-a5b20",
  storageBucket: "kasirapp-a5b20.firebasestorage.app",
  messagingSenderId: "33574206965",
  appId: "1:33574206965:web:88bc64fd94c5c58b6d34bc",
  measurementId: "G-89NBP324PJ"
};

// Inisialisasi App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Inisialisasi Auth dengan Persistence yang tepat
const auth = Platform.OS === 'web' 
  ? getAuth(app)
  : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });

const db = getDatabase(app);

export { app, auth, db };