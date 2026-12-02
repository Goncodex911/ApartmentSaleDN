// Chuông báo thức bằng Web Audio API (Story 27.5 AC2): tự tạo tiếng bíp, không cần file âm thanh.
// Trình duyệt chỉ cho phát tiếng sau 1 lần chạm của người dùng → mở khóa ở lần chạm đầu tiên trong phiên.

const RING_EVERY_MS = 1500;
const AUTO_STOP_MS = 15_000;
let context: AudioContext | null = null;

/** Gọi trong sự kiện chạm / bấm. Lỗi (trình duyệt cũ, bị chặn) → bỏ qua êm, vẫn còn rung + hộp báo. */
export function unlockAlarmSound(): void {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
  } catch {
    context = null;
  }
}

function beep(audio: AudioContext, at: number) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 880;
  // Lên / xuống âm lượng nhanh để tiếng bíp không bị "tách"
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + 0.18);
}

/** Phát 3 nhịp ngắn, lặp tới khi gọi hàm dừng trả về; tự dừng sau 15 giây. */
export function playAlarm(): () => void {
  const audio = context;
  if (!audio || audio.state !== 'running') return () => undefined;
  const ring = () => [0, 0.25, 0.5].forEach((delay) => beep(audio, audio.currentTime + delay));
  ring();
  const repeat = setInterval(ring, RING_EVERY_MS);
  const autoStop = setTimeout(() => clearInterval(repeat), AUTO_STOP_MS);
  return () => {
    clearInterval(repeat);
    clearTimeout(autoStop);
  };
}
