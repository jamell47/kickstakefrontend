/**
 * Tab layout — premium custom tab bar (PS5/Discord-inspired).
 */
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TAB_META = {
  home: { icon: 'home', label: 'Home' },
  matches: { icon: 'game-controller', label: 'Matches' },
  wallet: { icon: 'wallet', label: 'Wallet' },
  leaderboard: { icon: 'podium', label: 'Rank' },
  profile: { icon: 'person', label: 'Profile' },
} as const;

type TabName = keyof typeof TAB_META;

function TabIcon({ name, color, focused }: { name: TabName; color: string; focused: boolean }) {
  const meta = TAB_META[name];
  return (
    <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
      <Ionicons name={meta.icon as any} size={22} color={color} />
      {focused ? <Text style={[styles.label, { color }]}>{meta.label}</Text> : null}
    </View>
  );
}

export default function TabsLayout() {
  const colors = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.backgroundElement,
            borderTopColor: colors.border,
          },
        ],
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {(Object.keys(TAB_META) as TabName[]).map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name={name} color={color} focused={focused} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 84,
    borderTopWidth: 1,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: 10,
    paddingBottom: 20,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.round,
  },
  iconWrapActive: {
    backgroundColor: BrandColors.royalBlue + '22',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
});

