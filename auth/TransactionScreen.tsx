import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { db } from '../config/firebaseConfig';
import { ref, onValue, push, set, update } from 'firebase/database';

type Product = {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  kategori: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type Props = {
  onBack: () => void;
  namaToko?: string;
  kasirName: string;
};

export default function TransactionScreen({ onBack, namaToko, kasirName }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<any>(null);

  useEffect(() => {
    const productsRef = ref(db, 'products');
    const unsubscribe = onValue(productsRef, (snapshot) => {
      if (snapshot.exists()) {
        const dataMentah = snapshot.val();
        const listProduk: Product[] = Object.keys(dataMentah).map((key) => ({
          id: key,
          ...dataMentah[key],
        }));
        setProducts(listProduk);
      } else {
        setProducts([]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Gagal mengambil data produk:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const addToCart = (product: Product) => {
    if (product.stok <= 0) {
      Alert.alert('Gagal', 'Stok produk habis!');
      return;
    }
    const existingItem = cart.find((item) => item.product.id === product.id);
    if (existingItem) {
      if (existingItem.quantity >= product.stok) {
        Alert.alert('Gagal', 'Jumlah melebihi stok yang tersedia.');
        return;
      }
      setCart(cart.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalBelanja = cart.reduce((sum, item) => sum + item.product.harga * item.quantity, 0);

  const filteredProducts = products.filter((p) => p.nama.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setLoading(true);

    try {
      const dataTransaksi = {
        namaToko: namaToko || 'Cabang Umum',
        kasir: kasirName,
        waktu: new Date().toISOString(),
        totalBelanja: totalBelanja,
        items: cart.map((item) => ({
          namaProduk: item.product.nama,
          hargaSatuan: item.product.harga,
          jumlah: item.quantity,
          subtotal: item.product.harga * item.quantity
        })),
      };

      await set(push(ref(db, 'transactions')), dataTransaksi);

      const updates: any = {};
      cart.forEach((item) => {
        updates[`products/${item.product.id}/stok`] = item.product.stok - item.quantity;
      });
      await update(ref(db), updates);

      setLastTransaction(dataTransaksi);
      setShowReceipt(true);
      setCart([]);
    } catch (error) {
      Alert.alert('Gagal', 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={24} color="#ffffff" /></TouchableOpacity>
        <View><Text style={styles.headerTitle}>Transaksi Baru</Text><Text style={styles.headerSub}>{namaToko}</Text></View>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#94a3b8" style={styles.searchIcon} />
        <TextInput style={styles.searchInput} placeholder="Cari produk..." value={searchQuery} onChangeText={setSearchQuery} />
      </View>

      {loading ? <ActivityIndicator size="large" color="#6366f1" style={{ flex: 1 }} /> : (
        <FlatList data={filteredProducts} keyExtractor={(i) => i.id} contentContainerStyle={styles.listContainer} renderItem={({ item }) => (
          <View style={styles.productCard}>
            <View style={{ flex: 1 }}><Text style={styles.productName}>{item.nama}</Text><Text style={styles.productPrice}>Rp {item.harga.toLocaleString('id-ID')}</Text></View>
            <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}><Ionicons name="add" size={20} color="#ffffff" /></TouchableOpacity>
          </View>
        )}/>
      )}

      <View style={styles.footerContainer}>
        <View style={styles.summaryRow}><Text style={styles.summaryText}>Total Item: {totalItems}</Text><Text style={styles.totalPrice}>Rp {totalBelanja.toLocaleString('id-ID')}</Text></View>
        <TouchableOpacity style={[styles.checkoutButton, cart.length === 0 && { backgroundColor: '#cbd5e1' }]} onPress={handleCheckout} disabled={cart.length === 0}><Text style={styles.checkoutText}>Bayar & Simpan</Text></TouchableOpacity>
      </View>

      {/* Elegant Receipt Modal */}
      <Modal visible={showReceipt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.receiptContainer}>
            <View style={styles.receiptHeader}>
              <Ionicons name="receipt-outline" size={40} color="#6366f1" />
              <Text style={styles.receiptTitle}>Struk Pembayaran</Text>
              <Text style={styles.tokoName}>{lastTransaction?.namaToko}</Text>
            </View>

            <View style={styles.dividerDashed} />

            <View style={styles.receiptBody}>
              {lastTransaction?.items.map((it: any, index: number) => (
                <View key={index} style={styles.receiptItem}>
                  <Text style={styles.itemName}>{it.namaProduk} <Text style={{color:'#64748b'}}>x{it.jumlah}</Text></Text>
                  <Text style={styles.itemPrice}>Rp {it.subtotal.toLocaleString('id-ID')}</Text>
                </View>
              ))}
            </View>

            <View style={styles.dividerDashed} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Bayar</Text>
              <Text style={styles.totalValue}>Rp {lastTransaction?.totalBelanja.toLocaleString('id-ID')}</Text>
            </View>

            <TouchableOpacity style={styles.printButton} onPress={() => setShowReceipt(false)}>
              <Text style={styles.printButtonText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  header: { backgroundColor: '#6366f1', paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
  backButton: { marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff' },
  headerSub: { fontSize: 14, color: '#e0e7ff' },
  searchContainer: { flexDirection: 'row', backgroundColor: '#ffffff', margin: 16, borderRadius: 12, alignItems: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 44, fontSize: 15 },
  listContainer: { paddingHorizontal: 16, paddingBottom: 150 },
  productCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, elevation: 2 },
  productName: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  productPrice: { fontSize: 14, fontWeight: '700', color: '#6366f1', marginTop: 4 },
  addButton: { backgroundColor: '#6366f1', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  footerContainer: { position: 'absolute', bottom: 60, left: 0, right: 0, backgroundColor: '#ffffff', padding: 16, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  summaryText: { fontSize: 14, color: '#64748b' },
  totalPrice: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  checkoutButton: { backgroundColor: '#10b981', borderRadius: 12, height: 48, justifyContent: 'center', alignItems: 'center' },
  checkoutText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  
  // New Styles for Elegant Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center' },
  receiptContainer: { backgroundColor: '#ffffff', padding: 24, borderRadius: 20, width: '90%', maxWidth: 400, alignItems: 'center' },
  receiptHeader: { alignItems: 'center', marginBottom: 10 },
  receiptTitle: { fontSize: 22, fontWeight: '800', color: '#1e293b', marginTop: 10 },
  tokoName: { fontSize: 14, color: '#64748b', marginTop: 4 },
  dividerDashed: { height: 1, width: '100%', borderStyle: 'dashed', borderWidth: 1, borderColor: '#cbd5e1', marginVertical: 15 },
  receiptBody: { width: '100%' },
  receiptItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  itemName: { fontSize: 15, color: '#334155' },
  itemPrice: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 10 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#64748b' },
  totalValue: { fontSize: 20, fontWeight: '800', color: '#6366f1' },
  printButton: { marginTop: 25, backgroundColor: '#6366f1', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 12, width: '100%' },
  printButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '700', textAlign: 'center' }
});