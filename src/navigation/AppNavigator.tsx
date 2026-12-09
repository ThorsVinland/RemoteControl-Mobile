import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { TouchableOpacity, Text } from 'react-native';
import { useTheme } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { ControlScreen } from '../screens/ControlScreen'
import { SettingsScreen } from '../screens/SettingsScreen'
import { ScreenShareScreen } from '../screens/ScreenShareScreen'
import { AboutScreen } from '../screens/AboutScreen';
import { ThemeScreen } from '../screens/ThemeScreen';
import { ScannerScreen } from '../screens/ScannerScreen';
import { PermissionsScreen } from '../screens/PermissionsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';

export type RootStackParamList = {
  Home: undefined;
  Scanner: undefined;
  Control: undefined;
  Settings: undefined;
  Permissions: undefined;
  Notifications: undefined;
  Theme: undefined;
  ScreenShare: { ip: string, pcName: string };
  About: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

import { CustomAlert } from '../components/CustomAlert';
import { useCustomAlert } from '../hooks/useCustomAlert';
import { CustomToast } from '../components/CustomToast';

function GlobalAlert() {
  const alertState = useCustomAlert();
  return <CustomAlert {...alertState} onRequestClose={alertState.hideAlert} />;
}

export function AppNavigator() {
  const { colors, typography } = useTheme();

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontSize: typography.h3.fontSize,
            fontWeight: typography.h3.fontWeight,
            color: colors.text,
          },
          cardStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={({ navigation }) => ({
            title: 'Available PCs',
            headerRight: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Settings')}
                style={{ marginRight: 16 }}
                activeOpacity={0.7}
              >
                <Text style={{ color: colors.textSecondary, fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight }}>
                  Settings
                </Text>
              </TouchableOpacity>
            ),
          })}
        />
        <Stack.Screen
          name="Control"
          component={ControlScreen}
          options={({ route }) => ({
            title: 'PC Control',
          })}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            title: 'Settings',
          }}
        />
        <Stack.Screen
          name="Permissions"
          component={PermissionsScreen}
          options={{
            title: 'Permissions',
          }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{
            title: 'Notifications',
          }}
        />
        <Stack.Screen
          name="ScreenShare"
          component={ScreenShareScreen}
          options={{
            title: 'Screen Share',
          }}
        />
        <Stack.Screen
          name="About"
          component={AboutScreen}
          options={{
            title: 'About',
          }}
        />
        <Stack.Screen
          name="Theme"
          component={ThemeScreen}
          options={{
            title: 'Theme',
          }}
        />
        <Stack.Screen
          name="Scanner"
          component={ScannerScreen}
          options={{
            title: 'Scan QR Code',
            headerShown: false, // Custom header inside
          }}
        />
      </Stack.Navigator>
      <GlobalAlert />
      <CustomToast />
    </NavigationContainer>
  );
}
export default AppNavigator;
