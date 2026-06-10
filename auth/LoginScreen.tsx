import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Animated,
  ActivityIndicator,
} from 'react-native';

// 1. Import konfigurasi firebase Anda
import { auth, db } from '../config/firebaseConfig';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { ref, get } from 'firebase/database';

type Props = {
  onLoginSuccess: (userData: { uid: string; email: string; role: string; namaToko?: string; outletId?: string }) => void;
  onNavigateToRegister: () => void;
};

export default function LoginScreen({ onLoginSuccess, onNavigateToRegister }: Props) {
  // State untuk menampung input pengguna
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // State untuk UI & Animasi
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [btnScale] = useState(new Animated.Value(1));

  // Animasi saat tombol ditekan
  const animatePress = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.96, duration: 120, useNativeDriver: false }),
      Animated.timing(btnScale, { toValue: 1, duration: 120, useNativeDriver: false }),
    ]).start();
  };

  // Fungsi Login ke Firebase
  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Perhatian', 'Email dan Password wajib diisi');
      return;
    }

    setLoading(true);
    try {
      // A. Autentikasi menggunakan Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
      const user = userCredential.user;

      // B. Ambil data role dan detail toko dari Realtime Database berdasarkan UID
      const userRef = ref(db, 'users/' + user.uid);
      const snapshot = await get(userRef);

      if (snapshot.exists()) {
        const userData = snapshot.val();
        
        // C. Berhasil Login, kirim data user (termasuk role) ke App.tsx atau Parent Component
        Alert.alert('Sukses', `Selamat datang kembali, ${userData.role === 'owner' ? userData.namaToko : 'Kasir'}!`);
        
        onLoginSuccess({
          uid: user.uid,
          email: user.email!,
          role: userData.role,
          namaToko: userData.namaToko || '',
          outletId: userData.outletId || user.uid // Jika kasir, dia membawa id outlet owner-nya
        });
      } else {
        Alert.alert('Error', 'Data pengguna tidak ditemukan di database.');
      }
    } catch (error: any) {
      let errorMessage = 'Email atau Password salah.';
      
      if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format penulisan email salah!';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'Akun belum terdaftar!';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Password yang Anda masukkan salah!';
      }

      Alert.alert('Login Gagal', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.logo}>KasirApp</Text>
          <Text style={styles.tagline}>Kelola bisnis lebih cepat & aman</Text>
        </View>

        <Text style={styles.title}>Masuk ke Akun</Text>

        {/* Input Email */}
        <View style={[styles.inputContainer, focused === 'email' && styles.focused]}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#9ca3af"
            editable={!loading}
            onFocus={() => setFocused('email')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* Input Password */}
        <View style={[styles.inputContainer, focused === 'password' && styles.focused]}>
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholderTextColor="#9ca3af"
            editable={!loading}
            onFocus={() => setFocused('password')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* Tombol Masuk */}
        <Animated.View style={{ transform: [{ scale: btnScale }], marginTop: 12 }}>
          <TouchableOpacity
            style={[styles.btnPrimary, loading && styles.btnDisabled]}
            onPress={() => {
              animatePress();
              handleLogin();
            }}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.btnText}>Masuk</Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Belum punya akun? </Text>
          <TouchableOpacity onPress={onNavigateToRegister} disabled={loading}>
            <Text style={styles.link}>Pendaftaran pengguna</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 80 },
  header: { alignItems: 'left', marginBottom: 48 },
  logo: { fontSize: 44, fontWeight: '800', color: '#1e293b' },
  tagline: { fontSize: 16, color: '#64748b', marginTop: 8 },
  title: { fontSize: 24, fontWeight: '700', color: '#0f172a', marginBottom: 24 },
  inputContainer: {
    marginBottom: 20,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#dfeaf4',
  },
  focused: {
    borderColor: '#6366f1',
    backgroundColor: '#ffffff',
    shadowColor: '#6366f1',
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  input: { padding: 16, fontSize: 16, color: '#1e293b' },
  btnPrimary: {
    backgroundColor: '#6366f1',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  btnDisabled: {
    backgroundColor: '#9ca3af',
  },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: '#64748b', fontSize: 15 },
  link: { color: '#6366f1', fontWeight: '700', marginLeft: 4 },
});