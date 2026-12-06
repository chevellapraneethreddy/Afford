import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Heart, Shield, Sparkles } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { analytics } from '@/lib/analytics';
import { TealButton } from './TealButton';

interface WelcomeOnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

const ONBOARDING_SLIDES = [
  {
    badge: 'WELCOME TO AFFORD',
    title: 'Keep the spark alive.\nEven when apart.',
    description:
      'AFFORD is built for genuine presence, shared memories, and daily Effort with the people who matter most.',
    tag: 'Thoughtful connection · Zero noise',
  },
  {
    badge: 'EFFORT & MISS YOU',
    title: 'Track Daily Effort &\nSend Instant Sparks',
    description:
      'Tap the heart beside any friend to send a real-time Miss You signal and grow your shared Weekly Activity together.',
    tag: '1 tap = 1 Miss You · Real activity insights',
  },
  {
    badge: 'MEMORIES & CLOSE CIRCLE',
    title: 'Private Memories &\nClose Circle Moments',
    description:
      'Share photo and video moments, record voice postcards, and keep your favorite memories in a serene teal space.',
    tag: 'Private Circle · Real-time messaging',
  },
];

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = async () => {
    if (currentStep < ONBOARDING_SLIDES.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      await handleComplete();
    }
  };

  const handleComplete = async () => {
    try {
      await AsyncStorage.setItem('@afford_onboarding_shown', 'true');
      analytics.track('onboarding_completed', { source: 'welcome_modal' });
    } catch {}
    onClose();
  };

  const slide = ONBOARDING_SLIDES[currentStep];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleComplete}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            onPress={handleComplete}
            style={[styles.skipBtn, { backgroundColor: colors.inputBackground }]}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
          >
            <Text style={[styles.skipBtnText, { color: colors.textSecondary }]}>Skip</Text>
          </TouchableOpacity>

          <View style={styles.iconContainer}>
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCircle}
            >
              {currentStep === 0 && <Heart size={42} color="#FFFFFF" fill="#FFFFFF" />}
              {currentStep === 1 && <Sparkles size={42} color="#FFFFFF" />}
              {currentStep === 2 && <Shield size={42} color="#FFFFFF" />}
            </LinearGradient>
          </View>

          <View style={[styles.badgeWrap, { backgroundColor: colors.mint }]}>
            <Text
              style={[
                styles.badgeText,
                { color: isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal },
              ]}
            >
              {slide.badge}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{slide.title}</Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {slide.description}
          </Text>

          <View
            style={[
              styles.tagPill,
              { backgroundColor: colors.lightMint, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.tagText, { color: colors.tint }]}>{slide.tag}</Text>
          </View>

          <View style={styles.dotsRow}>
            {ONBOARDING_SLIDES.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  idx === currentStep
                    ? [styles.activeDot, { backgroundColor: colors.tint }]
                    : { backgroundColor: colors.border },
                ]}
              />
            ))}
          </View>

          <TealButton
            title={currentStep === ONBOARDING_SLIDES.length - 1 ? 'Get Started' : 'Continue'}
            onPress={handleNext}
            fullWidth
            size="lg"
            icon={
              currentStep < ONBOARDING_SLIDES.length - 1 ? (
                <ArrowRight size={18} color="#FFFFFF" />
              ) : undefined
            }
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 26, 27, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    position: 'relative',
  },
  skipBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  skipBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  iconContainer: {
    marginTop: 12,
    marginBottom: 16,
  },
  heroCircle: {
    width: 84,
    height: 84,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWrap: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 10,
  },
  description: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 14,
  },
  tagPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 18,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 18,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  activeDot: {
    width: 20,
  },
});
