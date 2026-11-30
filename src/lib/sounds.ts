import {
  createAudioPlayer,
  type AudioPlayer,
} from 'expo-audio';

type SoundName =
  | 'join_match'
  | 'ready'
  | 'start_match'
  | 'submit_result'
  | 'match_win'
  | 'deposit_success'
  | 'withdrawal_success'
  | 'transaction_failed';

const SOUNDS: Record<SoundName, any> = {
  join_match: require('@/assets/sounds/join.mp3'),
  ready: require('@/assets/sounds/ready.mp3'),
  start_match: require('@/assets/sounds/start.mp3'),
  submit_result: require('@/assets/sounds/submit.mp3'),
  match_win: require('@/assets/sounds/win.mp3'),
  deposit_success: require('@/assets/sounds/deposit.mp3'),
  withdrawal_success: require('@/assets/sounds/withdraw.mp3'),
  transaction_failed: require('@/assets/sounds/failed.mp3'),
};

const cache = new Map<SoundName, AudioPlayer>();

function loadSound(name: SoundName): AudioPlayer | null {
  const existing = cache.get(name);

  if (existing) {
    return existing;
  }

  try {
    const source = SOUNDS[name];

    if (!source) {
      return null;
    }

    const player = createAudioPlayer(source);

    cache.set(name, player);

    return player;
  } catch {
    return null;
  }
}

export async function playSound(name: SoundName): Promise<void> {
  try {
    const player = loadSound(name);

    if (!player) {
      return;
    }

    player.seekTo(0);
    player.play();
  } catch {
    // Ignore audio errors so sound failures never crash the app.
  }
}

export function unloadAllSounds(): void {
  for (const player of cache.values()) {
    try {
      player.remove();
    } catch {
      // Ignore cleanup errors.
    }
  }

  cache.clear();
}
