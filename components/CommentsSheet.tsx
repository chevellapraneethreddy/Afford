import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Send, X } from 'lucide-react-native';
import { useAuth, isValidUUID, toValidUUID } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { PostComment } from '@/types';
import { ProfileAvatar } from './ProfileAvatar';

interface CommentsSheetProps {
  visible: boolean;
  postId: string;
  onClose: () => void;
}

export const CommentsSheet: React.FC<CommentsSheetProps> = ({
  visible,
  postId,
  onClose,
}) => {
  const { colors } = useTheme();
  const { user, addPostComment } = useAuth();
  const [inputText, setInputText] = useState('');
  const [localComments, setLocalComments] = useState<PostComment[]>([]);

  useEffect(() => {
    if (!visible || !postId) return;
    let isCurrent = true;
    (async () => {
      try {
        const validPostId = isValidUUID(postId) ? postId : toValidUUID(postId);
        const { data, error } = await supabase
          .from('post_comments')
          .select('id, post_id, user_id, comment, created_at')
          .eq('post_id', validPostId)
          .order('created_at', { ascending: true });

        if (!error && data && isCurrent) {
          const userIds = Array.from(new Set(data.map((c: any) => c.user_id)));
          const { data: profs } = await supabase
            .from('profiles')
            .select('id, username, display_name, avatar_url')
            .in('id', userIds);

          const profMap = new Map<string, any>();
          (profs || []).forEach((p: any) => profMap.set(p.id, p));

          const mapped: PostComment[] = data.map((c: any) => {
            const author = profMap.get(c.user_id);
            return {
              id: c.id,
              postId: c.post_id,
              userId: c.user_id,
              username: author?.username || 'member',
              displayName: author?.display_name || author?.username || 'Afford Member',
              avatarUrl: author?.avatar_url || '',
              comment: c.comment,
              createdAt: 'Recently',
            };
          });
          setLocalComments(mapped);
        }
      } catch {}
    })();
    return () => {
      isCurrent = false;
    };
  }, [visible, postId]);

  const handleSend = () => {
    if (!inputText.trim() || !user) return;
    const newComment: PostComment = {
      id: `c_${Date.now()}`,
      postId,
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      comment: inputText.trim(),
      createdAt: 'Just now',
    };

    setLocalComments((prev) => [...prev, newComment]);
    addPostComment(postId, inputText.trim());
    setInputText('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>Reflections</Text>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.inputBackground }]}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Comments List */}
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {localComments.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  Be the first to leave a thoughtful reflection.
                </Text>
              </View>
            ) : (
              localComments.map((item) => (
                <View key={item.id} style={styles.commentRow}>
                  <ProfileAvatar
                    uri={item.avatarUrl}
                    name={item.displayName}
                    size={36}
                  />
                  <View
                    style={[
                      styles.commentBubble,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.commentMeta}>
                      <Text style={[styles.author, { color: colors.text }]}>
                        {item.displayName}
                      </Text>
                      <Text style={[styles.time, { color: colors.textMuted }]}>
                        {item.createdAt}
                      </Text>
                    </View>
                    <Text style={[styles.commentText, { color: colors.textSecondary }]}>
                      {item.comment}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* Comment Input */}
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.background, borderTopColor: colors.border },
            ]}
          >
            <TextInput
              placeholder="Add a warm comment..."
              placeholderTextColor={colors.textMuted}
              value={inputText}
              onChangeText={setInputText}
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  color: colors.text,
                  borderColor: colors.border,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim()}
              style={[
                styles.sendBtn,
                { backgroundColor: colors.tint, opacity: inputText.trim() ? 1 : 0.4 },
              ]}
            >
              <Send size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '65%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(113, 133, 130, 0.35)',
    alignSelf: 'center',
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  commentBubble: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  author: {
    fontSize: 13,
    fontWeight: '800',
  },
  time: {
    fontSize: 10.5,
  },
  commentText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
