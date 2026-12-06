import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Bookmark,
  Check,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { CommentsSheet } from '@/components/CommentsSheet';
import { EffortCard } from '@/components/EffortCard';
import { EmptyState } from '@/components/EmptyState';
import { MemoryCard } from '@/components/MemoryCard';
import { PostCard } from '@/components/PostCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { computeTrendingScore, REGION_PRESETS } from '@/constants/regions';
import { useAuth, isValidSocialPost } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Post, UserProfile } from '@/types';

type MemoriesSubTab = 'moments' | 'captured' | 'effort';

function formatRelTime(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  } catch {
    return 'Recently';
  }
}

const DISCOVERY_TOPICS = [
  { label: 'Trending', key: 'trending' },
  { label: 'All', key: 'all' },
  { label: 'Videos', key: 'moments' },
  { label: 'Photos', key: 'visual' },
  { label: 'Close Circle', key: 'circle' },
];

export default function DiscoverScreen() {
  const { colors, isDark } = useTheme();
  const {
    followingIds,
    toggleFollow,
    posts,
    allUsers,
    user: currentUser,
    recentViewedProfileIds,
    recordViewedProfile,
    startConversation,
    refreshUsers,
    refreshPosts,
    searchUsers,
    sendEffortPoints,
    myPostEffortMap,
  } = useAuth();

  const [subTab, setSubTab] = useState<MemoriesSubTab>('moments');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearchingDb, setIsSearchingDb] = useState(false);
  const [dbResults, setDbResults] = useState<UserProfile[]>([]);
  const [selectedTopic, setSelectedTopic] = useState('trending');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showGrowthBanner, setShowGrowthBanner] = useState(true);
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  // Region hierarchy selector state: World -> Country -> State -> City -> Area
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [selCountry, setSelCountry] = useState<string>('World');
  const [selState, setSelState] = useState<string>('');
  const [selCity, setSelCity] = useState<string>('');
  const [selArea, setSelArea] = useState<string>('');

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshUsers(), refreshPosts?.()]);
    setIsRefreshing(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let isCurrent = true;
    const clean = debouncedQuery.replace(/^@/, '').trim();
    if (!clean) {
      return;
    }

    searchUsers(clean).then((results) => {
      if (isCurrent) {
        setDbResults(results);
        setIsSearchingDb(false);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [debouncedQuery, searchUsers]);

  const isSearching = searchQuery.trim().length > 0;
  const cleanSearchTerm = searchQuery.trim().replace(/^@/, '').toLowerCase();

  const activeRegionLabel = useMemo(() => {
    if (selArea) return selArea;
    if (selCity) return selCity;
    if (selState) return selState;
    if (selCountry && selCountry !== 'World') return selCountry;
    return 'World';
  }, [selCountry, selState, selCity, selArea]);

  const matchesRegionFilter = useCallback(
    (item: {
      regionCountry?: string;
      regionState?: string;
      regionCity?: string;
      regionArea?: string;
    }) => {
      if (!selCountry || selCountry === 'World') return true;
      if ((item.regionCountry || '').toLowerCase() !== selCountry.toLowerCase()) return false;
      if (selState && (item.regionState || '').toLowerCase() !== selState.toLowerCase()) return false;
      if (selCity && (item.regionCity || '').toLowerCase() !== selCity.toLowerCase()) return false;
      if (selArea && (item.regionArea || '').toLowerCase() !== selArea.toLowerCase()) return false;
      return true;
    },
    [selCountry, selState, selCity, selArea]
  );

  const recentViewedUsers = useMemo(() => {
    return (recentViewedProfileIds || [])
      .map((uid) => allUsers.find((u) => u.id === uid))
      .filter((u): u is UserProfile => Boolean(u && u.id !== currentUser?.id));
  }, [recentViewedProfileIds, allUsers, currentUser?.id]);

  // Real trending areas computed from actual posts & consented profiles
  const trendingAreas = useMemo(() => {
    const map = new Map<string, { label: string; country: string; state: string; city: string; area: string; score: number; count: number }>();

    (posts || []).forEach((p) => {
      if (!isValidSocialPost(p)) return;
      const areaLabel = p.regionArea || p.regionCity || p.regionState || p.regionCountry;
      if (!areaLabel) return;
      const key = `${p.regionCountry || ''}|${p.regionState || ''}|${p.regionCity || ''}|${p.regionArea || ''}`;
      const existing = map.get(key) || {
        label: areaLabel,
        country: p.regionCountry || 'World',
        state: p.regionState || '',
        city: p.regionCity || '',
        area: p.regionArea || '',
        score: 0,
        count: 0,
      };
      existing.score += computeTrendingScore(p);
      existing.count += 1;
      map.set(key, existing);
    });

    (allUsers || []).forEach((u) => {
      if (!u.locationSharingEnabled) return;
      const areaLabel = u.regionArea || u.regionCity || u.regionState || u.regionCountry;
      if (!areaLabel) return;
      const key = `${u.regionCountry || ''}|${u.regionState || ''}|${u.regionCity || ''}|${u.regionArea || ''}`;
      const existing = map.get(key) || {
        label: areaLabel,
        country: u.regionCountry || 'World',
        state: u.regionState || '',
        city: u.regionCity || '',
        area: u.regionArea || '',
        score: 0.2,
        count: 0,
      };
      existing.score += 0.5;
      map.set(key, existing);
    });

    return Array.from(map.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [posts, allUsers]);

  const filteredCreators = useMemo(() => {
    const baseList = isSearching
      ? (() => {
          const map = new Map<string, UserProfile>();
          (debouncedQuery ? dbResults : []).forEach((u) => map.set(u.id, u));
          (allUsers || []).forEach((u) => {
            const d = (u.displayName || '').toLowerCase();
            const un = (u.username || '').toLowerCase();
            const bio = (u.bio || '').toLowerCase();
            const loc = u.locationSharingEnabled
              ? `${u.regionCountry || ''} ${u.regionState || ''} ${u.regionCity || ''} ${u.regionArea || ''}`.toLowerCase()
              : '';
            if (
              d.includes(cleanSearchTerm) ||
              un.includes(cleanSearchTerm) ||
              bio.includes(cleanSearchTerm) ||
              loc.includes(cleanSearchTerm)
            ) {
              if (!map.has(u.id)) map.set(u.id, u);
            }
          });
          return Array.from(map.values());
        })()
      : (allUsers || []).filter((u) => u.id !== currentUser?.id);

    return baseList
      .filter((u) => {
        if (!selCountry || selCountry === 'World') return true;
        // Respect location privacy: only match users who opted in to share region
        if (!u.locationSharingEnabled) return false;
        return matchesRegionFilter(u);
      })
      .sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0));
  }, [
    isSearching,
    debouncedQuery,
    cleanSearchTerm,
    dbResults,
    allUsers,
    currentUser?.id,
    selCountry,
    matchesRegionFilter,
  ]);

  const matchingPosts = useMemo(() => {
    const valid = (posts || [])
      .filter((p) => {
        if (!isValidSocialPost(p)) return false;
        const author = allUsers.find((u) => u.id === p.userId);
        if (author?.isPrivate && author.id !== currentUser?.id && !followingIds.includes(author.id)) {
          return false;
        }
        return matchesRegionFilter(p);
      });

    if (isSearching) {
      return valid.filter((p) => {
        const cap = (p.caption || '').toLowerCase();
        const dName = (p.user?.displayName || '').toLowerCase();
        const uName = (p.user?.username || '').toLowerCase();
        const loc = `${p.regionCountry || ''} ${p.regionState || ''} ${p.regionCity || ''} ${p.regionArea || ''}`.toLowerCase();
        return (
          cap.includes(cleanSearchTerm) ||
          dName.includes(cleanSearchTerm) ||
          uName.includes(cleanSearchTerm) ||
          loc.includes(cleanSearchTerm)
        );
      });
    }

    if (selectedTopic === 'moments') {
      return [...valid]
        .filter((p) => p.mediaType === 'video')
        .sort((a, b) => computeTrendingScore(b) - computeTrendingScore(a));
    }
    if (selectedTopic === 'circle') return valid.filter((p) => p.isCloseFriendsOnly);
    if (selectedTopic === 'visual') return valid.filter((p) => p.mediaType === 'image');
    if (selectedTopic === 'trending') {
      return [...valid].sort((a, b) => computeTrendingScore(b) - computeTrendingScore(a));
    }
    return valid;
  }, [isSearching, cleanSearchTerm, posts, selectedTopic, allUsers, currentUser?.id, followingIds, matchesRegionFilter]);

  const videoMoments = useMemo(() => {
    return (posts || [])
      .filter((p) => isValidSocialPost(p) && p.mediaType === 'video' && matchesRegionFilter(p))
      .sort((a, b) => computeTrendingScore(b) - computeTrendingScore(a));
  }, [posts, matchesRegionFilter]);

  const groupedMemoryFeed = useMemo(() => {
    const byUser = new Map<string, Post[]>();
    matchingPosts.forEach((p) => {
      const uid = p.userId || p.user?.id || p.id;
      const list = byUser.get(uid) || [];
      list.push(p);
      byUser.set(uid, list);
    });
    const consumed = new Set<string>();
    const entries: { key: string; primary: Post; collagePosts: Post[] }[] = [];

    matchingPosts.forEach((p) => {
      if (consumed.has(p.id)) return;
      const uid = p.userId || p.user?.id || p.id;
      const userImagePosts = (byUser.get(uid) || []).filter(
        (m) => m.mediaType === 'image' && Boolean(m.mediaUrl) && !(Platform.OS === 'web' && m.mediaUrl.startsWith('file://'))
      );

      if (p.mediaType === 'image' && userImagePosts.length >= 3) {
        userImagePosts.forEach((m) => consumed.add(m.id));
        entries.push({
          key: `collage_${uid}_${p.id}`,
          primary: userImagePosts[0],
          collagePosts: userImagePosts,
        });
      } else {
        consumed.add(p.id);
        entries.push({
          key: `single_${p.id}`,
          primary: p,
          collagePosts: [p],
        });
      }
    });
    return entries;
  }, [matchingPosts]);

  const selectedCountryPreset = REGION_PRESETS.find((r) => r.country === selCountry);
  const selectedStatePreset = selectedCountryPreset?.states.find((s) => s.name === selState);
  const selectedCityPreset = selectedStatePreset?.cities.find((c) => c.name === selCity);

  const renderCreatorCard = (creator: UserProfile) => {
    const isFollowing = followingIds.includes(creator.id);
    const isMe = creator.id === currentUser?.id;

    return (
      <View
        key={creator.id}
        style={[
          styles.creatorCard,
          { backgroundColor: colors.card, borderColor: colors.border },
          isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
        ]}
      >
        <TouchableOpacity
          style={styles.creatorProfileTouchable}
          activeOpacity={0.8}
          onPress={() => {
            recordViewedProfile(creator.id);
            router.push({ pathname: '/user/[id]', params: { id: creator.id } } as any);
          }}
        >
          <ProfileAvatar
            uri={creator.avatarUrl}
            name={creator.displayName || creator.username}
            size={46}
          />
          <View style={styles.creatorInfo}>
            <View style={styles.creatorNameRow}>
              <Text style={[styles.creatorName, { color: colors.text }]} numberOfLines={1}>
                {creator.displayName}
              </Text>
              {creator.isVerified && <ShieldCheck size={14} color={colors.text} />}
            </View>
            <Text style={[styles.creatorHandle, { color: colors.textSecondary }]}>
              @{creator.username}
              {creator.locationSharingEnabled && creator.regionCity ? ` · ${creator.regionCity}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.creatorButtonsRow}>
          {isMe ? (
            <View style={[styles.youBadgePill, { backgroundColor: colors.inputBackground }]}>
              <Text style={[styles.youBadgeText, { color: colors.text }]}>You</Text>
            </View>
          ) : (
            <>
              <TouchableOpacity
                onPress={() => {
                  const convId = startConversation(creator);
                  router.push({ pathname: '/chat/[id]', params: { id: convId } });
                }}
                style={[
                  styles.creatorMsgBtn,
                  { backgroundColor: colors.inputBackground, borderColor: colors.border },
                ]}
                accessibilityLabel={`Message ${creator.displayName}`}
              >
                <MessageSquare size={15} color={colors.text} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => toggleFollow(creator.id)}
                style={[
                  styles.followBtn,
                  isFollowing
                    ? { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 }
                    : { backgroundColor: colors.primaryBtnBg },
                ]}
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={13} color={colors.text} />
                    <Text style={[styles.followBtnText, { color: colors.text }]}>Following</Text>
                  </>
                ) : (
                  <>
                    <UserPlus size={13} color={colors.primaryBtnText} />
                    <Text style={[styles.followBtnText, { color: colors.primaryBtnText }]}>Follow</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <AppHeader showSearch={false} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.text}
            colors={[colors.text]}
          />
        }
      >
        {/* 3 Clean Pill Tabs: Moments | Captured | Effort */}
        <View style={styles.subTabsRow}>
          {(
            [
              { key: 'moments', label: 'Moments' },
              { key: 'captured', label: 'Captured' },
              { key: 'effort', label: 'Effort' },
            ] as { key: MemoriesSubTab; label: string }[]
          ).map((tab) => {
            const active = subTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setSubTab(tab.key)}
                style={[
                  styles.subTabPill,
                  {
                    backgroundColor: active ? colors.primaryBtnBg : colors.card,
                    borderColor: active ? colors.primaryBtnBg : colors.border,
                    borderWidth: 1,
                  },
                ]}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.subTabPillText,
                    { color: active ? colors.primaryBtnText : colors.text },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Minimal Search & Region Selector Row */}
        {subTab !== 'effort' && (
          <View style={styles.searchAndRegionRow}>
            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.inputBackground, borderColor: colors.border },
              ]}
            >
              <Search size={17} color={colors.textSecondary} />
              <TextInput
                placeholder="Search name, @username, or city..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={(txt) => {
                  setSearchQuery(txt);
                  if (txt.trim()) setIsSearchingDb(true);
                  else {
                    setDbResults([]);
                    setIsSearchingDb(false);
                  }
                }}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {isSearchingDb && (
                <ActivityIndicator size="small" color={colors.text} style={{ marginRight: 4 }} />
              )}
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={15} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={() => setShowRegionModal(true)}
              style={[
                styles.regionBtn,
                {
                  backgroundColor:
                    activeRegionLabel !== 'World' ? colors.primaryBtnBg : colors.card,
                  borderColor:
                    activeRegionLabel !== 'World' ? colors.primaryBtnBg : colors.border,
                },
              ]}
            >
              <Globe
                size={14}
                color={activeRegionLabel !== 'World' ? colors.primaryBtnText : colors.text}
              />
              <Text
                style={[
                  styles.regionBtnText,
                  {
                    color: activeRegionLabel !== 'World' ? colors.primaryBtnText : colors.text,
                  },
                ]}
                numberOfLines={1}
              >
                {activeRegionLabel}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Recently Viewed Profiles Strip (when idle & available) */}
        {subTab !== 'effort' && !isSearching && recentViewedUsers.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentStrip}
          >
            {recentViewedUsers.map((ru) => (
              <TouchableOpacity
                key={`recent_${ru.id}`}
                onPress={() => router.push({ pathname: '/user/[id]', params: { id: ru.id } } as any)}
                style={[
                  styles.recentChip,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <ProfileAvatar uri={ru.avatarUrl} name={ru.displayName} size={22} />
                <Text style={[styles.recentChipText, { color: colors.text }]} numberOfLines={1}>
                  {ru.displayName.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {subTab === 'effort' ? (
          <View style={styles.effortWrap}>
            <EffortCard initialTab="effort" showSubTabs />
          </View>
        ) : isSearching ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                People ({filteredCreators.length})
              </Text>
            </View>
            {filteredCreators.length > 0 ? (
              <View style={styles.creatorsList}>{filteredCreators.map(renderCreatorCard)}</View>
            ) : (
              <EmptyState
                icon={<Users size={22} color={colors.textSecondary} />}
                title={`No members found for "${searchQuery}"`}
                subtitle="Try another name, @username, or switch region to World."
              />
            )}

            {matchingPosts.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Matching Memories ({matchingPosts.length})
                  </Text>
                </View>
                <View style={styles.gridContainer}>
                  {matchingPosts.map((p, idx) => (
                    <MemoryCard
                      key={`grid_${p.id}_${idx}`}
                      post={p}
                      onPress={() => router.push('/(tabs)')}
                      style={[styles.gridItem, idx % 5 === 0 && styles.gridItemLarge]}
                    />
                  ))}
                </View>
              </>
            )}
          </>
        ) : subTab === 'moments' ? (
          <>
            {/* Trending Areas Strip (derived from real posts/opted-in profiles) */}
            {trendingAreas.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.topicsScroll}
              >
                {trendingAreas.map((area) => {
                  const isActive = activeRegionLabel === area.label;
                  return (
                    <TouchableOpacity
                      key={`${area.country}_${area.city}_${area.label}`}
                      onPress={() => {
                        setSelCountry(area.country);
                        setSelState(area.state);
                        setSelCity(area.city);
                        setSelArea(area.area);
                      }}
                      style={[
                        styles.topicPill,
                        {
                          backgroundColor: isActive ? colors.primaryBtnBg : colors.card,
                          borderColor: isActive ? colors.primaryBtnBg : colors.border,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <MapPin
                        size={11}
                        color={isActive ? colors.primaryBtnText : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.topicPillText,
                          { color: isActive ? colors.primaryBtnText : colors.text },
                        ]}
                      >
                        {area.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {groupedMemoryFeed.length > 0 ? (
              <View style={styles.momentsList}>
                {groupedMemoryFeed.map((entry) => {
                  const p = entry.primary;
                  const isOwn = p.userId === currentUser?.id || p.user?.id === currentUser?.id;

                  if (entry.collagePosts.length < 3) {
                    return (
                      <View key={entry.key} style={{ paddingHorizontal: 16 }}>
                        <PostCard post={p} isVisible={false} />
                      </View>
                    );
                  }

                  const [mainImg, secondImg, thirdImg] = entry.collagePosts;
                  const extraCount = entry.collagePosts.length - 3;
                  const myEff = myPostEffortMap[p.id] ?? 0;
                  const totalEff = entry.collagePosts.reduce(
                    (s, m) => s + (m.effortCount ?? m.likesCount ?? 0),
                    0
                  );
                  const totalComments = entry.collagePosts.reduce(
                    (s, m) => s + (m.commentsCount || 0),
                    0
                  );
                  const isSaved = Boolean(savedIds[p.id]);

                  return (
                    <View
                      key={entry.key}
                      style={[
                        styles.collageCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                        isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
                      ]}
                    >
                      <View style={styles.collageHeader}>
                        <TouchableOpacity
                          style={styles.collageAuthorRow}
                          activeOpacity={0.8}
                          onPress={() => {
                            recordViewedProfile(p.user.id);
                            router.push({ pathname: '/user/[id]', params: { id: p.user.id } } as any);
                          }}
                        >
                          <ProfileAvatar
                            uri={p.user.avatarUrl}
                            name={p.user.displayName || p.user.username}
                            size={38}
                          />
                          <View>
                            <View style={styles.creatorNameRow}>
                              <Text style={[styles.displayName, { color: colors.text }]}>
                                {isOwn ? 'You' : p.user.displayName}
                              </Text>
                              {p.user.isVerified && <ShieldCheck size={14} color={colors.text} />}
                            </View>
                            <Text style={[styles.relTimeText, { color: colors.textSecondary }]}>
                              {formatRelTime(p.createdAt)}
                              {p.regionCity ? ` · ${p.regionCity}` : ''}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        {isOwn ? (
                          <TouchableOpacity
                            onPress={() => router.push('/(tabs)/create')}
                            style={[styles.addToMemoriesBtn, { backgroundColor: colors.primaryBtnBg }]}
                            activeOpacity={0.85}
                          >
                            <Plus size={13} color={colors.primaryBtnText} strokeWidth={2.5} />
                            <Text style={[styles.addToMemoriesText, { color: colors.primaryBtnText }]}>
                              Add Memory
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity onPress={() => setActiveCommentsPostId(p.id)}>
                            <MoreVertical size={18} color={colors.textSecondary} />
                          </TouchableOpacity>
                        )}
                      </View>

                      {p.caption ? (
                        <Text style={[styles.collageCaption, { color: colors.text }]} numberOfLines={2}>
                          {p.caption}
                        </Text>
                      ) : null}

                      <TouchableOpacity
                        activeOpacity={0.92}
                        onPress={() => router.push('/(tabs)')}
                        style={styles.collageGrid}
                      >
                        <Image source={{ uri: mainImg.mediaUrl }} style={styles.collageMainImg} resizeMode="cover" />
                        <View style={styles.collageRightCol}>
                          <Image source={{ uri: secondImg.mediaUrl }} style={styles.collageSubImg} resizeMode="cover" />
                          <View style={styles.collageSubBottomWrap}>
                            <Image source={{ uri: thirdImg.mediaUrl }} style={styles.collageSubImg} resizeMode="cover" />
                            {extraCount > 0 && (
                              <View style={styles.collageExtraOverlay}>
                                <Text style={styles.collageExtraText}>+{extraCount}</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>

                      <View style={styles.collageActionsRow}>
                        <View style={styles.collageActionsLeft}>
                          <TouchableOpacity
                            onPress={() => sendEffortPoints(p.id, 1)}
                            style={styles.collageActionBtn}
                          >
                            <Heart
                              size={20}
                              color={myEff > 0 ? BrandColors.accentFlame : colors.textSecondary}
                              fill={myEff > 0 ? BrandColors.accentFlame : 'none'}
                            />
                            <Text style={[styles.collageCountText, { color: colors.text }]}>
                              {totalEff.toLocaleString()}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => setActiveCommentsPostId(p.id)}
                            style={styles.collageActionBtn}
                          >
                            <MessageCircle size={19} color={colors.textSecondary} />
                            <Text style={[styles.collageCountText, { color: colors.text }]}>
                              {totalComments}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() =>
                              Share.share({
                                message: `Memory from ${p.user.displayName} on Afford: ${p.caption}`,
                              }).catch(() => {})
                            }
                            style={styles.collageActionBtn}
                          >
                            <Send size={18} color={colors.textSecondary} />
                          </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                          onPress={() => setSavedIds((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                        >
                          <Bookmark
                            size={20}
                            color={isSaved ? colors.text : colors.textSecondary}
                            fill={isSaved ? colors.text : 'none'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyState
                icon={<Heart size={22} color={colors.textSecondary} />}
                title={`No memories in ${activeRegionLabel} yet`}
                subtitle="Try switching the location filter to World or share the first local memory."
                actionLabel="Reset Region"
                onAction={() => {
                  setSelCountry('World');
                  setSelState('');
                  setSelCity('');
                  setSelArea('');
                }}
              />
            )}

            {filteredCreators.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Suggested People
                  </Text>
                </View>
                <View style={styles.creatorsList}>{filteredCreators.slice(0, 6).map(renderCreatorCard)}</View>
              </>
            )}

            {showGrowthBanner && (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => router.push('/effort')}
                style={[
                  styles.growthBanner,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
                ]}
              >
                <View style={[styles.growthIconBox, { backgroundColor: colors.inputBackground }]}>
                  <TrendingUp size={18} color={colors.text} />
                </View>
                <View style={styles.growthTextCol}>
                  <Text style={[styles.growthTitle, { color: colors.text }]}>
                    Your Effort &amp; Connections
                  </Text>
                  <Text style={[styles.growthSub, { color: colors.textSecondary }]}>
                    Tap to open your dynamic effort meter &amp; history.
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setShowGrowthBanner(false)}>
                  <X size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          </>
        ) : (
          /* Captured Tab: Topics + Trending Videos + Popular Creators + Collage Grid */
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.topicsScroll}
            >
              {DISCOVERY_TOPICS.map((topic) => {
                const isSelected = selectedTopic === topic.key;
                return (
                  <TouchableOpacity
                    key={topic.key}
                    onPress={() => setSelectedTopic(topic.key)}
                    style={[
                      styles.topicPill,
                      {
                        backgroundColor: isSelected ? colors.primaryBtnBg : colors.card,
                        borderColor: isSelected ? colors.primaryBtnBg : colors.border,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.topicPillText,
                        { color: isSelected ? colors.primaryBtnText : colors.textSecondary },
                      ]}
                    >
                      {topic.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Trending Videos */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Trending Videos
              </Text>
              <TouchableOpacity onPress={() => router.push('/reels')}>
                <Text style={[styles.viewAllText, { color: colors.textSecondary }]}>Watch All →</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.reelsRow}
            >
              {videoMoments.length > 0 ? (
                videoMoments.map((video) => (
                  <TouchableOpacity
                    key={video.id}
                    activeOpacity={0.88}
                    onPress={() => router.push('/reels')}
                    style={[styles.reelCard, { borderColor: colors.border, backgroundColor: '#111827' }]}
                  >
                    <View style={styles.reelPlayCenter}>
                      <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
                    </View>
                    <View style={styles.reelBottomMeta}>
                      <Text style={styles.reelCaption} numberOfLines={2}>
                        {video.caption || 'Video Moment'}
                      </Text>
                      <Text style={styles.reelAuthor}>
                        @{video.user?.username || 'member'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/create')}
                  style={[
                    styles.reelCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 14,
                    },
                  ]}
                >
                  <Play size={22} color={colors.text} />
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text, marginTop: 8, textAlign: 'center' }}>
                    Post a Video
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Captured Media Grid */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Captured Memories
              </Text>
            </View>

            {matchingPosts.length > 0 ? (
              <View style={styles.gridContainer}>
                {matchingPosts.map((p, idx) => (
                  <MemoryCard
                    key={`grid_${p.id}_${idx}`}
                    post={p}
                    onPress={() => router.push('/(tabs)')}
                    style={[styles.gridItem, idx % 5 === 0 && styles.gridItemLarge]}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={<Heart size={22} color={colors.textSecondary} />}
                title="No captured memories match"
                subtitle="Try resetting filters or post a new memory."
              />
            )}
          </>
        )}
      </ScrollView>

      {/* Hierarchical Region Selector Modal: World -> India -> State -> City -> Local Area */}
      <Modal
        visible={showRegionModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRegionModal(false)}
      >
        <View style={styles.regionModalOverlay}>
          <View
            style={[
              styles.regionModalSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.regionModalHeader}>
              <Text style={[styles.regionModalTitle, { color: colors.text }]}>
                Explore by Region
              </Text>
              <TouchableOpacity
                onPress={() => setShowRegionModal(false)}
                style={[styles.regionCloseBtn, { backgroundColor: colors.inputBackground }]}
              >
                <X size={17} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {/* Step 1: World / Country */}
              <Text style={[styles.regionStepLabel, { color: colors.textSecondary }]}>
                1. World / Country
              </Text>
              <View style={styles.regionWrap}>
                {['World', ...REGION_PRESETS.map((r) => r.country)].map((cName) => {
                  const active = selCountry === cName;
                  return (
                    <TouchableOpacity
                      key={cName}
                      onPress={() => {
                        setSelCountry(cName);
                        setSelState('');
                        setSelCity('');
                        setSelArea('');
                      }}
                      style={[
                        styles.regionChip,
                        {
                          backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                          borderColor: active ? colors.primaryBtnBg : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.regionChipText,
                          { color: active ? colors.primaryBtnText : colors.text },
                        ]}
                      >
                        {cName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Step 2: State */}
              {selectedCountryPreset && (
                <>
                  <Text style={[styles.regionStepLabel, { color: colors.textSecondary }]}>
                    2. State
                  </Text>
                  <View style={styles.regionWrap}>
                    {selectedCountryPreset.states.map((st) => {
                      const active = selState === st.name;
                      return (
                        <TouchableOpacity
                          key={st.name}
                          onPress={() => {
                            setSelState(active ? '' : st.name);
                            setSelCity('');
                            setSelArea('');
                          }}
                          style={[
                            styles.regionChip,
                            {
                              backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                              borderColor: active ? colors.primaryBtnBg : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.regionChipText,
                              { color: active ? colors.primaryBtnText : colors.text },
                            ]}
                          >
                            {st.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Step 3: City */}
              {selectedStatePreset && (
                <>
                  <Text style={[styles.regionStepLabel, { color: colors.textSecondary }]}>
                    3. City
                  </Text>
                  <View style={styles.regionWrap}>
                    {selectedStatePreset.cities.map((ct) => {
                      const active = selCity === ct.name;
                      return (
                        <TouchableOpacity
                          key={ct.name}
                          onPress={() => {
                            setSelCity(active ? '' : ct.name);
                            setSelArea('');
                          }}
                          style={[
                            styles.regionChip,
                            {
                              backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                              borderColor: active ? colors.primaryBtnBg : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.regionChipText,
                              { color: active ? colors.primaryBtnText : colors.text },
                            ]}
                          >
                            {ct.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Step 4: Local Area */}
              {selectedCityPreset && (
                <>
                  <Text style={[styles.regionStepLabel, { color: colors.textSecondary }]}>
                    4. Local Area
                  </Text>
                  <View style={styles.regionWrap}>
                    {selectedCityPreset.areas.map((ar) => {
                      const active = selArea === ar;
                      return (
                        <TouchableOpacity
                          key={ar}
                          onPress={() => setSelArea(active ? '' : ar)}
                          style={[
                            styles.regionChip,
                            {
                              backgroundColor: active ? colors.primaryBtnBg : colors.inputBackground,
                              borderColor: active ? colors.primaryBtnBg : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.regionChipText,
                              { color: active ? colors.primaryBtnText : colors.text },
                            ]}
                          >
                            {ar}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <TouchableOpacity
                onPress={() => setShowRegionModal(false)}
                style={[styles.applyRegionBtn, { backgroundColor: colors.primaryBtnBg }]}
              >
                <Check size={16} color={colors.primaryBtnText} />
                <Text style={[styles.applyRegionBtnText, { color: colors.primaryBtnText }]}>
                  Show {activeRegionLabel}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <CommentsSheet
        visible={Boolean(activeCommentsPostId)}
        postId={activeCommentsPostId || ''}
        onClose={() => setActiveCommentsPostId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { paddingBottom: 96 },
  subTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  subTabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabPillText: { fontSize: 13, fontWeight: '700' },
  searchAndRegionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13.5 },
  regionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 130,
  },
  regionBtnText: { fontSize: 12.5, fontWeight: '700' },
  recentStrip: { paddingHorizontal: 16, gap: 8, paddingVertical: 6 },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 5,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  recentChipText: { fontSize: 12, fontWeight: '600', maxWidth: 80 },
  effortWrap: { paddingHorizontal: 16, paddingTop: 14 },
  topicsScroll: { paddingHorizontal: 16, gap: 8, paddingVertical: 6 },
  topicPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  topicPillText: { fontSize: 12, fontWeight: '700' },
  momentsList: { gap: 4 },
  collageCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  collageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  collageAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  displayName: { fontSize: 14.5, fontWeight: '800' },
  relTimeText: { fontSize: 11.5, fontWeight: '500' },
  addToMemoriesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addToMemoriesText: { fontSize: 11.5, fontWeight: '700' },
  collageCaption: { fontSize: 14, fontWeight: '500', lineHeight: 19 },
  collageGrid: { flexDirection: 'row', gap: 6, height: 210, borderRadius: 16, overflow: 'hidden' },
  collageMainImg: { flex: 1.2, height: '100%', borderRadius: 12 },
  collageRightCol: { flex: 1, gap: 6 },
  collageSubImg: { flex: 1, width: '100%', height: '100%', borderRadius: 12 },
  collageSubBottomWrap: { flex: 1, position: 'relative', borderRadius: 12, overflow: 'hidden' },
  collageExtraOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collageExtraText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  collageActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  collageActionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  collageActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  collageCountText: { fontSize: 12.5, fontWeight: '700' },
  growthBanner: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  growthIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  growthTextCol: { flex: 1 },
  growthTitle: { fontSize: 13.5, fontWeight: '800' },
  growthSub: { fontSize: 11.5, marginTop: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', letterSpacing: -0.2 },
  viewAllText: { fontSize: 12.5, fontWeight: '700' },
  reelsRow: { paddingHorizontal: 16, gap: 12 },
  reelCard: {
    width: 136,
    height: 186,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    justifyContent: 'space-between',
    padding: 12,
  },
  reelPlayCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelBottomMeta: { gap: 2 },
  reelCaption: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  reelAuthor: { color: 'rgba(255,255,255,0.75)', fontSize: 10.5 },
  creatorsList: { paddingHorizontal: 16, gap: 10 },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  creatorProfileTouchable: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  creatorInfo: { flex: 1 },
  creatorNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  creatorName: { fontSize: 14, fontWeight: '800' },
  creatorHandle: { fontSize: 12, marginTop: 1 },
  creatorButtonsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  creatorMsgBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  followBtnText: { fontSize: 12, fontWeight: '700' },
  youBadgePill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  youBadgeText: { fontSize: 12, fontWeight: '700' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8 },
  gridItem: { width: '31.5%', aspectRatio: 1 },
  gridItemLarge: { width: '64.8%', aspectRatio: 1 },
  regionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  regionModalSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 32,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  regionModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  regionModalTitle: { fontSize: 17, fontWeight: '800' },
  regionCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regionStepLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  regionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  regionChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  regionChipText: { fontSize: 12.5, fontWeight: '700' },
  applyRegionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 999,
    marginTop: 8,
  },
  applyRegionBtnText: { fontSize: 13.5, fontWeight: '800' },
});
