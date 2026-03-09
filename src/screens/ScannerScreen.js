import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ActivityIndicator, 
  TextInput,
  Alert 
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera'; 
import * as Location from 'expo-location'; // 1. IMPORT LOCATION
import axios from 'axios';
import { API_BASE_URL } from '../config'; 

export default function ScannerScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [manualHash, setManualHash] = useState('');

  // 2. REQUEST BOTH CAMERA AND GPS PERMISSIONS
  useEffect(() => {
    (async () => {
      if (!permission) await requestPermission();
      await Location.requestForegroundPermissionsAsync();
    })();
  }, []);

  const handleBarCodeScanned = async ({ data }) => {
    if (scanned || loading) return;
    setScanned(true);
    
    let hash = data;
    if (data.includes("PHR_PATIENT_")) {
      hash = data.split("PHR_PATIENT_")[1];
    }
    
    // Trigger data fetch with GPS coordinates
    fetchData(hash);
  };

  const fetchData = async (hash) => {
    if (!hash || hash.length < 5) {
      alert("Invalid ID entered.");
      return;
    }

    setLoading(true);
    try {
      // 3. CAPTURE CURRENT LOCATION
      let lat = "0";
      let lng = "0";
      
      try {
        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = location.coords.latitude.toString();
        lng = location.coords.longitude.toString();
        console.log(`[SOS] Location Captured: ${lat}, ${lng}`);
      } catch (locError) {
        console.log("Location access denied or timed out");
      }

      // 4. SEND SCAN DATA + LOCATION TO BACKEND
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/patients/scan/${hash}?lat=${lat}&lng=${lng}`
      );
      
      navigation.navigate('EmergencyResult', { patientData: response.data });
    } catch (error) {
      alert("Error: Record not found.");
    } finally {
      setLoading(false);
      setScanned(false);
    }
  };

  if (!permission) return <View style={styles.center}><ActivityIndicator size="large" /></View>;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={{textAlign: 'center', marginBottom: 20}}>No access to camera</Text>
        <TouchableOpacity style={styles.goBtn} onPress={requestPermission}>
          <Text style={{color: '#fff'}}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      >
        <View style={styles.overlay}>
          <View style={styles.unfocusedContainer}></View>
          <View style={styles.middleContainer}>
            <View style={styles.unfocusedContainer}></View>
            <View style={styles.focusedContainer}>
               <View style={styles.cornerTopLeft} /><View style={styles.cornerTopRight} />
               <View style={styles.cornerBottomLeft} /><View style={styles.cornerBottomRight} />
            </View>
            <View style={styles.unfocusedContainer}></View>
          </View>
          <View style={styles.unfocusedContainer}>
              <Text style={styles.hintText}>Point at Patient QR Code</Text>
              <Text style={styles.sosHint}>📍 Automatic SOS Location Enabled</Text>
          </View>
        </View>
      </CameraView>

      <View style={styles.footer}>
        <Text style={styles.footerLabel}>Can't Scan? Enter Patient ID:</Text>
        <View style={styles.inputRow}>
          <TextInput 
            style={styles.manualInput}
            placeholder="e.g. 8dd990fb..."
            placeholderTextColor="#999"
            value={manualHash}
            onChangeText={setManualHash}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.goBtn} onPress={() => fetchData(manualHash)}>
            <Text style={{color: '#fff', fontWeight: 'bold'}}>GO</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={{color: '#fff', marginTop: 10}}>Capturing SOS Location...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 20 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  unfocusedContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  middleContainer: { flexDirection: 'row', height: 260 },
  focusedContainer: { width: 260, position: 'relative' },
  hintText: { color: '#fff', fontSize: 14, textAlign: 'center', marginTop: 20, fontWeight: 'bold' },
  sosHint: { color: '#00ff00', fontSize: 10, marginTop: 5 },
  cornerTopLeft: { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 5, borderLeftWidth: 5, borderColor: '#00ff00' },
  cornerTopRight: { position: 'absolute', top: 0, right: 0, width: 40, height: 40, borderTopWidth: 5, borderRightWidth: 5, borderColor: '#00ff00' },
  cornerBottomLeft: { position: 'absolute', bottom: 0, left: 0, width: 40, height: 40, borderBottomWidth: 5, borderLeftWidth: 5, borderColor: '#00ff00' },
  cornerBottomRight: { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 5, borderRightWidth: 5, borderColor: '#00ff00' },
  footer: { position: 'absolute', bottom: 0, width: '100%', padding: 25, backgroundColor: 'rgba(0,0,0,0.95)', borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  footerLabel: { color: '#ccc', fontSize: 12, marginBottom: 10, textAlign: 'center' },
  inputRow: { flexDirection: 'row', marginBottom: 15 },
  manualInput: { flex: 1, backgroundColor: '#fff', padding: 12, borderRadius: 10, marginRight: 10, color: '#000' },
  goBtn: { backgroundColor: '#1976D2', paddingHorizontal: 20, borderRadius: 10, justifyContent: 'center' },
  loadingOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', zIndex: 999 }
});