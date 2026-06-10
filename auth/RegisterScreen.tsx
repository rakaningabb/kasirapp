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

import { auth, db } from '../config/firebaseConfig';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { ref, set } from 'firebase/database';

type Props = {
  onBackToLogin: () => void;
};

export default function RegisterScreen({ onBackToLogin }: Props) {
  const [namaLengkap, setNamaLengkap] = useState('');
  const [namaOutlet, setNamaOutlet] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [btnScale] = useState(new Animated.Value(1));

  const animatePress = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.96, duration: 120, useNativeDriver: false }),
      Animated.timing(btnScale, { toValue: 1, duration: 120, useNativeDriver: false }),
    ]).start();
  };

  const handleSubmit = async () => {
    if (!namaLengkap.trim() || !namaOutlet.trim() || !email.trim() || !password.trim()) {
      const msg = 'Semua field wajib diisi!';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Perhatian', msg);
      return;
    }

    setLoading(true);
    try {
      // 1. Daftarkan akun ke Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
      const user = userCredential.user;

      // 2. Simpan data profil lengkap ke Realtime Database (Role: Owner / Admin Toko)
      await set(ref(db, 'users/' + user.uid), {
        uid: user.uid,
        name: namaLengkap.trim(),
        email: email.trim(),
        namaToko: namaOutlet.trim(), // Data outlet dinamis dari input
        role: 'owner',
        createdAt: new Date().toISOString()
      });

      const successMsg = 'Registrasi Outlet Berhasil!';
      if (Platform.OS === 'web') {
        window.alert(successMsg);
        onBackToLogin();
      } else {
        Alert.alert('Sukses', successMsg, [
          { text: 'Lanjut Login', onPress: onBackToLogin }
        ]);
      }
    } catch (error: any) {
      console.error(error);
      let errorMessage = 'Terjadi kesalahan saat mendaftar.';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email tersebut sudah terdaftar!';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password minimal harus 6 karakter!';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format penulisan email salah!';
      }

      if (Platform.OS === 'web') {
        window.alert(errorMessage);
      } else {
        Alert.alert('Registrasi Gagal', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.logo}>Pendaftaran</Text>
          <Text style={styles.tagline}>Mulai manajemen outlet Anda</Text>
        </View>

        {/* Input Nama Lengkap */}
        <View style={[styles.inputContainer, focused === 'namaLengkap' && styles.focused]}>
          <TextInput
            style={styles.input}
            placeholder="Nama Lengkap Pengelola"
            value={namaLengkap}
            onChangeText={setNamaLengkap}
            autoCapitalize="words"
            placeholderTextColor="#9ca3af"
            editable={!loading}
            onFocus={() => setFocused('namaLengkap')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* Input Nama Outlet */}
        <View style={[styles.inputContainer, focused === 'namaOutlet' && styles.focused]}>
          <TextInput
            style={styles.input}
            placeholder="Nama Outlet / Toko"
            value={namaOutlet}
            onChangeText={setNamaOutlet}
            autoCapitalize="words"
            placeholderTextColor="#9ca3af"
            editable={!loading}
            onFocus={() => setFocused('namaOutlet')}
            onBlur={() => setFocused(null)}
          />
        </View>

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

        <Text style={styles.footerText}>Pastikan data yang dimasukkan sudah benar</Text>

        <Animated.View style={{ transform: [{ scale: btnScale }], marginTop: 20 }}>
          <TouchableOpacity
            style={[styles.btnPrimary, loading && styles.btnDisabled]}
            onPress={() => {
              animatePress();
              handleSubmit();
            }}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.btnText}>Daftar Outlet Baru</Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Sudah punya akun? </Text>
          <TouchableOpacity onPress={onBackToLogin} disabled={loading}>
            <Text style={styles.link}>Masuk</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 40 },
  header: { alignItems: 'flex-start', marginBottom: 32 },
  logo: { fontSize: 36, fontWeight: '800', color: '#1e293b' },
  tagline: { fontSize: 15, color: '#64748b', marginTop: 6 },
  inputContainer: {
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#dfeaf4',
  },
  focused: { borderColor: '#6366f1' },
  input: { padding: 14, fontSize: 15, color: '#1e293b' },
  btnPrimary: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  btnDisabled: { backgroundColor: '#9ca3af' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  footerText: { color: '#64748b', fontSize: 14 },
  link: { color: '#6366f1', fontWeight: '700', marginLeft: 4 },
});