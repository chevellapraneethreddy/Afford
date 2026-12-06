import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  Bookmark,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  MoreVertical,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { MediaItem, Post, PostEffortContributor } from '@/types';
import { CommentsSheet } from './CommentsSheet';
import { ProfileAvatar } from './ProfileAvatar';

const NativePostVideo: React.FC<{ uri: string; isVisible?: boolean }> = ({
  uri,
  isVisible = true,
}) => {
  const [isMuted, setIsMuted] = useState(true);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.volume = 1.0;
    if (isVisible) {
      p.play();
    } else {
      p.pause();
    }
  });

  useEffect(() => {
    if (!player) return;
    if (isVisible) {
      player.play();
    } else {
      player.pause();
      player.muted = true;
    }
  }, [player, isVisible]);

  useEffect(() => {
    return () => {
      try {
        player?.pause();
        if (player) {
          player.muted = true;
        }
      } catch {}
    };
  }, [player]);

  const toggleMute = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    setIsMuted((prev) => {
      const next = !prev;
      if (player) {
        player.muted = next;
      }
      return next;
    });
  };

  return (
    <View style={styles.mediaImage}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      <TouchableOpacity
        onPress={toggleMute}
        style={styles.soundButton}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={isMuted ? 'Unmute video' : 'Mute video'}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        {isMuted ? (
          <VolumeX size={18} color="#FFFFFF" />
        ) : (
          <Volume2 size={18} color="#FFFFFF" />
        )}
      </TouchableOpacity>
    </View>
  );
};

const PostVideoPlayer: React.FC<{ uri: string; isVisible?: boolean }> = ({
  uri,
  isVisible = true,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !videoRef.current) return;
    if (isVisible) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [isVisible]);

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: '100%', height: '100%', position: 'relative' }}>
        {/* @ts-ignore */}
        <video
          ref={videoRef}
          src={uri}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          controls
          playsInline
          loop
          autoPlay={isVisible}
        />
      </View>
    );
  }

  return <NativePostVideo uri={uri} isVisible={isVisible} />;
};

