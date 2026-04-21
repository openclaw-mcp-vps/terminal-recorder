declare module "asciinema-player" {
  type PlayerOptions = {
    autoPlay?: boolean;
    fit?: "width" | "height" | "both" | "none";
    preload?: boolean;
    poster?: string;
    theme?: string;
  };

  type PlayerInstance = {
    dispose?: () => void;
  };

  export function create(
    src: string,
    element: HTMLElement,
    options?: PlayerOptions
  ): PlayerInstance;

  const asciinemaPlayer: {
    create: typeof create;
  };

  export default asciinemaPlayer;
}
