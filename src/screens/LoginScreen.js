import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config'; 

// 1. Double-check this IP matches your ipconfig exactly!
// const API_BASE_URL = "http://192.168.1.6:8000"; 

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      // 2. FastAPI expects 'x-www-form-urlencoded' data for login
      const params = new URLSearchParams();
      params.append('username', email);
      params.append('password', password);

      console.log("Attempting login to:", `${API_BASE_URL}/api/v1/auth/login`);

      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/login`, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });

      // 3. Save the token
      const token = response.data.access_token;
      await AsyncStorage.setItem('userToken', token);
      
      console.log("Login Successful! Token saved.");
      Alert.alert("Success", "Logged in successfully!");
      
      // 4. Move to Dashboard
      navigation.navigate('StaffDashboard');

    } catch (error) {
      console.error("Login Error Details:", error.response ? error.response.data : error.message);
      
      const errorMsg = error.response?.data?.detail || "Make sure your backend is running at " + API_BASE_URL;
      Alert.alert("Login Failed", errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Staff Portal</Text>
      <Text style={styles.subtitle}>Enter your credentials to manage records</Text>
      
      <TextInput 
        style={styles.input} 
        placeholder="Email (staff@test.com)" 
        value={email} 
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="Password" 
        secureTextEntry 
        value={password} 
        onChangeText={setPassword}
      />

      <TouchableOpacity 
        style={[styles.btn, loading && {opacity: 0.7}]} 
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>SIGN IN</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => navigation.goBack()} style={{marginTop: 20}}>
        <Text style={{color: '#666', textAlign: 'center'}}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 30 },
  input: { backgroundColor: '#f0f2f5', padding: 18, borderRadius: 12, marginBottom: 15, fontSize: 16 },
  btn: { backgroundColor: '#1976D2', padding: 18, borderRadius: 12, elevation: 2 },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 16 }
});