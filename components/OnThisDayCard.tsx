import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin, Send, Share2, Sparkles, Star } from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { OnThisDayMemory } from '@/types';
import { ProfileAvatar } from './ProfileAvatar';

interface OnThisDayCardProps {
  memory: OnThisDayMemory;
  onShareToStory?: (memory: OnThisDayMemory) => void;
  onSendToFriend?: (memory: OnThisDayMemory) => void;
}

export const OnThisDayCard: React.FC<OnThisDayCardProps> = ({
  memory,
  onShareToStory,
  onSendToFriend,
}) => {
  const { colors, isDark } = useTheme();
  const { createStory, user } = useAuth();
  const [isShared, setIsShared] = useState(false);

  const isAuthor = memory.user.id === user?.id;

  const handleShare = () => {
    if (onShareToStory) {
      onShareToStory(memory);
    } else {
      createStory(
        memory.mediaUrl,
        `On This Day (${memory.yearsAgo} year${memory.yearsAgo > 1 ? 's' : ''} ago): ${memory.caption.slice(0, 50)}...`,
        memory.isCloseFriendsOnly
      );
      setIsShared(true);
      setTimeout(() => setIsShared(false), 3000);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
      ]}
    >
      <LinearGradient
        colors={[
          isDark ? 'rgba(22, 184, 173, 0.14)' : 'rgba(221, 248, 241, 0.7)',
          'transparent',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleRow}>
          <LinearGradient
            colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
            style={styles.headerIconWrap}
          >
            <Sparkles size={14} color="#FFFFFF" />
          </LinearGradient>
          <View>
            <View style={styles.badgeRow}>
              <Text style={[styles.mainBadgeText, { color: colors.tint }]}>
                ON THIS DAY
              </Text>
              <Text style={[styles.dotSeparator, { color: colors.textSecondary }]}>•</Text>
              <Text style={[styles.yearsAgoText, { color: colors.text }]}>
                {memory.yearsAgo} Year{memory.yearsAgo > 1 ? 's' : ''} Ago
              </Text>
            </View>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {memory.originalDate}
            </Text>
          </View>
        </View>

        {memory.isCloseFriendsOnly && (
          <View style={[styles.closeFriendsBadge, { backgroundColor: colors.mint }]}>
            <Star size={10} color={colors.tint} fill={colors.tint} />
            <Text style={[styles.closeFriendsText, { color: colors.tint }]}>Close Circle</Text>
          </View>
        )}
      </View>

      {/* Memory Media Preview */}
      <View style={styles.mediaContainer}>
        <Image
          source={{ uri: memory.mediaUrl }}
          style={styles.mediaImage}
          resizeMode="cover"
        />

        {memory.location && (
          <View style={styles.locationTag}>
            <MapPin size={10} color="#FFFFFF" />
            <Text style={styles.locationText}>{memory.location}</Text>
          </View>
        )}
      </View>

      {/* Caption & Author */}
      <View style={styles.contentArea}>
        <View style={styles.authorRow}>
          <ProfileAvatar
            uri={memory.user.avatarUrl}
            name={memory.user.displayName}
            size={24}
          />
          <Text style={[styles.authorName, { color: colors.text }]}>
            {isAuthor ? 'You' : memory.user.displayName}
          </Text>
          <Text style={[styles.authorHandle, { color: colors.textSecondary }]}>
            @{memory.user.username}
          </Text>
        </View>

        <Text style={[styles.captionText, { color: colors.text }]} numberOfLines={3}>
          &ldquo;{memory.caption}&rdquo;
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleShare}
          style={styles.shareStoryBtn}
        >
          <LinearGradient
            colors={
              isShared
                ? (['#10B981', '#059669'] as const)
                : isDark
                ? BrandColors.darkTealGradient
                : BrandColors.tealGradient
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.shareGradient}
          >
            <Share2 size={13} color="#FFFFFF" />
            <Text style={styles.shareBtnText}>
              {isShared ? 'Shared to Story' : 'Reshare Memory'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {onSendToFriend && (
          <TouchableOpacity
            onPress={() => onSendToFriend(memory)}
            style={[
              styles.sendFriendBtn,
              { borderColor: colors.border, backgroundColor: colors.inputBackground },
            ]}
          >
            <Send size={13} color={colors.text} />
            <Text style={[styles.sendFriendText, { color: colors.text }]}>Send</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
    marginHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mainBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  dotSeparator: {
    fontSize: 10,
  },
  yearsAgoText: {
    fontSize: 12,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  closeFriendsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  closeFriendsText: {
    fontSize: 10,
    fontWeight: '800',
  },
  mediaContainer: {
    marginHorizontal: 14,
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#101A1B',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  locationTag: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 26, 27, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  contentArea: {
    padding: 16,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  authorName: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  authorHandle: {
    fontSize: 11.5,
  },
  captionText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  shareStoryBtn: {
    flex: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  shareGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  sendFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  sendFriendText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
