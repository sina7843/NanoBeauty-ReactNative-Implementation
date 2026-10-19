import { elevation, themes, type ColorRole } from '@nano/design-tokens';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';
import { resolveTypography, strongFace, type TypographyName } from './fonts';

export type Scheme = 'light' | 'dark';
export type Colors = Record<ColorRole, string>;

export interface Theme {
  scheme: Scheme;
  colors: Colors;
  type: (name: TypographyName) => TextStyle;
  strong: TextStyle;
  /** Brand font faces loaded before the app rendered (all six; see fonts.ts). */
  fonts: ReadonlySet<string>;
  elevation: { card: object; overlay: object };
}

const ThemeContext = createContext<Theme | null>(null);

export function makeTheme(scheme: Scheme, fonts: ReadonlySet<string>, scale = 1): Theme {
  const cache = new Map<TypographyName, TextStyle>();
  const scaled = (style: TextStyle): TextStyle =>
    scale === 1 ? style : { ...style, fontSize: style.fontSize ? style.fontSize * scale : style.fontSize, lineHeight: style.lineHeight ? style.lineHeight * scale : style.lineHeight };
  return {
    scheme,
    colors: themes[scheme],
    type: (name) => {
      let style = cache.get(name);
      if (!style) cache.set(name, (style = scaled(resolveTypography(name))));
      return style;
    },
    strong: strongFace(),
    fonts,
    elevation: { card: elevation.card[scheme], overlay: elevation.overlay[scheme] },
  };
}

/**
 * Light/dark follow the OS appearance (no in-app switch at launch). `scheme` overrides it only for the
 * dev component showcase. Colours are the brand tokens; Android dynamic colour is never consulted.
 */
const NO_FONTS: ReadonlySet<string> = new Set();

export function ThemeProvider({
  children,
  fonts = NO_FONTS,
  scheme: forced,
}: {
  children: ReactNode;
  fonts?: ReadonlySet<string>;
  scheme?: Scheme;
}) {
  const system = useColorScheme();
  const scheme: Scheme = forced ?? (system === 'dark' ? 'dark' : 'light');
  const theme = useMemo(() => makeTheme(scheme, fonts), [scheme, fonts]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/**
 * STF-07 "Preview as" (N-STF-9): the customer component in Light, Dark or Large text, inside a staff screen. Keeps
 * the loaded brand fonts; Large text scales every style by `scale` (the OS text size still applies on top).
 */
export function PreviewTheme({ scheme, scale = 1, children }: { scheme: Scheme; scale?: number; children: ReactNode }) {
  const parent = useTheme();
  const theme = useMemo(() => makeTheme(scheme, parent.fonts, scale), [scheme, parent.fonts, scale]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}
