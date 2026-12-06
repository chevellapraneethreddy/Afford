import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Flame, Heart, Share2, Trophy, X } from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { FriendshipMilestone, UserProfile } from '@/types';
import { ProfileAvatar } from './ProfileAvatar';
import { TealButton } from './TealButton';

interface MilestoneCelebrationModalProps {
  visible: boolean;
  milestone: FriendshipMilestone | null;
  friend: UserProfile | null;
  onClose: () => void;
}

export const MilestoneCelebrationModal: React.FC<MilestoneCelebrationModalProps> = ({
  visible,
  milestone,
  friend,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const { user, createStory } = useAuth();

  if (!milestone || !friend) return null;

  const getTierColors = (tier: string): readonly [string, string, ...string[]] => {
    switch (tier) {
      case 'diamond':
        return ['#76E4D3', '#16B8AD', '#007F7B'] as const;
      case 'gold':
        return ['#F59E0B', '#FBBF24', '#D97706'] as const;
      case 'silver':
        return ['#16B8AD', '#009E9A', '#007F7B'] as const;
      default:
        return ['#009E9A', '#007F7B'] as const;
    }
  };

  const tierColors = getTierColors(milestone.tier);

  const getNextMilestoneDays = (current: number) => {
    if (current < 7) return 7;
    if (current < 30) return 30;
    if (current < 50) return 50;
    if (current < 100) return 100;
    return 365;
  };

  const nextDays = getNextMilestoneDays(milestone.days);
  const progressPercent = Math.min(100, Math.round((milestone.days / nextDays) * 100));

  const handleShareToStory = () => {
    createStory(
      friend.avatarUrl,
      `${milestone.days} Day Streak Milestone with @${friend.username}! ${milestone.badge} ${milestone.title}`,
      false
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <LinearGradient
            colors={[
              isDark ? 'rgba(22, 184, 173, 0.16)' : 'rgba(221, 248, 241, 0.75)',
              'transparent',
            ]}
            style={StyleSheet.absoluteFill}
          />

          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
            accessibilityRole="button"
            accessibilityLabel="Close milestone celebration"
          >
            <X size={16} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.badgeWrapper}>
            <LinearGradient
              colors={tierColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.badgeOuterRing}
            >
              <View style={styles.badgeInnerCircle}>
                <Text style={styles.badgeEmoji}>{milestone.badge}</Text>
              </View>
            </LinearGradient>
            <View
              style={[
                styles.trophyPill,
                { backgroundColor: colors.card, borderColor: colors.tint },
              ]}
            >
              <Trophy size={11} color={colors.tint} />
              <Text style={[styles.trophyPillText, { color: colors.tint }]}>
                {milestone.tier.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.titleSection}>
            <View style={styles.streakDaysRow}>
              <Flame size={20} color="#F59E0B" fill="#F59E0B" />
              <Text style={[styles.streakDaysNumber, { color: colors.tint }]}>
                {milestone.days} DAYS
              </Text>
            </View>
            <Text style={[styles.milestoneTitle, { color: colors.text }]}>
              {milestone.title}
            </Text>
            <Text style={[styles.milestoneDesc, { color: colors.textSecondary }]}>
              {milestone.description}
            </Text>
          </View>

          <View style={styles.connectedAvatarsRow}>
            <View style={styles.avatarItem}>
              <ProfileAvatar
                uri={user?.avatarUrl}
                name={user?.displayName || 'You'}
                size={48}
                showRing
              />
              <Text style={[styles.avatarName, { color: colors.text }]}>You</Text>
            </View>

            <View style={styles.avatarConnector}>
              <LinearGradient colors={tierColors} style={styles.connectorLine} />
              <View
                style={[
                  styles.connectorHeart,
                  { backgroundColor: colors.card, borderColor: colors.tint },
                ]}
              >
                <Heart size={13} color={colors.tint} fill={colors.tint} />
              </View>
            </View>

            <View style={styles.avatarItem}>
              <ProfileAvatar
                uri={friend.avatarUrl}
                name={friend.displayName}
                size={48}
                showRing
              />
              <Text style={[styles.avatarName, { color: colors.text }]} numberOfLines={1}>
                {friend.displayName.split(' ')[0]}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.progressCard,
              { backgroundColor: colors.lightMint, borderColor: colors.border },
            ]}
          >
            <View style={styles.progressHeader}>
              <Text style={[styles.progressTitle, { color: colors.textSecondary }]}>
                Next Milestone: {nextDays} Days
              </Text>
              <Text style={[styles.progressPercent, { color: colors.tint }]}>
                {milestone.days}/{nextDays}d
              </Text>
            </View>
            <View style={[styles.progressBarTrack, { backgroundColor: colors.mint }]}>
              <LinearGradient
                colors={tierColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
              />
            </View>
          </View>

          <View style={styles.actionsRow}>
            <TealButton
              title="Share Achievement"
              onPress={handleShareToStory}
              fullWidth
              size="lg"
              icon={<Share2 size={15} color="#FFFFFF" />}
            />
            <TealButton
              title="Keep Connected"
              variant="outline"
              onPress={onClose}
              fullWidth
              size="md"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  badgeWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 16,
    position: 'relative',
  },
  badgeOuterRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeInnerCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    backgroundColor: 'rgba(16, 26, 27, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeEmoji: {
    fontSize: 38,
  },
  trophyPill: {
    position: 'absolute',
    bottom: -8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  trophyPillText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  streakDaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  streakDaysNumber: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  milestoneTitle: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  milestoneDesc: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  connectedAvatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 18,
    width: '100%',
  },
  avatarItem: {
    alignItems: 'center',
    gap: 5,
    width: 64,
  },
  avatarName: {
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  avatarConnector: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: 30,
  },
  connectorLine: {
    width: '100%',
    height: 3,
    borderRadius: 1.5,
  },
  connectorHeart: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  progressCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 18,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  progressPercent: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  progressBarTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  actionsRow: {
    width: '100%',
    gap: 10,
  },
});
