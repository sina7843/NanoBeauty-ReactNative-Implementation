// LOCAL additions (DS-21): tokens that exist in the handover tokens.json (opacity, focus-ring) but are missing from the
// generated export `index.ts`. `index.ts` is copied verbatim from the handover (see scripts/check-sync.mjs), so these
// live here instead. Move them into the export when the design source emits them.
import { primitive } from './index';

export const opacity = {
  /** tokens.json `opacity-disabled`: disabled control fills and imagery, never text contrast. */
  disabled: 0.4,
  /** tokens.json `opacity-pressed-overlay`: ink overlay on pressed photos/cards. */
  pressedOverlay: 0.08,
  /** Filter-sheet grabber (`.nb-sheet` grabber at 50 %). */
  grabber: 0.5,
} as const;

/** LOCAL size additions (NF-31): `.nb-topbar__row` min-height. */
export const sizeLocal = { topBar: 52 } as const;

/**
 * bundle.js GIFT_TONES face colours (D-QA-05: colour faces until the clinic supplies artwork). Shared by the app's
 * GiftCard / GiftDesignPicker and the WEB-01 gift page (NG-API-7); the app pairs each with its icon.
 */
export const giftFaces = {
  birthday: '#65568A',
  thanks: '#1F6A6E',
  holiday: '#A8322D',
  love: '#8A5A12',
  congrats: '#463E55',
  selfcare: '#3C5A8A',
} as const;
export const giftFaceDefault = '#463E55';

/** tokens.json shadow `focus-ring`: a 2px ground gap, then a 2px solid focus colour (follows the radius). */
export const focusRing = {
  width: 2,
  light: { gap: primitive['porcelain-50'], ring: primitive['violet-600'] },
  dark: { gap: primitive['night-950'], ring: primitive['violet-300'] },
} as const;
