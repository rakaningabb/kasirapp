import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProductScreen from './ProductScreen';
import TransactionScreen from './TransactionScreen';
import ProfileScreen from './ProfileScreen';

// Integrasi Firebase Realtime Database
import { db } from '../config/firebaseConfig';
import { ref, onValue } from 'firebase/database';

type User = {
  name: string;
  email: string;
  namaToko?: string;
  role?: string;
};

type Props = {
  user: User;
  onLogout: () => void;
};

type ActiveTab = 'home' | 'transaksi' | 'produk' | 'profil';

export default function HomeScreen({ user, onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [totalPendapatan, setTotalPendapatan] = useState<number>(0);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [riwayatSingkat, setRiwayatSingkat] = useState<any[]>([]);

  useEffect(() => {
    if (!user.namaToko) {
      setLoadingData(false);
      return;
    }

    const transaksiRef = ref(db, 'transactions');
    const unsubscribe = onValue(transaksiRef, (snapshot) => {
      if (snapshot.exists()) {
        const dataMentah = snapshot.val();
        let hitungTotal = 0;
        const listTransaksiToko: any[] = [];

        Object.keys(dataMentah).forEach((key) => {
          const transaksi = dataMentah[key];
          if (transaksi.namaToko === user.namaToko) {
            hitungTotal += transaksi.totalBelanja || 0;
            listTransaksiToko.push({ id: key, ...transaksi });
          }
        });

        setTotalPendapatan(hitungTotal);
        const urutTerbaru = listTransaksiToko.sort(
          (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()
        );
        setRiwayatSingkat(urutTerbaru.slice(0, 3));
      } else {
        setTotalPendapatan(0);
        setRiwayatSingkat([]);
      }
      setLoadingData(false);
    }, (error) => {
      console.error("Gagal memuat data: ", error);
      setLoadingData(false);
    });

    return () => unsubscribe();
  }, [user.namaToko]);

  // ── Logic Navigasi Tab ───────────────────────────────────────────────────
  if (activeTab === 'transaksi') {
    return (
      <View style={{ flex: 1 }}>
        <TransactionScreen onBack={() => setActiveTab('home')} namaToko={user.namaToko} kasirName={user.name} />
        <BottomNav activeTab={activeTab} onChange={setActiveTab} onLogout={onLogout} />
      </View>
    );
  }

  if (activeTab === 'produk') {
    return (
      <View style={{ flex: 1 }}>
        <ProductScreen onBack={() => setActiveTab('home')} />
        <BottomNav activeTab={activeTab} onChange={setActiveTab} onLogout={onLogout} />
      </View>
    );
  }

  if (activeTab === 'profil') {
    return (
      <View style={{ flex: 1 }}>
        <ProfileScreen user={user} onBack={() => setActiveTab('home')} onLogout={onLogout} />
        <BottomNav activeTab={activeTab} onChange={setActiveTab} onLogout={onLogout} />
      </View>
    );
  }

  // ── Beranda ──────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Halo, {user.name}!</Text>
          {user.namaToko && <Text style={styles.toko}>🏪 {user.namaToko}</Text>}
        </View>

        <View style={styles.incomeCard}>
          <Text style={styles.cardTitle}>Total Pendapatan Outlet</Text>
          {loadingData ? (
            <ActivityIndicator color="#ffffff" size="small" style={{ marginVertical: 10 }} />
          ) : (
            <Text style={styles.incomeAmount}>Rp {totalPendapatan.toLocaleString('id-ID')}</Text>
          )}
          <Text style={styles.incomeChange}>Sinkronisasi Firebase Realtime</Text>
        </View>

        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('transaksi')}>
            <Ionicons name="cart-outline" size={32} color="#6366f1" />
            <Text style={styles.actionText}>Transaksi Baru</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('produk')}>
            <Ionicons name="add-circle-outline" size={32} color="#10b981" />
            <Text style={styles.actionText}>Tambah Produk</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.placeholder}>
          <Text style={styles.sectionTitle}>Aktivitas Terbaru</Text>
          {loadingData ? <ActivityIndicator color="#6366f1" /> : riwayatSingkat.length > 0 ? (
            riwayatSingkat.map((item) => (
              <View key={item.id} style={styles.riwayatRow}>
                <View>
                  <Text style={styles.riwayatId}>Nota #{item.id.substring(1, 6).toUpperCase()}</Text>
                  <Text style={styles.riwayatWaktu}>{new Date(item.waktu).toLocaleTimeString('id-ID')}</Text>
                </View>
                <Text style={styles.riwayatNominal}>+Rp {item.totalBelanja?.toLocaleString('id-ID')}</Text>
              </View>
            ))
          ) : <Text style={styles.placeholderText}>Belum ada aktivitas</Text>}
        </View>
      </ScrollView>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} onLogout={onLogout} />
    </View>
  );
}

