import { useCallback, useRef } from 'react';
import { NativeModules } from 'react-native';
import { useStore } from '../store';
import { ApiService } from '../services/ApiService';
import { showToast } from '../utils/toast';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';

interface LocalSubnetInfo {
  interfaceName: string;
  ip: string;
  prefixLength: number;
}

const ipToNum = (ip: string): number =>
  ip.split('.').reduce((acc, octet) => ((acc << 8) + parseInt(octet, 10)) >>> 0, 0);

const numToIp = (num: number): string =>
  [24, 16, 8, 0].map((shift) => (num >>> shift) & 255).join('.');

function buildSubnetIPs(ipAddress: string, prefixOrMask?: number | string): string[] {
  const parts = ipAddress.split('.');
  if (parts.length !== 4) return [];

  const myIpNum = ipToNum(ipAddress);
  let maskNum: number;

  if (typeof prefixOrMask === 'number' && prefixOrMask >= 0 && prefixOrMask <= 32) {
    // Clamp very wide subnets (e.g., /16) to /24 around the phone's IP so scanning stays fast
    const effectivePrefix = prefixOrMask < 22 ? 24 : prefixOrMask;
    maskNum = effectivePrefix === 0 ? 0 : (~0 << (32 - effectivePrefix)) >>> 0;
  } else if (typeof prefixOrMask === 'string' && prefixOrMask.split('.').length === 4) {
    maskNum = ipToNum(prefixOrMask);
  } else {
    maskNum = ipToNum('255.255.255.0');
  }

  let networkAddress = (myIpNum & maskNum) >>> 0;
  let broadcastAddress = (networkAddress | (~maskNum)) >>> 0;
  let totalIPs = broadcastAddress - networkAddress - 1;

  if (totalIPs <= 0 || totalIPs > 1024) {
    const fallbackMask = ipToNum('255.255.255.0');
    networkAddress = (myIpNum & fallbackMask) >>> 0;
    broadcastAddress = (networkAddress | (~fallbackMask)) >>> 0;
    totalIPs = broadcastAddress - networkAddress - 1;
  }

  const ips: string[] = [];
  for (let current = networkAddress + 1; current < broadcastAddress; current++) {
    if (current !== myIpNum) {
      ips.push(numToIp(current >>> 0));
    }
  }
  return ips;
}

export function usePCScanner() {
  const isScanning = useStore((state) => state.isScanning);
  const scanProgress = useStore((state) => state.scanProgress);
  const setIsScanning = useStore((state) => state.setIsScanning);
  const setScanProgress = useStore((state) => state.setScanProgress);
  const addDiscoveredPC = useStore((state) => state.addDiscoveredPC);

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
      const targetIPSet = new Set<string>();
      let foundLocalSubnet = false;

      // Check previously known PCs' last IPs first
      for (const pc of currentPCs) {
        if (pc.ip) targetIPSet.add(pc.ip);
      }

      // 1. Query native LocalNetwork module (detects WiFi, Mobile Hotspot AP, and USB tethering)
      try {
        const localNetwork = NativeModules.LocalNetwork;
        if (localNetwork?.getLocalSubnets) {
          const subnets: LocalSubnetInfo[] = await localNetwork.getLocalSubnets();
          for (const sub of subnets) {
            const ips = buildSubnetIPs(sub.ip, sub.prefixLength);
            if (ips.length > 0) foundLocalSubnet = true;
            for (const ip of ips) {
              targetIPSet.add(ip);
            }
          }
        }
      } catch (e) {
        console.warn('LocalNetwork native lookup failed, falling back to NetInfo:', e);
      }

      // 2. Also inspect NetInfo (for standard WiFi or when native module is unavailable)
      let netInfo = await NetInfo.fetch();
      if (netInfo.type === 'wifi') {
        if (!netInfo.details?.ipAddress) {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            netInfo = await NetInfo.fetch();
          }
        }
        const details = netInfo.details as { ipAddress?: string; subnet?: string } | null;
        if (details?.ipAddress) {
          const ips = buildSubnetIPs(details.ipAddress, details.subnet);
          if (ips.length > 0) foundLocalSubnet = true;
          for (const ip of ips) {
            targetIPSet.add(ip);
          }
        }
      }

      // 3. Fallback common hotspot subnets when native module isn't present (e.g. Expo Go / iOS hotspot)
      if (!foundLocalSubnet && !NativeModules.LocalNetwork?.getLocalSubnets) {
        const commonHotspotSubnets: Array<[string, number]> = [
          ['192.168.43.1', 24],
          ['192.168.137.1', 24],
          ['172.20.10.1', 28],
        ];
        for (const [gatewayIp, prefix] of commonHotspotSubnets) {
          for (const ip of buildSubnetIPs(gatewayIp, prefix)) {
            targetIPSet.add(ip);
          }
        }
      }

      const targetIPs = Array.from(targetIPSet);
      if (targetIPs.length === 0) {
        showToast('Connect to WiFi or enable Mobile Hotspot to scan');
        setIsScanning(false);
        return;
      }

      const totalIPs = targetIPs.length;
      const batchSize = 50;
      let completedCount = 0;
      let lastProgressEmit = 0;
      setScanProgress(`Scanning 0/${totalIPs}...`);

      for (let i = 0; i < totalIPs; i += batchSize) {
        if (scanCancelledRef.current) break;

        const currentBatchEnd = Math.min(i + batchSize, totalIPs);
        const batchPromises: Promise<void>[] = [];

        for (let j = i; j < currentBatchEnd; j++) {
          const ip = targetIPs[j];
          batchPromises.push(
            (async () => {
              if (scanCancelledRef.current) return;
              try {
                const pingRes = await ApiService.ping(ip, 1800);
                if (!scanCancelledRef.current) {
                  let mac: string | undefined = undefined;
                  try {
                    mac = await ApiService.getMacAddress(ip);
                  } catch {
                    console.warn('Failed to fetch MAC for', ip);
                  }
                  addDiscoveredPC({
                    id: pingRes.id,
                    ip,
                    name: pingRes.name,
                    mac,
                    isOnline: true,
                    isBusy: pingRes.isBusy,
                    isCodeRequired: pingRes.isCodeRequired,
                    lastSeen: new Date().toISOString(),
                  } as any);
                }
              } catch {
              } finally {
                completedCount += 1;
                const now = Date.now();
                if (!scanCancelledRef.current && (now - lastProgressEmit >= 120 || completedCount === totalIPs)) {
                  lastProgressEmit = now;
                  setScanProgress(`Scanning ${completedCount}/${totalIPs}...`);
                }
              }
            })()
          );
        }

        await Promise.all(batchPromises);
      }

      if (!scanCancelledRef.current) {
        setIsScanning(false);
        setScanProgress('');
        const finalPCs = useStore.getState().discoveredPCs;
        const onlineCount = finalPCs.filter((pc) => pc.isOnline).length;
        if (onlineCount > 0) {
          showToast(`Scan complete. Found ${onlineCount} PC(s)`);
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
  }, [setIsScanning, setScanProgress, addDiscoveredPC]);

  return {
    startScan,
    stopScan,
    isScanning,
    scanProgress,
  };
}
