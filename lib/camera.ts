// Invalidate pending permission prompts whenever the designer closes.
export class SmileCamera {
  private stream: MediaStream | null = null;
  private version = 0;
  stop() {
    this.version++;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
  async open(
    devices: MediaDevices,
    onReady: (stream: MediaStream) => void,
    onFail: () => void,
  ) {
    this.stop();
    const id = this.version;
    try {
      const stream = await devices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "user" },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
      });
      if (id !== this.version) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      stream.getVideoTracks().forEach((t) =>
        t.addEventListener(
          "ended",
          () => {
            if (id === this.version) {
              this.stop();
              onFail();
            }
          },
          { once: true },
        ),
      );
      onReady(stream);
    } catch {
      if (id === this.version) {
        this.stop();
        onFail();
      }
    }
  }
}
export function fitPhoto(width: number, height: number) {
  const s = Math.min(1, 1440 / Math.max(width, height));
  return [
    Math.max(1, Math.round(width * s)),
    Math.max(1, Math.round(height * s)),
  ];
}
export function fitRegion(cx: number, cy: number, w: number, h: number) {
  return {
    x: Math.min(1 - w, Math.max(0, cx - w / 2)),
    y: Math.min(1 - h, Math.max(0, cy - h / 2)),
    w,
    h,
  };
}
