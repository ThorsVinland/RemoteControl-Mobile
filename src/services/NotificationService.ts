// import * as Notifications from 'expo-notifications';
// import Constants from 'expo-constants';

// const CATEGORY_ID = 'media_controls';
// const NOTIFICATION_ID = 'pc_media_controls';

// // Check if we are running inside Expo Go
// const isExpoGo = Constants.appOwnership === 'expo';

export const NotificationService = {

  async setup(): Promise<void> {
    // if (isExpoGo) return; // Prevent errors in Expo Go SDK 53+
    // try {
    //   await Notifications.requestPermissionsAsync();
    //   await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    //     { identifier: 'previous',   buttonTitle: '⏮ Prev'  },
    //     { identifier: 'playpause',  buttonTitle: '⏯ Play'  },
    //     { identifier: 'next',       buttonTitle: '⏭ Next'  },
    //     { identifier: 'mute',       buttonTitle: '🔇 Mute'  },
    //     { identifier: 'volumedown', buttonTitle: '🔉 Vol-'  },
    //     { identifier: 'volumeup',   buttonTitle: '🔊 Vol+'  },
    //   ]);
    // } catch (e) {
    //   console.log('Notifications not available in Expo Go. Works in APK build.');
    // }
  },

  async show(pcName: string): Promise<void> {
    // if (isExpoGo) return;
    // try {
    //   await Notifications.scheduleNotificationAsync({
    //     identifier: NOTIFICATION_ID,
    //     content: {
    //       title: `Connected to ${pcName}`,
    //       body: 'Media & Volume Controls',
    //       categoryIdentifier: CATEGORY_ID,
    //       sticky: true,
    //       autoDismiss: false,
    //     },
    //     trigger: null,
    //   });
    // } catch (e) {
    //   console.log('Notifications not available in Expo Go. Works in APK build.');
    // }
  },

  async dismiss(): Promise<void> {
    // if (isExpoGo) return;
    // try {
    //   await Notifications.dismissNotificationAsync(NOTIFICATION_ID);
    //   await Notifications.dismissAllNotificationsAsync();
    // } catch (e) {
    //   console.log('Notifications not available in Expo Go. Works in APK build.');
    // }
  },

  setupActionHandler(): void {
    // if (isExpoGo) return;
    // Notifications.addNotificationResponseReceivedListener((response) => {
    //   const action = response.actionIdentifier;
    //   const ip = require('../store').useStore.getState().connectedPC?.ip;
    //   if (!ip || action === Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    //   const { ApiService } = require('./ApiService');
    //   ApiService.sendCommand(ip, action).catch(() => {});
    // });
  },
};
