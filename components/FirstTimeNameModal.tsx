import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Heart, User } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { InputField } from './InputField';
import { TealButton } from './TealButton';

interface FirstTimeNameModalProps {
  visible: boolean;
  onSubmit: (name: string) => void;
}

export const FirstTimeNameModal: React.FC<FirstTimeNameModalProps> = ({
  visible,
  onSubmit,
}) => {
  const { colors, isDark } = useTheme();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const trimmed = name.trim();
  const isValid = trimmed.length >= 2;

  const handleContinue = () => {
    if (!isValid) {
      setError('Please enter your name (at least 2 letters) to continue.');
      return;
    }
    setError('');
    onSubmit(trimmed);
  };

  const previewHandle =
    trimmed.length > 0
      ? `@${trimmed
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '_')
          .slice(0, 20)}`
      : '';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}
        >
          <View style={styles.content}>
            <View style={styles.iconCircleWrap}>
              <LinearGradient
                colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconCircle}
              >
                <Heart size={32} color="#FFFFFF" fill="#FFFFFF" />
              </LinearGradient>
            </View>

            <Text style={[styles.wordmark, { color: colors.tint }]}>AFFORD</Text>
            <Text style={[styles.title, { color: colors.text }]}>
              What should we call you?
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter your name to set up your profile and start connecting with your circle.
            </Text>

            <View style={styles.inputCard}>
              <InputField
                icon={<User size={18} color={colors.tint} />}
                placeholder="Enter your full name"
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  if (error) setError('');
                }}
                error={error || undefined}
                autoFocus
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleContinue}
              />

              {previewHandle ? (
                <Text style={[styles.previewText, { color: colors.textSecondary }]}>
                  Your username will be{' '}
                  <Text style={{ color: colors.tint, fontWeight: '700' }}>
                    {previewHandle}
                  </Text>
                </Text>
              ) : null}
            </View>

            <TealButton
              title="Continue to Afford"
              onPress={handleContinue}
              disabled={!isValid}
              fullWidth
              size="lg"
              icon={<ArrowRight size={18} color="#FFFFFF" />}
            />

            <Text style={[styles.footerNote, { color: colors.textMuted }]}>
              You can edit your name and bio anytime in your profile settings.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  iconCircleWrap: {
    marginBottom: 16,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
  },
  inputCard: {
    width: '100%',
    marginBottom: 18,
    gap: 8,
  },
  previewText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 14,
  },
});
