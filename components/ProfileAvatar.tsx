import React, { useState } from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

interface ProfileAvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  showRing?: boolean;
  ringColors?: readonly [string, string, ...string[]];
  isOnline?: boolean;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
}

const INVALID_AVATAR_FRAGMENTS = [
  '534528741775',
  'RmlsZSBub3QgZm91bmQ=',
  'File not found',
];

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  uri,
  name = 'A',
  size = 44,
  showRing = false,
  ringColors,
  isOnline = false,
  borderColor,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const [hasError, setHasError] = useState(false);

  const isValidUri =
    Boolean(uri) &&
    !hasError &&
    !INVALID_AVATAR_FRAGMENTS.some((frag) => uri!.includes(frag));

  const initial = (name || 'A').trim().charAt(0).toUpperCase() || 'A';
  const fontSize = Math.max(12, Math.round(size * 0.38));

  const avatarContent = isValidUri ? (
    <Image
      source={{ uri: uri! }}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: size / 2,
      }}
      resizeMode="cover"
      onError={() => setHasError(true)}
    />
  ) : (
    <View
      style={{
        width: '100%',
        height: '100%',
        borderRadius: size / 2,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          fontSize,
          fontWeight: '800',
          color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal,
        }}
      >
        {initial}
      </Text>
    </View>
  );

  const onlineSize = Math.max(10, Math.round(size * 0.26));

  if (showRing) {
    const outerSize = size + 6;
    return (
      <View style={[{ width: outerSize, height: outerSize, position: 'relative' }, style]}>
        <LinearGradient
          colors={
            ringColors ||
            (isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient)
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: outerSize,
            height: outerSize,
            borderRadius: outerSize / 2,
            padding: 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: '100%',
              height: '100%',
              borderRadius: outerSize / 2,
              padding: 2,
              backgroundColor: borderColor || colors.background,
              overflow: 'hidden',
            }}
          >
            {avatarContent}
          </View>
        </LinearGradient>
        {isOnline && (
          <View
            style={[
              styles.onlineDot,
              {
                width: onlineSize,
                height: onlineSize,
                borderRadius: onlineSize / 2,
                borderColor: colors.card,
                backgroundColor: colors.tint,
              },
            ]}
          />
        )}
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          position: 'relative',
          overflow: isOnline ? 'visible' : 'hidden',
        },
        style,
      ]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          borderWidth: borderColor ? 2 : 0,
          borderColor: borderColor || 'transparent',
        }}
      >
        {avatarContent}
      </View>
      {isOnline && (
        <View
          style={[
            styles.onlineDot,
            {
              width: onlineSize,
              height: onlineSize,
              borderRadius: onlineSize / 2,
              borderColor: colors.card,
              backgroundColor: colors.tint,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
  },
});
