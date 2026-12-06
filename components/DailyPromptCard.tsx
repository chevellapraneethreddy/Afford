import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, Sparkles } from 'lucide-react-native';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { TealButton } from './TealButton';

const EMOTIONAL_TAGS = ['Grateful', '🌅 Nostalgic', '💚 Warm', '☕ Peaceful', '😊 Smiling'];

export const DailyPromptCard: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { dailyPrompt, submitDailyPrompt } = useAuth();
  const [inputText, setInputText] = useState(dailyPrompt.myResponse || '');
  const [isEditing, setIsEditing] = useState(false);

  const handleSubmit = () => {
    if (!inputText.trim()) return;
    submitDailyPrompt(inputText.trim());
    setIsEditing(false);
  };

  const handleSelectTag = (tag: string) => {
    setInputText((prev) => (prev ? `${prev} ${tag}` : tag));
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
      ]}
    >
      <LinearGradient
        colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topAccentBar}
      />

      {/* Category & Status Badge */}
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: colors.mint }]}>
          <Sparkles size={11} color={colors.tint} />
          <Text
            style={[
              styles.badgeText,
              { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
            ]}
          >
            DAILY EMOTIONAL PROMPT
          </Text>
        </View>

        <Text style={[styles.participantsText, { color: colors.textSecondary }]}>
          {dailyPrompt.myResponse ? 'Answered today ✨' : 'Reflect today'}
        </Text>
      </View>

      {/* Prompt Question */}
      <Text style={[styles.promptQuestion, { color: colors.text }]}>
        &ldquo;{dailyPrompt.promptText}&rdquo;
      </Text>

      {/* Answer status or input */}
      {dailyPrompt.myResponse && !isEditing ? (
        <View
          style={[
            styles.myResponseBox,
            { backgroundColor: colors.lightMint, borderColor: colors.border },
          ]}
        >
          <View style={styles.myResponseHeader}>
            <Text style={[styles.myResponseLabel, { color: colors.tint }]}>
              Your reflection
            </Text>
            <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editBtn}>
              <Text style={[styles.editText, { color: colors.textSecondary }]}>Edit</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.myResponseText, { color: colors.text }]}>
            {dailyPrompt.myResponse}
          </Text>
        </View>
      ) : (
        <View style={styles.inputContainer}>
          <View style={styles.chipsRow}>
            {EMOTIONAL_TAGS.map((tag, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => handleSelectTag(tag)}
                style={[
                  styles.moodChip,
                  {
                    backgroundColor: colors.lightMint,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.moodChipText, { color: colors.textSecondary }]}>
                  {tag}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            placeholder="Share your reflection with close friends..."
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            style={[
              styles.textInput,
              {
                backgroundColor: colors.inputBackground,
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
          />

          <View style={styles.submitRow}>
            <TealButton
              title="Share Reflection"
              onPress={handleSubmit}
              disabled={!inputText.trim()}
              size="sm"
              icon={<Send size={13} color="#FFFFFF" />}
            />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  participantsText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  promptQuestion: {
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 12,
  },
  inputContainer: {
    gap: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  moodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  moodChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    minHeight: 54,
  },
  submitRow: {
    alignItems: 'flex-end',
  },
  myResponseBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  myResponseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  myResponseLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  myResponseText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  editBtn: {
    paddingHorizontal: 4,
  },
  editText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
