import { useCallback, useRef } from 'react';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';

export function usePCScanner() {
  const isScanning = useStore((state) => state.isScanning);
  const scanProgress = useStore((state) => state.scanProgress);
  const setIsScanning = useStore((state) => state.setIsScanning);
  const setScanProgress = useStore((state) => state.setScanProgress);
  const addDiscoveredPC = useStore((state) => state.addDiscoveredPC);
  const clearDiscoveredPCs = useStore((state) => state.clearDiscoveredPCs);

  const scanCancelledRef = useRef(false);

  const stopScan = useCallback(() => {
    scanCancelledRef.current = true;
    setIsScanning(false);
    setScanProgress('');
  }, [setIsScanning, setScanProgress]);

  const startScan = useCallback(async () => {
    scanCancelledRef.current = false;
    setIsScanning(true);
    const currentPCs = useStore.getState().discoveredPCs;
    useStore.getState().setDiscoveredPCs(
      currentPCs.map((pc) => ({ ...pc, isOnline: false }))
    );

    try {
      // 1. Request location permission for WiFi info access on Android
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast('Location permission is needed to scan WiFi network');
        setIsScanning(false);
        return;
      }

      // 2. Fetch network info
      const netInfo = await NetInfo.fetch();
      if (netInfo.type !== 'wifi' || !netInfo.details || !netInfo.details.ipAddress) {
        showToast('Please connect to a WiFi network to scan');
        setIsScanning(false);
        return;
      }

      const ipAddress = netInfo.details.ipAddress;
      const subnetMask = netInfo.details.subnet;

      let firstIp = 0;
      let lastIp = 0;
      let totalIPs = 0;
      let myIpNum = 0;
      let ipPrefix = '';

      const ipToNum = (ip: string) => ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0);
      const numToIp = (num: number) => [24, 16, 8, 0].map((shift) => (num >>> shift) & 255).join('.');

      if (subnetMask) {
        myIpNum = ipToNum(ipAddress);
        const maskNum = ipToNum(subnetMask);
        const networkAddress = myIpNum & maskNum;
        const broadcastAddress = networkAddress | (~maskNum);
        firstIp = networkAddress + 1;
        lastIp = broadcastAddress - 1;
        totalIPs = lastIp - firstIp + 1;
      } else {
        // Fallback if subnet is undefined
        const parts = ipAddress.split('.');
        parts.pop();
        ipPrefix = parts.join('.') + '.';
        firstIp = 1;
        lastIp = 254;
        totalIPs = 254;
      }

      if (totalIPs > 1024) {
        showToast('Subnet is too large to scan (>1024 IPs)');
        setIsScanning(false);
        return;
      }

      const batchSize = 50;

      for (let i = 0; i < totalIPs; i += batchSize) {
        if (scanCancelledRef.current) break;

        const currentBatchEnd = Math.min(i + batchSize, totalIPs);
        setScanProgress(`Scanning ${currentBatchEnd}/${totalIPs}...`);

        const batchPromises: Promise<void>[] = [];

        for (let j = i; j < currentBatchEnd; j++) {
          if (subnetMask) {
            const currentIpNum = firstIp + j;
            if (currentIpNum === myIpNum) continue; // Skip own IP
            const ip = numToIp(currentIpNum);
            batchPromises.push(
              (async () => {
                if (scanCancelledRef.current) return;
                try {
                  const pingRes = await ApiService.ping(ip);
                  if (!scanCancelledRef.current) {
                    let mac: string | undefined = undefined;
                    try {
                      mac = await ApiService.getMacAddress(ip);
                    } catch (e) {
                      console.warn('Failed to fetch MAC for', ip);
                    }
                    addDiscoveredPC({ id: pingRes.id, ip, name: pingRes.name, mac, isOnline: true, isBusy: pingRes.isBusy, isCodeRequired: pingRes.isCodeRequired, lastSeen: new Date().toISOString() });
                  }
                } catch (err) {}
              })()
            );
          } else {
            const ip = `${ipPrefix}${firstIp + j}`;
            if (ip === ipAddress) continue; // Skip own IP
            batchPromises.push(
              (async () => {
                if (scanCancelledRef.current) return;
                try {
                  const pingRes = await ApiService.ping(ip);
                  if (!scanCancelledRef.current) {
                    let mac: string | undefined = undefined;
                    try {
                      mac = await ApiService.getMacAddress(ip);
                    } catch (e) {
                      console.warn('Failed to fetch MAC for', ip);
                    }
                    addDiscoveredPC({ id: pingRes.id, ip, name: pingRes.name, mac, isOnline: true, isBusy: pingRes.isBusy, isCodeRequired: pingRes.isCodeRequired, lastSeen: new Date().toISOString() });
                  }
                } catch (err) {}
              })()
            );
          }
        }

        await Promise.all(batchPromises);
      }

      if (!scanCancelledRef.current) {
        setIsScanning(false);
        setScanProgress('');
        const finalPCs = useStore.getState().discoveredPCs;
        if (finalPCs.length > 0) {
          showToast(`Scan complete. Found ${finalPCs.length} PC(s)`);
        } else {
          showToast('No PCs found.');
        }
      }
    } catch (error) {
      console.error('Scan Error:', error);
      setIsScanning(false);
      setScanProgress('');
      showToast('Error occurred during scan.');
    }
  }, [setIsScanning, setScanProgress, clearDiscoveredPCs, addDiscoveredPC]);

  return {
    startScan,
    stopScan,
    isScanning,
    scanProgress,
  };
}

