import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class SoundService {
  private static sound: Audio.Sound | null = null;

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
      if (this.sound) {
        await this.sound.unloadAsync();
        this.sound = null;
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/Controller.mp3')
      );
      this.sound = newSound;
      await this.sound.playAsync();
    } catch (error) {
      console.warn('Failed to play sound asset Controller.mp3:', error);
    }
  }

  /**
   * Unloads sound to free memory resources.
   */
  static async cleanup(): Promise<void> {
    if (this.sound) {
      try {
        await this.sound.unloadAsync();
      } catch (error) {
        console.error('Failed to unload sound during cleanup:', error);
      }
      this.sound = null;
    }
  }
}
