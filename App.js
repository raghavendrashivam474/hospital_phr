import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Import all screens
import HomeScreen from './src/screens/HomeScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import EmergencyResultScreen from './src/screens/EmergencyResultScreen';
import LoginScreen from './src/screens/LoginScreen';
import StaffDashboard from './src/screens/StaffDashboard';
import RegisterPatientScreen from './src/screens/RegisterPatientScreen';
import PatientListScreen from './src/screens/PatientListScreen';
import AddAllergyScreen from './src/screens/AddAllergyScreen'; // NEW
import UploadReportScreen from './src/screens/UploadReportScreen'; // NEW

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        
        {/* --- PUBLIC ACCESS --- */}
        <Stack.Screen 
          name="Home" 
          component={HomeScreen} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="Scanner" 
          component={ScannerScreen} 
          options={{ title: '🏥 Scan QR Code' }} 
        />
        <Stack.Screen 
          name="EmergencyResult" 
          component={EmergencyResultScreen} 
          options={{ title: 'Medical Profile' }} 
        />
        
        {/* --- SECURE STAFF ACCESS --- */}
        <Stack.Screen 
          name="Login" 
          component={LoginScreen} 
          options={{ title: '🔐 Staff Login' }} 
        />
        <Stack.Screen 
          name="StaffDashboard" 
          component={StaffDashboard} 
          options={{ 
            title: 'Doctor Dashboard', 
            headerLeft: null, 
            headerStyle: { backgroundColor: '#1976D2' },
            headerTintColor: '#fff'
          }} 
        />
        <Stack.Screen 
          name="RegisterPatient" 
          component={RegisterPatientScreen} 
          options={{ title: 'New Registration' }} 
        />
        <Stack.Screen 
          name="PatientList" 
          component={PatientListScreen} 
          options={{ title: 'Patient Directory' }} 
        />

        {/* --- PATIENT MANAGEMENT (NEW) --- */}
        <Stack.Screen 
          name="AddAllergy" 
          component={AddAllergyScreen} 
          options={{ title: 'Add Allergy' }} 
        />
        <Stack.Screen 
          name="UploadReport" 
          component={UploadReportScreen} 
          options={{ title: 'Upload Document' }} 
        />

      </Stack.Navigator>
    </NavigationContainer>
  );
}