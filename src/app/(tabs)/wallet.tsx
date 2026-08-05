/**
 * Wallet — balance, M-Pesa STK Push deposit, transaction history (real API).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { walletApi } from '@/api';
import { extractError } from '@/api/client';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { MoneyText } from '@/components/ui/MoneyText';
import { Badge } from '@/components/ui/Badge';
import type { Transaction } from '@/api/types';

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000];

const TX_META: Record<string, { label: string; tone: 'green' | 'gold' | 'red' | 'blue' | 'neutral'; icon: string }> = {
  DEPOSIT: { label: 'Deposit', tone: 'green', icon: 'arrow-down-circle' },
  WITHDRAWAL: { label: 'Withdrawal', tone: 'red', icon: 'arrow-up-circle' },
  ENTRY_FEE: { label: 'Entry fee', tone: 'red', icon: 'ticket-outline' },
  PRIZE: { label: 'Prize', tone: 'gold', icon: 'trophy-outline' },
  REFUND: { label: 'Refund', tone: 'blue', icon: 'refresh-circle' },
};

function TransactionRow({ tx }: { tx: Transaction }) {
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

export default function WalletScreen() {
  const colors = useTheme();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [depositing, setDepositing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => walletApi.get(),
  });

  const balance = data?.data.balance ?? 0;
  const transactions = data?.data.transactions ?? [];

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
    } catch (e) {
      setMessage({ type: 'error', text: extractError(e, 'Deposit failed') });
    } finally {
      setDepositing(false);
    }
  };

  return (
    <Screen
      header={<Header title="Wallet" subtitle="M-Pesa powered" showBalance />}
    >
      {/* Balance hero */}
      <LinearGradient colors={[BrandColors.navy, BrandColors.navyLighter]} style={styles.balanceHero}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        <MoneyText amount={balance} variant="green" style={styles.balanceValue} />
        <View style={styles.balanceRow}>
          <Badge label="Instant M-Pesa" tone="green" />
          <Badge label="Secure" tone="blue" />
        </View>
      </LinearGradient>

      {/* Deposit */}
      <View style={styles.depositCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>💰 Deposit with M-Pesa</Text>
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
              style={[styles.quickBtn, { backgroundColor: colors.backgroundSelected, borderColor: amount === String(a) ? colors.primary : 'transparent' }]}
            >
              <Text style={{ color: amount === String(a) ? colors.primary : colors.text, fontWeight: '700', fontSize: 13 }}>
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
        <Button title="Deposit now" onPress={deposit} loading={depositing} variant="green" />
      </View>

      {/* Transactions */}
      <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>📋 Transaction history</Text>

      {isLoading ? (
        <Loader text="Loading transactions..." />
      ) : isError ? (
        <EmptyState
          title="Couldn't load wallet"
          message="Check your connection."
          action={
            <Pressable onPress={() => refetch()}>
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
  balanceRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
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