function formatPostTime(iso: string): string {
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

interface PostCardProps {
  post: Post;
  isVisible?: boolean;
}

const PostCardComponent: React.FC<PostCardProps> = ({ post, isVisible = true }) => {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const {
    sendEffortPoints,
    getPostEffortContributors,
    myPostEffortMap,
    dailyPostEffortTotal,
    followingIds,
    toggleFollow,
    user: currentUser,
  } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [showEffortModal, setShowEffortModal] = useState(false);
  const [contributors, setContributors] = useState<PostEffortContributor[]>([]);
  const [loadingContributors, setLoadingContributors] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [tapBurstText, setTapBurstText] = useState<string | null>(null);
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setImageError(false);
  }, [post.mediaUrl]);

  const slides: MediaItem[] =
    post.mediaItems && post.mediaItems.length > 0
      ? post.mediaItems
      : post.mediaUrl
      ? [{ url: post.mediaUrl, mediaType: post.mediaType, order: 0 }]
      : [];

  const slideWidth = Math.min(screenWidth - 60, 540);
  const myEffort = myPostEffortMap[post.id] ?? post.myEffortCount ?? 0;
  const totalEffort = Math.max(post.effortCount ?? post.likesCount ?? 0, myEffort);
  const isOwnPost = currentUser?.id === post.userId || currentUser?.id === post.user?.id;
  const isFollowingAuthor = followingIds.includes(post.userId) || followingIds.includes(post.user?.id);

  const heartScale = useSharedValue(0);
  const likeBtnScale = useSharedValue(1);
  const lastTapRef = React.useRef<number>(0);

  const triggerTapFeedback = (nextEffort: number) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    try {
      likeBtnScale.value = withSequence(withSpring(1.32), withSpring(1.0));
    } catch {}
    if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    setTapBurstText(nextEffort >= 100 ? '100/100 Max' : `${nextEffort}/100`);
    burstTimerRef.current = setTimeout(() => setTapBurstText(null), 1100);
  };

  const handleEffortTap = async () => {
    if (myEffort >= 100) {
      triggerTapFeedback(100);
      return;
    }
    const res = await sendEffortPoints(post.id, 1);
    triggerTapFeedback(res.myEffort);
  };

  const handleDoubleTap = async () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      const res = await sendEffortPoints(post.id, 1);
      triggerTapFeedback(res.myEffort);

      heartScale.value = withSequence(
        withSpring(1.22),
        withTiming(1, { duration: 150 }),
        withTiming(0, { duration: 220 })
      );
    }
    lastTapRef.current = now;
  };

  const handleOpenEffortDetails = async () => {
    setShowEffortModal(true);
    setLoadingContributors(true);
    try {
      const list = await getPostEffortContributors(post.id);
      setContributors(list);
    } finally {
      setLoadingContributors(false);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this memory from ${post.user.displayName} on AFFORD: ${post.caption}`,
      });
    } catch {}
  };

  const handleSaveToggle = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    setIsSaved((prev) => !prev);
  };

  const animatedHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
    opacity: heartScale.value > 0 ? 1 : 0,
  }));

  const animatedLikeBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeBtnScale.value }],
  }));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
        isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
      ]}
    >
      {/* Header Row */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.userInfo}
          activeOpacity={0.8}
          onPress={() => {
            if (post.user?.id) {
              router.push({ pathname: '/user/[id]', params: { id: post.user.id } } as any);
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={`View profile of ${post.user.displayName}`}
        >
          <ProfileAvatar
            uri={post.user.avatarUrl}
            name={post.user.displayName || post.user.username}
            size={42}
          />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.displayName, { color: colors.text }]} numberOfLines={1}>
                {post.user.displayName}
              </Text>
              {post.user.isVerified && (
                <ShieldCheck size={14} color={colors.tint} />
              )}
              {post.isCloseFriendsOnly && (
                <View style={[styles.closeFriendBadge, { backgroundColor: colors.mint }]}>
                  <Text
                    style={[
                      styles.closeFriendText,
                      { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
                    ]}
                  >
                    Close Circle
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.username, { color: colors.textSecondary }]}>
              @{post.user.username} · {formatPostTime(post.createdAt)}
              {post.regionCity ? ` · ${post.regionCity}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          {!isOwnPost && post.user?.id ? (
            <TouchableOpacity
              onPress={() => toggleFollow(post.user.id)}
              style={[
                styles.followPill,
                isFollowingAuthor
                  ? { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 }
                  : { backgroundColor: colors.primaryBtnBg },
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.followPillText,
                  {
                    color: isFollowingAuthor ? colors.textSecondary : colors.primaryBtnText,
                  },
                ]}
              >
                {isFollowingAuthor ? 'Following' : 'Follow'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={() => setShowComments(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MoreVertical size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Clean Caption Above Media (Reference Layout) */}
      {post.caption ? (
        <View style={styles.captionContainer}>
          <Text
            style={[styles.captionText, { color: colors.text }]}
            numberOfLines={isExpanded ? undefined : 3}
          >
            {post.caption}
          </Text>
          {post.caption.length > 100 && !isExpanded && (
            <TouchableOpacity onPress={() => setIsExpanded(true)}>
              <Text style={[styles.moreText, { color: colors.tint }]}>Read more</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      {/* Swipeable Multi-Media Carousel (Photos & Videos) */}
      <View style={[styles.mediaContainer, { backgroundColor: colors.inputBackground }]}>
        {!imageError &&
        slides.length > 0 &&
        !slides[0].url.includes('RmlsZSBub3QgZm91bmQ=') &&
        !slides[0].url.includes('File not found') &&
        !(Platform.OS === 'web' && slides[0].url.startsWith('file://')) ? (
          slides.length === 1 ? (
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={handleDoubleTap}
              style={{ width: '100%', height: '100%' }}
            >
              {slides[0].mediaType === 'video' ? (
                <PostVideoPlayer uri={slides[0].url} isVisible={isVisible} />
              ) : (
                <Image
                  source={{ uri: slides[0].url }}
                  style={styles.mediaImage}
                  resizeMode="cover"
                  onError={() => setImageError(true)}
                />
              )}
            </TouchableOpacity>
          ) : (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
                setActiveSlideIndex(Math.max(0, Math.min(slides.length - 1, idx)));
              }}
              style={{ width: '100%', height: '100%' }}
            >
              {slides.map((slide, idx) => (
                <TouchableOpacity
                  key={`${post.id}_slide_${idx}`}
                  activeOpacity={0.95}
                  onPress={handleDoubleTap}
                  style={{ width: slideWidth, height: '100%' }}
                >
                  {slide.mediaType === 'video' ? (
                    <PostVideoPlayer
                      uri={slide.url}
                      isVisible={isVisible && activeSlideIndex === idx}
                    />
                  ) : (
                    <Image
                      source={{ uri: slide.url }}
                      style={styles.mediaImage}
                      resizeMode="cover"
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )
        ) : (
          <View style={styles.mediaFallback}>
            <LinearGradient
              colors={isDark ? ['#181B20', '#0C0F12'] : ['#111827', '#374151']}
              style={styles.fallbackGradient}
            >
              <Sparkles size={32} color="#FFFFFF" />
              <Text style={styles.fallbackTitle}>
                {post.user?.displayName || 'Memory'}
              </Text>
              {post.caption ? (
                <Text style={styles.fallbackCaption} numberOfLines={2}>
                  {post.caption}
                </Text>
              ) : null}
            </LinearGradient>
          </View>
        )}

        {/* Carousel Counter Pill */}
        {slides.length > 1 && (
          <View style={styles.carouselCounterPill}>
            <Text style={styles.carouselCounterText}>
              {activeSlideIndex + 1}/{slides.length}
            </Text>
          </View>
        )}

        {/* Filter Badge overlay */}
        {post.filterName && post.filterName !== 'Original' && (
          <View style={styles.filterBadge}>
            <Text style={styles.filterText}>{post.filterName}</Text>
          </View>
        )}

        {/* Double-tap animated effort pop */}
        <Animated.View style={[styles.doubleTapHeart, animatedHeartStyle]}>
          <View style={[styles.doubleTapCircle, { backgroundColor: BrandColors.accentFlame }]}>
            <Flame size={42} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        </Animated.View>
      </View>

      {/* Carousel Dots */}
      {slides.length > 1 && (
        <View style={styles.carouselDotsRow}>
          {slides.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.carouselDot,
                {
                  backgroundColor: idx === activeSlideIndex ? colors.text : colors.border,
                  width: idx === activeSlideIndex ? 16 : 5,
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Bottom Interactive Effort & Counts Row */}
      <View style={styles.actionsRow}>
        <View style={styles.leftActions}>
          {/* Multi-tap Effort Heart (up to 100 taps per user per memory) */}
          <View style={styles.effortControlGroup}>
            <TouchableOpacity
              onPress={handleEffortTap}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 6 }}
              style={styles.actionBtn}
              accessibilityRole="button"
              accessibilityLabel={`Send Effort (${myEffort} of 100 sent)`}
            >
              <Animated.View style={animatedLikeBtnStyle}>
                <Heart
                  size={21}
                  color={myEffort > 0 ? BrandColors.accentFlame : colors.textSecondary}
                  fill={myEffort > 0 ? BrandColors.accentFlame : 'none'}
                  strokeWidth={2}
                />
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenEffortDetails}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              style={styles.effortCountBtn}
            >
              <Text
                style={[
                  styles.actionCountText,
                  { color: myEffort > 0 ? BrandColors.accentFlame : colors.text },
                ]}
              >
                {totalEffort.toLocaleString()}
              </Text>
              {myEffort > 0 && (
                <View
                  style={[
                    styles.myEffortPill,
                    { backgroundColor: isDark ? '#2B2014' : '#FFF7ED', borderColor: '#FED7AA' },
                  ]}
                >
                  <Text style={styles.myEffortPillText}>
                    {tapBurstText || `${myEffort}/100`}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => setShowComments(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Comments"
          >
            <MessageCircle size={20} color={colors.textSecondary} strokeWidth={2} />
            <Text style={[styles.actionCountText, { color: colors.text }]}>
              {post.commentsCount}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShare}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Share"
          >
            <Send size={19} color={colors.textSecondary} strokeWidth={2} />
            {post.sharesCount > 0 ? (
              <Text style={[styles.actionCountText, { color: colors.text }]}>
                {post.sharesCount}
              </Text>
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Bookmark / Save */}
        <TouchableOpacity
          onPress={handleSaveToggle}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.bookmarkBtn}
          accessibilityRole="button"
          accessibilityLabel="Save memory"
        >
          <Bookmark
            size={21}
            color={isSaved ? colors.text : colors.textSecondary}
            fill={isSaved ? colors.text : 'none'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      {/* Comments Bottom Sheet */}
      <CommentsSheet
        visible={showComments}
        postId={post.id}
        onClose={() => setShowComments(false)}
      />

      {/* Effort Contribution Sheet (Total, My Effort / 100, Daily & Contributors) */}
      <Modal
        visible={showEffortModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEffortModal(false)}
      >
        <View style={styles.effortModalOverlay}>
          <View
            style={[
              styles.effortSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.effortSheetHeader}>
              <Text style={[styles.effortSheetTitle, { color: colors.text }]}>
                Memory Effort
              </Text>
              <TouchableOpacity
                onPress={() => setShowEffortModal(false)}
                style={[styles.effortCloseBtn, { backgroundColor: colors.inputBackground }]}
              >
                <X size={17} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Summary Row */}
            <View style={styles.effortSummaryGrid}>
              <View style={[styles.effortStatBox, { backgroundColor: colors.inputBackground }]}>
                <Text style={[styles.effortStatVal, { color: colors.text }]}>
                  {totalEffort}
                </Text>
                <Text style={[styles.effortStatLbl, { color: colors.textSecondary }]}>
                  Total Effort
                </Text>
              </View>
              <View style={[styles.effortStatBox, { backgroundColor: colors.inputBackground }]}>
                <Text style={[styles.effortStatVal, { color: BrandColors.accentFlame }]}>
                  {myEffort}/100
                </Text>
                <Text style={[styles.effortStatLbl, { color: colors.textSecondary }]}>
                  Your Effort
                </Text>
              </View>
              <View style={[styles.effortStatBox, { backgroundColor: colors.inputBackground }]}>
                <Text style={[styles.effortStatVal, { color: colors.text }]}>
                  {dailyPostEffortTotal}
                </Text>
                <Text style={[styles.effortStatLbl, { color: colors.textSecondary }]}>
                  Sent Today
                </Text>
              </View>
            </View>

            {/* 0-100 Progress Bar & Quick Boost */}
            <View style={styles.effortMeterWrap}>
              <View style={[styles.effortMeterTrack, { backgroundColor: colors.inputBackground }]}>
                <View
                  style={[
                    styles.effortMeterFill,
                    {
                      width: `${Math.min(100, myEffort)}%`,
                      backgroundColor: BrandColors.accentFlame,
                    },
                  ]}
                />
              </View>

              <TouchableOpacity
                onPress={handleEffortTap}
                disabled={myEffort >= 100}
                style={[
                  styles.tapHeartCta,
                  {
                    backgroundColor: myEffort >= 100 ? colors.inputBackground : colors.primaryBtnBg,
                  },
                ]}
              >
                <Heart
                  size={16}
                  color={myEffort >= 100 ? colors.textSecondary : colors.primaryBtnText}
                  fill={myEffort >= 100 ? colors.textSecondary : BrandColors.accentFlame}
                />
                <Text
                  style={[
                    styles.tapHeartCtaText,
                    { color: myEffort >= 100 ? colors.textSecondary : colors.primaryBtnText },
                  ]}
                >
                  {myEffort >= 100
                    ? 'Maximum 100 Effort Sent'
                    : `Tap to Send Effort (${100 - myEffort} left)`}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Contributors List (Privacy-Respecting) */}
            <Text style={[styles.contributorsHeading, { color: colors.textSecondary }]}>
              Contributors
            </Text>
            <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
              {loadingContributors ? (
                <ActivityIndicator size="small" color={colors.text} style={{ padding: 20 }} />
              ) : contributors.length === 0 ? (
                <Text style={[styles.noContribText, { color: colors.textSecondary }]}>
                  {totalEffort > 0
                    ? 'Tap the heart to record effort in the live ledger.'
                    : 'Be the first to send effort to this memory.'}
                </Text>
              ) : (
                contributors.map((c) => (
                  <View
                    key={c.userId}
                    style={[styles.contributorRow, { borderBottomColor: colors.border }]}
                  >
                    <ProfileAvatar uri={c.avatarUrl} name={c.displayName} size={34} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.contribName, { color: colors.text }]}>
                        {c.displayName}
                      </Text>
                      <Text style={[styles.contribHandle, { color: colors.textSecondary }]}>
                        @{c.username}
                      </Text>
                    </View>
                    <Text style={[styles.contribPts, { color: BrandColors.accentFlame }]}>
                      +{c.points}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const PostCard = React.memo(PostCardComponent, (prev, next) => {
  return (
    prev.post.id === next.post.id &&
    prev.post.likesCount === next.post.likesCount &&
    prev.post.effortCount === next.post.effortCount &&
    prev.post.myEffortCount === next.post.myEffortCount &&
    prev.post.isLikedByMe === next.post.isLikedByMe &&
    prev.post.commentsCount === next.post.commentsCount &&
    prev.post.mediaUrl === next.post.mediaUrl &&
    (prev.post.mediaItems?.length || 0) === (next.post.mediaItems?.length || 0) &&
    prev.isVisible === next.isVisible
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 8,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  displayName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  closeFriendBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  closeFriendText: {
    fontSize: 10,
    fontWeight: '800',
  },
  username: {
    fontSize: 11.5,
    marginTop: 1,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  followPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  followPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  captionContainer: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  captionText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 12.5,
    marginTop: 3,
    fontWeight: '700',
  },
  mediaContainer: {
    marginHorizontal: 14,
    aspectRatio: 1.12,
    borderRadius: 16,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  soundButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(16, 26, 27, 0.72)',
    borderRadius: 18,
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  mediaFallback: {
    width: '100%',
    height: '100%',
  },
  fallbackGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  fallbackTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  fallbackCaption: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    textAlign: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  filterText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  doubleTapHeart: {
    position: 'absolute',
    zIndex: 10,
  },
  doubleTapCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  actionCountText: {
    fontSize: 13,
    fontWeight: '700',
  },
  bookmarkBtn: {
    padding: 2,
  },
  carouselCounterPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  carouselCounterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 8,
  },
  carouselDot: {
    height: 5,
    borderRadius: 3,
  },
  effortControlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  effortCountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  myEffortPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  myEffortPillText: {
    color: '#EA580C',
    fontSize: 10.5,
    fontWeight: '800',
  },
  effortModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  effortSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 20,
    paddingBottom: 30,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  effortSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  effortSheetTitle: { fontSize: 17, fontWeight: '800' },
  effortCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  effortSummaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  effortStatBox: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    gap: 2,
  },
  effortStatVal: { fontSize: 18, fontWeight: '900' },
  effortStatLbl: { fontSize: 11, fontWeight: '600' },
  effortMeterWrap: { gap: 10 },
  effortMeterTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  effortMeterFill: { height: '100%', borderRadius: 4 },
  tapHeartCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 999,
  },
  tapHeartCtaText: { fontSize: 13.5, fontWeight: '800' },
  contributorsHeading: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  noContribText: { fontSize: 13, paddingVertical: 12 },
  contributorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contribName: { fontSize: 13.5, fontWeight: '700' },
  contribHandle: { fontSize: 11.5 },
  contribPts: { fontSize: 14, fontWeight: '900' },
});
