import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme';
import { ApiService } from '../services/ApiService';
import { useStore } from '../store';
import { showToast } from '../utils/toast';

type ScannerScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Scanner'>;

interface ScannerScreenProps {
  navigation: ScannerScreenNavigationProp;
}

export function ScannerScreen({ navigation }: ScannerScreenProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const { colors, typography, spacing } = useTheme();
  
  const phoneId = useStore((state) => state.phoneId);
  const addDiscoveredPC = useStore((state) => state.addDiscoveredPC);
  const setConnectedPC = useStore((state) => state.setConnectedPC);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text, marginBottom: 20 }}>We need your permission to show the camera</Text>
        <TouchableOpacity style={{ backgroundColor: colors.server, padding: 15, borderRadius: 8 }} onPress={requestPermission}>
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    try {
      const pcData = JSON.parse(data);
      if (pcData.id && pcData.ip && pcData.code) {
        showToast('Connecting to ' + pcData.name + '...');
        
        if (!phoneId) {
            showToast('Phone ID not found, please restart the app');
            return;
        }

        const res = await ApiService.connect(pcData.ip, phoneId, pcData.code);
        if (res.status === 'success') {
          const pc = {
            id: pcData.id,
            ip: pcData.ip,
            name: pcData.name,
            isOnline: true,
            lastSeen: new Date().toISOString()
          };
          addDiscoveredPC(pc);
          
          showToast('Connected Successfully!');
          setConnectedPC(pc);
          navigation.replace('Control');
        }
      } else {
        Alert.alert('Invalid QR Code', 'This QR code does not belong to Remote Control PC Server.', [{ text: 'OK', onPress: () => setScanned(false) }]);
      }
    } catch (e) {
      console.warn(e);
      Alert.alert('Connection Failed', 'Could not connect using this QR code.', [{ text: 'OK', onPress: () => setScanned(false) }]);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.overlay}>
            <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <Text style={styles.scanText}>Position the QR code within the frame</Text>
        </View>
      </View>
      
      <SafeAreaView style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-left" size={28} color="white" />
        </TouchableOpacity>
      </SafeAreaView>
      
      {scanned && (
        <TouchableOpacity style={[styles.rescanButton, { backgroundColor: colors.server }]} onPress={() => setScanned(false)}>
          <Text style={{ color: 'white', fontWeight: 'bold' }}>Tap to Scan Again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    backgroundColor: 'transparent',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: '#4ade80',
  },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 },
  scanText: {
    color: 'white',
    fontSize: 16,
    marginTop: 40,
    fontWeight: '500',
  },
  rescanButton: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  }
});
