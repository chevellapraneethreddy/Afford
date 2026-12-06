import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, AtSign, Heart, Lock, Mail, User } from 'lucide-react-native';
import { InputField } from '@/components/InputField';
import { TealButton } from '@/components/TealButton';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function RegisterScreen() {
  const { colors, isDark } = useTheme();
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (
      !displayName.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password.trim()
    ) {
      Alert.alert(
        'Incomplete Fields',
        'Please complete all fields to create your account.'
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Password Too Short',
        'Password must be at least 6 characters.'
      );
      return;
    }

    setIsLoading(true);
    const res = await signUp(
      email.trim(),
      password.trim(),
      username.trim(),
      displayName.trim()
    );
    setIsLoading(false);

    if (res.success) {
      Alert.alert('Welcome to AFFORD!', 'Your account has been created.', [
        { text: 'Start Connecting', onPress: () => router.replace('/(tabs)') },
      ]);
    } else {
      Alert.alert('Registration Failed', res.error || 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <ArrowLeft size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.titleSection}>
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              style={styles.iconCircle}
            >
              <Heart size={26} color="#FFFFFF" fill="#FFFFFF" />
            </LinearGradient>
            <Text style={[styles.title, { color: colors.text }]}>Join Afford</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Create your profile to connect through memories and meaningful Effort.
            </Text>
          </View>

          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
            <InputField
              icon={<User size={18} color={colors.tint} />}
              placeholder="Full Name / Display Name"
              value={displayName}
              onChangeText={setDisplayName}
            />

            <InputField
              icon={<AtSign size={18} color={colors.tint} />}
              placeholder="Username (e.g. alex_smith)"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />

            <InputField
              icon={<Mail size={18} color={colors.tint} />}
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <InputField
              icon={<Lock size={18} color={colors.tint} />}
              placeholder="Password (minimum 6 characters)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TealButton
              title={isLoading ? 'Creating Account...' : 'Create Account'}
              onPress={handleRegister}
              loading={isLoading}
              fullWidth
              size="lg"
              style={{ marginTop: 4 }}
            />
          </View>

          <View style={styles.bottomLinkRow}>
            <Text style={[styles.bottomLinkText, { color: colors.textSecondary }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={[styles.loginLink, { color: colors.tint }]}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 16,
    gap: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleSection: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 16,
  },
  formCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  bottomLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  bottomLinkText: {
    fontSize: 13.5,
  },
  loginLink: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
