import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Flame,
  Heart,
  ImageIcon,
  Mic,
  Play,
  Send,
  Sparkles,
} from 'lucide-react-native';
import { ConnectionQuestionCard } from '@/components/ConnectionQuestionCard';
import {
  computeConversationEffortAssessment,
  DynamicEffortBackground,
} from '@/components/DynamicEffortBackground';
import { MilestoneCelebrationModal } from '@/components/MilestoneCelebrationModal';
import { MissYouGesture } from '@/components/MissYouGesture';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { VoicePostcardRecorder } from '@/components/VoicePostcardRecorder';
import { BrandColors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Message } from '@/types';

const CHAT_ICEBREAKERS = [
  'Thinking of you 💚',
  'How is your day going?',
  'Coffee soon? ☕',
  'Hope you have an amazing day ✨',
];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const {
    conversations,
    messages,
    missYouHistory,
    sendMessage,
    getConversationFireEffect,
    setConversationFireEffect,
    sendMissYouGesture,
    markUserActive,
    user,
    connectionQuestions,
    milestoneCelebration,
    triggerMilestoneCelebration,
    clearMilestoneCelebration,
  } = useAuth();

  const conversation = conversations.find((c) => c.id === id);
  const friend = conversation?.otherUser;
  const conversationMessages = useMemo(
    () => (id && messages[id]) || [],
    [id, messages]
  );

  const isOneToOne = !conversation?.isGroup;
  const fireEffectEnabled = id ? getConversationFireEffect(id) : true;

  const { yourEfforts, theirEfforts, totalEfforts, effortAssessment } = useMemo(() => {
    const myId = user?.id;
    const friendId = friend?.id;
    const myMsgs = conversationMessages.filter((m) => m.senderId === myId).length;
    const theirMsgs = conversationMessages.filter((m) => m.senderId !== myId).length;

    const sentMissYous = friendId
      ? Math.max(
          conversation?.missYouCount || 0,
          (missYouHistory || []).filter(
            (ev) => ev.senderId === myId && ev.recipientId === friendId
          ).length
        )
      : conversation?.missYouCount || 0;

    const receivedMissYous = friendId
      ? (missYouHistory || []).filter(
          (ev) => ev.senderId === friendId && ev.recipientId === myId
        ).length
      : 0;

    const myScore = myMsgs + sentMissYous * 2;
    const theirScore = theirMsgs + receivedMissYous * 2;
    const assessed = computeConversationEffortAssessment({
      yourEfforts: myScore,
      theirEfforts: theirScore,
      streakDays: conversation?.streakDays || 0,
      isMutualMissYou: Boolean(conversation?.isMutualMissYou),
    });

    return {
      yourEfforts: myScore,
      theirEfforts: theirScore,
      totalEfforts: myScore + theirScore,
      effortAssessment: assessed,
    };
  }, [
    user?.id,
    friend?.id,
    conversationMessages,
    conversation?.missYouCount,
    conversation?.streakDays,
    conversation?.isMutualMissYou,
    missYouHistory,
  ]);

  const [inputText, setInputText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [showQuestionCard, setShowQuestionCard] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const partnerQuestion =
    connectionQuestions.find((q) => q.partnerUser?.id === friend?.id) ||
    connectionQuestions[0];

  useEffect(() => {
    if (flatListRef.current && conversationMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [conversationMessages.length]);

  useEffect(() => {
    if (friend?.id && markUserActive) {
      markUserActive(friend.id, id);
    }
    const interval = setInterval(() => {
      if (friend?.id && markUserActive) {
        markUserActive(friend.id, id);
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [friend?.id, id, markUserActive]);

  const handleSendText = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || !id) return;
    sendMessage(id, text.trim(), 'text');
    setInputText('');
    if (friend?.id && markUserActive) {
      markUserActive(friend.id, id);
    }
  };

  const handleSendImage = async () => {
    if (!id) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) {
      sendMessage(id, 'Photo memory', 'image', res.assets[0].uri);
    }
  };

  const handleSendVoice = () => {
    setIsRecordingVoice(!isRecordingVoice);
  };

  const handleVoiceRecorded = (audioUri: string, durationFormatted: string) => {
    if (!id) return;
    setIsRecordingVoice(false);
    sendMessage(id, `Voice Postcard (${durationFormatted})`, 'voice', audioUri);
  };

  const renderMessageItem = ({ item }: { item: Message }) => {
    const isMe = item.senderId === user?.id;

    return (
      <View
        style={[
          styles.messageRow,
          isMe ? styles.messageRowMe : styles.messageRowFriend,
        ]}
      >
        {isMe ? (
          <LinearGradient
            colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.messageBubble, styles.bubbleMe]}
          >
            {item.mediaType === 'image' && item.mediaUrl ? (
              <Image source={{ uri: item.mediaUrl }} style={styles.messageImage} />
            ) : item.mediaType === 'voice' ? (
              <View style={styles.voiceMessageContainer}>
                <View style={styles.playBtnCircleMe}>
                  <Play size={14} color={colors.tint} fill={colors.tint} />
                </View>
                <View style={styles.waveformBars}>
                  {[12, 20, 16, 26, 14, 22, 10, 18].map((h, i) => (
                    <View key={i} style={[styles.bar, { height: h, backgroundColor: '#FFFFFF' }]} />
                  ))}
                </View>
                <Text style={styles.voiceDurationMe}>0:14</Text>
              </View>
            ) : (
              <Text style={styles.messageTextMe}>{item.content}</Text>
            )}

            <Text style={styles.messageTimeMe}>
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.messageBubble,
              styles.bubbleFriend,
              {
                backgroundColor: isDark ? colors.card : 'rgba(255, 255, 255, 0.94)',
                borderColor: colors.border,
              },
            ]}
          >
            {item.mediaType === 'image' && item.mediaUrl ? (
              <Image source={{ uri: item.mediaUrl }} style={styles.messageImage} />
            ) : item.mediaType === 'voice' ? (
              <View style={styles.voiceMessageContainer}>
                <View style={[styles.playBtnCircleFriend, { backgroundColor: colors.tint }]}>
                  <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                </View>
                <View style={styles.waveformBars}>
                  {[12, 20, 16, 26, 14, 22, 10, 18].map((h, i) => (
                    <View key={i} style={[styles.bar, { height: h, backgroundColor: colors.tint }]} />
                  ))}
                </View>
                <Text style={[styles.voiceDurationFriend, { color: colors.text }]}>0:14</Text>
              </View>
            ) : (
              <Text style={[styles.messageTextFriend, { color: colors.text }]}>
                {item.content}
              </Text>
            )}

            <Text style={[styles.messageTimeFriend, { color: colors.textMuted }]}>
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      {/* Chat Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerUser}
            onPress={() => {
              if (friend?.id) {
                router.push({ pathname: '/user/[id]', params: { id: friend.id } } as any);
              }
            }}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={`View profile of ${friend?.displayName || 'Friend'}`}
          >
            <ProfileAvatar
              uri={friend?.avatarUrl}
              name={friend?.displayName || conversation?.name || 'C'}
              size={40}
              isOnline={Boolean(conversation?.isOnline)}
            />
            <View style={styles.headerTextCol}>
              <View style={styles.headerNameRow}>
                <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>
                  {friend?.displayName || conversation?.name || 'Chat'}
                </Text>
                {conversation?.isMutualMissYou && (
                  <View style={[styles.headerMutualBadge, { backgroundColor: colors.mint }]}>
                    <Heart size={8} color={colors.tint} fill={colors.tint} />
                  </View>
                )}
              </View>
              <View style={styles.statusRow}>
                {conversation?.isOnline ? (
                  <Text style={[styles.statusText, { color: colors.tint }]} numberOfLines={1}>
                    Active now
                  </Text>
                ) : (
                  <Text style={[styles.statusText, { color: colors.textMuted }]} numberOfLines={1}>
                    {conversation?.lastSeenText || 'Offline'}
                  </Text>
                )}
                {conversation?.streakDays && conversation.streakDays > 0 ? (
                  <View style={[styles.headerStreak, { backgroundColor: colors.mint }]}>
                    <Flame size={11} color="#D97706" fill="#D97706" />
                    <Text style={[styles.headerStreakText, { color: colors.tint }]}>
                      {conversation.streakDays}d
                    </Text>
                  </View>
                ) : null}
                {isOneToOne && (
                  <View
                    style={[
                      styles.headerEffortPill,
                      {
                        backgroundColor: isDark ? colors.mint : '#FFF7F3',
                        borderColor: isDark ? colors.border : '#F5DCD1',
                      },
                    ]}
                    accessibilityLabel={`Mutual effort ${totalEfforts}, ${effortAssessment.label}`}
                  >
                    <Sparkles size={10} color={isDark ? '#F5D5A7' : '#C2744D'} />
                    <Text
                      style={[
                        styles.headerEffortText,
                        { color: isDark ? colors.textSecondary : '#8F4E30' },
                      ]}
                    >
                      {totalEfforts} · {effortAssessment.level === 'balanced' ? 'Balanced' : effortAssessment.level === 'high' ? 'High' : effortAssessment.level === 'moderate' ? 'Warm' : 'Calm'}
                    </Text>
                  </View>
                )}
                {conversation?.milestone && (
                  <TouchableOpacity
                    onPress={() =>
                      friend && triggerMilestoneCelebration(conversation.milestone!, friend)
                    }
                    style={[styles.headerMilestonePill, { backgroundColor: colors.mint }]}
                  >
                    <Text style={styles.headerMilestoneEmoji}>
                      {conversation.milestone.badge}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.headerRightGroup}>
          {isOneToOne && id ? (
            <TouchableOpacity
              onPress={() => setConversationFireEffect(id, !fireEffectEnabled)}
              style={[
                styles.fireToggleBtn,
                fireEffectEnabled
                  ? {
                      backgroundColor: isDark ? '#2B1F1B' : '#FFF4EC',
                      borderColor: isDark ? '#6E4A3E' : '#F3CFC0',
                    }
                  : {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
              ]}
              activeOpacity={0.8}
              accessibilityRole="switch"
              accessibilityState={{ checked: fireEffectEnabled }}
              accessibilityLabel={`Fire effect background ${fireEffectEnabled ? 'on' : 'off'}`}
            >
              <Flame
                size={13}
                color={fireEffectEnabled ? (isDark ? '#F5D5A7' : '#C67449') : colors.textMuted}
                fill={fireEffectEnabled ? (isDark ? '#F5D5A7' : '#E7A37B') : 'none'}
              />
              <Text
                style={[
                  styles.fireToggleText,
                  {
                    color: fireEffectEnabled
                      ? isDark
                        ? '#F5D5A7'
                        : '#8F4E30'
                      : colors.textMuted,
                  },
                ]}
              >
                {fireEffectEnabled ? 'On' : 'Off'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {friend && (
            <View style={styles.headerRight}>
              <MissYouGesture
                recipientId={friend.id}
                recipientName={friend.displayName}
                currentCount={conversation?.missYouCount || 0}
                dailyCount={conversation?.dailyMissYouCount || 0}
                isMutual={conversation?.isMutualMissYou || false}
                conversationId={id}
                onSendMissYou={sendMissYouGesture}
                compact
              />
            </View>
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <DynamicEffortBackground
          enabled={isOneToOne ? fireEffectEnabled : false}
          yourEfforts={yourEfforts}
          theirEfforts={theirEfforts}
          streakDays={conversation?.streakDays || 0}
          isMutualMissYou={Boolean(conversation?.isMutualMissYou)}
        >
          <FlatList
            ref={flatListRef}
            data={conversationMessages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              partnerQuestion ? (
                <View style={styles.connectionHeaderArea}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setShowQuestionCard(!showQuestionCard)}
                    style={[
                      styles.questionToggleBtn,
                      {
                        backgroundColor: isDark ? colors.mint : 'rgba(255, 255, 255, 0.9)',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Heart size={13} color={colors.tint} fill={colors.tint} />
                    <Text style={[styles.questionToggleText, { color: colors.tint }]}>
                      {showQuestionCard
                        ? 'Hide Connection Question ▲'
                        : `Today's Question with ${friend?.displayName?.split(' ')[0] || 'Friend'} ▼`}
                    </Text>
                  </TouchableOpacity>

                  {showQuestionCard && (
                    <ConnectionQuestionCard
                      question={partnerQuestion}
                      partnerName={friend?.displayName}
                    />
                  )}
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <LinearGradient
                  colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
                  style={styles.emptyIconCircle}
                >
                  <Heart size={28} color="#FFFFFF" fill="#FFFFFF" />
                </LinearGradient>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No messages yet</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  Send a warm hello or tap a quick prompt below.
                </Text>

                <View style={styles.icebreakersWrap}>
                  {CHAT_ICEBREAKERS.map((prompt, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() => handleSendText(prompt)}
                      style={[
                        styles.icebreakerChip,
                        {
                          backgroundColor: isDark ? colors.lightMint : 'rgba(255, 255, 255, 0.92)',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.icebreakerText, { color: colors.text }]}>
                        {prompt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            }
          />
        </DynamicEffortBackground>

        {isRecordingVoice && (
          <VoicePostcardRecorder
            onSendVoice={handleVoiceRecorded}
            onCancel={() => setIsRecordingVoice(false)}
          />
        )}

        {/* Input Bar */}
        <View
          style={[
            styles.inputBar,
            { backgroundColor: colors.card, borderTopColor: colors.border },
          ]}
        >
          <TouchableOpacity onPress={handleSendImage} style={styles.iconBtn}>
            <ImageIcon size={21} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSendVoice}
            style={[
              styles.iconBtn,
              isRecordingVoice && { backgroundColor: colors.mint },
            ]}
          >
            <Mic
              size={21}
              color={isRecordingVoice ? colors.tint : colors.textSecondary}
            />
          </TouchableOpacity>

          <TextInput
            placeholder="Type a thoughtful message..."
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            style={[
              styles.textInput,
              {
                backgroundColor: colors.inputBackground,
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
          />

          <TouchableOpacity
            onPress={() => handleSendText()}
            disabled={!inputText.trim()}
            style={[
              styles.sendBtn,
              { opacity: inputText.trim() ? 1 : 0.4 },
            ]}
          >
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              style={styles.sendGradient}
            >
              <Send size={15} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <MilestoneCelebrationModal
          visible={Boolean(milestoneCelebration)}
          milestone={milestoneCelebration?.milestone || null}
          friend={milestoneCelebration?.friend || null}
          onClose={clearMilestoneCelebration}
        />
      </KeyboardAvoidingView>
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
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    padding: 4,
  },
  headerUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerName: {
    fontSize: 15.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  headerMutualBadge: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMilestonePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 3,
  },
  headerMilestoneEmoji: {
    fontSize: 10,
  },
  connectionHeaderArea: {
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  questionToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'center',
    marginBottom: 6,
  },
  questionToggleText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    marginLeft: 4,
  },
  headerStreakText: {
    fontSize: 10,
    fontWeight: '800',
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fireToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  fireToggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  headerEffortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerEffortText: {
    fontSize: 10,
    fontWeight: '700',
  },
  headerRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 3,
  },
  messageRowMe: {
    justifyContent: 'flex-end',
  },
  messageRowFriend: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    position: 'relative',
  },
  bubbleMe: {
    borderBottomRightRadius: 4,
  },
  bubbleFriend: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageTextMe: {
    color: '#FFFFFF',
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  messageTextFriend: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  messageTimeMe: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.78)',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  messageTimeFriend: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 14,
    marginBottom: 4,
  },
  voiceMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  playBtnCircleMe: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnCircleFriend: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveformBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
  voiceDurationMe: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  voiceDurationFriend: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 250,
  },
  icebreakersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
    justifyContent: 'center',
    maxWidth: 320,
  },
  icebreakerChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  icebreakerText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    paddingHorizontal: 16,
    fontSize: 14,
    borderWidth: 1,
  },
  sendBtn: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
