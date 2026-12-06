import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tabs } from 'expo-router';
import { BottomNavigation } from '@/components/BottomNavigation';
import { FirstTimeNameModal } from '@/components/FirstTimeNameModal';
import { QuickMissYouDrawer } from '@/components/QuickMissYouDrawer';
import { useAuth } from '@/context/AuthContext';

export default function TabLayout() {
  const { conversations, updateProfile } = useAuth();
  const [showNameModal, setShowNameModal] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@afford_has_entered_name').then((hasName) => {
      if (!hasName) {
        setShowNameModal(true);
      }
    });
  }, []);

  const handleNameSubmit = async (name: string) => {
    const cleanHandle = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .slice(0, 20);
    await updateProfile({
      displayName: name,
      username: cleanHandle || 'friend',
    });
    await Promise.all([
      AsyncStorage.setItem('@afford_has_entered_name', 'true'),
      AsyncStorage.setItem('@afford_onboarding_shown', 'true'),
    ]);
    setShowNameModal(false);
  };

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
        }}
        tabBar={(props) => <BottomNavigation {...props} unreadCount={totalUnread} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="discover" options={{ title: 'Memories' }} />
        <Tabs.Screen name="create" options={{ title: 'Create' }} />
        <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
      <QuickMissYouDrawer />
      <FirstTimeNameModal
        visible={showNameModal}
        onSubmit={handleNameSubmit}
      />
    </>
  );
}
