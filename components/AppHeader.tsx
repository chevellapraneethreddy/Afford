import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Bell, Flame, Heart, Search, Sparkles, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ProfileAvatar } from '@/components/ProfileAvatar';

interface AppHeaderProps {
  showSearch?: boolean;
  hideDefaultActions?: boolean;
  rightAccessory?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  showSearch = true,
  hideDefaultActions = false,
  rightAccessory,
}) => {
  const { colors } = useTheme();
  const { notifications, markNotificationsRead, user } = useAuth();
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'miss_you'>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const handleOpenNotifications = () => {
    setShowNotificationsModal(true);
    markNotificationsRead();
  };

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((item) => {
        if (notifFilter === 'miss_you') return item.type === 'miss_you';
        return true;
      }),
    [notifications, notifFilter]
  );

  return (
    <View
      style={[
        styles.headerContainer,
        {
          backgroundColor: colors.background,
        },
      ]}
    >
      {/* Brand Logo & Wordmark (Reference Style) */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push('/(tabs)')}
        style={styles.logoContainer}
        accessibilityRole="button"
        accessibilityLabel="Afford Home"
      >
        <View style={styles.logoMarkWrap}>
          <Svg width={34} height={32} viewBox="0 0 36 34">
            <Path
              d="M18 30.5C18 30.5 4.5 21.6 4.5 11.8C4.5 6.8 8.3 3.2 13 3.2C15.7 3.2 18 4.9 18 7.2C18 4.9 20.3 3.2 23 3.2C27.7 3.2 31.5 6.8 31.5 11.8C31.5 21.6 18 30.5 18 30.5Z"
              fill="none"
              stroke={colors.text}
              strokeWidth={3.8}
              strokeLinejoin="round"
            />
            <Path
              d="M18 19.8C18 19.8 13.6 16.5 13.6 13.2C13.6 11.5 14.9 10.2 16.4 10.2C17.3 10.2 18 10.8 18 11.6C18 10.8 18.7 10.2 19.6 10.2C21.1 10.2 22.4 11.5 22.4 13.2C22.4 16.5 18 19.8 18 19.8Z"
              fill={BrandColors.accentFlame}
            />
          </Svg>
        </View>
        <View style={styles.brandTextCol}>
          <Text style={[styles.brandTitle, { color: colors.text }]}>
            Afford
          </Text>
          <Text style={[styles.brandTagline, { color: colors.textSecondary }]} numberOfLines={1}>
            Keep the Spark Alive ✨
          </Text>
        </View>
      </TouchableOpacity>

      {/* Right Action Bar */}
      <View style={styles.actionsRow}>
        {rightAccessory}

        {!hideDefaultActions && (
          <>
            {/* Quick Search */}
            {showSearch && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/discover')}
                style={styles.iconButtonClean}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Search people and memories"
              >
                <Search size={21} color={colors.text} strokeWidth={2.1} />
              </TouchableOpacity>
            )}

            {/* Notifications Bell */}
            <TouchableOpacity
              onPress={handleOpenNotifications}
              style={styles.iconButtonClean}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Bell size={21} color={colors.text} strokeWidth={2.1} />
              {unreadCount > 0 && (
                <View style={[styles.unreadBadge, { backgroundColor: BrandColors.heartRed, borderColor: colors.background }]}>
                  <Text style={styles.unreadBadgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* User Profile Avatar Shortcut */}
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="My Profile"
            >
              <ProfileAvatar
                uri={user?.avatarUrl}
                name={user?.displayName || user?.username || 'A'}
                size={32}
                borderColor={colors.border}
              />
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Notifications Bottom Sheet Modal */}
      <Modal
        visible={showNotificationsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotificationsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalTitleGroup}>
                <View style={[styles.modalIconWrap, { backgroundColor: colors.mint }]}>
                  <Bell size={18} color={colors.tint} />
                </View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Notifications
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowNotificationsModal(false)}
                style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
              >
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Filter Pills */}
            <View style={styles.filterRow}>
              <TouchableOpacity
                onPress={() => setNotifFilter('all')}
                style={[
                  styles.filterPill,
                  notifFilter === 'all'
                    ? { backgroundColor: colors.tint }
                    : { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: notifFilter === 'all' ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  All ({notifications.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setNotifFilter('miss_you')}
                style={[
                  styles.filterPill,
                  notifFilter === 'miss_you'
                    ? { backgroundColor: colors.tint }
                    : { backgroundColor: colors.inputBackground, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <Heart
                  size={12}
                  color={notifFilter === 'miss_you' ? '#FFFFFF' : BrandColors.heartRed}
                  fill={notifFilter === 'miss_you' ? '#FFFFFF' : BrandColors.heartRed}
                />
                <Text
                  style={[
                    styles.filterPillText,
                    { color: notifFilter === 'miss_you' ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  Miss You Signals
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.notifList} showsVerticalScrollIndicator={false}>
              {filteredNotifications.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <View style={[styles.emptyIconCircle, { backgroundColor: colors.mint }]}>
                    <Sparkles size={26} color={colors.tint} />
                  </View>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {notifFilter === 'miss_you'
                      ? 'No new Miss You signals yet'
                      : 'You are all caught up!'}
                  </Text>
                </View>
              ) : (
                filteredNotifications.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.notifCard,
                      {
                        backgroundColor: item.isRead
                          ? colors.card
                          : colors.lightMint,
                        borderColor: item.isRead ? colors.border : colors.tint,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.notifIconCircle,
                        {
                          backgroundColor:
                            item.type === 'miss_you'
                              ? 'rgba(225, 29, 72, 0.12)'
                              : item.type === 'streak_warning'
                              ? 'rgba(245, 158, 11, 0.15)'
                              : colors.mint,
                        },
                      ]}
                    >
                      {item.type === 'miss_you' ? (
                        <Heart size={16} color={BrandColors.heartRed} fill={BrandColors.heartRed} />
                      ) : item.type === 'streak_warning' ? (
                        <Flame size={16} color="#F59E0B" fill="#F59E0B" />
                      ) : (
                        <Bell size={16} color={colors.tint} />
                      )}
                    </View>
                    <View style={styles.notifContent}>
                      <Text style={[styles.notifTitle, { color: colors.text }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.notifBody, { color: colors.textSecondary }]}>
                        {item.body}
                      </Text>
                      <Text style={[styles.notifTime, { color: colors.textMuted }]}>
                        {item.createdAt}
                      </Text>
                    </View>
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

const styles = StyleSheet.create({
  headerContainer: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  logoMarkWrap: {
    width: 36,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTextCol: {
    justifyContent: 'center',
    flexShrink: 1,
  },
  brandTitle: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.4,
    lineHeight: 23,
  },
  brandTagline: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButtonClean: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '75%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    padding: 20,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(113, 133, 130, 0.35)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  modalTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: DesignTokens.radius.pill,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  notifList: {
    marginTop: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  notifIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  notifContent: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  notifBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  notifTime: {
    fontSize: 11,
    marginTop: 4,
  },
});
