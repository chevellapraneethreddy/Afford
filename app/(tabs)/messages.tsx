import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Flame,
  Heart,
  MessageSquare,
  MessageSquarePlus,
  Search,
  SquarePen,
  Users,
  X,
} from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { EmptyState } from '@/components/EmptyState';
import { MilestoneCelebrationModal } from '@/components/MilestoneCelebrationModal';
import { MissYouGesture } from '@/components/MissYouGesture';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Conversation, UserProfile } from '@/types';

type ChatFilter = 'all' | 'unread' | 'streaks';

export default function MessagesScreen() {
  const { colors, isDark } = useTheme();
  const {
    conversations,
    sendMissYouGesture,
    milestoneCelebration,
    triggerMilestoneCelebration,
    clearMilestoneCelebration,
    todayMissYouSentCount,
    allUsers,
    user: currentUser,
    startConversation,
    refreshUsers,
    searchUsers,
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<ChatFilter>('all');
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [newUserSearch, setNewUserSearch] = useState('');
  const [newMsgDbResults, setNewMsgDbResults] = useState<UserProfile[]>([]);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  useEffect(() => {
    let isCurrent = true;
    const clean = newUserSearch.trim().replace(/^@/, '');
    if (!clean) {
      return;
    }

    const timer = setTimeout(() => {
      searchUsers(clean).then((results) => {
        if (isCurrent) setNewMsgDbResults(results);
      });
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [newUserSearch, searchUsers]);

  const availableUsers = (allUsers || []).filter((u) => u.id !== currentUser?.id);
  const filteredNewUsers = React.useMemo(() => {
    const q = newUserSearch.toLowerCase().trim().replace(/^@/, '');
    if (!q) return availableUsers;

    const map = new Map<string, UserProfile>();
    newMsgDbResults.forEach((u) => {
      if (u.id !== currentUser?.id) map.set(u.id, u);
    });
    availableUsers.forEach((u) => {
      const d = (u.displayName || '').toLowerCase();
      const un = (u.username || '').toLowerCase();
      const b = (u.bio || '').toLowerCase();
      if (d.includes(q) || un.includes(q) || b.includes(q)) {
        if (!map.has(u.id)) map.set(u.id, u);
      }
    });
    return Array.from(map.values());
  }, [availableUsers, newMsgDbResults, newUserSearch, currentUser?.id]);

  const handleStartConversationWithUser = (target: UserProfile) => {
    setShowNewMessageModal(false);
    const convId = startConversation(target);
    router.push({
      pathname: '/chat/[id]',
      params: { id: convId },
    });
  };

  const filteredConversations = conversations.filter((c) => {
    const friend = c.otherUser;
    const name = friend?.displayName || c.name || '';
    const username = friend?.username || '';
    const lastMsg = c.lastMessage || '';

    const matchesSearch =
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lastMsg.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeFilter === 'unread') return c.unreadCount > 0;
    if (activeFilter === 'streaks') return (c.streakDays || 0) > 0;
    return true;
  });

  const handleOpenChat = (conversation: Conversation) => {
    router.push({
      pathname: '/chat/[id]',
      params: { id: conversation.id },
    });
  };

  const renderConversationItem = ({ item }: { item: Conversation }) => {
    const friend = item.otherUser;
    const name = friend?.displayName || item.name || 'Conversation';
    const hasUnread = item.unreadCount > 0;

    return (
      <View
        style={[
          styles.conversationRow,
          {
            backgroundColor: hasUnread ? colors.lightMint : colors.card,
            borderColor: hasUnread ? colors.tint : colors.border,
          },
          isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => handleOpenChat(item)}
          style={styles.chatInfoArea}
          accessibilityRole="button"
          accessibilityLabel={`Open chat with ${name}. ${
            hasUnread ? `${item.unreadCount} unread messages.` : ''
          }`}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              if (friend?.id) {
                router.push({
                  pathname: '/user/[id]',
                  params: { id: friend.id },
                } as any);
              } else {
                handleOpenChat(item);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`View profile of ${name}`}
          >
            <ProfileAvatar
              uri={friend?.avatarUrl}
              name={name}
              size={50}
              isOnline={Boolean(item.isOnline)}
            />
          </TouchableOpacity>

          <View style={styles.detailsCol}>
            <View style={styles.topRow}>
              <View style={styles.nameRow}>
                <Text style={[styles.nameText, { color: colors.text }]} numberOfLines={1}>
                  {name}
                </Text>
                {item.isMutualMissYou && (
                  <View
                    style={[styles.mutualMiniTag, { backgroundColor: colors.mint }]}
                    accessibilityLabel="Mutual Miss You friend"
                  >
                    <Heart size={9} color={colors.tint} fill={colors.tint} />
                  </View>
                )}
              </View>
              <Text style={[styles.timeText, { color: colors.textMuted }]}>
                {item.lastMessageAt}
              </Text>
            </View>

            <View style={styles.bottomRow}>
              <Text
                style={[
                  styles.previewText,
                  {
                    color: hasUnread ? colors.text : colors.textSecondary,
                    fontWeight: hasUnread ? '700' : '400',
                  },
                ]}
                numberOfLines={1}
              >
                {item.lastMessage}
              </Text>

              <View style={styles.badgesGroup}>
                {item.milestone && (
                  <TouchableOpacity
                    onPress={() =>
                      friend && triggerMilestoneCelebration(item.milestone!, friend)
                    }
                    style={[
                      styles.milestoneMiniPill,
                      {
                        backgroundColor: colors.mint,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.milestoneMiniEmoji}>{item.milestone.badge}</Text>
                  </TouchableOpacity>
                )}

                {item.streakDays && item.streakDays > 0 ? (
                  <View style={[styles.streakPill, { backgroundColor: colors.lightMint }]}>
                    <Flame size={11} color="#F59E0B" fill="#F59E0B" />
                    <Text style={[styles.streakDaysText, { color: colors.tint }]}>
                      {item.streakDays}d
                    </Text>
                  </View>
                ) : null}

                {hasUnread && (
                  <View style={[styles.unreadBadge, { backgroundColor: colors.primaryBtnBg }]}>
                    <Text style={[styles.unreadCountText, { color: colors.primaryBtnText }]}>
                      {item.unreadCount}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {friend && (
          <View style={[styles.missYouArea, { borderLeftColor: colors.border }]}>
            <MissYouGesture
              recipientId={friend.id}
              recipientName={friend.displayName}
              currentCount={item.missYouCount || 0}
              dailyCount={item.dailyMissYouCount || 0}
              isMutual={item.isMutualMissYou || false}
              conversationId={item.id}
              onSendMissYou={sendMissYouGesture}
            />
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <AppHeader />

      <View style={styles.container}>
        {/* Search Row + New Chat Button */}
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Search size={18} color={colors.tint} />
            <TextInput
              placeholder="Search conversations, friends..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={() => {
              refreshUsers();
              setShowNewMessageModal(true);
            }}
            style={[styles.newMsgBtn, { backgroundColor: colors.primaryBtnBg }]}
            accessibilityRole="button"
            accessibilityLabel="Start a new message"
          >
            <SquarePen size={18} color={colors.primaryBtnText} />
          </TouchableOpacity>
        </View>

        {/* Miss You Signals Mint Banner */}
        <TouchableOpacity
          onPress={() => router.push('/miss-you-history')}
          style={[
            styles.gestureHintBanner,
            { backgroundColor: colors.mint, borderColor: colors.border },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Tap heart to send Miss You. ${todayMissYouSentCount} sent today. Tap to view Miss You History.`}
        >
          <View style={styles.hintLeftRow}>
            <Heart size={14} color={colors.tint} fill={colors.tint} />
            <Text
              style={[
                styles.gestureHintText,
                { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
              ]}
            >
              Tap heart to send Miss You · {todayMissYouSentCount} sent today
            </Text>
          </View>
          <Text
            style={[
              styles.hintHistoryLink,
              { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
            ]}
          >
            History →
          </Text>
        </TouchableOpacity>

        {/* Filter Pills */}
        <View style={styles.filterTabsRow}>
          <TouchableOpacity
            onPress={() => setActiveFilter('all')}
            style={[
              styles.filterTab,
              activeFilter === 'all'
                ? { backgroundColor: colors.primaryBtnBg }
                : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
            ]}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: activeFilter === 'all' ? colors.primaryBtnText : colors.textSecondary },
              ]}
            >
              All ({conversations.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('unread')}
            style={[
              styles.filterTab,
              activeFilter === 'unread'
                ? { backgroundColor: colors.primaryBtnBg }
                : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
            ]}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: activeFilter === 'unread' ? colors.primaryBtnText : colors.textSecondary },
              ]}
            >
              Unread
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveFilter('streaks')}
            style={[
              styles.filterTab,
              activeFilter === 'streaks'
                ? { backgroundColor: colors.primaryBtnBg }
                : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
            ]}
          >
            <Flame
              size={12}
              color={activeFilter === 'streaks' ? colors.primaryBtnText : '#F59E0B'}
              fill={activeFilter === 'streaks' ? colors.primaryBtnText : '#F59E0B'}
            />
            <Text
              style={[
                styles.filterTabText,
                { color: activeFilter === 'streaks' ? colors.primaryBtnText : colors.textSecondary },
              ]}
            >
              Streaks
            </Text>
          </TouchableOpacity>
        </View>

        {/* Conversation List */}
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversationItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon={<MessageSquarePlus size={26} color={colors.tint} />}
              title="No conversations yet"
              subtitle={
                searchQuery
                  ? 'Try searching with a different name or message.'
                  : 'Tap the compose button above or discover someone to start chatting.'
              }
              actionLabel={searchQuery ? undefined : 'New Message'}
              onAction={
                searchQuery
                  ? undefined
                  : () => {
                      refreshUsers();
                      setShowNewMessageModal(true);
                    }
              }
            />
          }
        />

        {/* New Message Modal */}
        <Modal
          visible={showNewMessageModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowNewMessageModal(false)}
        >
          <View style={styles.newMsgModalOverlay}>
            <View
              style={[
                styles.newMsgModalSheet,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.sheetHandle} />
              <View style={styles.newMsgModalHeader}>
                <Text style={[styles.newMsgModalTitle, { color: colors.text }]}>
                  New Message
                </Text>
                <TouchableOpacity
                  onPress={() => setShowNewMessageModal(false)}
                  style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.newMsgSearchBar,
                  { backgroundColor: colors.inputBackground, borderColor: colors.border },
                ]}
              >
                <Search size={16} color={colors.tint} />
                <TextInput
                  placeholder="Search people by name or @username..."
                  placeholderTextColor={colors.textMuted}
                  value={newUserSearch}
                  onChangeText={setNewUserSearch}
                  style={[styles.searchInput, { color: colors.text }]}
                  autoFocus
                />
                {newUserSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setNewUserSearch('')}>
                    <X size={14} color={colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredNewUsers}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.newMsgListContent}
                ListEmptyComponent={
                  <EmptyState
                    icon={<Users size={24} color={colors.tint} />}
                    title="No members matched"
                    subtitle="Check the spelling or invite friends to join AFFORD."
                  />
                }
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.userRow, { borderBottomColor: colors.border }]}
                    activeOpacity={0.75}
                    onPress={() => handleStartConversationWithUser(item)}
                  >
                    <ProfileAvatar
                      uri={item.avatarUrl}
                      name={item.displayName || item.username}
                      size={44}
                    />
                    <View style={styles.userInfoCol}>
                      <Text style={[styles.userDisplayName, { color: colors.text }]}>
                        {item.displayName}
                      </Text>
                      <Text style={[styles.userHandle, { color: colors.textSecondary }]}>
                        @{item.username}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => handleStartConversationWithUser(item)}
                      style={[styles.chatActionBtn, { backgroundColor: colors.tint }]}
                    >
                      <MessageSquare size={13} color="#FFFFFF" />
                      <Text style={styles.chatActionText}>Chat</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </Modal>

        <MilestoneCelebrationModal
          visible={Boolean(milestoneCelebration)}
          milestone={milestoneCelebration?.milestone || null}
          friend={milestoneCelebration?.friend || null}
          onClose={clearMilestoneCelebration}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  newMsgBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureHintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  hintLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  gestureHintText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hintHistoryLink: {
    fontSize: 12,
    fontWeight: '800',
    paddingLeft: 8,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 96,
    gap: 10,
  },
  conversationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  chatInfoArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 10,
  },
  detailsCol: {
    flex: 1,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  nameText: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  mutualMiniTag: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewText: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  badgesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  milestoneMiniPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  milestoneMiniEmoji: {
    fontSize: 11,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  streakDaysText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  unreadBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  missYouArea: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 8,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
  newMsgModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  newMsgModalSheet: {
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
    marginBottom: 14,
  },
  newMsgModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  newMsgModalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newMsgSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    marginBottom: 12,
  },
  newMsgListContent: {
    paddingBottom: 24,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  userInfoCol: {
    flex: 1,
  },
  userDisplayName: {
    fontSize: 15,
    fontWeight: '700',
  },
  userHandle: {
    fontSize: 12,
    marginTop: 1,
  },
  chatActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chatActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
