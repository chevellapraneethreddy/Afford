import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BarChart2 } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { EffortCard } from '@/components/EffortCard';
import { useTheme } from '@/context/ThemeContext';

export default function EffortScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <AppHeader
        hideDefaultActions
        rightAccessory={
          <TouchableOpacity
            onPress={() => router.push('/miss-you-history')}
            style={[styles.chartBtn, { backgroundColor: colors.mint, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Signal Activity History"
          >
            <BarChart2 size={18} color={colors.tint} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <EffortCard initialTab="effort" showSubTabs />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  chartBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
});
