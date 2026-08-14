import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DiscoveredPC {
  id: string;
  ip: string;
  name: string;
  mac?: string;
  isOnline: boolean;
  isBusy?: boolean;
  lastSeen?: string;
}

export interface PCSlice {
  phoneId: string | null;
  discoveredPCs: DiscoveredPC[];
  connectedPC: DiscoveredPC | null;
  isScanning: boolean;
  scanProgress: string;
  setPhoneId: (id: string) => void;
  setDiscoveredPCs: (pcs: DiscoveredPC[]) => void;
  addDiscoveredPC: (pc: DiscoveredPC) => void;
  setConnectedPC: (pc: DiscoveredPC | null) => void;
  setIsScanning: (isScanning: boolean) => void;
  setScanProgress: (progress: string) => void;
  removeDiscoveredPC: (id: string) => void;
  clearDiscoveredPCs: () => void;
  loadSavedPCs: () => Promise<void>;
  updatePCOnlineState: (id: string, isOnline: boolean, ip?: string, isBusy?: boolean) => void;
}

const SAVED_PCS_KEY = 'saved_pcs';
const PHONE_ID_KEY = 'phone_id';

export const createPCSlice: StateCreator<PCSlice, [], [], PCSlice> = (set, get) => ({
  phoneId: null,
  discoveredPCs: [],
  connectedPC: null,
  isScanning: false,
  scanProgress: '',
  setPhoneId: (id) => {
    set({ phoneId: id });
    AsyncStorage.setItem(PHONE_ID_KEY, id).catch(console.error);
  },
  setDiscoveredPCs: (pcs) => {
    set({ discoveredPCs: pcs });
    AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(pcs)).catch(console.error);
  },
  addDiscoveredPC: (pc) =>
    set((state) => {
      const existsIndex = state.discoveredPCs.findIndex((p) => {
        if (p.id === pc.id && p.id !== 'unknown-id') return true;
        if (p.mac && pc.mac && p.mac === pc.mac) return true;
        if (p.name === pc.name) return true;
        return false;
      });

      let newPCs;
      if (existsIndex >= 0) {
        newPCs = [...state.discoveredPCs];
        newPCs[existsIndex] = { ...newPCs[existsIndex], ...pc, id: pc.id, mac: pc.mac || newPCs[existsIndex].mac, ip: pc.ip };
      } else {
        newPCs = [...state.discoveredPCs, pc];
      }
      
      // Additional pass to remove any duplicates that might have sneaked in
      const deduplicatedPCs = [];
      const seenIds = new Set();
      const seenNames = new Set();
      for (const p of newPCs) {
        if (!seenIds.has(p.id) && !seenNames.has(p.name)) {
          deduplicatedPCs.push(p);
          if (p.id !== 'unknown-id') seenIds.add(p.id);
          seenNames.add(p.name);
        }
      }

      AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(deduplicatedPCs)).catch(console.error);
      return { discoveredPCs: deduplicatedPCs };
    }),
  setConnectedPC: (pc) => set({ connectedPC: pc }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setScanProgress: (progress) => set({ scanProgress: progress }),
  removeDiscoveredPC: (id) =>
    set((state) => {
      const newPCs = state.discoveredPCs.filter((p) => p.id !== id);
      AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(newPCs)).catch(console.error);
      return { discoveredPCs: newPCs };
    }),
  clearDiscoveredPCs: () => {
    set({ discoveredPCs: [], scanProgress: '' });
    AsyncStorage.removeItem(SAVED_PCS_KEY).catch(console.error);
  },
  loadSavedPCs: async () => {
    try {
      let id = await AsyncStorage.getItem(PHONE_ID_KEY);
      if (!id) {
        id = 'phone-' + Math.random().toString(36).substring(2, 15);
        await AsyncStorage.setItem(PHONE_ID_KEY, id);
      }
      set({ phoneId: id });

      const saved = await AsyncStorage.getItem(SAVED_PCS_KEY);
      if (saved) {
        let parsed: DiscoveredPC[] = JSON.parse(saved);
        // Fix for corrupted data where name was saved as an object
        parsed = parsed.filter(pc => typeof pc.name === 'string');
        // Reset online state on load
        const pcs = parsed.map(pc => ({ ...pc, isOnline: false }));
        set({ discoveredPCs: pcs });
      }
    } catch (e) {
      console.error('Failed to load saved PCs', e);
    }
  },
  updatePCOnlineState: (id, isOnline, newIp, isBusy) => {
    set((state) => {
      const newPCs = state.discoveredPCs.map((p) =>
        p.id === id ? { ...p, isOnline, ...(newIp ? { ip: newIp } : {}), ...(isBusy !== undefined ? { isBusy } : {}) } : p
      );
      AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(newPCs)).catch(console.error);
      return { discoveredPCs: newPCs };
    });
  }
});
