import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Home, Images, MessageCircle, Plus, User } from 'lucide-react-native';
import { BrandColors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

interface BottomNavigationProps extends BottomTabBarProps {
  unreadCount?: number;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  unreadCount = 0,
}) => {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 640;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          shadowOpacity: isDark ? 0.35 : 0.06,
          paddingBottom: Math.max(insets?.bottom || 0, Platform.OS === 'ios' ? 12 : 8),
          height: 58 + Math.max(insets?.bottom || 0, Platform.OS === 'ios' ? 12 : 8),
        },
        isDesktopWeb && {
          maxWidth: 600,
          width: '100%',
          alignSelf: 'center',
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderLeftColor: colors.border,
          borderRightColor: colors.border,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title !== undefined
            ? options.title
            : route.name;

        const isFocused = state.index === index;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        if (route.name === 'create') {
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel="Create memory or story"
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.85}
              style={styles.createSlot}
            >
              <View
                style={[
                  styles.createBtn,
                  {
                    backgroundColor: colors.primaryBtnBg,
                    shadowColor: colors.text,
                  },
                ]}
              >
                <Plus size={21} color={colors.primaryBtnText} strokeWidth={2.75} />
              </View>
            </TouchableOpacity>
          );
        }

        const iconColor = isFocused ? colors.tint : colors.tabIconDefault;
        const renderIcon = () => {
          const strokeWidth = isFocused ? 2.4 : 1.8;
          switch (route.name) {
            case 'index':
              return <Home size={22} color={iconColor} strokeWidth={strokeWidth} />;
            case 'discover':
              return <Images size={22} color={iconColor} strokeWidth={strokeWidth} />;
            case 'messages':
              return <MessageCircle size={22} color={iconColor} strokeWidth={strokeWidth} />;
            case 'profile':
              return <User size={22} color={iconColor} strokeWidth={strokeWidth} />;
            default:
              return <Home size={22} color={iconColor} strokeWidth={strokeWidth} />;
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel || label}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.75}
            style={styles.tabSlot}
          >
            <View style={styles.iconWrap}>
              {renderIcon()}
              {route.name === 'messages' && unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: BrandColors.heartRed, borderColor: colors.card }]}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.label,
                {
                  color: iconColor,
                  fontWeight: isFocused ? '700' : '500',
                },
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 66,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    shadowColor: '#004D4A',
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 10,
    elevation: 8,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 2,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  label: {
    fontSize: 10.5,
    marginTop: 2,
    letterSpacing: 0.1,
  },
  activeIndicator: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    marginTop: 2,
  },
  createSlot: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
});
