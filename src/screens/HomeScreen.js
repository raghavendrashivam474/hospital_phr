import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🏥 PHR System</Text>
      <TouchableOpacity style={[styles.btn, {backgroundColor:'#d32f2f'}]} onPress={() => navigation.navigate('Scanner')}>
        <Text style={styles.btnText}>🚨 EMERGENCY SCAN</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.btn, {backgroundColor:'#1976D2'}]} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.btnText}>🔐 STAFF LOGIN</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  logo: { fontSize: 32, fontWeight: 'bold', marginBottom: 50 },
  btn: { width: '100%', padding: 20, borderRadius: 15, marginBottom: 20 },
  btnText: { color: '#fff', textAlign: 'center', fontSize: 18, fontWeight: 'bold' }
});