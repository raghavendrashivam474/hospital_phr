import React, { useState, useEffect, useCallback } from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  Platform,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Ionicons } from '@expo/vector-icons'; 
import { API_BASE_URL } from "../config";

export default function EmergencyResultScreen({ route, navigation }) {
  const [data, setData] = useState(route.params.patientData);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [fhirData, setFhirData] = useState(null);
  const [showFhir, setShowFhir] = useState(false);

  // 1. Auth Check and auto-refresh logic
  useFocusEffect(
    useCallback(() => {
      const checkAuthAndRefresh = async () => {
        const token = await AsyncStorage.getItem("userToken");
        if (token) {
          setIsStaff(true);
          fetchLatestData(token);
        } else {
          setIsStaff(false);
          // If public, we still refresh to get latest allergies/contacts
          fetchLatestData(null);
        }
      };
      checkAuthAndRefresh();
    }, []),
  );

  const fetchLatestData = async (token = null) => {
    try {
      setRefreshing(true);
      const authToken = token || (await AsyncStorage.getItem("userToken"));
      
      // We use the GET /{id} endpoint which now returns EVERYTHING (contacts, allergies, records)
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/patients/${data.patient_id}?t=${Date.now()}`,
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} },
      );
      setData(response.data);
    } catch (error) {
      console.log("Refresh failed - check if patient exists in cloud");
    } finally {
      setRefreshing(false);
    }
  };

  // --- RECTIFIED PDF LOGIC ---
  const handleExportPDF = async () => {
    alert("System: Generating Hospital Discharge Summary...");
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/patients/${data.patient_id}/export-pdf`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.download_url) {
        // Direct link to the Appwrite download trigger
        Linking.openURL(response.data.download_url);
        alert("✅ SUCCESS: PDF Summary is downloading.");
      }
    } catch (error) {
      console.error(error);
      alert("Export failed: Backend error generating PDF.");
    } finally {
      setLoading(false);
    }
  };

  const openMedicalReport = async (fileUrl) => {
    if (!fileUrl) return alert("File path missing");
    let fullUrl = fileUrl.startsWith('http') ? fileUrl : `${API_BASE_URL}${fileUrl}`;
    
    if (Platform.OS === 'web') {
      const anchor = document.body.appendChild(document.createElement('a'));
      anchor.href = fullUrl;
      anchor.target = '_blank';
      anchor.click();
      anchor.remove();
    } else {
      Linking.openURL(fullUrl);
    }
  };

  const requestDelete = (type, id, name) => {
    const message = `Permanently remove this ${type}: ${name || ""}?`;
    if (Platform.OS === "web") {
      if (window.confirm(message)) handleDelete(type, id);
    } else {
      Alert.alert("🚨 Confirm Delete", message, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => handleDelete(type, id) },
      ]);
    }
  };

  const handleDelete = async (type, id) => {
    const targetId = id || data.patient_id;
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("userToken");
      let endpoint = "";
      if (type === "allergy") endpoint = `${API_BASE_URL}/api/v1/patients/allergies/${targetId}`;
      else if (type === "report") endpoint = `${API_BASE_URL}/api/v1/patients/records/${targetId}`;
      else if (type === "patient") endpoint = `${API_BASE_URL}/api/v1/patients/${targetId}`;

      await axios.delete(endpoint, { headers: { Authorization: `Bearer ${token}` } });

      if (type === "patient") {
        alert("SUCCESS: Patient record erased.");
        navigation.replace("StaffDashboard");
      } else {
        alert("Removed.");
        fetchLatestData(); 
      }
    } catch (error) {
      alert("Delete failed: Check permissions.");
    } finally {
      setLoading(false);
    }
  };

  const fetchFhirJson = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/patients/${data.patient_id}/fhir`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setFhirData(response.data);
      setShowFhir(true);
    } catch (error) {
      alert("Failed to generate FHIR report");
    } finally {
      setLoading(false);
    }
  };

  // Unified Data Helpers
  const displayName = data.full_name || `${data.first_name} ${data.last_name}`;
  const reports = data.medical_records || data.medical_history || [];
  const allergies = data.allergies || [];
  const contacts = data.emergency_contacts || []; 

  return (
    <SafeAreaView style={styles.container}>
      {/* HL7 FHIR MODAL */}
      <Modal visible={showFhir} animationType="slide" transparent={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#1e1e1e" }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>HL7 FHIR Bundle</Text>
            <TouchableOpacity onPress={() => setShowFhir(false)}>
              <Text style={{ color: "#fff", fontWeight: "bold" }}>CLOSE</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.jsonContainer}>
            <Text style={styles.jsonText}>{JSON.stringify(fhirData, null, 2)}</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchLatestData} />}
      >
        {/* DYNAMIC HEADER */}
        <View style={[styles.header, isStaff ? styles.staffHeader : styles.emergencyHeader]}>
          <Text style={styles.headerText}>
            {isStaff ? "👨‍⚕️ PATIENT MANAGEMENT" : "🚨 EMERGENCY RECORD"}
          </Text>
        </View>

        {loading && <ActivityIndicator size="large" color="red" style={{ marginBottom: 10 }} />}

        {/* PATIENT PROFILE CARD */}
        <View style={styles.card}>
          <Text style={styles.label}>FULL NAME</Text>
          <Text style={styles.value}>{displayName}</Text>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>BLOOD GROUP</Text>
              <Text style={[styles.value, { color: "#d32f2f" }]}>{data.blood_group || "N/A"}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>GENDER</Text>
              <Text style={styles.value}>{data.gender || "N/A"}</Text>
            </View>
          </View>
        </View>

        {/* STAFF TOOLS */}
        {isStaff && (
          <View style={styles.managementRow}>
            <TouchableOpacity style={[styles.manageBtn, { backgroundColor: "#E3F2FD" }]} onPress={() => navigation.navigate("AddAllergy", { patientId: data.patient_id })}>
              <Text style={{ color: "#1976D2", fontWeight: "bold" }}>+ ALLERGY</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.manageBtn, { backgroundColor: "#E8F5E9" }]} onPress={() => navigation.navigate("UploadReport", { patientId: data.patient_id })}>
              <Text style={{ color: "#2E7D32", fontWeight: "bold" }}>+ REPORT</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ALLERGIES SECTION */}
        <Text style={styles.sectionTitle}>⚠️ KNOWN ALLERGIES</Text>
        {allergies.length > 0 ? allergies.map((a, i) => (
          <View key={i} style={styles.allergyItem}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemTitle}>{a.allergen}</Text>
              {isStaff && (
                <TouchableOpacity onPress={() => requestDelete("allergy", a.allergy_id, a.allergen)}>
                  <Text style={styles.deleteText}>REMOVE</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.itemSub}>{a.severity}</Text>
          </View>
        )) : <Text style={styles.none}>No allergies reported</Text>}

        {/* EMERGENCY CONTACTS SECTION */}
        <Text style={styles.sectionTitle}>📞 EMERGENCY CONTACTS</Text>
        {contacts.length > 0 ? contacts.map((c, i) => (
          <View key={i} style={styles.contactItem}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemTitle}>{c.name} ({c.relation_type})</Text>
            </View>
            <TouchableOpacity style={styles.phoneRow} onPress={() => Linking.openURL(`tel:${c.phone}`)}>
              <Ionicons name="call" size={16} color="#1976D2" />
              <Text style={styles.phoneText}>{c.phone}</Text>
            </TouchableOpacity>
          </View>
        )) : <Text style={styles.none}>No emergency contacts found</Text>}

        {/* MEDICAL HISTORY SECTION */}
        <Text style={styles.sectionTitle}>📄 MEDICAL HISTORY (REPORTS)</Text>
        {reports.map((m, i) => (
          <View key={i} style={styles.recordItem}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => openMedicalReport(m.file_url)}>
              <Text style={styles.itemTitle}>{m.record_type} ➔</Text>
              <Text style={styles.itemSub}>Tap to view in Cloud</Text>
            </TouchableOpacity>
            {isStaff && (
              <TouchableOpacity onPress={() => requestDelete("report", m.record_id, m.record_type)}>
                <Text style={styles.deleteText}>REMOVE</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}

        {/* ACTION BUTTONS */}
        {isStaff && (
          <>
            <TouchableOpacity style={styles.pdfBtn} onPress={handleExportPDF}>
              <Ionicons name="cloud-download" size={20} color="#fff" />
              <Text style={styles.pdfBtnText}>EXPORT DISCHARGE SUMMARY (PDF)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.fhirBtn} onPress={fetchFhirJson}>
              <Text style={styles.fhirText}>📋 VIEW HL7 FHIR (JSON)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.nuclearBtn} onPress={() => requestDelete("patient", data.patient_id, displayName)}>
              <Text style={styles.nuclearText}>PERMANENTLY DELETE PATIENT</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0f2f5" },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { padding: 18, borderRadius: 12, marginBottom: 20 },
  emergencyHeader: { backgroundColor: "#d32f2f" },
  staffHeader: { backgroundColor: "#1976D2" },
  headerText: { color: "#fff", textAlign: "center", fontSize: 18, fontWeight: "bold" },
  managementRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  manageBtn: { flex: 1, padding: 15, borderRadius: 12, marginHorizontal: 5, alignItems: "center", elevation: 2 },
  card: { backgroundColor: "#fff", padding: 20, borderRadius: 15, elevation: 4, marginBottom: 10 },
  label: { fontSize: 11, color: "#888", fontWeight: "bold" },
  value: { fontSize: 22, fontWeight: "bold", marginBottom: 15, color: "#333" },
  row: { flexDirection: "row" },
  col: { flex: 1 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', marginTop: 25, marginBottom: 10, color: '#333' },
  allergyItem: { backgroundColor: "#fff", padding: 15, borderRadius: 10, borderLeftWidth: 6, borderLeftColor: "#d32f2f", marginBottom: 10, elevation: 2 },
  contactItem: { backgroundColor: "#fff", padding: 15, borderRadius: 10, borderLeftWidth: 6, borderLeftColor: "#1976D2", marginBottom: 10, elevation: 2 },
  recordItem: { backgroundColor: "#fff", padding: 15, borderRadius: 10, borderLeftWidth: 6, borderLeftColor: "#4CAF50", marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 2 },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemTitle: { fontWeight: "bold", fontSize: 16, color: "#333" },
  itemSub: { color: "#666", fontSize: 13 },
  deleteText: { color: "#d32f2f", fontWeight: "bold", fontSize: 12, padding: 5 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  phoneText: { color: '#1976D2', fontWeight: 'bold', fontSize: 18, marginLeft: 5 },
  pdfBtn: { backgroundColor: "#455A64", padding: 18, borderRadius: 15, marginTop: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', elevation: 4 },
  pdfBtnText: { color: "#fff", fontWeight: "bold", marginLeft: 10 },
  fhirBtn: { backgroundColor: "#fff", padding: 15, borderRadius: 12, marginTop: 15, borderWidth: 1, borderColor: "#673AB7", borderStyle: "dashed" },
  fhirText: { color: "#673AB7", textAlign: "center", fontWeight: "bold", fontSize: 12 },
  nuclearBtn: { backgroundColor: "#fff", padding: 20, borderRadius: 15, marginTop: 15, borderWidth: 1, borderColor: "#d32f2f", borderStyle: "dashed" },
  nuclearText: { color: "#d32f2f", textAlign: "center", fontWeight: "bold", fontSize: 14 },
  modalHeader: { padding: 20, backgroundColor: "#333", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  jsonContainer: { flex: 1, padding: 15, backgroundColor: "#121212" },
  jsonText: { color: "#00ff00", fontFamily: "monospace", fontSize: 12 },
  none: { fontStyle: 'italic', color: '#999', marginLeft: 5 },
  flex1: { flex: 1 },
});