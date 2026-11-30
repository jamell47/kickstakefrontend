/**
 * RoomCodeModal — "Room Code Detected" confirmation modal (Step 4).
 *
 * When the app returns to foreground and the clipboard contains a valid
 * room code, this modal is shown with the detected code and a
 * Cancel / Send action. Sending calls the backend to deliver the code
 * to the opponent.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRoomCode } from '@/lib/room-code';

interface RoomCodeModalProps {
  visible: boolean;
  code: string;
  onCancel: () => void;
  onSend: (code: string) => void;
  sending?: boolean;
}

export function RoomCodeModal({ visible, code, onCancel, onSend, sending }: RoomCodeModalProps) {
  const colors = useTheme();

  return (
    <Modal visible={visible} onClose={onCancel} closeOnBackdropPress={!sending} width="88%">
      <View style={styles.wrap}>
        <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.hero}>
          <View style={styles.iconWrap}>
            <Ionicons name="scan-outline" size={30} color="#FFF" />
          </View>
          <Text style={styles.title}>Room Code Detected</Text>
          <Text style={styles.subtitle}>
            We found a room code on your clipboard. Send it to your opponent?
          </Text>
        </LinearGradient>

        <View style={styles.codeBox}>
          <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>eFootball Room Code</Text>
          <Text style={[styles.code, { color: colors.text }]}>{formatRoomCode(code)}</Text>
        </View>

        <View style={styles.actions}>
          <View style={styles.actionBtn}>
            <Button title="Cancel" variant="outline" onPress={onCancel} disabled={sending} />
          </View>
          <View style={styles.actionBtn}>
<Button
              title="Send to opponent"
              variant="gold"
              loading={sending}
              onPress={() => onSend(code)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 4 },
  hero: {
    padding: 20,
    alignItems: 'center',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  subtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  codeBox: {
    padding: 20,
    alignItems: 'center',
  },
  codeLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  code: { fontSize: 32, fontWeight: '900', letterSpacing: 4, marginTop: 6, fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingBottom: 20 },
  actionBtn: { flex: 1 },
});
