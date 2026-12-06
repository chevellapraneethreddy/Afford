import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  ArrowLeft,
  ChevronRight,
  Crown,
  Gift,
  Megaphone,
  MoreVertical,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { InviteFriendsModal } from '@/components/InviteFriendsModal';

export default function AffordBusinessScreen() {
  const { colors, isDark } = useTheme();
  const { user, posts } = useAuth();
  const { width: screenWidth } = useWindowDimensions();
  const [showInviteModal, setShowInviteModal] = useState(false);

  const followersCount = user?.followersCount ?? 0;
  const myPosts = useMemo(
    () => (posts || []).filter((p) => p.userId === user?.id),
    [posts, user?.id]
  );

  // Real trailing 5-month cumulative growth from actual user posts
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; count: number }[] = [];
    for (let offset = 4; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      const endOfMonth = new Date(y, m + 1, 0, 23, 59, 59, 999).getTime();
      const cumulativePosts = myPosts.filter(
        (p) => new Date(p.createdAt).getTime() <= endOfMonth
      ).length;
      months.push({
        key: `${y}-${m}`,
        label,
        count: cumulativePosts + followersCount,
      });
    }
    return months;
  }, [myPosts, followersCount]);

  const growthDeltaLabel = useMemo(() => {
    const first = monthlySeries[0]?.count ?? 0;
    const latest = monthlySeries[monthlySeries.length - 1]?.count ?? 0;
    const diff = latest - first;
    if (diff > 0) return `↑ +${diff} reach`;
    if (latest > 0) return `${latest} total reach`;
    return 'Real-time';
  }, [monthlySeries]);

  // SVG chart dimensions
  const chartWidth = Math.min(screenWidth - 72, 480);
  const chartHeight = 112;
  const padX = 18;
  const padY = 18;
  const maxVal = Math.max(1, ...monthlySeries.map((m) => m.count));

  const points = monthlySeries.map((m, idx) => {
    const x =
      padX + (idx / Math.max(1, monthlySeries.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight - padY - (m.count / maxVal) * (chartHeight - padY * 2);
    return { ...m, x, y };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - padY} L ${points[0].x.toFixed(1)} ${chartHeight - padY} Z`
      : '';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      {/* Screen 6 Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.iconCircleBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={18} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerBrandWrap}>
          <View style={[styles.crownBadge, { backgroundColor: isDark ? '#142627' : colors.mint }]}>
            <Crown size={18} color={BrandColors.accentAmber} fill={BrandColors.accentAmber} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Afford Business
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              Grow. Collaborate. Earn.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/settings')}
          style={[styles.iconCircleBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Settings"
        >
          <MoreVertical size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* Hero Banner Card matching Reference Screen 6 */}
        <LinearGradient
          colors={isDark ? ['#0D2E30', '#0A4B4E', '#102425'] : ['#007F7B', '#009E9A', '#0D9488']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.heroCard,
            { borderColor: isDark ? 'rgba(118, 228, 211, 0.22)' : 'transparent' },
          ]}
        >
          <View style={styles.heroTextCol}>
            <Text style={styles.heroTitle}>
              Reach 10K+ Followers
            </Text>
            <Text style={styles.heroSubtitle}>
              Unlock Business Features
            </Text>
            <Text style={styles.heroProgress}>
              Current followers: {followersCount.toLocaleString()}
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowInviteModal(true)}
              style={styles.heroBtn}
            >
              <Text style={styles.heroBtnText}>Invite & Grow</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroGraphicCircle}>
            <Megaphone size={38} color="#76E4D3" />
          </View>
        </LinearGradient>

        {/* Your Growth Analytics Card */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Your Growth
            </Text>
            <View style={styles.growthBadgeRow}>
              <TrendingUp size={14} color={colors.tint} />
              <Text style={[styles.growthDeltaText, { color: colors.tint }]}>
                {growthDeltaLabel}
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
            <Svg width={chartWidth} height={chartHeight}>
              <Defs>
                <SvgLinearGradient id="bizArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={colors.tint} stopOpacity={0.3} />
                  <Stop offset="100%" stopColor={colors.tint} stopOpacity={0.02} />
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
              {areaPath ? <Path d={areaPath} fill="url(#bizArea)" /> : null}
              {linePath ? (
                <Path
                  d={linePath}
                  fill="none"
                  stroke={colors.tint}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
              {points.map((pt, idx) => (
                <Circle
                  key={pt.key}
                  cx={pt.x}
                  cy={pt.y}
                  r={idx === points.length - 1 ? 5.5 : 4}
                  fill={isDark ? BrandColors.darkMintAccent : colors.tint}
                  stroke={colors.card}
                  strokeWidth={2}
                />
              ))}
            </Svg>

            <View style={[styles.monthsRow, { width: chartWidth }]}>
              {monthlySeries.map((m) => (
                <Text key={m.key} style={[styles.monthLabel, { color: colors.textSecondary }]}>
                  {m.label}
                </Text>
              ))}
            </View>
          </View>
        </View>

        {/* Business Features List */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Business Features
          </Text>

          {/* Brand Campaigns */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              Alert.alert(
                'Brand Campaigns',
                'Creator collaboration tools are coming soon. You can discover and message creators on Afford right now.',
                [
                  { text: 'Discover Creators', onPress: () => router.push('/(tabs)/discover') },
                  { text: 'Close', style: 'cancel' },
                ]
              )
            }
            style={[
              styles.featureRowCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={[styles.featureIconWrap, { backgroundColor: colors.mint }]}>
              <Users size={20} color={colors.tint} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                Brand Campaigns
              </Text>
              <Text style={[styles.featureSub, { color: colors.textSecondary }]}>
                Connect with Creators · Coming soon
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Paid Subscriptions */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              Alert.alert(
                'Paid Subscriptions',
                'Creator membership tiers will roll out in an upcoming release.'
              )
            }
            style={[
              styles.featureRowCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View style={[styles.featureIconWrap, { backgroundColor: colors.mint }]}>
              <ShieldCheck size={20} color={colors.tint} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                Paid Subscriptions
              </Text>
              <Text style={[styles.featureSub, { color: colors.textSecondary }]}>
                Earn from Your Content · Coming soon
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Referral Rewards — wired to real InviteFriendsModal */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setShowInviteModal(true)}
            style={[
              styles.featureRowCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <View
              style={[
                styles.featureIconWrap,
                { backgroundColor: isDark ? '#2B2412' : '#FEF3C7' },
              ]}
            >
              <Gift size={20} color={BrandColors.accentAmber} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                Referral Rewards
              </Text>
              <Text style={[styles.featureSub, { color: colors.textSecondary }]}>
                Invite Friends & Share Your Circle
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <InviteFriendsModal
        visible={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  iconCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerBrandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crownBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  container: {
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  heroCard: {
    borderRadius: 22,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  heroTextCol: {
    flex: 1,
    paddingRight: 12,
    gap: 4,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: '#DDF8F1',
    fontSize: 13.5,
    fontWeight: '600',
  },
  heroProgress: {
    color: 'rgba(221, 248, 241, 0.8)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  heroBtn: {
    backgroundColor: '#76E4D3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  heroBtnText: {
    color: '#0D2E30',
    fontSize: 12.5,
    fontWeight: '800',
  },
  heroGraphicCircle: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  growthBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  growthDeltaText: {
    fontSize: 13,
    fontWeight: '800',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  monthsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 6,
  },
  monthLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  featureRowCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextCol: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  featureSub: {
    fontSize: 12,
    fontWeight: '500',
  },
});
