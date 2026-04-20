declare module "asciinema-player" {
  interface PlayerInstance {
    dispose?: () => void;
  }

  interface PlayerModule {
    create: (src: string, container: HTMLElement, options?: Record<string, unknown>) => PlayerInstance;
  }

  const player: PlayerModule;
  export default player;
}
