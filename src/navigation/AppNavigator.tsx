import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { TouchableOpacity, Text } from 'react-native';
import { useTheme } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { ControlScreen } from '../screens/ControlScreen'
import { SettingsScreen } from '../screens/SettingsScreen'
import { ScreenShareScreen } from '../screens/ScreenShareScreen'

export type RootStackParamList = {
  Home: undefined;
  Control: undefined;
  Settings: undefined;
  ScreenShare: { ip: string, pcName: string };
};

const Stack = createStackNavigator<RootStackParamList>();

import { CustomAlert } from '../components/CustomAlert';
import { useCustomAlert } from '../hooks/useCustomAlert';

function GlobalAlert() {
  const alertState = useCustomAlert();
  return <CustomAlert {...alertState} />;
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
                <Text style={{ color: colors.apps, fontSize: typography.button.fontSize, fontWeight: typography.button.fontWeight }}>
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
          name="ScreenShare"
          component={ScreenShareScreen}
          options={{
            title: 'Screen Share',
          }}
        />
      </Stack.Navigator>
      <GlobalAlert />
    </NavigationContainer>
  );
}
export default AppNavigator;
