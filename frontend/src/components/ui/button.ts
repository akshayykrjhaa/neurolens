const BASE =
  "inline-flex items-center justify-center rounded-lg px-5 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const buttonStyles = {
  primary: `${BASE} bg-teal text-white hover:bg-teal-deep`,
  secondary: `${BASE} border border-teal text-teal hover:bg-teal-wash`,
} as const;
