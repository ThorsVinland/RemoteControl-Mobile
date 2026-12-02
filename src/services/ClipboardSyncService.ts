import * as Clipboard from 'expo-clipboard';
import { ApiService } from './ApiService';

class ClipboardSyncServiceClass {
  async pushTextToPc(ip: string): Promise<boolean> {
    const hasText = await Clipboard.hasStringAsync();
    if (!hasText) return false;
    const text = await Clipboard.getStringAsync();
    if (!text) return false;
    await ApiService.setClipboard(ip, text);
    return true;
  }

  async pushImageToPc(ip: string): Promise<boolean> {
    const hasImage = await Clipboard.hasImageAsync();
    if (!hasImage) return false;
    const image = await Clipboard.getImageAsync({ format: 'jpeg', jpegQuality: 0.5 });
    if (!image?.data) return false;
    const base64Data = image.data
      .replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '')
      .replace(/[\r\n\s]+/g, '');
    await ApiService.setClipboardImage(ip, base64Data);
    return true;
  }

  async pullTextFromPc(ip: string): Promise<boolean> {
    const pcText = await ApiService.getClipboard(ip);
    if (pcText && pcText !== '') {
      await Clipboard.setStringAsync(pcText);
      return true;
    }
    return false;
  }

  async pullImageFromPc(ip: string): Promise<boolean> {
    const pcImageBase64 = await ApiService.getClipboardImage(ip);
    if (pcImageBase64) {
      await Clipboard.setImageAsync(pcImageBase64);
      return true;
    }
    return false;
  }

  // إرسال الحافظة الحالية (هاتف -> حاسوب)
  async pushToPc(ip: string): Promise<boolean> {
    try {
      if (await this.pushImageToPc(ip)) return true;
      if (await this.pushTextToPc(ip)) return true;
      return false;
    } catch (error) {
      console.warn('Error pushing clipboard to PC:', error);
      throw error;
    }
  }

  // سحب الحافظة من الحاسوب (حاسوب -> هاتف)
  async pullFromPc(ip: string): Promise<boolean> {
    try {
      if (await this.pullImageFromPc(ip)) return true;
      if (await this.pullTextFromPc(ip)) return true;
      return false;
    } catch (error) {
      console.warn('Error pulling clipboard from PC:', error);
      throw error;
    }
  }
}

export const ClipboardSyncService = new ClipboardSyncServiceClass();
