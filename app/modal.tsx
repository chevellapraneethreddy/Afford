import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Heart, Sparkles } from 'lucide-react-native';
import { TealButton } from '@/components/TealButton';
import { useTheme } from '@/context/ThemeContext';

export default function ModalScreen() {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.mint }]}>
          <Heart size={32} color={colors.tint} fill={colors.tint} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          The Miss You Gesture
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]}>
          AFFORD introduces a personal way to say &ldquo;I&apos;m thinking of you&rdquo; without typing words.
        </Text>

        <View style={styles.pointsList}>
          <View style={styles.pointRow}>
            <Sparkles size={16} color={colors.tint} />
            <Text style={[styles.pointText, { color: colors.text }]}>
              Tap the Miss You heart beside any friend to send a real-time spark.
            </Text>
          </View>

          <View style={styles.pointRow}>
            <Sparkles size={16} color={colors.tint} />
            <Text style={[styles.pointText, { color: colors.text }]}>
              Each gesture counts toward your Daily Effort and shared connection history.
            </Text>
          </View>

          <View style={styles.pointRow}>
            <Sparkles size={16} color={colors.tint} />
            <Text style={[styles.pointText, { color: colors.text }]}>
              Instant haptic feedback and live notifications keep you feeling close.
            </Text>
          </View>
        </View>

        <TealButton
          title="Got it!"
          onPress={() => router.back()}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  pointsList: {
    width: '100%',
    gap: 12,
    marginVertical: 8,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pointText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
});
