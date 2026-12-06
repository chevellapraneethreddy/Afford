import React from 'react';
import {
  ActionSheetIOS,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { Story } from '@/types';
import { StoryCard } from './StoryCard';

export const StoryCarousel: React.FC = () => {
  const { stories, user, createStory } = useAuth();

  const myStory = stories.find(
    (s) =>
      s.userId === user?.id ||
      s.user?.id === user?.id ||
      (user?.username && s.user?.username === user?.username)
  );

  const handlePickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        router.push({
          pathname: '/(tabs)/create',
          params: { mode: 'story' },
        });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const isVideo =
          asset.type === 'video' ||
          (asset.uri && (asset.uri.endsWith('.mp4') || asset.uri.endsWith('.mov')));
        const mediaUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        await createStory(mediaUri, '', false, isVideo ? 'video' : 'image');
        Alert.alert('Story Live! ✨', 'Your 24-hour story is now live for everyone to see.');
      }
    } catch (e) {
      console.warn('Story pick error:', e);
      router.push({
        pathname: '/(tabs)/create',
        params: { mode: 'story' },
      });
    }
  };

  const handleCaptureCamera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        router.push({
          pathname: '/(tabs)/create',
          params: { mode: 'story' },
        });
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const isVideo =
          asset.type === 'video' ||
          (asset.uri && (asset.uri.endsWith('.mp4') || asset.uri.endsWith('.mov')));
        const mediaUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        await createStory(mediaUri, '', false, isVideo ? 'video' : 'image');
        Alert.alert('Story Live! ✨', 'Your 24-hour story has been captured and shared.');
      }
    } catch (e) {
      console.warn('Camera error:', e);
      router.push({
        pathname: '/(tabs)/create',
        params: { mode: 'story' },
      });
    }
  };

  const handleAddStoryOptions = () => {
    if (Platform.OS === 'web') {
      router.push({ pathname: '/(tabs)/create', params: { mode: 'story' } });
      return;
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Choose from Gallery', 'Take Photo with Camera', 'Open Story Editor'],
          cancelButtonIndex: 0,
        },
        (btnIdx) => {
          if (btnIdx === 1) handlePickFromGallery();
          else if (btnIdx === 2) handleCaptureCamera();
          else if (btnIdx === 3) {
            router.push({ pathname: '/(tabs)/create', params: { mode: 'story' } });
          }
        }
      );
    } else {
      Alert.alert('Add to Your Story', 'Share a disappearing moment with your circle.', [
        { text: 'Gallery', onPress: handlePickFromGallery },
        { text: 'Camera', onPress: handleCaptureCamera },
        {
          text: 'Editor',
          onPress: () => router.push({ pathname: '/(tabs)/create', params: { mode: 'story' } }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const handleOpenStory = (story: Story) => {
    router.push({
      pathname: '/story/[id]',
      params: { id: story.id },
    });
  };

  const handleUserStoryPress = () => {
    if (myStory) {
      Alert.alert('Your Story', 'View your active 24-hour story or add a new moment.', [
        { text: 'View Story', onPress: () => handleOpenStory(myStory) },
        { text: 'Add New Story', onPress: handleAddStoryOptions },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      handleAddStoryOptions();
    }
  };

  const friendStories = stories.filter(
    (s) =>
      s.userId !== user?.id &&
      s.user?.id !== user?.id &&
      (!user?.username || s.user?.username !== user?.username)
  );

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <StoryCard
          mode="add"
          name={myStory ? 'You' : 'Add Story'}
          avatarUrl={user?.avatarUrl}
          hasActiveOwnStory={Boolean(myStory)}
          onPress={handleUserStoryPress}
          onAddPress={() => router.push({ pathname: '/(tabs)/create', params: { mode: 'story' } })}
        />

        {friendStories.map((story) => (
          <StoryCard
            key={story.id}
            mode="story"
            name={(story.user.displayName || 'Friend').split(' ')[0]}
            avatarUrl={story.user.avatarUrl}
            isViewed={story.isViewedByMe}
            isCloseFriendsOnly={story.isCloseFriendsOnly}
            onPress={() => handleOpenStory(story)}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
});
