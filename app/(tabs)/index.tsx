import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { DailyPromptCard } from '@/components/DailyPromptCard';
import { EffortCard } from '@/components/EffortCard';
import { EmptyState } from '@/components/EmptyState';
import { OnThisDayCard } from '@/components/OnThisDayCard';
import { PostCard } from '@/components/PostCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { StoryCarousel } from '@/components/StoryCarousel';
import { WelcomeOnboardingModal } from '@/components/WelcomeOnboardingModal';
import { useAuth, isValidSocialPost } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Post } from '@/types';

type HomeSegment = 'discover' | 'for_you';
type FeedFilter = 'all' | 'close_circle';

const FEED_VIEWABILITY_CONFIG = {
  itemVisiblePercentThreshold: 40,
};

export default function HomeScreen() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const isFocused = pathname === '/' || pathname === '/(tabs)' || pathname === '';
  const {
    posts,
    user,
    followingIds,
    onThisDayMemories,
    refreshPosts,
    refreshUsers,
  } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [segment, setSegment] = useState<HomeSegment>('discover');
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [visiblePostId, setVisiblePostId] = useState<string | null>(null);

  const [viewabilityConfigCallbackPairs] = useState(() => [
    {
      viewabilityConfig: FEED_VIEWABILITY_CONFIG,
      onViewableItemsChanged: ({
        viewableItems,
      }: {
        viewableItems: { item: Post; key: string }[];
      }) => {
        if (viewableItems && viewableItems.length > 0) {
          const active = viewableItems.find((v) => v.item) || viewableItems[0];
          if (active && active.item) {
            setVisiblePostId((prev) =>
              prev === active.item.id ? prev : active.item.id
            );
          }
        } else {
          setVisiblePostId(null);
        }
      },
    },
  ]);

  useEffect(() => {
    AsyncStorage.getItem('@afford_onboarding_shown').then((shown) => {
      if (!shown) {
        setShowWelcomeModal(true);
      }
    });
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshPosts?.(), refreshUsers?.()]);
    } catch {}
    setRefreshing(false);
  };

  const getGreeting = () => {
    try {
      const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      const formatter = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: false,
        timeZone: userTimeZone,
      });
      const hour = parseInt(formatter.format(new Date()), 10);

      if (hour >= 4 && hour < 12) return 'Good morning';
      if (hour >= 12 && hour < 17) return 'Good afternoon';
      if (hour >= 17 && hour < 22) return 'Good evening';
      return 'Good night';
    } catch {
      const hour = new Date().getHours();
      if (hour >= 4 && hour < 12) return 'Good morning';
      if (hour >= 12 && hour < 17) return 'Good afternoon';
      if (hour >= 17 && hour < 22) return 'Good evening';
      return 'Good night';
    }
  };

  const filteredPosts = useMemo(() => {
    const valid = posts.filter((p) => {
      if (!isValidSocialPost(p)) return false;
      if (p.mediaUrl.startsWith('file:') || p.mediaUrl.startsWith('content:')) {
        if (Platform.OS === 'web' || (user && p.userId !== user.id)) {
          return false;
        }
      }
      if (activeFilter === 'close_circle' && !p.isCloseFriendsOnly) {
        return false;
      }
      return true;
    });

    if (segment === 'for_you') {
      const connectedPosts = valid.filter(
        (p) =>
          p.userId === user?.id ||
          followingIds.includes(p.userId) ||
          followingIds.includes(p.user?.id) ||
          p.isLikedByMe
      );
      return connectedPosts.length > 0 ? connectedPosts : valid;
    }

    return valid;
  }, [posts, user, activeFilter, segment, followingIds]);

  const listData = filteredPosts;

  const renderHeader = () => (
    <View>
      {/* Top 2-Tab Segmented Pill Toggle: [Discover | For You] */}
      <View style={styles.segmentWrap}>
        <View
          style={[
            styles.segmentTrack,
            { backgroundColor: colors.inputBackground, borderColor: colors.border },
          ]}
        >
          {(
            [
              { key: 'discover', label: 'Discover' },
              { key: 'for_you', label: 'For You' },
            ] as { key: HomeSegment; label: string }[]
          ).map((tab) => {
            const active = segment === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setSegment(tab.key)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.primaryBtnBg },
                ]}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.segmentBtnText,
                    { color: active ? colors.primaryBtnText : colors.text },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Stories Carousel (+ Add Story + You + Friends) */}
      <StoryCarousel />

      {/* Sleek Greeting & Close Circle Filter Strip */}
      <View style={styles.greetingSection}>
        <View style={styles.greetingUserRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <ProfileAvatar
              uri={user?.avatarUrl}
              name={user?.displayName || user?.username || 'Friend'}
              size={34}
              showRing
            />
          </TouchableOpacity>
          <View style={styles.greetingTextCol}>
            <Text style={[styles.greetingTitle, { color: colors.text }]} numberOfLines={1}>
              {getGreeting()}, {user?.displayName || 'Friend'}
            </Text>
          </View>
        </View>

        <View style={styles.filterPillsRow}>
          <TouchableOpacity
            onPress={() => setActiveFilter('all')}
            style={[
              styles.filterPill,
              activeFilter === 'all'
                ? { backgroundColor: colors.primaryBtnBg }
                : {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: activeFilter === 'all' ? colors.primaryBtnText : colors.textSecondary,
                },
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('close_circle')}
            style={[
              styles.filterPill,
              activeFilter === 'close_circle'
                ? { backgroundColor: colors.primaryBtnBg }
                : {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
            ]}
          >
            <Sparkles
              size={11}
              color={activeFilter === 'close_circle' ? colors.primaryBtnText : colors.textSecondary}
            />
            <Text
              style={[
                styles.filterPillText,
                {
                  color:
                    activeFilter === 'close_circle'
                      ? colors.primaryBtnText
                      : colors.textSecondary,
                },
              ]}
            >
              Close Circle
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Post; index: number }) => {
      const isItemVisible = isFocused && visiblePostId === item.id;
      return (
        <View style={styles.postWrapper}>
          <PostCard post={item} isVisible={isItemVisible} />
          {index === 0 && (
            <>
              <EffortCard compact />
              <DailyPromptCard />
              {onThisDayMemories &&
                onThisDayMemories.length > 0 &&
                user?.id &&
                onThisDayMemories.some((m) => m.user?.id === user.id) && (
                  <OnThisDayCard
                    memory={onThisDayMemories.find((m) => m.user?.id === user.id)!}
                  />
                )}
            </>
          )}
        </View>
      );
    },
    [isFocused, visiblePostId, onThisDayMemories, user]
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <AppHeader />

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        viewabilityConfigCallbackPairs={viewabilityConfigCallbackPairs}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View>
            <DailyPromptCard />
            <EmptyState
              icon={<Sparkles size={26} color={colors.textSecondary} />}
              title={
                activeFilter === 'close_circle'
                  ? 'No Close Circle moments yet'
                  : 'No memories yet'
              }
              subtitle={
                activeFilter === 'close_circle'
                  ? 'Share a moment visible exclusively to your inner circle.'
                  : 'Be the first to share a photo or video moment with your friends.'
              }
              actionLabel="Share First Memory"
              onAction={() => router.push('/(tabs)/create')}
            />
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Welcome Onboarding Modal */}
      <WelcomeOnboardingModal
        visible={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 96,
  },
  segmentWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  effortSectionWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  greetingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 10,
  },
  greetingUserRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greetingTextCol: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  bizCard: {
    marginVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  bizHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bizBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bizLogoBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bizTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  bizMeta: {
    fontSize: 11,
    fontWeight: '500',
  },
  bizPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bizPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bizDesc: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  bizInnerBanner: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bizInnerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bizCrownCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bizInnerTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
    lineHeight: 19,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  feedTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  feedCount: {
    fontSize: 12,
    marginTop: 1,
    fontWeight: '500',
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  postWrapper: {
    paddingHorizontal: 16,
  },
});
