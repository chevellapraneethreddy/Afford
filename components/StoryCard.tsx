import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, Sparkles } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { ProfileAvatar } from './ProfileAvatar';

interface StoryCardProps {
  mode: 'add' | 'story';
  name: string;
  avatarUrl?: string;
  isViewed?: boolean;
  isCloseFriendsOnly?: boolean;
  hasActiveOwnStory?: boolean;
  onPress: () => void;
  onAddPress?: () => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  mode,
  name,
  avatarUrl,
  isViewed = false,
  isCloseFriendsOnly = false,
  hasActiveOwnStory = false,
  onPress,
  onAddPress,
}) => {
  const { colors, isDark } = useTheme();

  if (mode === 'add' && !hasActiveOwnStory) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        style={styles.storyItem}
        accessibilityRole="button"
        accessibilityLabel="Add to your story"
      >
        <View
          style={[
            styles.addCircleOuter,
            {
              backgroundColor: colors.lightMint,
              borderColor: isDark ? 'rgba(118, 228, 211, 0.35)' : colors.border,
            },
          ]}
        >
          <View style={[styles.addPlusCircle, { backgroundColor: colors.mint }]}>
            <Plus size={22} color={colors.tint} strokeWidth={2.5} />
          </View>
        </View>
        <Text style={[styles.storyLabel, { color: colors.textSecondary }]} numberOfLines={1}>
          {name}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={styles.storyItem}
      accessibilityRole="button"
      accessibilityLabel={`Open story by ${name}`}
    >
      <View style={styles.ringWrapper}>
        {isViewed ? (
          <View style={[styles.viewedRing, { borderColor: colors.border }]}>
            <ProfileAvatar uri={avatarUrl} name={name} size={58} />
          </View>
        ) : (
          <ProfileAvatar
            uri={avatarUrl}
            name={name}
            size={60}
            showRing
            ringColors={
              isCloseFriendsOnly
                ? BrandColors.closeFriendsGradient
                : isDark
                ? BrandColors.darkTealGradient
                : BrandColors.storyGradient
            }
          />
        )}

        {mode === 'add' && hasActiveOwnStory && onAddPress && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onAddPress}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={[styles.miniAddBadge, { borderColor: colors.background }]}
            accessibilityLabel="Add another story"
          >
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              style={styles.miniAddGradient}
            >
              <Plus size={12} color="#FFFFFF" strokeWidth={3} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {mode === 'story' && isCloseFriendsOnly && (
          <View style={[styles.closeBadge, { borderColor: colors.background, backgroundColor: colors.tint }]}>
            <Sparkles size={9} color="#FFFFFF" />
          </View>
        )}
      </View>

      <Text
        style={[
          styles.storyLabel,
          {
            color: isViewed ? colors.textMuted : colors.text,
            fontWeight: isViewed ? '500' : '700',
          },
        ]}
        numberOfLines={1}
      >
        {name}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  storyItem: {
    alignItems: 'center',
    width: 72,
  },
  addCircleOuter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlusCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrapper: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  viewedRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAddBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    overflow: 'hidden',
  },
  miniAddGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyLabel: {
    marginTop: 6,
    fontSize: 11.5,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
});
