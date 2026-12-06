import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  ScrollView,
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
  Gift,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react-native';
import { EmptyState } from '@/components/EmptyState';
import { MemoryCard } from '@/components/MemoryCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TealButton } from '@/components/TealButton';
import { BrandColors } from '@/constants/Colors';
import { useAuth, isValidSocialPost } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Post, UserProfile } from '@/types';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const {
    user: currentUser,
    allUsers,
    posts,
    conversations,
    followingIds,
    toggleFollow,
    startConversation,
    sendMissYouGesture,
    refreshPosts,
    recordViewedProfile,
    pinPerson,
  } = useAuth();

  useEffect(() => {
    if (id && id !== currentUser?.id) {
      recordViewedProfile(id);
    }
  }, [id, currentUser?.id, recordViewedProfile]);

  const [fetchedUser, setFetchedUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'moments' | 'effort'>('moments');

  useEffect(() => {
    if (!id || id === currentUser?.id) return;
    const exists = allUsers.find((u) => u.id === id || u.username === id);
    if (!exists) {
      (async () => {
        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .or(`id.eq.${id},username.eq.${id}`)
            .single();

          if (!error && data) {
            setFetchedUser({
              id: data.id,
              username: data.username || 'member',
              displayName: data.display_name || data.username || 'Member',
              avatarUrl: data.avatar_url || '',
              bio: data.bio || '',
              isPrivate: data.is_private || false,
              missYouNotificationsEnabled: data.miss_you_notifications_enabled ?? true,
              streakNotificationsEnabled: data.streak_notifications_enabled ?? true,
              isVerified: data.is_verified || false,
              followersCount: data.followers_count || 0,
              followingCount: data.following_count || 0,
              missYouSentCount: 0,
              missYouReceivedCount: 0,
              createdAt: data.created_at,
            });
          }
        } catch {}
      })();
    }
  }, [id, allUsers, currentUser?.id]);

  const profile: UserProfile = useMemo(() => {
    if (id === currentUser?.id) return currentUser;
    const found = allUsers.find((u) => u.id === id || u.username === id);
    if (found) return found;
    if (fetchedUser) return fetchedUser;

    const postWithUser = posts.find((p) => p.userId === id || p.user.id === id);
    if (postWithUser) {
      return {
        id: postWithUser.user.id,
        username: postWithUser.user.username,
        displayName: postWithUser.user.displayName,
        avatarUrl: postWithUser.user.avatarUrl,
        bio: '',
        isPrivate: false,
        missYouNotificationsEnabled: true,
        streakNotificationsEnabled: true,
        isVerified: postWithUser.user.isVerified || false,
        followersCount: 0,
        followingCount: 0,
        missYouSentCount: 0,
        missYouReceivedCount: 0,
        createdAt: new Date().toISOString(),
      };
    }

    return {
      id: id || 'user_unknown',
      username: 'member',
      displayName: 'Member',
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
  }, [id, allUsers, currentUser, posts, fetchedUser]);

  const isMe = profile.id === currentUser?.id;
  const isFollowing =
    followingIds.includes(profile.id) ||
    (profile.username && followingIds.includes(profile.username)) ||
    (id && followingIds.includes(id));

  const [fetchedPosts, setFetchedPosts] = useState<Post[]>([]);
  useEffect(() => {
    if (!profile?.id) return;
    refreshPosts?.();
    (async () => {
      try {
        const { data: dbPosts, error } = await supabase
          .from('posts')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false });

        if (!error && dbPosts && dbPosts.length > 0) {
          setFetchedPosts(
            dbPosts.map((p: any) => ({
              id: p.id,
              userId: p.user_id,
              user: {
                id: profile.id,
                username: profile.username,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
              },
              mediaUrl: p.media_url,
              mediaType: p.media_type || 'image',
              caption: p.caption || '',
              filterName: p.filter_name || 'Original',
              isCloseFriendsOnly: p.is_close_friends_only || false,
              likesCount: p.likes_count || 0,
              commentsCount: p.comments_count || 0,
              sharesCount: p.shares_count || 0,
              isLikedByMe: false,
              createdAt: p.created_at,
            }))
          );
        }
      } catch {}
    })();
  }, [profile?.id]);

  const userPosts: Post[] = useMemo(() => {
    const map = new Map<string, Post>();
    posts
      .filter((p) => {
        if (!isValidSocialPost(p)) return false;
        if (p.mediaUrl.startsWith('file:') || p.mediaUrl.startsWith('content:')) {
          if (Platform.OS === 'web' || !isMe) return false;
        }
        return (
          p.userId === profile.id ||
          p.user?.id === profile.id ||
          (profile.username &&
            p.user?.username?.toLowerCase() === profile.username.toLowerCase())
        );
      })
      .forEach((p) => map.set(p.id, p));

    fetchedPosts
      .filter((p) => {
        if (!isValidSocialPost(p)) return false;
        if (p.mediaUrl.startsWith('file:') || p.mediaUrl.startsWith('content:')) {
          if (Platform.OS === 'web' || !isMe) return false;
        }
        return true;
      })
      .forEach((p) => {
        if (!map.has(p.id)) map.set(p.id, p);
      });

    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [posts, profile.id, profile.username, fetchedPosts, isMe]);

  const displayAvatarUrl = useMemo(() => {
    if (!profile.avatarUrl) return null;
    if ((profile.avatarUrl.startsWith('blob:') || profile.avatarUrl.startsWith('file:')) && !isMe) {
      return null;
    }
    if (profile.avatarUrl.includes('534528741775')) return null;
    return profile.avatarUrl;
  }, [profile.avatarUrl, isMe]);

  const displayUsername = useMemo(() => {
    if (profile.username && profile.username !== 'alex_rivera') {
      return profile.username;
    }
    if (profile.displayName && profile.displayName !== 'Alex Rivera') {
      return profile.displayName
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);
    }
    return profile.username || 'member';
  }, [profile.username, profile.displayName]);

  const sharedConv = useMemo(
    () => conversations.find((c) => c.otherUser?.id === profile.id),
    [conversations, profile.id]
  );

  const [missYouSent, setMissYouSent] = useState(false);

  const handleStartChat = () => {
    const convId = startConversation(profile);
    router.push({
      pathname: '/chat/[id]',
      params: { id: convId },
    });
  };

  const handleSendMissYou = async () => {
    setMissYouSent(true);
    await sendMissYouGesture(profile.id);
    setTimeout(() => {
      setMissYouSent(false);
    }, 2000);
  };

  const latestCoverUri =
    profile.bannerUrl ||
    userPosts.find(
      (p) => p.mediaType === 'image' && Boolean(p.mediaUrl) && !(Platform.OS === 'web' && p.mediaUrl.startsWith('file://'))
    )?.mediaUrl;
  const activeBannerPosY = typeof profile.bannerPositionY === 'number' ? profile.bannerPositionY : 0.5;
  const isPinnedPartner = currentUser?.pinnedPersonId === profile.id;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      {/* Reference Screen 4 Top Bar: ← | Name | ••• */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={21} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerUsername, { color: colors.text }]}>
            {profile.displayName}
          </Text>
          {profile.isVerified && <ShieldCheck size={15} color={colors.tint} />}
        </View>

        <TouchableOpacity
          onPress={() => {
            if (!isMe && profile.id) {
              pinPerson(isPinnedPartner ? null : profile.id);
            }
          }}
          style={styles.backBtn}
          accessibilityLabel={isPinnedPartner ? 'Unpin special person' : 'Pin special person for quick Miss You'}
        >
          <MoreHorizontal size={21} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        {/* Reference Screen 4 Open Profile Layout */}
        <View style={styles.profileHeroWrap}>
          <View style={[styles.coverBannerWrap, { borderColor: colors.border }]}>
            {latestCoverUri ? (
              <Image
                source={{ uri: latestCoverUri }}
                style={[
                  styles.coverBannerPositioned,
                  { top: -(activeBannerPosY * 72) },
                ]}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={isDark ? ['#181B20', '#232830'] : ['#F3F4F6', '#E5E7EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.coverBanner}
              />
            )}
            <LinearGradient
              colors={
                latestCoverUri
                  ? ['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.48)']
                  : ['transparent', 'transparent']
              }
              style={styles.coverOverlay}
            />
            {profile.bannerText ? (
              <View style={styles.bannerMessageWrap}>
                <Text
                  style={[
                    styles.bannerMessageText,
                    { color: latestCoverUri ? '#FFFFFF' : colors.text },
                  ]}
                  numberOfLines={2}
                >
                  {profile.bannerText}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.avatarAndActionsRow}>
            <View style={styles.avatarWrapper}>
              <ProfileAvatar
                uri={displayAvatarUrl}
                name={profile.displayName || profile.username}
                size={86}
                borderColor={colors.background}
              />
              {profile.isPrivate && (
                <View
                  style={[
                    styles.privateBadge,
                    { backgroundColor: colors.tint, borderColor: colors.background },
                  ]}
                >
                  <Lock size={10} color="#FFFFFF" />
                </View>
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              {isMe ? (
                <TealButton
                  title="Edit Profile"
                  variant="mint"
                  size="sm"
                  onPress={() => router.push('/(tabs)/profile')}
                />
              ) : (
                <>
                  <TouchableOpacity
                    onPress={() => toggleFollow(profile.id)}
                    style={[
                      styles.followBtn,
                      isFollowing
                        ? {
                            backgroundColor: colors.card,
                            borderColor: colors.border,
                            borderWidth: 1,
                          }
                        : {
                            backgroundColor: colors.tint,
                            borderColor: colors.tint,
                          },
                    ]}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck
                          size={14}
                          color={colors.text}
                        />
                        <Text
                          style={[
                            styles.actionBtnText,
                            { color: colors.text },
                          ]}
                        >
                          Following
                        </Text>
                      </>
                    ) : (
                      <>
                        <UserPlus size={14} color="#FFFFFF" />
                        <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                          Follow
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleSendMissYou}
                    style={[
                      styles.iconActionBtn,
                      missYouSent
                        ? { backgroundColor: BrandColors.heartRed, borderColor: BrandColors.heartRed }
                        : { backgroundColor: colors.mint, borderColor: colors.border },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Send Miss You signal to ${profile.displayName}`}
                  >
                    <Gift
                      size={16}
                      color={missYouSent ? '#FFFFFF' : colors.tint}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleStartChat}
                    style={[
                      styles.iconActionBtn,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                    accessibilityLabel={`Message ${profile.displayName}`}
                  >
                    <MessageCircle size={17} color={colors.tint} />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>

          {/* Identity & Bio */}
          <View style={styles.bioSection}>
            <View style={styles.nameRow}>
              <Text style={[styles.displayName, { color: colors.text }]}>
                {profile.displayName}
              </Text>
              {profile.isVerified && <ShieldCheck size={15} color={colors.tint} />}
            </View>
            <Text style={[styles.handleText, { color: colors.textSecondary }]}>
              @{displayUsername}
            </Text>
            {profile.bio ? (
              <Text style={[styles.bioText, { color: colors.text }]}>{profile.bio}</Text>
            ) : (
              <Text style={[styles.bioText, { color: colors.textMuted }]}>
                Connecting on AFFORD.
              </Text>
            )}
            {profile.locationSharingEnabled && (profile.regionCity || profile.regionState || profile.regionCountry) ? (
              <View style={styles.profileRegionRow}>
                <MapPin size={12} color={colors.textSecondary} />
                <Text style={[styles.profileRegionText, { color: colors.textSecondary }]}>
                  {[profile.regionCity, profile.regionState, profile.regionCountry].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ) : null}
          </View>

          {/* 3-Column Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {userPosts.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Posts
              </Text>
            </View>

            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {profile.followersCount ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Followers
              </Text>
            </View>

            <View style={styles.statCol}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {profile.followingCount ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Following
              </Text>
            </View>
          </View>
        </View>

        {/* Underline Tabs */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setActiveTab('moments')}
            style={[
              styles.tabItem,
              activeTab === 'moments' && [styles.activeTab, { borderBottomColor: colors.tint }],
            ]}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'moments' ? colors.tint : colors.textSecondary },
              ]}
            >
              Moments
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('effort')}
            style={[
              styles.tabItem,
              activeTab === 'effort' && [styles.activeTab, { borderBottomColor: colors.tint }],
            ]}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'effort' ? colors.tint : colors.textSecondary },
              ]}
            >
              Bond & Effort
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'moments' ? (
          userPosts.length > 0 ? (
            <View style={styles.gridContainer}>
              {userPosts.map((item) => (
                <MemoryCard
                  key={item.id}
                  post={item}
                  onPress={() => router.push('/(tabs)')}
                  style={styles.gridItem}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon={<Sparkles size={24} color={colors.tint} />}
              title="No memories posted yet"
              subtitle={`When ${profile.displayName} shares moments, they will appear here.`}
            />
          )
        ) : (
          <View style={styles.bondCardWrap}>
            <View
              style={[
                styles.bondCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.bondIcon, { backgroundColor: colors.mint }]}>
                <Heart size={24} color={colors.tint} fill={colors.tint} />
              </View>
              <Text style={[styles.bondTitle, { color: colors.text }]}>
                Connection with {profile.displayName.split(' ')[0]}
              </Text>
              <Text style={[styles.bondSub, { color: colors.textSecondary }]}>
                {sharedConv
                  ? `${sharedConv.missYouCount || 0} Miss You signals sent · ${sharedConv.streakDays || 0}d streak`
                  : 'Send a message or Miss You signal to build your shared Effort history.'}
              </Text>
              {!isMe && (
                <TealButton
                  title={sharedConv ? 'Open Friendship Bond' : 'Start Conversation'}
                  onPress={() => {
                    if (sharedConv) {
                      router.push({
                        pathname: '/friendship/[id]',
                        params: { id: profile.id },
                      });
                    } else {
                      handleStartChat();
                    }
                  }}
                  style={{ marginTop: 8 }}
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 54,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerUsername: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  container: {
    paddingBottom: 40,
  },
  profileHeroWrap: {
    paddingBottom: 8,
  },
  coverBannerWrap: {
    marginHorizontal: 16,
    height: 136,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  coverBanner: {
    height: '100%',
    width: '100%',
  },
  coverBannerPositioned: {
    position: 'absolute',
    left: 0,
    right: 0,
    width: '100%',
    height: 208,
  },
  bannerMessageWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  bannerMessageText: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  profileRegionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  profileRegionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  coverOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  avatarAndActionsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginTop: -44,
  },
  avatarWrapper: {
    position: 'relative',
  },
  privateBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 5,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioSection: {
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  displayName: {
    fontSize: 19,
    fontWeight: '900',
  },
  handleText: {
    fontSize: 13,
    fontWeight: '500',
  },
  bioText: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 10,
    marginHorizontal: 16,
  },
  statCol: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11.5,
    marginTop: 2,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2.5,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 8,
  },
  gridItem: {
    width: '48.8%',
    aspectRatio: 1.18,
  },
  bondCardWrap: {
    padding: 16,
  },
  bondCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  bondIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bondTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  bondSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
