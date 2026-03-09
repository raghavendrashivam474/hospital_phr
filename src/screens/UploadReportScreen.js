import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Client, Storage, ID } from 'react-native-appwrite'; 
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';
import { Platform } from 'react-native'; // Ensure Platform is imported

// 1. Initialize Appwrite with your Frankfurt Endpoint
const APPWRITE_PROJECT_ID = '69a9f0830033dce15f2a';
const APPWRITE_BUCKET_ID = 'medical_reports'; // Ensure this is the ID in your console

const client = new Client()
    .setEndpoint('https://fra.cloud.appwrite.io/v1') 
    .setProject(APPWRITE_PROJECT_ID);

const storage = new Storage(client);

export default function UploadReportScreen({ route, navigation }) {
  const { patientId } = route.params;
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const pickDocument = async () => {
    try {
      let result = await DocumentPicker.getDocumentAsync({ 
        type: "*/*",
        copyToCacheDirectory: true 
      });
      if (!result.canceled) {
        setFile(result.assets[0]);
        console.log("File Selected:", result.assets[0].name);
      }
    } catch (err) {
      Alert.alert("Error", "Failed to pick document");
    }
  };

  
   const handleUpload = async () => {
    if (!file) return alert("Select a file first");
    setUploading(true);

    try {
      const token = await AsyncStorage.getItem('userToken');
      
      // 1. Create the Form Data Package
      const formData = new FormData();
      
      // We manually add the File ID (Unique)
      const fileId = 'unique()'; 
      formData.append('fileId', fileId);

      // The key MUST be 'file'
      formData.append('file', {
        uri: file.uri,
        name: file.name || "report.pdf",
        type: file.mimeType || "application/pdf",
      });

      console.log("Step 1: Sending direct REST request to Appwrite...");

      // 2. USE DIRECT FETCH TO APPWRITE (Bypasses SDK bugs)
      const appwriteUrl = `https://fra.cloud.appwrite.io/v1/storage/buckets/medical_reports/files`;
      
      const response = await fetch(appwriteUrl, {
        method: 'POST',
        body: formData,
        headers: {
          'X-Appwrite-Project': '69a9f0830033dce15f2a', // Your Project ID
          // Note: Do NOT set Content-Type header when using FormData with fetch
        },
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.log("Appwrite Error Detail:", responseData);
        throw new Error(responseData.message || "Cloud rejected the file");
      }

      console.log("Step 2: Cloud Success, ID:", responseData.$id);

      // 3. CONSTRUCT THE VIEW URL
      const fileUrl = `https://fra.cloud.appwrite.io/v1/storage/buckets/medical_reports/files/${responseData.$id}/view?project=69a9f0830033dce15f2a`;

      // 4. NOTIFY BACKEND (Your Laptop)
      const backendUrl = `${API_BASE_URL}/api/v1/patients/${patientId}/save-cloud-link?file_url=${encodeURIComponent(fileUrl)}`;

      await axios.post(backendUrl, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("🎉 SUCCESS: Uploaded to Cloud!");
      navigation.goBack();

    } catch (error) {
      console.error("Technical Error:", error);
      alert("UPLOAD FAILED: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cloud Report Upload</Text>
      <Text style={styles.subtitle}>Appwrite Secure Storage (Frankfurt)</Text>

      <TouchableOpacity style={styles.pickArea} onPress={pickDocument}>
        <Text style={styles.pickText}>
          {file ? `✅ ${file.name}` : "📁 TAP TO SELECT PDF OR IMAGE"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.btn, (!file || uploading) && { opacity: 0.6 }]} 
        onPress={handleUpload} 
        disabled={uploading || !file}
      >
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>CONFIRM CLOUD UPLOAD</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()} style={{marginTop: 20}}>
        <Text style={{color: '#666'}}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center' },
  subtitle: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 30 },
  pickArea: { 
    padding: 40, 
    borderWidth: 2, 
    borderStyle: 'dashed', 
    borderColor: '#1976D2', 
    borderRadius: 20, 
    marginBottom: 30, 
    alignItems: 'center',
    backgroundColor: '#F5F9FF'
  },
  pickText: { color: '#1976D2', fontWeight: 'bold', textAlign: 'center' },
  btn: { backgroundColor: '#4CAF50', padding: 20, borderRadius: 15, elevation: 3 },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 16 }
});