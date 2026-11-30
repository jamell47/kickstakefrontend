/**
 * Landing — public marketing page for KickStake.
 * Reached after intro for unauthenticated users.
 */
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';

const STEPS = [
  { num: '01', title: 'Find an opponent', desc: 'Join open matches or challenge a player directly.' },
  { num: '02', title: 'Set your stake', desc: 'Deposit securely via M-Pesa and lock your entry fee.' },
  { num: '03', title: 'Play the match', desc: 'Compete in eFootball and submit your result.' },
  { num: '04', title: 'Submit evidence', desc: 'Upload screenshots or recordings when required.' },
  { num: '05', title: 'Win and earn', desc: 'Verified results release winnings straight to M-Pesa.' },
];

const FEATURES = [
  { icon: 'shield-checkmark', title: 'Secure Stakes', desc: 'Protected wallet and verified transactions' },
  { icon: 'film', title: 'Match Evidence', desc: 'Submit screenshots or videos when required' },
  { icon: 'trophy', title: 'Tournaments', desc: 'Compete through brackets and win bigger prizes' },
  { icon: 'podium', title: 'Leaderboards', desc: 'Climb the rankings and earn respect' },
  { icon: 'medal', title: 'Rewards & Progression', desc: 'Earn XP, achievements and badges' },
  { icon: 'people', title: 'Competitive Matches', desc: 'Real-time matchmaking with skill-based stakes' },
];

export default function LandingScreen() {
  const router = useRouter();
  const colors = useTheme();
  const token = useAuthStore((s) => s.token);

  const goAuth = useCallback(() => router.push('/(auth)/register'), [router]);
  const goLogin = useCallback(() => router.push('/(auth)/login'), [router]);
  const goMatches = useCallback(() => router.push('/(tabs)/matches'), [router]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hero */}
      <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Animated.View entering={FadeInUp.duration(500)} style={styles.heroContent}>
          <Text style={styles.heroKicker}>KICKSTAKE</Text>
          <Text style={styles.heroTitle}>YOUR SKILL.{'\n'}YOUR MATCH.{'\n'}YOUR STAKE.</Text>
          <Text style={styles.heroSubtitle}>
            Compete against real players in competitive eFootball matches.
          </Text>
          <Pressable onPress={token ? goMatches : goAuth} style={styles.primaryCta}>
            <Text style={styles.primaryCtaText}>{token ? 'Enter KickStake' : 'Get Started'}</Text>
            <Ionicons name="arrow-forward" size={18} color={BrandColors.black} />
          </Pressable>
          <Pressable onPress={goMatches} style={styles.secondaryCta}>
            <Text style={styles.secondaryCtaText}>Explore Matches</Text>
          </Pressable>
          {!token && (
            <Pressable onPress={goLogin} style={styles.loginLink}>
              <Text style={styles.loginLinkText}>Already have an account? Login</Text>
            </Pressable>
          )}
        </Animated.View>
      </LinearGradient>

      {/* How it works */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>How it works</Text>
        <View style={styles.stepsGrid}>
          {STEPS.map((step, i) => (
            <Animated.View
              key={step.num}
              entering={FadeInUp.duration(400).delay(i * 60)}
              style={[styles.stepCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
            >
              <Text style={[styles.stepNum, { color: BrandColors.kickstakeRed }]}>{step.num}</Text>
              <Text style={[styles.stepTitle, { color: colors.text }]}>{step.title}</Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{step.desc}</Text>
            </Animated.View>
          ))}
        </View>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Why KickStake</Text>
        <View style={styles.featuresGrid}>
          {FEATURES.map((f, i) => (
            <Animated.View
              key={f.title}
              entering={FadeInUp.duration(400).delay(i * 60)}
              style={[styles.featureCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
            >
              <View style={[styles.featureIcon, { backgroundColor: BrandColors.kickstakeRed + '18' }]}>
                <Ionicons name={f.icon as any} size={22} color={BrandColors.kickstakeRed} />
              </View>
              <Text style={[styles.featureTitle, { color: colors.text }]}>{f.title}</Text>
              <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>{f.desc}</Text>
            </Animated.View>
          ))}
        </View>
      </View>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <LinearGradient colors={[BrandColors.surface, BrandColors.surfaceSecondary]} style={styles.bottomCard}>
          <Text style={[styles.bottomTitle, { color: colors.text }]}>Ready to compete?</Text>
          <Text style={[styles.bottomSub, { color: colors.textSecondary }]}>
            Join KickStake and put your eFootball skills to the test.
          </Text>
          <Pressable onPress={token ? goMatches : goAuth} style={styles.bottomBtn}>
            <Text style={styles.bottomBtnText}>{token ? 'Enter Now' : 'Create Free Account'}</Text>
            <Ionicons name="arrow-forward" size={18} color={BrandColors.black} />
          </Pressable>
        </LinearGradient>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: 80,
    paddingBottom: 40,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroContent: { alignItems: 'center' },
  heroKicker: { color: BrandColors.gold, fontSize: 13, fontWeight: '800', letterSpacing: 2, marginBottom: 12 },
  heroTitle: { color: '#FFFFFF', fontSize: 36, fontWeight: '900', textAlign: 'center', lineHeight: 44, letterSpacing: -1 },
  heroSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 15, textAlign: 'center', marginTop: 12, lineHeight: 22, paddingHorizontal: 12 },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BrandColors.gold,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 24,
    width: '100%',
  },
  primaryCtaText: { color: BrandColors.black, fontWeight: '800', fontSize: 15 },
  secondaryCta: {
    marginTop: 12,
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  secondaryCtaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  loginLink: { marginTop: 16 },
  loginLinkText: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  section: { paddingHorizontal: 20, marginTop: 32 },
  sectionTitle: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5, marginBottom: 16 },
  stepsGrid: { gap: 12 },
  stepCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepNum: { fontSize: 18, fontWeight: '900', minWidth: 36 },
  stepTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  stepDesc: { fontSize: 13, lineHeight: 18 },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  featureCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 16,
    width: '47%',
    gap: 8,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 14, fontWeight: '800' },
  featureDesc: { fontSize: 12, lineHeight: 17 },
  bottomCta: { paddingHorizontal: 20, marginTop: 32 },
  bottomCard: {
    borderRadius: Radius.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  bottomTitle: { fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
  bottomSub: { fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  bottomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandColors.gold,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 20,
    width: '100%',
    justifyContent: 'center',
  },
  bottomBtnText: { color: BrandColors.black, fontWeight: '800', fontSize: 15 },
});
