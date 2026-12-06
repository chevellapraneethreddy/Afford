import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  Check,
  Heart,
  MessageCircle,
  Pin,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ProfileAvatar } from './ProfileAvatar';

export const QuickMissYouDrawer: React.FC = () => {
  const { colors, isDark } = useTheme();
  const {
    user,
    allUsers,
    conversations,
    missYouHistory,
    pinPerson,
    sendMissYouGesture,
    startConversation,
  } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [justSentFlash, setJustSentFlash] = useState(false);

  const candidates = useMemo(
    () => (allUsers || []).filter((u) => u.id && u.id !== user?.id),
    [allUsers, user?.id]
  );

  const pinnedUser = useMemo(() => {
    if (user?.pinnedPersonId) {
      const found = candidates.find((u) => u.id === user.pinnedPersonId);
      if (found) return found;
    }
    const activeConvWithUser = conversations.find((c) => Boolean(c.otherUser));
    return activeConvWithUser?.otherUser || null;
  }, [user, candidates, conversations]);

  const pairStats = useMemo(() => {
    if (!pinnedUser || !user?.id) {
      return {
        sentTotal: 0,
        receivedTotal: 0,
        sentToday: 0,
        receivedToday: 0,
        mutualToday: false,
        lastSentAt: null as string | null,
        lastReceivedAt: null as string | null,
      };
    }

    const todayStr = new Date().toDateString();
    const sentEvents = (missYouHistory || []).filter(
      (e) => e.senderId === user.id && e.recipientId === pinnedUser.id
    );
    const recvEvents = (missYouHistory || []).filter(
      (e) => e.senderId === pinnedUser.id && e.recipientId === user.id
    );

    const sentToday = sentEvents.filter(
      (e) => new Date(e.createdAt).toDateString() === todayStr
    ).length;
    const receivedToday = recvEvents.filter(
      (e) => new Date(e.createdAt).toDateString() === todayStr
    ).length;

    const conv = conversations.find((c) => c.otherUser?.id === pinnedUser.id);
    const sentTotal = Math.max(sentEvents.length, conv?.missYouCount || 0);

    return {
      sentTotal,
      receivedTotal: recvEvents.length,
      sentToday,
      receivedToday,
      mutualToday: sentToday > 0 && receivedToday > 0,
      lastSentAt: sentEvents[0]?.createdAt || null,
      lastReceivedAt: recvEvents[0]?.createdAt || null,
    };
  }, [pinnedUser, user, missYouHistory, conversations]);

  const handleDeliberateHeartTap = async () => {
    if (!pinnedUser || isSending) return;
    setIsSending(true);
    try {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
      const conv = conversations.find((c) => c.otherUser?.id === pinnedUser.id);
      await sendMissYouGesture(pinnedUser.id, conv?.id);
      setJustSentFlash(true);
      setTimeout(() => setJustSentFlash(false), 1200);
    } finally {
      setIsSending(false);
    }
  };

  if (!user) return null;

  return (
    <>
      {/* Subtle Edge Quick-Access Pill (Minimal, Never Cluttered) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setIsOpen(true)}
        style={[
          styles.edgeHandle,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
          isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Open Quick Miss You Sidebar"
      >
        {pinnedUser ? (
          <ProfileAvatar
            uri={pinnedUser.avatarUrl}
            name={pinnedUser.displayName}
            size={26}
          />
        ) : (
          <Heart size={16} color={BrandColors.accentFlame} fill={BrandColors.accentFlame} />
        )}
        <View style={styles.edgeBadgeRow}>
          <Heart size={10} color={BrandColors.accentFlame} fill={BrandColors.accentFlame} />
          {pairStats.sentToday > 0 && (
            <Text style={[styles.edgeBadgeCount, { color: colors.text }]}>
              {pairStats.sentToday}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Slide-Over Quick Miss You Sidebar */}
      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowPinPicker(false);
          setIsOpen(false);
        }}
      >
        <View style={styles.overlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => {
              setShowPinPicker(false);
              setIsOpen(false);
            }}
          />

          <View
            style={[
              styles.sidebarPanel,
              { backgroundColor: colors.card, borderLeftColor: colors.border },
            ]}
          >
            {/* Sidebar Header */}
            <View style={styles.sidebarHeader}>
              <View style={styles.sidebarTitleGroup}>
                <Pin size={15} color={colors.text} />
                <Text style={[styles.sidebarTitle, { color: colors.text }]}>
                  Quick Miss You
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowPinPicker(false);
                  setIsOpen(false);
                }}
                style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
              >
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {showPinPicker ? (
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerSubtitle, { color: colors.textSecondary }]}>
                  Pin one special person for instant Miss You access
                </Text>
                <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10 }}>
                  {candidates.length === 0 ? (
                    <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                      No other members found yet. Discover friends to pin someone.
                    </Text>
                  ) : (
                    candidates.map((c) => {
                      const isPinned = pinnedUser?.id === c.id;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          onPress={async () => {
                            await pinPerson(c.id);
                            setShowPinPicker(false);
                          }}
                          style={[
                            styles.candidateRow,
                            {
                              borderBottomColor: colors.border,
                              backgroundColor: isPinned ? colors.inputBackground : 'transparent',
                            },
                          ]}
                        >
                          <ProfileAvatar uri={c.avatarUrl} name={c.displayName} size={36} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.candName, { color: colors.text }]} numberOfLines={1}>
                              {c.displayName}
                            </Text>
                            <Text style={[styles.candHandle, { color: colors.textSecondary }]}>
                              @{c.username}
                            </Text>
                          </View>
                          {isPinned && <Check size={16} color={colors.text} />}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            ) : pinnedUser ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.panelBody}>
                {/* Pinned Person Card */}
                <View style={styles.pinnedHero}>
                  <ProfileAvatar
                    uri={pinnedUser.avatarUrl}
                    name={pinnedUser.displayName}
                    size={72}
                    showRing
                  />
                  <Text style={[styles.pinnedName, { color: colors.text }]}>
                    {pinnedUser.displayName}
                  </Text>
                  <Text style={[styles.pinnedHandle, { color: colors.textSecondary }]}>
                    @{pinnedUser.username}
                  </Text>

                  <TouchableOpacity
                    onPress={() => setShowPinPicker(true)}
                    style={[
                      styles.changePinBtn,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.changePinText, { color: colors.textSecondary }]}>
                      Change Special Person
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Mutual Remembered Status Pill */}
                <View
                  style={[
                    styles.mutualStatusBox,
                    {
                      backgroundColor: pairStats.mutualToday
                        ? isDark
                          ? '#2B2014'
                          : '#FFFBEB'
                        : colors.inputBackground,
                      borderColor: pairStats.mutualToday ? '#FDE68A' : colors.border,
                    },
                  ]}
                >
                  <Sparkles
                    size={14}
                    color={pairStats.mutualToday ? BrandColors.accentAmber : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.mutualStatusText,
                      {
                        color: pairStats.mutualToday
                          ? isDark
                            ? '#FCD34D'
                            : '#92400E'
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {pairStats.mutualToday
                      ? 'You both remembered each other today'
                      : pairStats.lastReceivedAt
                      ? `They remembered you ${new Date(pairStats.lastReceivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : 'Tap heart deliberately to send a warm signal'}
                  </Text>
                </View>

                {/* Large Interactive Heart Button */}
                <View style={styles.bigHeartSection}>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    disabled={isSending}
                    onPress={handleDeliberateHeartTap}
                    style={[
                      styles.bigHeartBtn,
                      {
                        backgroundColor: justSentFlash
                          ? BrandColors.accentFlame
                          : colors.primaryBtnBg,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Send Miss You signal to ${pinnedUser.displayName}`}
                  >
                    <Heart
                      size={38}
                      color={justSentFlash ? '#FFFFFF' : BrandColors.accentFlame}
                      fill={justSentFlash ? '#FFFFFF' : BrandColors.accentFlame}
                    />
                  </TouchableOpacity>
                  <Text style={[styles.tapHint, { color: colors.text }]}>
                    {justSentFlash ? 'Signal Sent!' : 'Tap to Say "Thinking of You"'}
                  </Text>
                </View>

                {/* Effort Counters */}
                <View style={styles.countsRow}>
                  <View style={[styles.countBox, { backgroundColor: colors.inputBackground }]}>
                    <Text style={[styles.countNum, { color: colors.text }]}>
                      {pairStats.sentTotal}
                    </Text>
                    <Text style={[styles.countLbl, { color: colors.textSecondary }]}>
                      Your Signals
                    </Text>
                  </View>
                  <View style={[styles.countBox, { backgroundColor: colors.inputBackground }]}>
                    <Text style={[styles.countNum, { color: colors.text }]}>
                      {pairStats.receivedTotal}
                    </Text>
                    <Text style={[styles.countLbl, { color: colors.textSecondary }]}>
                      Their Signals
                    </Text>
                  </View>
                </View>

                {/* Quick Actions */}
                <View style={styles.quickNavRow}>
                  <TouchableOpacity
                    onPress={() => {
                      const convId = startConversation(pinnedUser);
                      setIsOpen(false);
                      router.push({ pathname: '/chat/[id]', params: { id: convId } });
                    }}
                    style={[
                      styles.quickNavBtn,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <MessageCircle size={15} color={colors.text} />
                    <Text style={[styles.quickNavText, { color: colors.text }]}>Message</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setIsOpen(false);
                      router.push('/effort' as any);
                    }}
                    style={[
                      styles.quickNavBtn,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <Sparkles size={15} color={colors.text} />
                    <Text style={[styles.quickNavText, { color: colors.text }]}>Effort Meter</Text>
                  </TouchableOpacity>
                </View>

                <Text style={[styles.platformNote, { color: colors.textMuted }]}>
                  {Platform.OS === 'web'
                    ? 'Tip: Browser tabs run inside the web sandbox. Android home-screen widgets require an Expo Development Build.'
                    : 'Pin 1 partner here for instant Miss You taps anywhere inside Afford.'}
                </Text>
              </ScrollView>
            ) : (
              <View style={styles.emptyPinBox}>
                <View style={[styles.emptyPinCircle, { backgroundColor: colors.inputBackground }]}>
                  <UserPlus size={26} color={colors.text} />
                </View>
                <Text style={[styles.emptyPinTitle, { color: colors.text }]}>
                  Pin Someone Special
                </Text>
                <Text style={[styles.emptyPinSub, { color: colors.textSecondary }]}>
                  Choose your partner or closest friend for one-tap Miss You signals from any screen.
                </Text>
                <TouchableOpacity
                  onPress={() => setShowPinPicker(true)}
                  style={[styles.selectBtn, { backgroundColor: colors.primaryBtnBg }]}
                >
                  <Text style={[styles.selectBtnText, { color: colors.primaryBtnText }]}>
                    Choose Person
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  edgeHandle: {
    position: 'absolute',
    right: 0,
    top: '44%',
    zIndex: 50,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    borderWidth: 1,
    borderRightWidth: 0,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 6,
    alignItems: 'center',
    gap: 4,
  },
  edgeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  edgeBadgeCount: {
    fontSize: 10,
    fontWeight: '800',
  },
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  backdrop: {
    flex: 1,
  },
  sidebarPanel: {
    width: 292,
    height: '100%',
    borderLeftWidth: 1,
    paddingTop: 52,
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sidebarTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sidebarTitle: { fontSize: 16, fontWeight: '800' },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSubtitle: { fontSize: 12, lineHeight: 17 },
  emptyHint: { fontSize: 12.5, paddingVertical: 20 },
  candidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  candName: { fontSize: 13.5, fontWeight: '700' },
  candHandle: { fontSize: 11.5 },
  panelBody: { gap: 16, paddingBottom: 24 },
  pinnedHero: { alignItems: 'center', gap: 4 },
  pinnedName: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  pinnedHandle: { fontSize: 12 },
  changePinBtn: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  changePinText: { fontSize: 11, fontWeight: '600' },
  mutualStatusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  mutualStatusText: { flex: 1, fontSize: 11.5, fontWeight: '600', lineHeight: 16 },
  bigHeartSection: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  bigHeartBtn: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapHint: { fontSize: 12.5, fontWeight: '700' },
  countsRow: { flexDirection: 'row', gap: 10 },
  countBox: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    gap: 2,
  },
  countNum: { fontSize: 18, fontWeight: '900' },
  countLbl: { fontSize: 11, fontWeight: '600' },
  quickNavRow: { flexDirection: 'row', gap: 8 },
  quickNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickNavText: { fontSize: 12.5, fontWeight: '700' },
  platformNote: { fontSize: 10.5, lineHeight: 15, textAlign: 'center', marginTop: 4 },
  emptyPinBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  emptyPinCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPinTitle: { fontSize: 16, fontWeight: '800' },
  emptyPinSub: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  selectBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 6,
  },
  selectBtnText: { fontSize: 13, fontWeight: '700' },
});
