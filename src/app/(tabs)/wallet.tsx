/**
 * Wallet — premium balance hero, M-Pesa deposit/withdraw, transaction history (real API).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { walletApi, settingsApi } from '@/api';
import { extractError } from '@/api/client';
import { playSound } from '@/lib/sounds';
import { hapticError, hapticSuccess } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { MoneyText } from '@/components/ui/MoneyText';
import { Badge } from '@/components/ui/Badge';
import type { WalletTransaction, WithdrawalRecord, SettingsResponse } from '@/api/types';

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000];

const TX_META: Record<string, { label: string; tone: 'green' | 'gold' | 'red' | 'blue' | 'neutral'; icon: string }> = {
  DEPOSIT: { label: 'Deposit', tone: 'green', icon: 'arrow-down-circle' },
  WITHDRAWAL: { label: 'Withdrawal', tone: 'red', icon: 'arrow-up-circle' },
  ENTRY_FEE: { label: 'Entry fee', tone: 'red', icon: 'ticket-outline' },
  STAKE_HOLD: { label: 'Stake held', tone: 'gold', icon: 'lock-closed' },
  STAKE_RELEASE: { label: 'Stake released', tone: 'blue', icon: 'lock-open' },
  MATCH_REFUND: { label: 'Match refund', tone: 'blue', icon: 'refresh-circle' },
  PRIZE: { label: 'Prize', tone: 'gold', icon: 'trophy-outline' },
  REFUND: { label: 'Refund', tone: 'blue', icon: 'refresh-circle' },
};

type Tab = 'deposit' | 'withdraw' | 'history';

function TransactionRow({ tx }: { tx: WalletTransaction }) {
  const colors = useTheme();
  const meta = TX_META[tx.type] ?? { label: tx.type, tone: 'neutral' as const, icon: 'ellipse' };
  const positive = tx.amount > 0;
  return (
    <View style={[styles.txRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.txIcon, { backgroundColor: colors.backgroundSelected }]}>
        <Ionicons name={meta.icon as any} size={18} color={colors.text} />
      </View>
      <View style={styles.txInfo}>
        <Text style={[styles.txTitle, { color: colors.text }]} numberOfLines={1}>
          {tx.description || meta.label}
        </Text>
        <Text style={[styles.txDate, { color: colors.textSecondary }]}>
          {new Date(tx.createdAt).toLocaleString(undefined, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
      <View style={styles.txRight}>
        <MoneyText amount={tx.amount} variant={positive ? 'green' : 'red'} style={styles.txAmount} />
        <Badge label={tx.status} tone={tx.status === 'COMPLETED' ? 'green' : tx.status === 'PENDING' ? 'gold' : 'red'} />
      </View>
    </View>
  );
}

function WithdrawalRow({ w }: { w: WithdrawalRecord }) {
  const colors = useTheme();
  return (
    <View style={[styles.txRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.txIcon, { backgroundColor: colors.backgroundSelected }]}>
        <Ionicons name="arrow-up-circle" size={18} color={colors.text} />
      </View>
      <View style={styles.txInfo}>
        <Text style={[styles.txTitle, { color: colors.text }]} numberOfLines={1}>
          Withdrawal to {w.phone}
        </Text>
        <Text style={[styles.txDate, { color: colors.textSecondary }]}>
          {new Date(w.createdAt).toLocaleString(undefined, {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
      <View style={styles.txRight}>
        <MoneyText amount={-w.netAmount} variant="red" style={styles.txAmount} />
        <Badge label={w.status} tone={w.status === 'PAID' ? 'green' : w.status === 'PENDING' || w.status === 'PROCESSING' ? 'gold' : w.status === 'REJECTED' || w.status === 'FAILED' ? 'red' : 'blue'} />
      </View>
    </View>
  );
}

export default function WalletScreen() {
  const colors = useTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('deposit');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [depositing, setDepositing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showBalance, setShowBalance] = useState(true);

  const { data: wallet, isLoading: walletLoading, isError: walletError, refetch: refetchWallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => walletApi.get(),
  });

  const { data: settings } = useQuery<SettingsResponse>({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await settingsApi.get();
      return res.data;
    },
  });

  const { data: withdrawalsData, isLoading: withdrawalsLoading } = useQuery({
    queryKey: ['withdrawals'],
    queryFn: () => walletApi.getWithdrawals(),
    enabled: tab === 'history',
  });

  const balance = wallet?.data.balance ?? 0;
  const heldBalance = wallet?.data.heldBalance ?? 0;
  const transactions = (wallet?.data.transactions ?? []) as WalletTransaction[];
  const withdrawals = (wallet?.data.withdrawals ?? []) as WithdrawalRecord[];

  const deposit = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setMessage({ type: 'error', text: 'Enter a valid amount' });
      return;
    }
    if (!/^254\d{9}$/.test(phone.replace(/\s+/g, '').replace(/^0/, '254'))) {
      setMessage({ type: 'error', text: 'Enter a valid M-Pesa number (07XX XXX XXX)' });
      return;
    }
    setDepositing(true);
    setMessage(null);
    try {
      const res = await walletApi.stkPush(phone, amt);
      setMessage({ type: 'success', text: res.data.message });
      setAmount('');
      refetchWallet();
      playSound('deposit_success');
      hapticSuccess();
    } catch (e) {
      setMessage({ type: 'error', text: extractError(e, 'Deposit failed') });
      playSound('transaction_failed');
      hapticError();
    } finally {
      setDepositing(false);
    }
  };

  const withdraw = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setMessage({ type: 'error', text: 'Enter a valid amount' });
      return;
    }
    if (!/^254\d{9}$/.test(phone.replace(/\s+/g, '').replace(/^0/, '254'))) {
      setMessage({ type: 'error', text: 'Enter a valid M-Pesa number (07XX XXX XXX)' });
      return;
    }
    if (settings && amt < settings.withdrawalLimitMin) {
      setMessage({ type: 'error', text: `Minimum withdrawal is KES ${settings.withdrawalLimitMin}` });
      return;
    }
    if (settings && amt > settings.withdrawalLimitMax) {
      setMessage({ type: 'error', text: `Maximum withdrawal is KES ${settings.withdrawalLimitMax}` });
      return;
    }
    if (!settings?.withdrawalsEnabled) {
      setMessage({ type: 'error', text: 'Withdrawals are currently disabled' });
      return;
    }
    setWithdrawing(true);
    setMessage(null);
    try {
      const res = await walletApi.requestWithdrawal(phone, amt);
      setMessage({ type: 'success', text: `Withdrawal requested: KES ${res.data.netAmount} (fee: KES ${res.data.fee})` });
      setAmount('');
      setPhone('');
      refetchWallet();
      setTab('history');
      playSound('withdrawal_success');
      hapticSuccess();
    } catch (e) {
      setMessage({ type: 'error', text: extractError(e, 'Withdrawal failed') });
      playSound('transaction_failed');
      hapticError();
    } finally {
      setWithdrawing(false);
    }
  };

  const fee = settings && amount ? Math.round(Number(amount) * (settings.withdrawalFeePercent / 100) + settings.withdrawalFeeFixed) : 0;
  const net = settings && amount ? Math.max(0, Number(amount) - fee) : 0;

  return (
    <Screen
      header={<Header title="Wallet" subtitle="M-Pesa powered" showBalance />}
    >
      {/* Balance hero */}
      <LinearGradient colors={[BrandColors.kickstakeRedDark, BrandColors.surface]} style={styles.balanceHero}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        <View style={styles.balanceRow}>
          <Text style={[styles.balanceValue, { color: BrandColors.greenLight }]}>
            {showBalance ? `KES ${balance.toLocaleString('en-KE')}` : 'KES ••••••'}
          </Text>
          <Pressable
            onPress={() => setShowBalance((prev) => !prev)}
            style={({ pressed }) => [
              styles.eyeButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons
              name={showBalance ? 'eye' : 'eye-off'}
              size={22}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
        {heldBalance > 0 && (
          <View style={styles.heldRow}>
            <Ionicons name="lock-closed" size={14} color="rgba(255,255,255,0.7)" />
            <Text style={styles.heldText}>
              {showBalance ? `KES ${heldBalance.toLocaleString('en-KE')}` : 'KES ••••••'} held in active matches
            </Text>
          </View>
        )}
        <View style={styles.badgeRow}>
          <Badge label="Instant M-Pesa" tone="green" />
          <Badge label="Secure" tone="blue" />
        </View>
      </LinearGradient>

      {/* Tab selector */}
      <View style={[styles.tabBar, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        {(['deposit', 'withdraw', 'history'] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => { setTab(t); setMessage(null); }}
            style={[styles.tabBtn, tab === t && { backgroundColor: BrandColors.kickstakeRed + '22' }]}
          >
            <Text style={[styles.tabLabel, { color: tab === t ? BrandColors.kickstakeRed : colors.textSecondary }]}>
              {t === 'deposit' ? 'Deposit' : t === 'withdraw' ? 'Withdraw' : 'History'}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'deposit' && (
        <View style={styles.depositCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Deposit with M-Pesa</Text>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            You'll receive an STK push on your phone to approve.
          </Text>

          <View style={styles.spacer} />
          <Input
            label="M-Pesa phone number"
            placeholder="07XX XXX XXX"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            leftIcon={<Ionicons name="phone-portrait-outline" size={18} color={colors.textSecondary} />}
          />

          <View style={styles.spacer} />
          <Input
            label="Amount (KES)"
            placeholder="e.g. 500"
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
            leftIcon={<Ionicons name="cash-outline" size={18} color={colors.textSecondary} />}
          />

          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((a) => (
              <Pressable
                key={a}
                onPress={() => setAmount(String(a))}
                style={[styles.quickBtn, { backgroundColor: colors.backgroundSelected, borderColor: Number(amount) === a ? colors.primary : 'transparent' }]}
              >
                <Text style={{ color: Number(amount) === a ? colors.primary : colors.text, fontWeight: '700', fontSize: 13 }}>
                  {a}
                </Text>
              </Pressable>
            ))}
          </View>

          {message ? (
            <View style={[styles.messageBox, { backgroundColor: (message.type === 'success' ? BrandColors.green : BrandColors.red) + '1A' }]}>
              <Ionicons name={message.type === 'success' ? 'checkmark-circle' : 'alert-circle'} size={18} color={message.type === 'success' ? BrandColors.greenLight : BrandColors.red} />
              <Text style={[styles.messageText, { color: message.type === 'success' ? BrandColors.greenLight : BrandColors.red }]}>
                {message.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.spacer} />
          <Button title="Deposit now" onPress={deposit} loading={depositing} variant="primary" />
        </View>
      )}

      {tab === 'withdraw' && (
        <View style={styles.depositCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Withdraw to M-Pesa</Text>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            Funds will be sent to your M-Pesa number.
          </Text>

          {!settings?.withdrawalsEnabled && (
            <View style={[styles.messageBox, { backgroundColor: BrandColors.red + '1A', marginTop: 12 }]}>
              <Ionicons name="alert-circle" size={18} color={BrandColors.red} />
              <Text style={[styles.messageText, { color: BrandColors.red }]}>
                Withdrawals are currently disabled.
              </Text>
            </View>
          )}

          <View style={styles.spacer} />
          <Input
            label="M-Pesa phone number"
            placeholder="07XX XXX XXX"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            leftIcon={<Ionicons name="phone-portrait-outline" size={18} color={colors.textSecondary} />}
          />

          <View style={styles.spacer} />
          <Input
            label="Amount (KES)"
            placeholder={`Min ${settings?.withdrawalLimitMin ?? 50}`}
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
            leftIcon={<Ionicons name="cash-outline" size={18} color={colors.textSecondary} />}
          />

          {Number(amount) > 0 && (
            <View style={[styles.summaryBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Amount</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>KES {Number(amount).toLocaleString()}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Fee</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>KES {fee.toLocaleString()}</Text>
              </View>
              <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 8 }]}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>You receive</Text>
                <Text style={[styles.summaryValue, { color: BrandColors.green }]}>KES {net.toLocaleString()}</Text>
              </View>
            </View>
          )}

          {message ? (
            <View style={[styles.messageBox, { backgroundColor: (message.type === 'success' ? BrandColors.green : BrandColors.red) + '1A' }]}>
              <Ionicons name={message.type === 'success' ? 'checkmark-circle' : 'alert-circle'} size={18} color={message.type === 'success' ? BrandColors.greenLight : BrandColors.red} />
              <Text style={[styles.messageText, { color: message.type === 'success' ? BrandColors.greenLight : BrandColors.red }]}>
                {message.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.spacer} />
          <Button title="Withdraw" onPress={withdraw} loading={withdrawing} variant="primary" disabled={!settings?.withdrawalsEnabled} />
        </View>
      )}

      {tab === 'history' && (
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 16 }]}>Withdrawal history</Text>
          {withdrawalsLoading ? (
            <Loader text="Loading withdrawals..." />
          ) : withdrawals.length === 0 ? (
            <EmptyState
              icon={<Ionicons name="receipt-outline" size={36} color={colors.textSecondary} />}
              title="No withdrawals yet"
              message="Your withdrawal requests will appear here."
            />
          ) : (
            <View style={[styles.txList, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              {withdrawals.map((w) => (
                <WithdrawalRow key={w.id} w={w} />
              ))}
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>Transaction history</Text>
          {walletLoading ? (
            <Loader text="Loading transactions..." />
          ) : walletError ? (
            <EmptyState
              title="Couldn't load wallet"
              message="Check your connection."
              action={
                <Pressable onPress={() => refetchWallet()}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
                </Pressable>
              }
            />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={<Ionicons name="receipt-outline" size={36} color={colors.textSecondary} />}
              title="No transactions yet"
              message="Your deposits, entry fees, and winnings will appear here."
            />
          ) : (
            <View style={[styles.txList, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              {transactions.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} />
              ))}
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceHero: {
    borderRadius: Radius.xl,
    padding: 24,
    marginBottom: 16,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '600' },
  balanceValue: { fontSize: 40, marginTop: 4, letterSpacing: -1 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  heldRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  heldText: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  eyeButton: { padding: 4, borderRadius: 12 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tabBar: {
    flexDirection: 'row',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabLabel: { fontSize: 13, fontWeight: '700' },
  depositCard: {
    borderRadius: Radius.xl,
    padding: 20,
    backgroundColor: 'transparent',
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  sectionHint: { fontSize: 13, marginTop: 4 },
  spacer: { height: 12 },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  quickBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginTop: 16,
  },
  messageText: { fontSize: 13, fontWeight: '600', flex: 1 },
  summaryBox: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    marginTop: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 13, fontWeight: '600' },
  summaryValue: { fontSize: 14, fontWeight: '700' },
  txList: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginTop: 12,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  txIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 14, fontWeight: '700' },
  txDate: { fontSize: 12, marginTop: 2 },
  txRight: { alignItems: 'flex-end', gap: 4 },
  txAmount: { fontSize: 15 },
});
