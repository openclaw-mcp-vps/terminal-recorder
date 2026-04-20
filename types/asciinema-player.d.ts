declare module "asciinema-player" {
  type CreateOptions = {
    autoPlay?: boolean;
    preload?: boolean;
    fit?: "width" | "height" | "both" | "none";
    terminalFontSize?: string;
  };

  type PlayerHandle = {
    dispose?: () => void;
  };

  const AsciinemaPlayer: {
    create: (src: string, element: HTMLElement, options?: CreateOptions) => PlayerHandle;
  };

  export default AsciinemaPlayer;
}
