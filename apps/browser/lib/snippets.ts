export type CodeTab = {
  id: string;
  label: string;
  code: string;
  /** Substring shown in the accent colour (the icon or package name). Display only: copying always gives the plain code. */
  accent?: string;
  /** Long raw data (the SVG): shown in a field a fixed 5 lines tall that wraps and scrolls, so it never sets the panel height. */
  scroll?: boolean;
};

export const PACKAGE = "@iq/iqons";

// Only the package managers an install of the packed package has been verified with.
export const installTabs = (): CodeTab[] => [
  { id: "pnpm", label: "pnpm", code: `pnpm add ${PACKAGE}`, accent: PACKAGE },
  { id: "npm", label: "npm", code: `npm install ${PACKAGE}`, accent: PACKAGE },
];
