type PortAudioLib = {
  AudioIO: new (options: any) => any;
  SampleFormat16Bit: number;
};

export class Microphone {
  private input: any;

  static toArrayBuffer(audio: Buffer): ArrayBuffer {
    const view = Buffer.from(audio);
    return view.buffer.slice(
      view.byteOffset,
      view.byteOffset + view.byteLength,
    ) as ArrayBuffer;
  }

  constructor(
    private readonly sampleRate = 24000,
    private readonly channels = 1,
    private readonly framesPerBuffer = 256,
    private readonly maxQueue = 2,
    private readonly highwaterMark = 16384,
  ) {}

  async start(onData: (audio: Buffer) => void) {
    try {
      const module = await import("naudiodon");
      const portAudio = (module as any).default ?? module;
      const portAudioLib = portAudio as unknown as PortAudioLib;

      this.input = new portAudioLib.AudioIO({
        inOptions: {
          channelCount: this.channels,
          sampleFormat: portAudioLib.SampleFormat16Bit,
          sampleRate: this.sampleRate,
          deviceId: -1,
          framesPerBuffer: this.framesPerBuffer,
          maxQueue: this.maxQueue,
          highwaterMark: this.highwaterMark,
          closeOnError: false,
        },
      });

      this.input.on("data", (audio: Buffer) => {
        onData(audio);
      });

      this.input.on("error", (error: Error) => {
        console.error("Microphone error:", error);
      });

      this.input.start();
    } catch (error) {
      throw new Error(
        `Microphone could not be started. Install a working PortAudio binary for naudiodon. ${String(error)}`,
      );
    }
  }

  stop() {
    if (!this.input) return;

    this.input.quit();
    this.input = null;
  }
}
