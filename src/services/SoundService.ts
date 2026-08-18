import { createAudioPlayer } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class SoundService {
  private static player: ReturnType<typeof createAudioPlayer> | null = null;

  /**
   * Plays the connection feedback sound asset.
   * Handles failure gracefully to ensure it never crashes the app.
   */
  static async playConnectedSound(): Promise<void> {
    try {
      const enabled = await AsyncStorage.getItem('sounds_enabled');
      if (enabled === 'false') {
        return;
      }

      // Unload previous sound if it was loaded
      if (this.player) {
        try { this.player.remove(); } catch (e) {}
      }
      this.player = createAudioPlayer(require('../../assets/sounds/Controller.mp3'));
      this.player.play();
    } catch (error) {
      console.warn('Failed to play sound asset Controller.mp3:', error);
    }
  }

  /**
   * Unloads sound to free memory resources.
   */
  static async cleanup(): Promise<void> {
    if (this.player) {
      try {
        this.player.remove();
      } catch (error) {
        console.error('Failed to unload sound during cleanup:', error);
      }
      this.player = null;
    }
  }
}
