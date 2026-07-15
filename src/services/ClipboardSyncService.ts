import * as Clipboard from 'expo-clipboard';
import { AppState, AppStateStatus } from 'react-native';
import { ApiService } from './ApiService';

class ClipboardSyncServiceClass {

  // إرسال الحافظة الحالية (هاتف -> حاسوب)
  async pushToPc(ip: string): Promise<boolean> {
    try {
      // التحقق من وجود صورة أولاً
      const hasImage = await Clipboard.hasImageAsync();
      if (hasImage) {
        const image = await Clipboard.getImageAsync({ format: 'jpeg', jpegQuality: 0.5 });
        if (image?.data) {
          const base64Data = image.data
            .replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '')
            .replace(/[\r\n\s]+/g, '');
          
          await ApiService.setClipboardImage(ip, base64Data);
          return true; // نجاح إرسال الصورة
        }
      }

      // إذا لم تكن صورة، نرسل النص
      const hasText = await Clipboard.hasStringAsync();
      if (hasText) {
        const text = await Clipboard.getStringAsync();
        if (text) {
          await ApiService.setClipboard(ip, text);
          return true; // نجاح إرسال النص
        }
      }
      
      return false; // لم يتم العثور على شيء
    } catch (error) {
      console.warn('Error pushing clipboard to PC:', error);
      throw error;
    }
  }

  // سحب الحافظة من الحاسوب (حاسوب -> هاتف)
  async pullFromPc(ip: string): Promise<boolean> {
    try {
      // محاولة جلب الصورة أولاً
      const pcImageBase64 = await ApiService.getClipboardImage(ip);
      if (pcImageBase64) {
        await Clipboard.setImageAsync(pcImageBase64);
        return true; // تم سحب الصورة
      }

      // إذا لم تكن صورة، نحاول جلب النص
      const pcText = await ApiService.getClipboard(ip);
      if (pcText && pcText !== '') {
        await Clipboard.setStringAsync(pcText);
        return true; // تم سحب النص
      }

      return false; // لا يوجد محتوى جديد
    } catch (error) {
      console.warn('Error pulling clipboard from PC:', error);
      throw error;
    }
  }
}

export const ClipboardSyncService = new ClipboardSyncServiceClass();