import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Alert, Linking } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons'; 
import { API_BASE_URL } from '../config';

export default function StaffDashboard({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false); // New loading state for CSV

  const fetchStats = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) {
        navigation.replace('Home');
        return;
      }

      const res = await axios.get(`${API_BASE_URL}/api/v1/patients/stats/summary?t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(res.data);
    } catch (e) {
      console.log("Stats fetch failed");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchStats(); }, []));

  // --- NEW APPROACH: CLOUD-LINK EXPORT ---
  const handleExportCSV = async () => {
    alert("System: Generating your Cloud CSV Report...");
    setExporting(true);

    try {
      const token = await AsyncStorage.getItem('userToken');
      
      // Call the backend to generate the cloud file
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/patients/export/csv`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.download_url) {
        // Open the high-speed cloud link directly in the browser
        Linking.openURL(response.data.download_url);
        alert("✅ SUCCESS: Download started from Cloud.");
      }
    } catch (error) {
      console.error(error);
      alert("Export failed: Check backend connection.");
    } finally {
      setExporting(false);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('userToken');
    navigation.replace('Home');
  };

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchStats} />}
    >
      <View style={styles.brandHeader}>
        <Ionicons name="medical" size={32} color="#1976D2" />
        <View style={{marginLeft: 10}}>
          <Text style={styles.brandName}>City Central</Text>
          <Text style={styles.brandSub}>Cloud Console Active</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="people" size={24} color="#1976D2" />
          <Text style={styles.statNumber}>{stats ? stats.total_patients : '0'}</Text>
          <Text style={styles.statLabel}>Total Patients</Text>
        </View>
        <View style={[styles.statCard, {backgroundColor: '#E8F5E9'}]}>
          <Ionicons name="water" size={24} color="#2E7D32" />
          <Text style={[styles.statNumber, {color: '#2E7D32'}]}>
            {stats ? Object.keys(stats.blood_distribution).length : '0'}
          </Text>
          <Text style={styles.statLabel}>Blood Types</Text>
        </View>
      </View>

      <Text style={styles.sectionHeader}>Management Actions</Text>

      <View style={styles.menuGrid}>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Scanner')}>
          <View style={[styles.iconCircle, {backgroundColor: '#E3F2FD'}]}>
            <Ionicons name="qr-code" size={28} color="#1976D2" />
          </View>
          <Text style={styles.menuText}>Scan QR</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('RegisterPatient')}>
          <View style={[styles.iconCircle, {backgroundColor: '#E8F5E9'}]}>
            <Ionicons name="person-add" size={28} color="#2E7D32" />
          </View>
          <Text style={styles.menuText}>Register</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('PatientList')}>
          <View style={[styles.iconCircle, {backgroundColor: '#FFF3E0'}]}>
            <Ionicons name="list" size={28} color="#F57C00" />
          </View>
          <Text style={styles.menuText}>Directory</Text>
        </TouchableOpacity>

        {/* REINTRODUCED: Export CSV Button */}
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={handleExportCSV}
          disabled={exporting}
        >
          <View style={[styles.iconCircle, {backgroundColor: '#F3E5F5'}]}>
            {exporting ? (
              <ActivityIndicator color="#7B1FA2" />
            ) : (
              <Ionicons name="download" size={28} color="#7B1FA2" />
            )}
          </View>
          <Text style={styles.menuText}>Export CSV</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  content: { padding: 25, paddingTop: 40 },
  brandHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
  brandName: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  brandSub: { fontSize: 12, color: '#888', textTransform: 'uppercase' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  statCard: { backgroundColor: '#fff', padding: 20, borderRadius: 20, width: '48%', alignItems: 'center', elevation: 3 },
  statNumber: { fontSize: 28, fontWeight: 'bold', color: '#1976D2', marginVertical: 5 },
  statLabel: { fontSize: 11, color: '#666', fontWeight: 'bold' },
  sectionHeader: { fontSize: 18, fontWeight: 'bold', color: '#444', marginBottom: 15 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  menuItem: { backgroundColor: '#fff', width: '48%', padding: 20, borderRadius: 20, alignItems: 'center', marginBottom: 15, elevation: 2 },
  iconCircle: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  menuText: { fontWeight: 'bold', color: '#444' },
  logoutBtn: { marginTop: 40, padding: 10 },
  logoutText: { color: '#d32f2f', textAlign: 'center', fontWeight: 'bold' }
});