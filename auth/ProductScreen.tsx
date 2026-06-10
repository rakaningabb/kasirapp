import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// 1. Import konfigurasi database Firebase Anda
import { db } from '../config/firebaseConfig';
import { ref, onValue, push, set, remove } from 'firebase/database';

type Product = {
  id: string;
  nama: string;
  harga: number;
  stok: number;
  kategori: string;
  deskripsi?: string;
};

export default function ProductScreen() {
  // State Data Produk
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // State Modal Tambah Produk
  const [modalVisible, setModalVisible] = useState(false);
  const [namaProduk, setNamaProduk] = useState('');
  const [harga, setHarga] = useState('');
  const [stok, setStok] = useState('');
  const [kategori, setKategori] = useState('Makanan');
  const [deskripsi, setDeskripsi] = useState('');

  // Kategori List
  const categories = ['Semua', 'Makanan', 'Minuman', 'Snack', 'Elektronik', 'Pakaian', 'Lainnya'];

  // 2. Mengambil data produk secara REAL-TIME dari Firebase
  useEffect(() => {
    const productsRef = ref(db, 'products');

    const unsubscribe = onValue(productsRef, (snapshot) => {
      if (snapshot.exists()) {
        const dataMentah = snapshot.val();
        // Mengubah objek Firebase menjadi Array agar bisa dibaca FlatList
        const listProduk: Product[] = Object.keys(dataMentah).map((key) => ({
          id: key,
          nama: dataMentah[key].nama,
          harga: Number(dataMentah[key].harga),
          stok: Number(dataMentah[key].stok),
          kategori: dataMentah[key].kategori,
          deskripsi: dataMentah[key].deskripsi || '',
        }));
        setProducts(listProduk);
      } else {
        setProducts([]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Gagal mengambil data:", error);
      setLoading(false);
    });

    // Clean up listener saat komponen tidak digunakan
    return () => unsubscribe();
  }, []);

  // 3. Fungsi Menyimpan Produk Baru ke Firebase
  const handleAddProduct = async () => {
    if (!namaProduk || !harga || !stok) {
      Alert.alert('Eror', 'Mohon isi semua kolom yang wajib (*) !');
      return;
    }

    try {
      const productsRef = ref(db, 'products');
      // Membuat referensi node baru dengan ID unik otomatis dari Firebase
      const newProductRef = push(productsRef);

      const produkBaru = {
        nama: namaProduk,
        harga: parseInt(harga),
        stok: parseInt(stok),
        kategori: kategori,
        deskripsi: deskripsi,
      };

      // Set data ke Firebase
      await set(newProductRef, produkBaru);

      Alert.alert('Sukses', 'Produk berhasil ditambahkan!');
      
      // Reset Form & Tutup Modal
      setNamaProduk('');
      setHarga('');
      setStok('');
      setKategori('Makanan');
      setDeskripsi('');
      setModalVisible(false);
    } catch (error) {
      console.error("Gagal menyimpan ke Firebase:", error);
      Alert.alert('Gagal', 'Terjadi kesalahan saat menyimpan produk.');
    }
  };

  // 4. Fungsi Menghapus Produk dari Firebase
  const handleDeleteProduct = (id: string) => {
    Alert.alert(
      'Hapus Produk',
      'Apakah Anda yakin ingin menghapus produk ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Hapus', 
          style: 'destructive',
          onPress: async () => {
            try {
              const productItemRef = ref(db, `products/${id}`);
              await remove(productItemRef);
              Alert.alert('Sukses', 'Produk berhasil dihapus.');
            } catch (error) {
              Alert.alert('Gagal', 'Tidak dapat menghapus produk.');
            }
          }
        }
      ]
    );
  };

  // Filter & Pencarian Produk
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.kategori.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || p.kategori === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Statistik Ringkas
  const totalStokMenipis = products.filter(p => p.stok <= 5).length;
  const totalKategoriUnik = new Set(products.map(p => p.kategori)).size;

  return (
    <View style={styles.container}>
      {/* Header Atas */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Daftar Produk</Text>
        <Text style={styles.headerSub}>{products.length} item tersimpan</Text>
        <TouchableOpacity style={styles.floatingAddButton} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Ringkasan Info / Statistik */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{products.length}</Text>
          <Text style={styles.statLabel}>Total Produk</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, totalStokMenipis > 0 && { color: '#ef4444' }]}>
            {totalStokMenipis}
          </Text>
          <Text style={styles.statLabel}>Stok Menipis</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalKategoriUnik}</Text>
          <Text style={styles.statLabel}>Kategori</Text>
        </View>
      </View>

      {/* Kolom Pencarian */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#94a3b8" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama produk atau kategori..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Horizontal Filter Kategori */}
      <View style={{ height: 40, marginBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryBadge, selectedCategory === cat && styles.categoryBadgeActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List Item Tampilan Produk */}
      {loading ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View style={styles.productCard}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.productName}>{item.nama}</Text>
                  <View style={styles.tagKategori}><Text style={styles.tagKategoriText}>{item.kategori}</Text></View>
                </View>
                {item.deskripsi ? <Text style={styles.productDesc}>{item.deskripsi}</Text> : null}
                <Text style={styles.productPrice}>Rp {item.harga.toLocaleString('id-ID')}</Text>
                <Text style={[styles.productStock, item.stok <= 5 && { color: '#ef4444', fontWeight: '700' }]}>
                  • Stok: {item.stok}
                </Text>
              </View>
              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteProduct(item.id)}>
                  <Ionicons name="trash-outline" size={18} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* MODAL TAMBAH PRODUK BARU */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✨ Tambah Produk Baru</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <Text style={styles.inputLabel}>Nama Produk *</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Nasi Goreng Spesial"
                value={namaProduk}
                onChangeText={setNamaProduk}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ width: '48%' }}>
                  <Text style={styles.inputLabel}>Harga (Rp) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    keyboardType="numeric"
                    value={harga}
                    onChangeText={setHarga}
                  />
                </View>
                <View style={{ width: '48%' }}>
                  <Text style={styles.inputLabel}>Stok *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    keyboardType="numeric"
                    value={stok}
                    onChangeText={setStok}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Kategori</Text>
              <View style={styles.pickerContainer}>
                {categories.filter(c => c !== 'Semua').map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.pickerItem, kategori === cat && styles.pickerItemActive]}
                    onPress={() => setKategori(cat)}
                  >
                    <Text style={[styles.pickerItemText, kategori === cat && { color: '#ffffff' }]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Deskripsi (Opsional)</Text>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Deskripsi singkat produk..."
                multiline={true}
                value={deskripsi}
                onChangeText={setDeskripsi}
              />

              {/* Tombol Aksi Modal */}
              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.btnBatal} onPress={() => setModalVisible(false)}>
                  <Text style={{ color: '#64748b', fontWeight: '600' }}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSimpan} onPress={handleAddProduct}>
                  <Ionicons name="cloud-upload-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={{ color: '#ffffff', fontWeight: '700' }}>Tambahkan</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fc' },
  header: { backgroundColor: '#4f46e5', paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, position: 'relative' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
  headerSub: { fontSize: 13, color: '#e0e7ff', marginTop: 2 },
  floatingAddButton: { position: 'absolute', right: 20, bottom: 16, backgroundColor: '#10b981', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  statCard: { flex: 1, backgroundColor: '#ffffff', padding: 12, borderRadius: 12, alignItems: 'center', marginHorizontal: 4, elevation: 2, shadowColor: '#000', shadowOpacity: 0.02, shadowRadius: 4 },
  statValue: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  statLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
  searchContainer: { flexDirection: 'row', backgroundColor: '#ffffff', marginHorizontal: 16, marginBottom: 12, borderRadius: 12, alignItems: 'center', paddingHorizontal: 12, height: 44, borderWidth: 1, borderColor: '#e2e8f0' },
  searchInput: { flex: 1, fontSize: 14 },
  categoryBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#ffffff', marginRight: 8, height: 32, borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center' },
  categoryBadgeActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  categoryText: { fontSize: 13, color: '#64748b', fontWeight: '500' },
  categoryTextActive: { color: '#ffffff', fontWeight: '600' },
  productCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.02 },
  productName: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  productDesc: { fontSize: 12, color: '#64748b', marginTop: 2 },
  productPrice: { fontSize: 15, fontWeight: '800', color: '#4f46e5', marginTop: 6 },
  productStock: { fontSize: 12, color: '#64748b', marginTop: 4 },
  tagKategori: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginLeft: 8 },
  tagKategoriText: { fontSize: 10, color: '#475569', fontWeight: '600' },
  actionButtons: { flexDirection: 'row', alignItems: 'center' },
  deleteButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fef2f2', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#f8f9fc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 14, height: 46, fontSize: 14, color: '#1e293b' },
  pickerContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  pickerItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  pickerItemActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  pickerItemText: { fontSize: 12, color: '#475569', fontWeight: '500' },
  modalFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24, paddingBottom: 20 },
  btnBatal: { flex: 1, height: 46, borderRadius: 12, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  btnSimpan: { flex: 2, height: 46, borderRadius: 12, backgroundColor: '#4f46e5', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
});