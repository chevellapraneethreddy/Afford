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
import { Heart, Lock, Mail, Sparkles } from 'lucide-react-native';
import { InputField } from '@/components/InputField';
import { TealButton } from '@/components/TealButton';
import { BrandColors, DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please fill in both email and password.');
      return;
    }

    setIsLoading(true);
    const res = await signIn(email.trim(), password.trim());
    setIsLoading(false);

    if (res.success) {
      router.replace('/(tabs)');
    } else {
      Alert.alert('Sign In Failed', res.error || 'Please check your credentials.');
    }
  };

  const handleQuickDemo = async () => {
    setIsLoading(true);
    await signIn('demo@afford.app', 'demo123456');
    setIsLoading(false);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Logo & Tagline */}
          <View style={styles.brandContainer}>
            <LinearGradient
              colors={isDark ? BrandColors.darkTealGradient : BrandColors.tealGradient}
              style={styles.logoCircle}
            >
              <Heart size={34} color="#FFFFFF" fill="#FFFFFF" />
            </LinearGradient>
            <Text style={[styles.brandTitle, { color: colors.text }]}>
              Afford
            </Text>
            <Text style={[styles.brandTagline, { color: colors.textSecondary }]}>
              Keep the spark alive with real connections and meaningful memories.
            </Text>
          </View>

          {/* Form Card */}
          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
            ]}
          >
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
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TouchableOpacity
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotBtn}
            >
              <Text style={[styles.forgotText, { color: colors.tint }]}>
                Forgot password?
              </Text>
            </TouchableOpacity>

            <TealButton
              title={isLoading ? 'Signing in...' : 'Sign In'}
              onPress={handleLogin}
              loading={isLoading}
              fullWidth
              size="lg"
            />

            <TealButton
              title="Instant Demo Access"
              variant="mint"
              onPress={handleQuickDemo}
              fullWidth
              size="md"
              icon={<Sparkles size={15} color={isDark ? BrandColors.darkMintAccent : BrandColors.deepTeal} />}
            />
          </View>

          {/* Register Link */}
          <View style={styles.bottomLinkRow}>
            <Text style={[styles.bottomLinkText, { color: colors.textSecondary }]}>
              New to AFFORD?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={[styles.registerLink, { color: colors.tint }]}>
                Create an account
              </Text>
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
  keyboardContainer: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 32,
    justifyContent: 'center',
    gap: 24,
  },
  brandContainer: {
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 19,
  },
  formCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  bottomLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomLinkText: {
    fontSize: 13.5,
  },
  registerLink: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