function BottomNav({ activeTab, onChange, onLogout }: { activeTab: ActiveTab; onChange: (t: ActiveTab) => void; onLogout: () => void }) {
  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity style={styles.navItem} onPress={() => onChange('home')}>
        <Ionicons name={activeTab === 'home' ? 'home' : 'home-outline'} size={26} color={activeTab === 'home' ? '#6366f1' : '#64748b'} />
        <Text style={[styles.navLabel, activeTab === 'home' && { color: '#6366f1' }]}>Beranda</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem} onPress={() => onChange('transaksi')}>
        <Ionicons name={activeTab === 'transaksi' ? 'receipt' : 'receipt-outline'} size={26} color={activeTab === 'transaksi' ? '#6366f1' : '#64748b'} />
        <Text style={[styles.navLabel, activeTab === 'transaksi' && { color: '#6366f1' }]}>Transaksi</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem} onPress={() => onChange('produk')}>
        <Ionicons name={activeTab === 'produk' ? 'cube' : 'cube-outline'} size={26} color={activeTab === 'produk' ? '#6366f1' : '#64748b'} />
        <Text style={[styles.navLabel, activeTab === 'produk' && { color: '#6366f1' }]}>Produk</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem} onPress={() => onChange('profil')}>
        <Ionicons name={activeTab === 'profil' ? 'person' : 'person-outline'} size={26} color={activeTab === 'profil' ? '#6366f1' : '#64748b'} />
        <Text style={[styles.navLabel, activeTab === 'profil' && { color: '#6366f1' }]}>Profil</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={26} color="#ef4444" />
        <Text style={[styles.navLabel, { color: '#ef4444' }]}>Keluar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  scroll: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 32 },
  greeting: { fontSize: 28, fontWeight: '700', color: '#0f172a' },
  toko: { fontSize: 16, color: '#6366f1', marginTop: 4, fontWeight: '600' },
  incomeCard: { backgroundColor: '#6366f1', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 32, elevation: 10 },
  cardTitle: { color: '#e0e7ff', fontSize: 16, marginBottom: 8 },
  incomeAmount: { color: '#ffffff', fontSize: 32, fontWeight: '800' },
  incomeChange: { color: '#c7d2fe', fontSize: 14, marginTop: 8 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 32 },
  actionCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, alignItems: 'center', width: '48%', elevation: 4 },
  actionText: { marginTop: 12, fontSize: 15, fontWeight: '600', color: '#1e293b' },
  placeholder: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, elevation: 3 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 },
  placeholderText: { color: '#94a3b8', fontSize: 15, textAlign: 'center' },
  riwayatRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  riwayatId: { fontSize: 14, fontWeight: '600' },
  riwayatWaktu: { fontSize: 12, color: '#94a3b8' },
  riwayatNominal: { fontSize: 15, fontWeight: '700', color: '#10b981' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingVertical: 10, position: 'absolute', bottom: 0, left: 0, right: 0, elevation: 12 },
  navItem: { flex: 1, alignItems: 'center' },
  navLabel: { fontSize: 12, marginTop: 4, color: '#64748b' },
});