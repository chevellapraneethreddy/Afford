import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { router } from 'expo-router';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Flame,
  Heart,
  MessageCircle,
  Palette,
  Sparkles,
  TrendingUp,
} from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { EffortBgTheme } from '@/types';
import { EmptyState } from './EmptyState';
import { ProfileAvatar } from './ProfileAvatar';
import { TealButton } from './TealButton';

export type EffortSubTab = 'effort' | 'stats' | 'comparison';

interface EffortCardProps {
  compact?: boolean;
  initialTab?: EffortSubTab;
  showSubTabs?: boolean;
}

const DAILY_GOAL = 25;

const BG_THEMES: {
  key: EffortBgTheme;
  label: string;
  light: readonly [string, string];
  dark: readonly [string, string];
}[] = [
  { key: 'minimal', label: 'White', light: ['#FFFFFF', '#F9FAFB'], dark: ['#15191E', '#1C2128'] },
  { key: 'warm', label: 'Ember', light: ['#FFFFFF', '#FFF7ED'], dark: ['#15191E', '#261D15'] },
  { key: 'rose', label: 'Blush', light: ['#FFFFFF', '#FFF1F2'], dark: ['#15191E', '#26171C'] },
  { key: 'sage', label: 'Calm', light: ['#FFFFFF', '#F0FDF4'], dark: ['#15191E', '#14241D'] },
  { key: 'charcoal', label: 'Mono', light: ['#FAFAFA', '#F3F4F6'], dark: ['#0C0F12', '#1C2128'] },
];

