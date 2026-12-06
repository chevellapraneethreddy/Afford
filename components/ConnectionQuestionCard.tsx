import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Heart, Lock, Send, Sparkles } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ConnectionQuestion } from '@/types';
import { TealButton } from './TealButton';

interface ConnectionQuestionCardProps {
  question: ConnectionQuestion;
  partnerName?: string;
  onAnswerSubmit?: (answer: string) => void;
  compact?: boolean;
}

export const ConnectionQuestionCard: React.FC<ConnectionQuestionCardProps> = ({
  question,
  partnerName,
  onAnswerSubmit,
}) => {
  const { colors, isDark } = useTheme();
  const { answerConnectionQuestion } = useAuth();
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const targetPartner = question.partnerUser;
  const targetName = partnerName || targetPartner?.displayName?.split(' ')[0] || 'Friend';

  const handleSendAnswer = async () => {
    if (!inputText.trim()) return;
    setIsSubmitting(true);
    if (onAnswerSubmit) {
      onAnswerSubmit(inputText.trim());
    } else {
      await answerConnectionQuestion(
        question.id,
        inputText.trim(),
        targetPartner?.id,
        question.isPrivate
      );
    }
    setInputText('');
    setIsSubmitting(false);
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <LinearGradient
        colors={[
          isDark ? 'rgba(22, 184, 173, 0.1)' : 'rgba(221, 248, 241, 0.65)',
          'transparent',
        ]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.headerRow}>
        <View style={styles.pillRow}>
          <View style={[styles.categoryPill, { backgroundColor: colors.mint }]}>
            <Sparkles size={11} color={colors.tint} />
            <Text
              style={[
                styles.categoryText,
                { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
              ]}
            >
              {question.category.toUpperCase()}
            </Text>
          </View>

          {question.isPrivate && (
            <View style={[styles.privatePill, { backgroundColor: colors.inputBackground }]}>
              <Lock size={10} color={colors.textSecondary} />
              <Text style={[styles.privateText, { color: colors.textSecondary }]}>
                Private with {targetName}
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.dailyTag, { color: colors.tint }]}>Daily Reflection</Text>
      </View>

      <Text style={[styles.questionText, { color: colors.text }]}>
        {question.questionText}
      </Text>

      {question.answeredByMe ? (
        <View style={styles.answersSection}>
          <View
            style={[
              styles.answerBubble,
              { backgroundColor: colors.lightMint, borderColor: colors.border },
            ]}
          >
            <View style={styles.answerAuthorRow}>
              <Text style={[styles.answerAuthorText, { color: colors.tint }]}>
                Your reflection:
              </Text>
              <Check size={12} color={colors.tint} strokeWidth={3} />
            </View>
            <Text style={[styles.answerBodyText, { color: colors.text }]}>
              &ldquo;{question.myAnswer}&rdquo;
            </Text>
          </View>

          {question.partnerAnswer ? (
            <View
              style={[
                styles.answerBubble,
                { backgroundColor: colors.mint, borderColor: colors.border },
              ]}
            >
              <View style={styles.answerAuthorRow}>
                <Heart size={12} color={colors.tint} fill={colors.tint} />
                <Text style={[styles.answerAuthorText, { color: colors.tint }]}>
                  {targetName}&apos;s reflection:
                </Text>
              </View>
              <Text style={[styles.answerBodyText, { color: colors.text }]}>
                &ldquo;{question.partnerAnswer}&rdquo;
              </Text>
            </View>
          ) : (
            <View style={[styles.waitingBubble, { borderColor: colors.border }]}>
              <Lock size={12} color={colors.textSecondary} />
              <Text style={[styles.waitingText, { color: colors.textSecondary }]}>
                Waiting for {targetName}&apos;s reflection to unlock mutual answers...
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.inputArea}>
          <TextInput
            placeholder={`Share your private answer with ${targetName}...`}
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            style={[
              styles.textInput,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />
          <TealButton
            title={isSubmitting ? 'Sharing...' : `Share with ${targetName}`}
            onPress={handleSendAnswer}
            disabled={!inputText.trim() || isSubmitting}
            loading={isSubmitting}
            fullWidth
            icon={<Send size={14} color="#FFFFFF" />}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
    marginVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  privatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  privateText: {
    fontSize: 10,
    fontWeight: '600',
  },
  dailyTag: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  questionText: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
    marginBottom: 14,
  },
  inputArea: {
    gap: 10,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  answersSection: {
    gap: 8,
  },
  answerBubble: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  answerAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  answerAuthorText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  answerBodyText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  waitingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  waitingText: {
    fontSize: 11.5,
    fontWeight: '500',
    fontStyle: 'italic',
    flex: 1,
  },
});
