import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

export default function AddAllergyScreen({ route, navigation }) {
  const { patientId } = route.params;
  const [allergen, setAllergen] = useState('');
  const [severity, setSeverity] = useState('CRITICAL'); // Matches common backend Enum
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!allergen) return alert("Please enter an allergen (e.g. Peanuts)");
    
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      // LOG THE ATTEMPT
      console.log("Saving allergy for:", patientId);

      const response = await axios.post(
        `${API_BASE_URL}/api/v1/patients/${patientId}/allergies`, 
        { 
          allergen: allergen, 
          severity: severity, 
          reaction: "Managed via Mobile App" 
        },
        { headers: { Authorization: `Bearer ${token}` }}
      );

      alert("SUCCESS: Allergy saved!");
      navigation.goBack(); 
    } catch (e) { 
      console.error(e.response?.data);
      alert("FAIL: " + (e.response?.data?.detail || "Connection Error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>New Allergy Alert</Text>
      <TextInput style={styles.input} placeholder="Allergen (e.g. Penicillin)" value={allergen} onChangeText={setAllergen} />
      
      <Text style={styles.label}>Severity Level:</Text>
      <View style={{flexDirection: 'row', marginBottom: 20}}>
        {['LOW', 'MEDIUM', 'CRITICAL'].map(s => (
          <TouchableOpacity key={s} onPress={() => setSeverity(s)} style={[styles.sBtn, severity === s && styles.sBtnActive]}>
            <Text style={severity === s ? {color:'#fff'} : {}}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.btn} onPress={handleSave} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>SAVE TO PHR</Text>}
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, backgroundColor: '#fff', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30 },
  label: { fontSize: 12, color: '#666', marginBottom: 10 },
  input: { backgroundColor: '#f0f2f5', padding: 18, borderRadius: 12, marginBottom: 20 },
  sBtn: { flex: 1, padding: 10, alignItems: 'center', backgroundColor: '#f0f2f5', margin: 2, borderRadius: 8 },
  sBtnActive: { backgroundColor: '#d32f2f' },
  btn: { backgroundColor: '#333', padding: 20, borderRadius: 12 },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' }
});