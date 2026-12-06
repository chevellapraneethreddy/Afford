import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Flame,
  Heart,
  MessageCircle,
  Mic,
  Play,
  Share2,
  Sparkles,
  Trophy,
} from 'lucide-react-native';
import { MilestoneCelebrationModal } from '@/components/MilestoneCelebrationModal';
import { MissYouGesture } from '@/components/MissYouGesture';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TealButton } from '@/components/TealButton';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { FriendshipMilestone, Message, UserProfile } from '@/types';

export default function FriendshipProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const {
    user,
    allUsers,
    conversations,
    messages,
    missYouHistory,
    connectionQuestions,
    sendMissYouGesture,
    milestoneCelebration,
    triggerMilestoneCelebration,
    clearMilestoneCelebration,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'memories' | 'questions' | 'milestones'>(
    'memories'
  );

  const conversation = useMemo(() => {
    return (
      conversations.find((c) => c.otherUser?.id === id || c.id === id) ||
      conversations[0]
    );
  }, [conversations, id]);

  const friend: UserProfile = useMemo(() => {
    if (conversation?.otherUser) return conversation.otherUser;
    const found = (allUsers || []).find((u) => u.id === id || u.username === id);
    if (found) return found;
    return {
      id: id || 'usr_friend',
      username: 'friend',
      displayName: 'Close Friend',
      avatarUrl: '',
      bio: '',
      isPrivate: false,
      missYouNotificationsEnabled: true,
      streakNotificationsEnabled: true,
      isVerified: false,
      followersCount: 0,
      followingCount: 0,
      missYouSentCount: 0,
      missYouReceivedCount: 0,
      createdAt: new Date().toISOString(),
    };
  }, [conversation, allUsers, id]);

  const conversationMessages: Message[] = useMemo(() => {
    if (!conversation?.id) return [];
    return messages[conversation.id] || [];
  }, [conversation, messages]);

  const sharedPhotos = useMemo(() => {
    return conversationMessages
      .filter((m) => m.mediaType === 'image' && m.mediaUrl)
      .map((m) => ({ id: m.id, url: m.mediaUrl!, timestamp: m.createdAt }));
  }, [conversationMessages]);

  const sharedVoices = useMemo(() => {
    return conversationMessages
      .filter((m) => m.mediaType === 'voice')
      .map((m) => ({
        id: m.id,
        text: m.content,
        timestamp: m.createdAt,
        senderId: m.senderId,
      }));
  }, [conversationMessages]);

  const totalSentToFriend = useMemo(() => {
    return missYouHistory.filter((ev) => ev.recipientId === friend.id).length;
  }, [missYouHistory, friend.id]);

  const todaySentToFriend = useMemo(() => {
    return missYouHistory.filter((ev) => ev.recipientId === friend.id && ev.isToday)
      .length;
  }, [missYouHistory, friend.id]);

  const streakDays = conversation?.streakDays || 0;
  const milestone: FriendshipMilestone | undefined = conversation?.milestone;

  const handleShareFriendship = async () => {
    try {
      await Share.share({
        title: `Bond with ${friend.displayName}`,
        message: `Staying close with ${friend.displayName} on AFFORD! ${
          conversation?.missYouCount || totalSentToFriend
        } Miss You signals shared.`,
      });
    } catch {}
  };

  const friendQuestions = useMemo(() => {
    return connectionQuestions.filter(
      (q) => q.partnerUser?.id === friend.id || q.answeredByMe
    );
  }, [connectionQuestions, friend.id]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Connection Bond
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.tint }]}>
            Keep the Spark Alive
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleShareFriendship}
          style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Share Connection Bond"
        >
          <Share2 size={18} color={colors.tint} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Card */}
        <LinearGradient
          colors={[
            isDark ? 'rgba(22, 184, 173, 0.16)' : colors.mint,
            colors.background,
          ]}
          style={styles.heroCard}
        >
          <View style={styles.avatarsRow}>
            <View style={styles.avatarWrap}>
              <ProfileAvatar
                uri={user?.avatarUrl}
                name={user?.displayName || 'You'}
                size={72}
                showRing
              />
              <Text style={[styles.heroAvatarLabel, { color: colors.textSecondary }]}>
                You
              </Text>
            </View>

            <View style={styles.connectionNode}>
              <View style={[styles.nodeLine, { backgroundColor: colors.tint }]} />
              <LinearGradient
                colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
                style={styles.heartPulsePill}
              >
                <Heart size={18} color="#FFFFFF" fill="#FFFFFF" />
              </LinearGradient>
              <View style={[styles.nodeLine, { backgroundColor: colors.tint }]} />
            </View>

            <View style={styles.avatarWrap}>
              <ProfileAvatar
                uri={friend.avatarUrl}
                name={friend.displayName}
                size={72}
                showRing
              />
              <Text style={[styles.heroAvatarLabel, { color: colors.textSecondary }]}>
                {friend.displayName.split(' ')[0]}
              </Text>
            </View>
          </View>

          <Text style={[styles.friendDisplayName, { color: colors.text }]}>
            {friend.displayName}
          </Text>
          <Text style={[styles.friendUsername, { color: colors.textSecondary }]}>
            @{friend.username}
          </Text>

          {conversation?.isMutualMissYou && (
            <View
              style={[
                styles.mutualPill,
                { backgroundColor: colors.mint, borderColor: colors.border },
              ]}
            >
              <Heart size={13} color={colors.tint} fill={colors.tint} />
              <Text style={[styles.mutualPillText, { color: colors.tint }]}>
                Mutual Miss You Circle
              </Text>
              <Sparkles size={12} color={colors.tint} />
            </View>
          )}

          {milestone && (
            <TouchableOpacity
              onPress={() => triggerMilestoneCelebration(milestone, friend)}
              style={[
                styles.milestonePill,
                { backgroundColor: colors.lightMint, borderColor: colors.border },
              ]}
            >
              <Text style={styles.milestoneBadgeEmoji}>{milestone.badge}</Text>
              <Text style={[styles.milestonePillText, { color: colors.text }]}>
                {milestone.title} ({streakDays}d Streak) • Celebrate
              </Text>
            </TouchableOpacity>
          )}

          <View
            style={[
              styles.signatureSection,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.signatureLabel, { color: colors.textSecondary }]}>
              SEND MISS YOU SIGNAL
            </Text>
            <View style={styles.signatureActionRow}>
              <MissYouGesture
                recipientId={friend.id}
                recipientName={friend.displayName}
                currentCount={conversation?.missYouCount || totalSentToFriend}
                dailyCount={conversation?.dailyMissYouCount || todaySentToFriend}
                isMutual={conversation?.isMutualMissYou || false}
                conversationId={conversation?.id}
                onSendMissYou={sendMissYouGesture}
              />
              <View style={styles.signatureTextCol}>
                <Text style={[styles.signaturePrompt, { color: colors.text }]}>
                  Tap heart to send Miss You
                </Text>
                <Text style={[styles.signatureSub, { color: colors.textSecondary }]}>
                  Instant haptic & real-time notification
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <Flame size={20} color="#F59E0B" fill="#F59E0B" />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {streakDays} Days
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Connection Streak
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <Heart size={20} color={colors.tint} fill={colors.tint} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {conversation?.missYouCount || totalSentToFriend}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Lifetime Miss You
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <Sparkles size={20} color={colors.tint} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              +{conversation?.dailyMissYouCount || todaySentToFriend} Today
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Today&apos;s Signals
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <Calendar size={20} color={colors.tint} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {conversationMessages.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Messages Shared
            </Text>
          </View>
        </View>

        {/* Section Tabs */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setActiveTab('memories')}
            style={[
              styles.tabItem,
              activeTab === 'memories' && {
                borderBottomColor: colors.tint,
                borderBottomWidth: 2,
              },
            ]}
          >
            <Camera
              size={15}
              color={activeTab === 'memories' ? colors.tint : colors.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'memories' ? colors.tint : colors.textSecondary,
                },
              ]}
            >
              Memories ({sharedPhotos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('questions')}
            style={[
              styles.tabItem,
              activeTab === 'questions' && {
                borderBottomColor: colors.tint,
                borderBottomWidth: 2,
              },
            ]}
          >
            <Sparkles
              size={15}
              color={activeTab === 'questions' ? colors.tint : colors.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'questions' ? colors.tint : colors.textSecondary,
                },
              ]}
            >
              Q&A ({friendQuestions.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('milestones')}
            style={[
              styles.tabItem,
              activeTab === 'milestones' && {
                borderBottomColor: colors.tint,
                borderBottomWidth: 2,
              },
            ]}
          >
            <Trophy
              size={15}
              color={activeTab === 'milestones' ? colors.tint : colors.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'milestones' ? colors.tint : colors.textSecondary,
                },
              ]}
            >
              Milestones
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'memories' && (
          <View style={styles.tabContent}>
            <View style={styles.subSectionHeader}>
              <Mic size={16} color={colors.tint} />
              <Text style={[styles.subSectionTitle, { color: colors.text }]}>
                Voice Postcards
              </Text>
            </View>

            {sharedVoices.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.lightMint }]}>
                <Mic size={24} color={colors.tint} />
                <Text style={[styles.emptyBoxText, { color: colors.textSecondary }]}>
                  No voice postcards sent yet. Open chat to record one!
                </Text>
              </View>
            ) : (
              sharedVoices.map((voice) => (
                <View
                  key={voice.id}
                  style={[
                    styles.voiceCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.voicePlayBtn, { backgroundColor: colors.tint }]}>
                    <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                  <View style={styles.voiceDetails}>
                    <Text style={[styles.voiceTitle, { color: colors.text }]}>
                      {voice.text}
                    </Text>
                    <Text style={[styles.voiceTime, { color: colors.textMuted }]}>
                      {new Date(voice.timestamp).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ))
            )}

            <View style={[styles.subSectionHeader, { marginTop: 20 }]}>
              <Camera size={16} color={colors.tint} />
              <Text style={[styles.subSectionTitle, { color: colors.text }]}>
                Shared Photos
              </Text>
            </View>

            {sharedPhotos.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.lightMint }]}>
                <Camera size={24} color={colors.tint} />
                <Text style={[styles.emptyBoxText, { color: colors.textSecondary }]}>
                  Shared photos from your chat appear here privately.
                </Text>
              </View>
            ) : (
              <View style={styles.photosGrid}>
                {sharedPhotos.map((photo) => (
                  <Image
                    key={photo.id}
                    source={{ uri: photo.url }}
                    style={styles.photoThumb}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'questions' && (
          <View style={styles.tabContent}>
            {friendQuestions.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.lightMint }]}>
                <Sparkles size={24} color={colors.tint} />
                <Text style={[styles.emptyBoxText, { color: colors.textSecondary }]}>
                  Daily connection questions answered with {friend.displayName} will appear here.
                </Text>
              </View>
            ) : (
              friendQuestions.map((q) => (
                <View
                  key={q.id}
                  style={[
                    styles.questionCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.qCategoryRow}>
                    <Text style={[styles.qCategory, { color: colors.tint }]}>
                      {q.category.toUpperCase()} CONNECTION
                    </Text>
                    <Text style={[styles.qDate, { color: colors.textMuted }]}>
                      {q.activeDate}
                    </Text>
                  </View>
                  <Text style={[styles.qPrompt, { color: colors.text }]}>
                    {q.questionText}
                  </Text>
                  {q.myAnswer && (
                    <View
                      style={[styles.answerBubble, { backgroundColor: colors.lightMint }]}
                    >
                      <Text style={[styles.answerAuthor, { color: colors.tint }]}>
                        Your Answer:
                      </Text>
                      <Text style={[styles.answerText, { color: colors.text }]}>
                        {q.myAnswer}
                      </Text>
                    </View>
                  )}
                  {q.partnerAnswer && (
                    <View
                      style={[
                        styles.answerBubble,
                        { backgroundColor: colors.mint, marginTop: 8 },
                      ]}
                    >
                      <Text style={[styles.answerAuthor, { color: colors.tint }]}>
                        {friend.displayName}&apos;s Answer:
                      </Text>
                      <Text style={[styles.answerText, { color: colors.text }]}>
                        {q.partnerAnswer}
                      </Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'milestones' && (
          <View style={styles.tabContent}>
            <View
              style={[
                styles.milestoneCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.roadmapTitle, { color: colors.text }]}>
                Connection Milestone Roadmap
              </Text>
              <Text style={[styles.roadmapSubtitle, { color: colors.textMuted }]}>
                Celebrate consistency and meaningful moments together.
              </Text>

              {[
                { days: 7, title: 'Bronze Streak', badge: '🥉', desc: '7 days connected' },
                { days: 30, title: 'Silver Streak', badge: '🥈', desc: '30 days connected' },
                { days: 50, title: 'Gold Streak', badge: '🥇', desc: '50 days connected' },
                {
                  days: 100,
                  title: 'Diamond Circle',
                  badge: '💎',
                  desc: '100 days of deep connection',
                },
              ].map((tier) => {
                const isReached = streakDays >= tier.days;
                return (
                  <View
                    key={tier.days}
                    style={[
                      styles.tierRow,
                      {
                        backgroundColor: isReached ? colors.lightMint : 'transparent',
                        borderColor: isReached ? colors.tint : colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.tierEmoji}>{tier.badge}</Text>
                    <View style={styles.tierDetails}>
                      <Text
                        style={[
                          styles.tierTitle,
                          { color: isReached ? colors.text : colors.textMuted },
                        ]}
                      >
                        {tier.title}
                      </Text>
                      <Text style={[styles.tierDesc, { color: colors.textSecondary }]}>
                        {tier.desc}
                      </Text>
                    </View>
                    {isReached ? (
                      <View
                        style={[styles.unlockedBadge, { backgroundColor: colors.tint }]}
                      >
                        <Sparkles size={12} color="#FFFFFF" />
                        <Text style={styles.unlockedText}>Unlocked</Text>
                      </View>
                    ) : (
                      <Text style={[styles.lockedText, { color: colors.textMuted }]}>
                        {tier.days - streakDays}d left
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {conversation?.id && (
          <View style={styles.bottomBar}>
            <TealButton
              title={`Open Chat with ${friend.displayName}`}
              onPress={() =>
                router.push({
                  pathname: '/chat/[id]',
                  params: { id: conversation.id },
                } as any)
              }
              fullWidth
              size="lg"
              icon={<MessageCircle size={18} color="#FFFFFF" />}
            />
          </View>
        )}
      </ScrollView>

      {milestoneCelebration && (
        <MilestoneCelebrationModal
          visible={!!milestoneCelebration}
          milestone={milestoneCelebration.milestone}
          friend={milestoneCelebration.friend}
          onClose={clearMilestoneCelebration}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroCard: {
    padding: 22,
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  avatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    gap: 12,
  },
  avatarWrap: {
    alignItems: 'center',
  },
  heroAvatarLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  connectionNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nodeLine: {
    width: 18,
    height: 2,
    opacity: 0.5,
  },
  heartPulsePill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendDisplayName: {
    fontSize: 21,
    fontWeight: '900',
  },
  friendUsername: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
    marginBottom: 12,
  },
  mutualPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  mutualPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  milestonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  milestoneBadgeEmoji: {
    fontSize: 15,
  },
  milestonePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  signatureSection: {
    width: '100%',
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 6,
    alignItems: 'center',
  },
  signatureLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 10,
  },
  signatureActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  signatureTextCol: {
    flex: 1,
  },
  signaturePrompt: {
    fontSize: 14,
    fontWeight: '700',
  },
  signatureSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 10,
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabContent: {
    padding: 16,
  },
  subSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  subSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptyBox: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyBoxText: {
    fontSize: 13,
    textAlign: 'center',
  },
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  voicePlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceDetails: {
    flex: 1,
  },
  voiceTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  voiceTime: {
    fontSize: 11,
    marginTop: 2,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoThumb: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
  },
  questionCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  qCategoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  qCategory: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  qDate: {
    fontSize: 11,
  },
  qPrompt: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 12,
  },
  answerBubble: {
    padding: 10,
    borderRadius: 12,
  },
  answerAuthor: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  answerText: {
    fontSize: 13,
    lineHeight: 18,
  },
  milestoneCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  roadmapTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  roadmapSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  tierEmoji: {
    fontSize: 22,
  },
  tierDetails: {
    flex: 1,
  },
  tierTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  tierDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  unlockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unlockedText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  lockedText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bottomBar: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
});
