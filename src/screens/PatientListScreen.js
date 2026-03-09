import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config'; 

// const API_BASE_URL = "http://192.168.1.6:8000"; // USE YOUR IP

export default function PatientListScreen({ navigation }) {
  const [patients, setPatients] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/api/v1/patients/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPatients(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearch(text);
    const filteredData = patients.filter(p => 
      p.first_name.toLowerCase().includes(text.toLowerCase()) || 
      p.phone.includes(text)
    );
    setFiltered(filteredData);
  };

  if (loading) return <ActivityIndicator style={{flex:1}} size="large" />;

  return (
    <View style={styles.container}>
      <TextInput 
        style={styles.searchBar} 
        placeholder="Search by name or phone..." 
        value={search}
        onChangeText={handleSearch}
      />

      <FlatList 
        data={filtered}
        keyExtractor={(item) => item.patient_id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.patientCard}
            onPress={() => navigation.navigate('EmergencyResult', { patientData: item, API_BASE_URL })}
          >
            <View>
              <Text style={styles.name}>{item.first_name} {item.last_name}</Text>
              <Text style={styles.phone}>{item.phone} • {item.blood_group}</Text>
            </View>
            <Text style={styles.arrow}>➔</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5', padding: 15 },
  searchBar: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 15, elevation: 2 },
  patientCard: { 
    backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 10, 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 1 
  },
  name: { fontSize: 18, fontWeight: 'bold' },
  phone: { color: '#666', marginTop: 4 },
  arrow: { fontSize: 20, color: '#1976D2' }
});