function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const EffortCard: React.FC<EffortCardProps> = ({
  compact = false,
  initialTab = 'effort',
  showSubTabs = true,
}) => {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const {
    user,
    posts,
    stories,
    conversations,
    messages,
    missYouHistory,
    todayMissYouSentCount,
    todayMissYouReceivedCount,
    dailyPostEffortTotal,
    dailyPrompt,
    sendMissYouGesture,
    setEffortBgTheme,
  } = useAuth();

  const [subTab, setSubTab] = useState<EffortSubTab>(initialTab);
  const [sendingSpark, setSendingSpark] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);

  const todayKey = toLocalDateKey(new Date());

  const activityData = useMemo(() => {
    const myId = user?.id;
    const allMsgList = Object.values(messages || {}).flat();

    let todayMessages = 0;
    const totalMessages = allMsgList.length;
    const dayCounts = new Map<string, number>();

    const addEventDate = (iso?: string, weight: number = 1) => {
      if (!iso) return;
      const key = toLocalDateKey(iso);
      if (!key) return;
      dayCounts.set(key, (dayCounts.get(key) || 0) + weight);
    };

    allMsgList.forEach((m) => {
      addEventDate(m.createdAt, 1);
      if (m.senderId === myId && toLocalDateKey(m.createdAt) === todayKey) {
        todayMessages += 1;
      }
    });

    const myPosts = (posts || []).filter((p) => p.userId === myId);
    const myStories = (stories || []).filter((s) => s.userId === myId);
    let todayShares = 0;
    myPosts.forEach((p) => {
      addEventDate(p.createdAt, 2);
      if (toLocalDateKey(p.createdAt) === todayKey) todayShares += 1;
    });
    myStories.forEach((s) => {
      addEventDate(s.createdAt, 1);
      if (toLocalDateKey(s.createdAt) === todayKey) todayShares += 1;
    });

    (missYouHistory || []).forEach((ev) => {
      addEventDate(ev.createdAt, 2);
    });

    if (dailyPostEffortTotal > 0) {
      dayCounts.set(todayKey, (dayCounts.get(todayKey) || 0) + dailyPostEffortTotal);
    }

    const promptDoneToday = dailyPrompt?.myResponse ? 1 : 0;
    const todayMissYous = (todayMissYouSentCount || 0) + (todayMissYouReceivedCount || 0);
    const todayTotal =
      todayMessages + todayShares * 2 + todayMissYous * 2 + dailyPostEffortTotal + promptDoneToday;
    const effortPercent = Math.min(100, Math.round((todayTotal / DAILY_GOAL) * 100));

    const weeklySeries: { label: string; key: string; count: number; isToday: boolean }[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = toLocalDateKey(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
      weeklySeries.push({
        label,
        key,
        count: dayCounts.get(key) || 0,
        isToday: offset === 0,
      });
    }
    const weeklyTotal = weeklySeries.reduce((sum, item) => sum + item.count, 0);

    const monthlyWeeks: { label: string; count: number }[] = [
      { label: '3w ago', count: 0 },
      { label: '2w ago', count: 0 },
      { label: 'Last wk', count: 0 },
      { label: 'This wk', count: 0 },
    ];
    for (let offset = 0; offset < 28; offset++) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = toLocalDateKey(d);
      const bucketIdx = 3 - Math.floor(offset / 7);
      monthlyWeeks[bucketIdx].count += dayCounts.get(key) || 0;
    }
    const monthlyTotal = monthlyWeeks.reduce((sum, w) => sum + w.count, 0);

    const maxStreak = (conversations || []).reduce(
      (max, c) => Math.max(max, c.streakDays || 0),
      0
    );

    return {
      todayMessages,
      todayShares,
      todayMissYous,
      dailyPostEffortTotal,
      promptDoneToday,
      todayTotal,
      effortPercent,
      weeklySeries,
      weeklyTotal,
      monthlyWeeks,
      monthlyTotal,
      totalMessages,
      totalPosts: myPosts.length,
      totalMissYous: (user?.missYouSentCount || 0) + (user?.missYouReceivedCount || 0),
      maxStreak,
    };
  }, [
    user?.id,
    user?.missYouSentCount,
    user?.missYouReceivedCount,
    messages,
    posts,
    stories,
    missYouHistory,
    dailyPrompt?.myResponse,
    todayMissYouSentCount,
    todayMissYouReceivedCount,
    dailyPostEffortTotal,
    conversations,
    todayKey,
  ]);

  const partnerComparisons = useMemo(() => {
    const myId = user?.id;
    const pinnedId = user?.pinnedPersonId;

    return (conversations || [])
      .filter((c) => Boolean(c.otherUser))
      .map((conv) => {
        const friend = conv.otherUser!;
        const convMsgs = messages[conv.id] || [];
        const sentMsgs = convMsgs.filter((m) => m.senderId === myId).length;
        const receivedMsgs = convMsgs.filter((m) => m.senderId !== myId).length;
        const sentMissYous = Math.max(
          conv.missYouCount || 0,
          missYouHistory.filter((ev) => ev.senderId === myId && ev.recipientId === friend.id).length
        );
        const receivedMissYous = missYouHistory.filter(
          (ev) => ev.senderId === friend.id && ev.recipientId === myId
        ).length;

        const yourEfforts = sentMsgs + sentMissYous;
        const theirEfforts = receivedMsgs + receivedMissYous;
        const high = Math.max(yourEfforts, theirEfforts);
        const low = Math.min(yourEfforts, theirEfforts);
        const balancePct = high === 0 ? 0 : Math.round((low / high) * 100);

        return {
          conversationId: conv.id,
          friend,
          yourEfforts,
          theirEfforts,
          balancePct,
          streakDays: conv.streakDays || 0,
          isMutual: Boolean(conv.isMutualMissYou),
          isPinned: friend.id === pinnedId,
        };
      })
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return b.yourEfforts + b.theirEfforts - (a.yourEfforts + a.theirEfforts);
      });
  }, [conversations, messages, missYouHistory, user?.id, user?.pinnedPersonId]);

  const recentHistory = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle: string;
      time: string;
      ts: number;
      direction: 'sent' | 'received' | 'share';
    }[] = [];

    (missYouHistory || []).slice(0, 12).forEach((ev) => {
      const isSent = ev.senderId === user?.id;
      const otherName = isSent
        ? ev.recipient?.displayName || 'Friend'
        : ev.sender?.displayName || 'Friend';
      items.push({
        id: `my_${ev.id}`,
        title: isSent ? `Sent Miss You to ${otherName}` : `${otherName} sent Miss You`,
        subtitle: 'Signal gesture',
        time: new Date(ev.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        ts: new Date(ev.createdAt).getTime(),
        direction: isSent ? 'sent' : 'received',
      });
    });

    (posts || [])
      .filter((p) => p.userId === user?.id)
      .slice(0, 5)
      .forEach((p) => {
        items.push({
          id: `post_${p.id}`,
          title: 'Shared a Memory',
          subtitle: p.caption ? p.caption.slice(0, 42) : 'Photo / Video moment',
          time: new Date(p.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          ts: new Date(p.createdAt).getTime(),
          direction: 'share',
        });
      });

    return items.sort((a, b) => b.ts - a.ts).slice(0, 8);
  }, [missYouHistory, posts, user?.id]);

  const primaryPartner = partnerComparisons[0];
  const pairTotal = primaryPartner
    ? primaryPartner.yourEfforts + primaryPartner.theirEfforts
    : 0;
  const pairBalance = primaryPartner ? primaryPartner.balancePct : 0;

  // Dynamic Connection State: Quiet / Warming / Burning / Strong Connection
  const connectionState = useMemo(() => {
    if (
      (pairTotal >= 30 && pairBalance >= 60) ||
      activityData.effortPercent >= 85
    ) {
      return {
        label: 'Strong Connection',
        desc: 'Consistent mutual care from both sides',
        accent: BrandColors.accentFlame,
        autoGrad: BrandColors.effortStrongBg,
      };
    }
    if (
      (pairTotal >= 14 && pairBalance >= 45) ||
      activityData.effortPercent >= 55
    ) {
      return {
        label: 'Burning',
        desc: 'Steady warmth between you & your circle',
        accent: BrandColors.accentAmber,
        autoGrad: BrandColors.effortBurningBg,
      };
    }
    if (pairTotal >= 3 || activityData.todayTotal > 0) {
      return {
        label: 'Warming',
        desc:
          primaryPartner && primaryPartner.yourEfforts > primaryPartner.theirEfforts + 4
            ? 'Warm spark started — mutual replies keep it balanced'
            : 'Building gentle momentum today',
        accent: '#F59E0B',
        autoGrad: BrandColors.effortWarmingBg,
      };
    }
    return {
      label: 'Quiet',
      desc: 'Calm space — tap Miss You or share a moment anytime',
      accent: colors.textSecondary,
      autoGrad: BrandColors.effortQuietBg,
    };
  }, [pairTotal, pairBalance, activityData.effortPercent, activityData.todayTotal, primaryPartner, colors.textSecondary]);

  const chosenThemeObj = BG_THEMES.find((t) => t.key === (user?.effortBgTheme || 'minimal'));
  const cardGradientColors: readonly [string, string] =
    user?.effortBgTheme && user.effortBgTheme !== 'minimal' && chosenThemeObj
      ? isDark
        ? chosenThemeObj.dark
        : chosenThemeObj.light
      : isDark
      ? [colors.card, '#1B1F26']
      : connectionState.autoGrad;

  if (compact) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/effort' as any)}
        style={[
          styles.compactCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
          isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Connection state ${connectionState.label}, Daily Effort ${activityData.effortPercent} percent.`}
      >
        <View style={[styles.compactBadge, { backgroundColor: colors.inputBackground }]}>
          <Flame size={16} color={connectionState.accent} />
        </View>
        <View style={styles.compactTextCol}>
          <Text style={[styles.compactTitle, { color: colors.text }]}>
            {connectionState.label} · {activityData.effortPercent}%
          </Text>
          <Text style={[styles.compactSub, { color: colors.textSecondary }]} numberOfLines={1}>
            {activityData.todayTotal === 0
              ? 'Quiet day · Tap to open Effort Meter'
              : `${activityData.todayTotal} real effort action${activityData.todayTotal === 1 ? '' : 's'} today`}
          </Text>
        </View>
        <View style={[styles.compactPill, { backgroundColor: colors.inputBackground }]}>
          <TrendingUp size={13} color={colors.text} />
          <Text style={[styles.compactPillText, { color: colors.text }]}>Meter</Text>
        </View>
      </TouchableOpacity>
    );
  }

  const ringSize = 168;
  const strokeWidth = 14;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (activityData.effortPercent / 100) * circumference;

  const chartWidth = Math.min(screenWidth - 72, 460);
  const chartHeight = 100;
  const padX = 16;
  const padY = 16;
  const maxWeeklyVal = Math.max(1, ...activityData.weeklySeries.map((d) => d.count));
  const points = activityData.weeklySeries.map((item, idx) => {
    const x =
      padX +
      (idx / Math.max(1, activityData.weeklySeries.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight -
      padY -
      (item.count / maxWeeklyVal) * (chartHeight - padY * 2);
    return { x, y, ...item };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - padY} L ${points[0].x.toFixed(1)} ${chartHeight - padY} Z`
      : '';

  const handleKeepSparkAlive = async () => {
    if (!primaryPartner) {
      router.push('/(tabs)/discover');
      return;
    }
    setSendingSpark(true);
    try {
      await sendMissYouGesture(primaryPartner.friend.id, primaryPartner.conversationId);
    } finally {
      setSendingSpark(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {showSubTabs && (
        <View style={styles.subTabsRow}>
          {(['effort', 'stats', 'comparison'] as EffortSubTab[]).map((tab) => {
            const active = subTab === tab;
            const label =
              tab === 'effort' ? 'Effort' : tab === 'stats' ? 'Stats' : 'Comparison';
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setSubTab(tab)}
                style={[
                  styles.subTabBtn,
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
                    styles.subTabText,
                    { color: active ? colors.primaryBtnText : colors.text },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {subTab === 'effort' && (
        <View style={styles.tabStack}>
          {/* Dynamic Effort Meter Card with Subtle Customizable Atmosphere */}
          <LinearGradient
            colors={cardGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.4, y: 1 }}
            style={[
              styles.card,
              styles.ringCard,
              { borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            {/* Subtle Customize Atmosphere Trigger */}
            <TouchableOpacity
              onPress={() => setShowBgPicker((p) => !p)}
              style={[
                styles.bgThemePill,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Palette size={12} color={colors.textSecondary} />
              <Text style={[styles.bgThemePillText, { color: colors.textSecondary }]}>
                Backdrop
              </Text>
            </TouchableOpacity>

            {showBgPicker && (
              <View style={styles.bgPaletteRow}>
                {BG_THEMES.map((t) => {
                  const selected = (user?.effortBgTheme || 'minimal') === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => {
                        setEffortBgTheme(t.key);
                        setShowBgPicker(false);
                      }}
                      style={[
                        styles.bgChoiceChip,
                        {
                          backgroundColor: selected ? colors.primaryBtnBg : colors.card,
                          borderColor: selected ? colors.primaryBtnBg : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.bgChoiceText,
                          { color: selected ? colors.primaryBtnText : colors.text },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.ringWrap}>
              <Svg width={ringSize} height={ringSize}>
                <Defs>
                  <SvgLinearGradient id="effortGrad" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0%" stopColor={BrandColors.accentAmber} />
                    <Stop offset="100%" stopColor={BrandColors.accentFlame} />
                  </SvgLinearGradient>
                </Defs>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={colors.inputBackground}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke="url(#effortGrad)"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  rotation="-90"
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                />
              </Svg>
              <View style={styles.ringCenter}>
                <Flame
                  size={20}
                  color={connectionState.accent}
                  fill={activityData.effortPercent > 0 ? connectionState.accent : 'none'}
                />
                <Text style={[styles.ringPercent, { color: colors.text }]}>
                  {activityData.effortPercent}%
                </Text>
              </View>
            </View>

            <Text style={[styles.heroTitle, { color: colors.text }]}>
              {connectionState.label}
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              {connectionState.desc}
            </Text>
          </LinearGradient>

          {/* Subtle Connection State Indicator Banner */}
          <View
            style={[
              styles.sparkBanner,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View
              style={[
                styles.sparkIconBox,
                { backgroundColor: isDark ? '#261D15' : '#FFF7ED' },
              ]}
            >
              <Flame size={19} color={BrandColors.accentFlame} />
            </View>
            <View style={styles.sparkTextCol}>
              <Text style={[styles.sparkTitle, { color: colors.text }]}>
                Today&apos;s Effort Score
              </Text>
              <Text style={[styles.sparkDesc, { color: colors.textSecondary }]}>
                {activityData.todayTotal} of {DAILY_GOAL} points from messages, memories &amp; likes
              </Text>
            </View>
            <View style={[styles.sparkStatusPill, { backgroundColor: colors.inputBackground }]}>
              <Text style={[styles.sparkStatusText, { color: colors.text }]}>
                {connectionState.label}
              </Text>
            </View>
          </View>

          {/* Mutual Effort Balance Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {primaryPartner
                  ? `Between You & ${primaryPartner.friend.displayName.split(' ')[0]}`
                  : 'Mutual Connection Effort'}
              </Text>
              {primaryPartner && (
                <View style={[styles.deltaBadge, { backgroundColor: colors.inputBackground }]}>
                  <Text style={[styles.deltaText, { color: colors.text }]}>
                    {primaryPartner.balancePct}% Balance
                  </Text>
                </View>
              )}
            </View>

            {primaryPartner ? (
              <>
                <View style={styles.betweenRow}>
                  <View style={styles.betweenCol}>
                    <ProfileAvatar
                      uri={user?.avatarUrl}
                      name={user?.displayName || 'You'}
                      size={50}
                      showRing
                    />
                    <Text style={[styles.betweenNum, { color: colors.text }]}>
                      {primaryPartner.yourEfforts}
                    </Text>
                    <Text style={[styles.betweenLabel, { color: colors.textSecondary }]}>
                      Your Effort
                    </Text>
                  </View>

                  <View style={styles.betweenMiddle}>
                    <View
                      style={[
                        styles.betweenHeartWrap,
                        { backgroundColor: colors.inputBackground },
                      ]}
                    >
                      <Heart
                        size={20}
                        color={BrandColors.accentFlame}
                        fill={BrandColors.accentFlame}
                      />
                    </View>
                    {primaryPartner.streakDays > 0 && (
                      <Text style={[styles.streakMiniText, { color: colors.textSecondary }]}>
                        {primaryPartner.streakDays}d streak
                      </Text>
                    )}
                  </View>

                  <View style={styles.betweenCol}>
                    <ProfileAvatar
                      uri={primaryPartner.friend.avatarUrl}
                      name={primaryPartner.friend.displayName}
                      size={50}
                      showRing
                    />
                    <Text style={[styles.betweenNum, { color: colors.text }]}>
                      {primaryPartner.theirEfforts}
                    </Text>
                    <Text style={[styles.betweenLabel, { color: colors.textSecondary }]}>
                      Their Effort
                    </Text>
                  </View>
                </View>

                {/* Visual Balance Bar */}
                <View style={styles.compBarWrap}>
                  <View style={[styles.compBarTrack, { backgroundColor: colors.inputBackground }]}>
                    <View
                      style={[
                        styles.compBarFill,
                        {
                          width: `${
                            pairTotal === 0
                              ? 50
                              : Math.round((primaryPartner.yourEfforts / pairTotal) * 100)
                          }%`,
                          backgroundColor: colors.primaryBtnBg,
                        },
                      ]}
                    />
                  </View>
                </View>

                <TealButton
                  title="Send Miss You Signal"
                  onPress={handleKeepSparkAlive}
                  loading={sendingSpark}
                  fullWidth
                  size="lg"
                  style={{ marginTop: 16 }}
                />
              </>
            ) : (
              <EmptyState
                icon={<Sparkles size={24} color={colors.textSecondary} />}
                title="No connected chats yet"
                subtitle="Pin a special friend or message someone in Discover to see your mutual balance."
                actionLabel="Find Friends"
                onAction={() => router.push('/(tabs)/discover')}
              />
            )}
          </View>

          {/* Weekly Activity Line Chart */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <Activity size={17} color={colors.text} />
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Weekly Activity
                </Text>
              </View>
              <View style={[styles.deltaBadge, { backgroundColor: colors.inputBackground }]}>
                <Text style={[styles.deltaText, { color: colors.text }]}>
                  {activityData.weeklyTotal} this week
                </Text>
              </View>
            </View>

            <View style={styles.chartContainer}>
              <Svg width={chartWidth} height={chartHeight}>
                <Defs>
                  <SvgLinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={BrandColors.accentFlame} stopOpacity={0.22} />
                    <Stop offset="100%" stopColor={BrandColors.accentFlame} stopOpacity={0.01} />
                  </SvgLinearGradient>
                </Defs>
                {[0.25, 0.5, 0.75].map((ratio, idx) => (
                  <Line
                    key={idx}
                    x1={padX}
                    y1={chartHeight * ratio}
                    x2={chartWidth - padX}
                    y2={chartHeight * ratio}
                    stroke={colors.border}
                    strokeDasharray="4 4"
                    strokeWidth={1}
                  />
                ))}
                {areaPath ? <Path d={areaPath} fill="url(#areaGrad)" /> : null}
                {linePath ? (
                  <Path
                    d={linePath}
                    fill="none"
                    stroke={colors.text}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null}
                {points.map((pt) => (
                  <Circle
                    key={pt.key}
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.isToday ? 5.5 : 3.5}
                    fill={pt.isToday ? BrandColors.accentFlame : colors.card}
                    stroke={pt.isToday ? '#FFFFFF' : colors.text}
                    strokeWidth={2}
                  />
                ))}
              </Svg>

              <View style={[styles.dayLabelsRow, { width: chartWidth }]}>
                {activityData.weeklySeries.map((day) => (
                  <View key={day.key} style={styles.dayLabelCol}>
                    <Text
                      style={[
                        styles.dayCountText,
                        { color: day.count > 0 ? colors.text : colors.textMuted },
                      ]}
                    >
                      {day.count}
                    </Text>
                    <Text
                      style={[
                        styles.dayNameText,
                        {
                          color: day.isToday ? colors.text : colors.textSecondary,
                          fontWeight: day.isToday ? '800' : '600',
                        },
                      ]}
                    >
                      {day.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      )}

      {subTab === 'stats' && (
        <View style={styles.tabStack}>
          <View style={styles.metricsGrid}>
            <View style={[styles.metricBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MessageCircle size={18} color={colors.text} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {activityData.totalMessages}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                Messages
              </Text>
            </View>

            <View style={[styles.metricBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Heart size={18} color={BrandColors.accentFlame} fill={BrandColors.accentFlame} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {activityData.totalMissYous}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                Miss Yous
              </Text>
            </View>

            <View style={[styles.metricBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Sparkles size={18} color={colors.text} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {activityData.totalPosts}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                Memories
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <Calendar size={17} color={colors.text} />
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  28-Day Activity
                </Text>
              </View>
              <Text style={[styles.deltaText, { color: colors.textSecondary }]}>
                {activityData.monthlyTotal} total
              </Text>
            </View>

            <View style={styles.barsList}>
              {(() => {
                const maxWeek = Math.max(1, ...activityData.monthlyWeeks.map((w) => w.count));
                return activityData.monthlyWeeks.map((wk) => {
                  const pct = Math.max(6, Math.round((wk.count / maxWeek) * 100));
                  return (
                    <View key={wk.label} style={styles.barRow}>
                      <Text style={[styles.barLabel, { color: colors.textSecondary }]}>
                        {wk.label}
                      </Text>
                      <View style={[styles.barTrack, { backgroundColor: colors.inputBackground }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: wk.count === 0 ? '4%' : `${pct}%`,
                              backgroundColor: wk.count === 0 ? colors.border : colors.primaryBtnBg,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barCount, { color: colors.text }]}>
                        {wk.count}
                      </Text>
                    </View>
                  );
                });
              })()}
            </View>
          </View>

          {/* Recent Miss You & Memory Signals */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Recent Signals
              </Text>
              <TouchableOpacity onPress={() => router.push('/miss-you-history')}>
                <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                  View All →
                </Text>
              </TouchableOpacity>
            </View>

            {recentHistory.length === 0 ? (
              <Text style={[styles.emptySmallText, { color: colors.textSecondary }]}>
                Your real connection events appear here as you post and send Miss Yous.
              </Text>
            ) : (
              <View style={styles.historyList}>
                {recentHistory.map((item) => (
                  <View
                    key={item.id}
                    style={[styles.historyRow, { borderBottomColor: colors.border }]}
                  >
                    <View style={[styles.historyIcon, { backgroundColor: colors.inputBackground }]}>
                      {item.direction === 'sent' ? (
                        <ArrowUpRight size={14} color={colors.text} />
                      ) : item.direction === 'received' ? (
                        <ArrowDownLeft size={14} color={BrandColors.accentFlame} />
                      ) : (
                        <Sparkles size={14} color={colors.text} />
                      )}
                    </View>
                    <View style={styles.historyBody}>
                      <Text style={[styles.historyTitle, { color: colors.text }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.historySub, { color: colors.textSecondary }]} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <Text style={[styles.historyTime, { color: colors.textMuted }]}>
                      {item.time}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      )}

      {subTab === 'comparison' && (
        <View style={styles.tabStack}>
          {partnerComparisons.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <EmptyState
                icon={<Heart size={26} color={colors.textSecondary} />}
                title="No Shared Connections Yet"
                subtitle="Start messaging a friend to view mutual effort balance."
                actionLabel="Browse Discover"
                onAction={() => router.push('/(tabs)/discover')}
              />
            </View>
          ) : (
            partnerComparisons.map((entry) => {
              const total = Math.max(1, entry.yourEfforts + entry.theirEfforts);
              const yourRatio = Math.round((entry.yourEfforts / total) * 100);
              return (
                <TouchableOpacity
                  key={entry.conversationId}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: '/chat/[id]',
                      params: { id: entry.conversationId },
                    })
                  }
                  style={[
                    styles.card,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
                  ]}
                >
                  <View style={styles.compHeader}>
                    <ProfileAvatar
                      uri={entry.friend.avatarUrl}
                      name={entry.friend.displayName}
                      size={44}
                      showRing
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.compName, { color: colors.text }]}>
                        {entry.friend.displayName}
                      </Text>
                      <Text style={[styles.compHandle, { color: colors.textSecondary }]}>
                        @{entry.friend.username} · {entry.balancePct}% mutual balance
                      </Text>
                    </View>
                    <View style={[styles.mintPill, { backgroundColor: colors.inputBackground }]}>
                      <Text style={[styles.mintPillText, { color: colors.text }]}>
                        Open Chat
                      </Text>
                    </View>
                  </View>

                  <View style={styles.compBarWrap}>
                    <View style={[styles.compBarTrack, { backgroundColor: colors.inputBackground }]}>
                      <View
                        style={[
                          styles.compBarFill,
                          { width: `${yourRatio}%`, backgroundColor: colors.primaryBtnBg },
                        ]}
                      />
                    </View>
                    <View style={styles.compCountsRow}>
                      <Text style={[styles.compCountText, { color: colors.text }]}>
                        You: {entry.yourEfforts}
                      </Text>
                      <Text style={[styles.compCountText, { color: colors.textSecondary }]}>
                        {entry.friend.displayName.split(' ')[0]}: {entry.theirEfforts}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { width: '100%', gap: 14 },
  compactCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  compactBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactTextCol: { flex: 1 },
  compactTitle: { fontSize: 13.5, fontWeight: '800' },
  compactSub: { fontSize: 11.5, marginTop: 1 },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  compactPillText: { fontSize: 11.5, fontWeight: '700' },
  subTabsRow: { flexDirection: 'row', gap: 10 },
  subTabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabText: { fontSize: 13, fontWeight: '700' },
  tabStack: { gap: 14 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  ringCard: {
    alignItems: 'center',
    paddingVertical: 20,
    position: 'relative',
  },
  bgThemePill: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 5,
  },
  bgThemePillText: { fontSize: 11, fontWeight: '600' },
  bgPaletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 22,
    marginBottom: 8,
    justifyContent: 'center',
  },
  bgChoiceChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  bgChoiceText: { fontSize: 11.5, fontWeight: '700' },
  ringWrap: {
    width: 168,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ringPercent: { fontSize: 32, fontWeight: '900', letterSpacing: -0.5 },
  heroTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },
  heroSubtitle: { fontSize: 12.5, marginTop: 4, textAlign: 'center' },
  sparkBanner: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sparkIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkTextCol: { flex: 1 },
  sparkTitle: { fontSize: 14, fontWeight: '800' },
  sparkDesc: { fontSize: 12, marginTop: 1 },
  sparkStatusPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  sparkStatusText: { fontSize: 11.5, fontWeight: '700' },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15.5, fontWeight: '800' },
  deltaBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  deltaText: { fontSize: 12, fontWeight: '700' },
  chartContainer: { alignItems: 'center' },
  dayLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 6,
  },
  dayLabelCol: { alignItems: 'center', width: 34 },
  dayCountText: { fontSize: 10.5, fontWeight: '700' },
  dayNameText: { fontSize: 11, marginTop: 1 },
  betweenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 6,
  },
  betweenCol: { alignItems: 'center', gap: 6, width: 100 },
  betweenNum: { fontSize: 22, fontWeight: '900' },
  betweenLabel: { fontSize: 12, fontWeight: '600' },
  betweenMiddle: { alignItems: 'center', gap: 6 },
  betweenHeartWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakMiniText: { fontSize: 11, fontWeight: '700' },
  metricsGrid: { flexDirection: 'row', gap: 10 },
  metricBox: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  metricValue: { fontSize: 19, fontWeight: '900', marginTop: 2 },
  metricLabel: { fontSize: 11.5, fontWeight: '600' },
  barsList: { gap: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 56, fontSize: 12, fontWeight: '600' },
  barTrack: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
  barCount: { width: 28, textAlign: 'right', fontSize: 12.5, fontWeight: '700' },
  linkText: { fontSize: 12.5, fontWeight: '700' },
  emptySmallText: { fontSize: 13, lineHeight: 19 },
  historyList: { gap: 2 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBody: { flex: 1 },
  historyTitle: { fontSize: 13.5, fontWeight: '700' },
  historySub: { fontSize: 12, marginTop: 1 },
  historyTime: { fontSize: 11, fontWeight: '600' },
  compHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  compName: { fontSize: 15, fontWeight: '800' },
  compHandle: { fontSize: 12, marginTop: 1 },
  mintPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  mintPillText: { fontSize: 11.5, fontWeight: '700' },
  compBarWrap: { marginTop: 12, gap: 6 },
  compBarTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  compBarFill: { height: '100%', borderRadius: 4 },
  compCountsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  compCountText: { fontSize: 12, fontWeight: '700' },
});
