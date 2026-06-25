import { StateCreator } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DiscoveredPC {
  ip: string;
  name: string;
  mac?: string;
  isOnline: boolean;
  lastSeen?: string;
}

export interface PCSlice {
  discoveredPCs: DiscoveredPC[];
  connectedPC: DiscoveredPC | null;
  isScanning: boolean;
  scanProgress: string;
  setDiscoveredPCs: (pcs: DiscoveredPC[]) => void;
  addDiscoveredPC: (pc: DiscoveredPC) => void;
  setConnectedPC: (pc: DiscoveredPC | null) => void;
  setIsScanning: (isScanning: boolean) => void;
  setScanProgress: (progress: string) => void;
  clearDiscoveredPCs: () => void;
  loadSavedPCs: () => Promise<void>;
  updatePCOnlineState: (ip: string, isOnline: boolean) => void;
}

const SAVED_PCS_KEY = 'saved_pcs';

export const createPCSlice: StateCreator<PCSlice, [], [], PCSlice> = (set, get) => ({
  discoveredPCs: [],
  connectedPC: null,
  isScanning: false,
  scanProgress: '',
  setDiscoveredPCs: (pcs) => {
    set({ discoveredPCs: pcs });
    AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(pcs)).catch(console.error);
  },
  addDiscoveredPC: (pc) =>
    set((state) => {
      const exists = state.discoveredPCs.some((p) => p.ip === pc.ip);
      let newPCs;
      if (exists) {
        newPCs = state.discoveredPCs.map((p) =>
          p.ip === pc.ip ? { ...p, ...pc, mac: pc.mac || p.mac } : p
        );
      } else {
        newPCs = [...state.discoveredPCs, pc];
      }
      AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(newPCs)).catch(console.error);
      return { discoveredPCs: newPCs };
    }),
  setConnectedPC: (pc) => set({ connectedPC: pc }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setScanProgress: (progress) => set({ scanProgress: progress }),
  clearDiscoveredPCs: () => {
    set({ discoveredPCs: [], scanProgress: '' });
    AsyncStorage.removeItem(SAVED_PCS_KEY).catch(console.error);
  },
  loadSavedPCs: async () => {
    try {
      const saved = await AsyncStorage.getItem(SAVED_PCS_KEY);
      if (saved) {
        const parsed: DiscoveredPC[] = JSON.parse(saved);
        // Reset online state on load
        const pcs = parsed.map(pc => ({ ...pc, isOnline: false }));
        set({ discoveredPCs: pcs });
      }
    } catch (e) {
      console.error('Failed to load saved PCs', e);
    }
  },
  updatePCOnlineState: (ip, isOnline) => {
    set((state) => {
      const newPCs = state.discoveredPCs.map((p) =>
        p.ip === ip ? { ...p, isOnline } : p
      );
      AsyncStorage.setItem(SAVED_PCS_KEY, JSON.stringify(newPCs)).catch(console.error);
      return { discoveredPCs: newPCs };
    });
  }
});
