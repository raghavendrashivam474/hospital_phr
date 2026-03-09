import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config'; 

export default function RegisterPatientScreen({ navigation }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    dob: '', // Format: YYYY-MM-DD
    gender: 'male',
    blood_group: '',
    // NEW: Emergency Contact Fields
    contact_name: '',
    contact_relation: '',
    contact_phone: ''
  });

  const handleRegister = async () => {
    // 1. Basic Validation
    if (!formData.first_name || !formData.phone || !formData.dob) {
      alert("Validation Error: First Name, Phone, and DOB are required.");
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      // 2. API Request (Now includes contact details)
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/patients/register`, 
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          } 
        }
      );

      // 3. Success Feedback
      alert("SUCCESS: Patient " + formData.first_name + " registered with emergency contact.");
      
      // 4. Return to Dashboard (where stats will auto-update)
      navigation.navigate('StaffDashboard');
      
    } catch (error) {
      console.error("Registration Error:", error);
      const detail = error.response?.data?.detail || "Connection Error";
      alert("SERVER ERROR: " + (typeof detail === 'string' ? detail : JSON.stringify(detail)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>New Patient Record</Text>
      
      <Text style={styles.sectionHeader}>PERSONAL DETAILS</Text>
      
      <TextInput 
        style={styles.input} 
        placeholder="First Name *" 
        value={formData.first_name} 
        onChangeText={(v) => setFormData({...formData, first_name: v})} 
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="Last Name" 
        value={formData.last_name} 
        onChangeText={(v) => setFormData({...formData, last_name: v})} 
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="Phone Number *" 
        keyboardType="phone-pad" 
        value={formData.phone} 
        onChangeText={(v) => setFormData({...formData, phone: v})} 
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="DOB (YYYY-MM-DD) *" 
        value={formData.dob} 
        onChangeText={(v) => setFormData({...formData, dob: v})} 
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="Blood Group (e.g. B+)" 
        value={formData.blood_group} 
        onChangeText={(v) => setFormData({...formData, blood_group: v})} 
      />
      
      <Text style={styles.label}>GENDER</Text>
      <View style={styles.genderContainer}>
        <TouchableOpacity 
          onPress={() => setFormData({...formData, gender: 'male'})} 
          style={[styles.genderBtn, formData.gender === 'male' && styles.activeGender]}
        >
          <Text style={formData.gender === 'male' ? {color: '#fff'} : {color: '#000'}}>Male</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setFormData({...formData, gender: 'female'})} 
          style={[styles.genderBtn, formData.gender === 'female' && styles.activeGender]}
        >
          <Text style={formData.gender === 'female' ? {color: '#fff'} : {color: '#000'}}>Female</Text>
        </TouchableOpacity>
      </View>

      {/* --- NEW SECTION: EMERGENCY CONTACT --- */}
      <Text style={styles.sectionHeader}>PRIMARY EMERGENCY CONTACT</Text>
      
      <TextInput 
        style={styles.input} 
        placeholder="Full Name (e.g. Sarah Patel)" 
        value={formData.contact_name} 
        onChangeText={(v) => setFormData({...formData, contact_name: v})} 
      />

      <TextInput 
        style={styles.input} 
        placeholder="Relationship (e.g. Wife, Brother)" 
        value={formData.contact_relation} 
        onChangeText={(v) => setFormData({...formData, contact_relation: v})} 
      />

      <TextInput 
        style={styles.input} 
        placeholder="Contact Phone Number" 
        keyboardType="phone-pad"
        value={formData.contact_phone} 
        onChangeText={(v) => setFormData({...formData, contact_phone: v})} 
      />

      <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>CREATE FULL RECORD</Text>
        )}
      </TouchableOpacity>
      
      <View style={{height: 60}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 25, marginTop: 20, color: '#333' },
  sectionHeader: { fontSize: 13, fontWeight: 'bold', color: '#1976D2', marginBottom: 10, marginTop: 15, letterSpacing: 1 },
  label: { fontSize: 11, color: '#888', marginBottom: 5 },
  input: { backgroundColor: '#f0f2f5', padding: 15, borderRadius: 12, marginBottom: 15, fontSize: 16, borderWidth: 1, borderColor: '#eee' },
  genderContainer: { flexDirection: 'row', marginBottom: 20 },
  genderBtn: { flex: 1, padding: 15, alignItems: 'center', backgroundColor: '#f0f2f5', marginHorizontal: 5, borderRadius: 12 },
  activeGender: { backgroundColor: '#1976D2' },
  submitBtn: { backgroundColor: '#4CAF50', padding: 20, borderRadius: 15, marginTop: 30, marginBottom: 20, elevation: 3 },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 16 }
});