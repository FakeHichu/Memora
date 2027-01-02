import { Tabs } from 'expo-router';
import React from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { TabBar } from '@/components/ui/TabBar';

export default function TabsLayout() {
  const still = useReducedMotion();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: still ? 'none' : 'shift' }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="circle" options={{ title: 'Circle' }} />
      <Tabs.Screen name="create" options={{ title: 'Add photo' }} />
      <Tabs.Screen name="memories" options={{ title: 'Memories' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
