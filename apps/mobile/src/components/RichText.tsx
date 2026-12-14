import { router, type Href } from 'expo-router';
import { Linking, Text as RNText } from 'react-native';
import { Text, type NanoTextProps } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';

/**
 * The SimpleTextEditor markup (DS README: "plain text with bold, lists and links"): `**bold**` and `[label](url)`;
 * lists are plain "• " lines. Customer screens render it with RichText, so no marker ever shows (R5-DEV-5).
 */
export type RichSpan = { text: string; bold?: boolean; href?: string };

const TOKEN = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

/** Only https links and in-app paths ("/treatments/hifu", not "//host"); anything else is shown as plain text. */
export function safeHref(url: string): string | undefined {
  return /^https:\/\/[^\s/]+/i.test(url) || /^\/(?![/\\])/.test(url) ? url : undefined;
}

export function parseRich(src: string, bold = false): RichSpan[] {
  const out: RichSpan[] = [];
  const push = (span: RichSpan) => {
    if (span.text) out.push(bold ? { ...span, bold: true } : span);
  };
  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    push({ text: src.slice(last, m.index) });
    if (m[1] !== undefined) {
      for (const inner of parseRich(m[1], true)) push(inner);
    } else {
      const href = safeHref(m[3]!);
      const label = m[2]!.replace(/\*\*/g, '');
      push(href ? { text: label, href } : { text: label });
    }
    last = m.index! + m[0].length;
  }
  push({ text: src.slice(last) });
  return out;
}

/** The text without markup, for places that can only show a plain string (row titles, labels). */
export function plainText(src: string): string {
  return parseRich(src)
    .map((s) => s.text)
    .join('');
}

function open(href: string) {
  if (href.startsWith('/')) router.push(href as Href);
  else Linking.openURL(href).catch(() => undefined);
}

/** Text that renders `**bold**` as Sora SemiBold and `[label](url)` as a tappable primary link (role "link"). */
export function RichText({ children, ...props }: Omit<NanoTextProps, 'children'> & { children: string }) {
  const { colors, strong } = useTheme();
  const spans = parseRich(children);
  if (spans.every((s) => !s.bold && !s.href)) return <Text {...props}>{children}</Text>;
  return (
    <Text {...props}>
      {spans.map((s, i) =>
        s.href ? (
          <RNText key={i} accessibilityRole="link" onPress={() => open(s.href!)} style={[strong, { color: colors.primary, textDecorationLine: 'underline' }]}>
            {s.text}
          </RNText>
        ) : s.bold ? (
          <RNText key={i} style={strong}>
            {s.text}
          </RNText>
        ) : (
          s.text
        ),
      )}
    </Text>
  );
}
