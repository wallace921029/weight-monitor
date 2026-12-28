import confetti from "canvas-confetti";

export function celebrate() {
  const options = {
    colors: ["#0fa968", "#c6f22e", "#ff6b2c", "#ffc21f", "#1e96e8"],
    disableForReducedMotion: true,
    zIndex: 100,
  };

  confetti({ ...options, particleCount: 90, spread: 90, origin: { y: 0.7 } });
  for (const x of [0, 1]) {
    confetti({
      ...options,
      particleCount: 50,
      spread: 60,
      angle: x ? 120 : 60,
      origin: { x, y: 0.8 },
    });
  }
}
