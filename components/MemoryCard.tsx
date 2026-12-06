import React, { useState } from 'react';
import { Image, Platform, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Play, Sparkles, Video as VideoIcon } from 'lucide-react-native';
import { useTheme } from '@/context/ThemeContext';
import { Post } from '@/types';

interface MemoryCardProps {
  post: Post;
  onPress?: () => void;
  extraCountBadge?: number;
  style?: StyleProp<ViewStyle>;
}

export const MemoryCard: React.FC<MemoryCardProps> = ({
  post,
  onPress,
  extraCountBadge,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const [hasError, setHasError] = useState(false);

  const isInvalidMedia =
    !post.mediaUrl ||
    (Platform.OS === 'web' && post.mediaUrl.startsWith('file://')) ||
    post.mediaUrl.includes('RmlsZSBub3QgZm91bmQ=');

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.mint,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {!hasError && !isInvalidMedia ? (
        post.mediaType === 'video' ? (
          Platform.OS === 'web' ? (
            // @ts-ignore
            <video
              src={post.mediaUrl}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              muted
              playsInline
            />
          ) : (
            <View
              style={[
                styles.videoPlaceholder,
                { backgroundColor: isDark ? '#132021' : '#172B2A' },
              ]}
            >
              <View style={[styles.playCircle, { backgroundColor: colors.tint }]}>
                <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </View>
          )
        ) : (
          <Image
            source={{ uri: post.mediaUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setHasError(true)}
          />
        )
      ) : (
        <View style={[styles.fallback, { backgroundColor: colors.mint }]}>
          <Sparkles size={20} color={colors.tint} />
        </View>
      )}

      {post.mediaType === 'video' && Platform.OS === 'web' && (
        <View style={styles.videoTag}>
          <VideoIcon size={12} color="#FFFFFF" />
        </View>
      )}

      {extraCountBadge && extraCountBadge > 0 ? (
        <View style={styles.extraOverlay}>
          <Text style={styles.extraText}>+{extraCountBadge}</Text>
        </View>
      ) : (
        <LinearGradient
          colors={['transparent', 'rgba(16, 26, 27, 0.58)']}
          style={styles.bottomGradient}
        >
          <View style={styles.likesRow}>
            <Heart size={11} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={styles.likesText}>{post.likesCount ?? 0}</Text>
          </View>
        </LinearGradient>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: StyleSheet.hairlineWidth,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likesText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  extraOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(16, 26, 27, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  extraText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});
