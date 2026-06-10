import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { signOut } from 'firebase/auth';

type User = {
  name: string;
  email: string;
  namaToko?: string;
  role?: string; // Menampilkan hak akses (Owner / Kasir)
};

type Props = {
  user: User;
  onBack: () => void;
  onLogout: () => void;
};

export default function ProfileScreen({ user, onBack, onLogout }: Props) {
  
  const handleKeluarAkun = () => {
    Alert.alert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari aplikasi KasirApp?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Keluar', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await signOut(auth);
              onLogout();
            } catch (error) {
              Alert.alert('Gagal', 'Terjadi kesalahan saat mencoba logout.');
            }
          } 
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profil Pengguna</Text>
      </View>

      {/* Avatar & Identitas Utama */}
      <View style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </Text>
        </View>
        <Text style={styles.userName}>{user.name}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {(user.role || 'Operator').toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Detail Informasi */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={20} color="#64748b" style={styles.infoIcon} />
          <View>
            <Text style={styles.infoLabel}>Email Terdaftar</Text>
            <Text style={styles.infoValue}>{user.email}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="storefront-outline" size={20} color="#64748b" style={styles.infoIcon} />
          <View>
            <Text style={styles.infoLabel}>Nama Toko / Outlet</Text>
            <Text style={styles.infoValue}>{user.namaToko || 'Belum Diatur'}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#64748b" style={styles.infoIcon} />
          <View>
            <Text style={styles.infoLabel}>Status Autentikasi</Text>
            <Text style={[styles.infoValue, { color: '#10b981', fontWeight: '600' }]}>Terhubung ke Firebase</Text>
          </View>
        </View>
      </View>

      {/* Tombol Logout Bisnis */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleKeluarAkun}>
        <Ionicons name="log-out-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
        <Text style={styles.logoutButtonText}>Keluar dari Akun</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  header: {
    backgroundColor: '#6366f1',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: { marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff' },
  profileCard: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingVertical: 28,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    elevation: 1,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e0e7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#6366f1' },
  userName: { fontSize: 22, fontWeight: '700', color: '#1e293b' },
  roleBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1'
  },
  roleText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  infoSection: { backgroundColor: '#ffffff', marginTop: 16, paddingHorizontal: 20 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoIcon: { marginRight: 16 },
  infoLabel: { fontSize: 12, color: '#94a3b8' },
  infoValue: { fontSize: 15, color: '#334155', marginTop: 2 },
  logoutButton: {
    backgroundColor: '#ef4444',
    margin: 20,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  logoutButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
});