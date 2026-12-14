import { radius, space } from '@nano/design-tokens';
import { Children, isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Image, PanResponder, StyleSheet, TextInput, View, type ImageSourcePropType } from 'react-native';
import { t } from '../i18n';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { Badge, type Tone } from './Badge';
import { Banner } from './Banner';
import { Button, IconButton } from './Button';
import { Switch } from './Field';
import { Icon, type IconName } from './Icon';
import { FocusPressable, pressFeedback } from './press';
import { Skeleton } from './Status';
import { useColumns } from './grid';

// Staff design-system components (NG-DS-18): props and copy mirror design-system/components/<Name> (README,
// bundle.js, bundle.css). Customer screens never use them.

/**
 * EditConflict: a save came back with a newer version. Nothing is overwritten: the editor reviews theirs, and can
 * keep a copy of their own edits first. `who`/`when` come from the server's 409; without them the title says so.
 */
export function EditConflict({ who, when, onReview, onCopy }: { who?: string; when?: string; onReview: () => void; onCopy?: () => void }) {
  const title = when ? t('kit.conflict.title', { who: who ?? t('kit.conflict.someone'), when }) : t('kit.conflict.unknown');
  return (
    <Banner
      tone="warning"
      title={title}
      action={
        <>
          <Button variant="secondary" size="sm" onPress={onReview}>
            {t('kit.conflict.review')}
          </Button>
          {onCopy ? (
            <Button variant="tertiary" size="sm" onPress={onCopy}>
              {t('kit.conflict.copy')}
            </Button>
          ) : null}
        </>
      }
    >
      {t('kit.conflict.body')}
    </Banner>
  );
}

/** A FormSection child that spans both columns (rich editors, chip groups, the price-type control; R4-DS-3). */
export function FullRow({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/**
 * FormSection (`.nb-fsec`): a titled, collapsible part of a long staff form. The header is a button with
 * `expanded`; `summary` shows while collapsed; `error` (red border + text) or `complete` sit in the header.
 * `columns={2}` lays the body out in two columns (tablet, D39).
 */
export function FormSection({
  title,
  summary,
  open: initiallyOpen = true,
  error,
  complete,
  columns = 1,
  onNavigate,
  children,
}: {
  title: string;
  summary?: string;
  open?: boolean;
  error?: string;
  complete?: boolean;
  columns?: 1 | 2;
  /** A section that lives on its own screen (STF-03 FAQ): caret-right, the summary always shows, no body (R4-STF-9). */
  onNavigate?: () => void;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(initiallyOpen && !onNavigate);
  // R4-STF-9: a section that gets an error opens itself, so the field with the problem is visible.
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error && !onNavigate) setOpen(true);
  }
  // TAB boards: repeat(2, minmax(0, 1fr)), gap 12 — exact cell widths, an odd last field stays one column (R4-DS-3).
  const grid = useColumns(2, space['3'], '48%');
  const status = error ? (
    <View style={styles.inline}>
      <Icon name="warning-circle" size={16} tone="danger" />
      <Text variant="caption" tone="danger">
        {error}
      </Text>
    </View>
  ) : complete ? (
    <View style={styles.inline}>
      <Icon name="check-circle" size={16} tone="success" />
      <Text variant="caption" tone="success">
        {t('kit.form.complete')}
      </Text>
    </View>
  ) : null;
  const items = Children.toArray(children);
  return (
    <View style={[styles.fsec, { backgroundColor: colors.surface, borderColor: error ? colors.danger : colors.line }]}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityState={onNavigate ? undefined : { expanded: open }}
        accessibilityLabel={[title, !open ? summary : null, error, complete && !error ? t('kit.form.complete') : null].filter(Boolean).join(', ')}
        onPress={() => (onNavigate ? onNavigate() : setOpen(!open))}
        {...pressFeedback(styles.fsecHead, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
      >
        <View style={styles.fsecTitles}>
          <Text variant="headline">{title}</Text>
          {(!open || onNavigate) && summary ? (
            <Text variant="caption" tone="inkMuted">
              {summary}
            </Text>
          ) : null}
        </View>
        {status}
        <Icon name={onNavigate ? 'caret-right' : open ? 'caret-up' : 'caret-down'} size={18} tone="inkMuted" />
      </FocusPressable>
      {open ? (
        <View style={styles.fsecBody}>
          {columns === 2 ? (
            <View testID="fsec-body" style={styles.fsecTwo} onLayout={grid.onLayout}>
              {items.map((child, i) => (
                <View key={i} style={isValidElement(child) && child.type === FullRow ? styles.fsecFull : grid.cell}>
                  {child}
                </View>
              ))}
            </View>
          ) : (
            children
          )}
        </View>
      ) : null}
    </View>
  );
}

export type ImagePickerState = 'empty' | 'uploading' | 'uploaded' | 'small' | 'rights' | 'alt';
const PICK_MSG: Partial<Record<ImagePickerState, 'warning' | 'danger'>> = { small: 'warning', rights: 'danger', alt: 'warning' };

/**
 * ImagePicker (`.nb-pick`): add or replace a photo. A photo can't be published until its rights are confirmed and it
 * has alt text; `small` warns below 1,050 px. `onPress` opens the library / picker; `progress` is 0–100 while uploading.
 */
export function ImagePicker({
  source,
  state = source ? 'uploaded' : 'empty',
  label = t('kit.pick.label'),
  alt,
  ratio = 16 / 10,
  progress,
  width,
  onPress,
}: {
  source?: ImageSourcePropType | null;
  state?: ImagePickerState;
  label?: string;
  alt?: string | null;
  ratio?: number;
  progress?: number;
  /** Pixel width of the chosen image, for the `small` message. */
  width?: number;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const tone = PICK_MSG[state];
  const message =
    state === 'small' ? t('kit.pick.small', { width: width ?? 640 }) : state === 'rights' ? t('kit.pick.rights') : state === 'alt' ? t('kit.pick.altMissing') : null;
  const frame = [
    styles.pick,
    { aspectRatio: ratio, backgroundColor: colors.surfaceMuted },
    state === 'empty'
      ? { borderStyle: 'dashed' as const, borderColor: colors.lineStrong, borderWidth: 1.5 }
      : state === 'rights'
        ? { borderColor: colors.danger, borderWidth: 2 }
        : { borderColor: colors.line, borderWidth: 1.5 },
  ];
  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      <FocusPressable accessibilityRole="button" accessibilityLabel={state === 'empty' ? `${label}, ${t('kit.pick.add')}` : label} disabled={!onPress} onPress={onPress} style={frame}>
        {state === 'empty' || !source ? (
          <View style={styles.pickEmpty}>
            <Icon name="upload-simple" size={24} />
            <Text variant="label">{t('kit.pick.add')}</Text>
            <Text variant="caption" tone="inkMuted" style={styles.center}>
              {t('kit.pick.hint')}
            </Text>
          </View>
        ) : (
          <Image source={source} accessible={false} resizeMode="cover" style={[styles.fillImage, state === 'uploading' && { opacity: 0.5 }]} />
        )}
        {/* A bar only when a real percentage is known; never a made-up one (N-SEL-15). */}
        {state === 'uploading' && typeof progress === 'number' ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('kit.pick.progress')}
            accessibilityValue={{ min: 0, max: 100, now: progress }}
            style={[styles.progress, { backgroundColor: colors.surface }]}
          >
            <View style={{ width: `${Math.max(0, Math.min(100, progress))}%`, height: '100%', backgroundColor: colors.primary }} />
          </View>
        ) : null}
      </FocusPressable>
      {state !== 'empty' ? (
        <Text variant="caption" tone="inkMuted">
          {alt ? t('kit.pick.alt', { alt }) : t('kit.pick.noAlt')}
        </Text>
      ) : null}
      {tone && message ? (
        <View style={styles.message}>
          <Icon name="warning-circle" size={16} tone={tone} />
          <Text variant="caption" tone={tone} style={styles.flex}>
            {message}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** MediaTile (`.nb-media`): one photo in the media library grid with its readiness badges. */
export function MediaTile({
  source,
  name,
  rights = true,
  alt = true,
  selected,
  onPress,
}: {
  source?: ImageSourcePropType | null;
  name: string;
  rights?: boolean;
  alt?: boolean;
  selected?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const words = [!rights && t('kit.media.rights'), !alt && t('kit.media.alt'), rights && alt && t('kit.media.ready')].filter(Boolean).join(', ');
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={`${name}, ${words}`}
      onPress={onPress}
      style={[
        styles.media,
        selected
          ? { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.surfaceTint }
          : { borderColor: colors.line, borderWidth: 1.5, backgroundColor: colors.surface },
      ]}
    >
      <View style={[styles.mediaImg, { backgroundColor: colors.surfaceMuted }]}>
        {source ? <Image source={source} accessible={false} resizeMode="cover" style={styles.fillImage} /> : <Icon name="image" size={24} tone="inkMuted" />}
      </View>
      <Text variant="caption" strong numberOfLines={1}>
        {name}
      </Text>
      <View style={styles.badges}>
        {!rights ? (
          <Badge tone="danger" icon="warning-circle">
            {t('kit.media.rights')}
          </Badge>
        ) : null}
        {!alt ? (
          <Badge tone="warning" icon="warning">
            {t('kit.media.alt')}
          </Badge>
        ) : null}
        {rights && alt ? <Badge tone="success">{t('kit.media.ready')}</Badge> : null}
      </View>
    </FocusPressable>
  );
}

/**
 * SettingRow (`.nb-set`): one rule on the clinic settings screens. `kind` toggle (Switch), value (text + chevron,
 * `onPress` opens the editor) or stepper (− value unit +). `locked` = "Owner only" or a reason; `changed` = amber
 * dot and tint until saved.
 */
export function SettingRow({
  label,
  detail,
  kind = 'toggle',
  value,
  checked = false,
  unit,
  locked,
  changed,
  min,
  max,
  onToggle,
  onStep,
  onPress,
  disabled,
}: {
  label: string;
  detail?: string;
  kind?: 'toggle' | 'value' | 'stepper';
  value?: string | number;
  checked?: boolean;
  unit?: string;
  locked?: boolean | string;
  changed?: boolean;
  min?: number;
  max?: number;
  onToggle?: (next: boolean) => void;
  onStep?: (next: number) => void;
  onPress?: () => void;
  /** Read-only (offline, a stale copy): shown but can't be changed. */
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const n = typeof value === 'number' ? value : Number(value ?? 0);
  const text = (
    <View style={styles.flex}>
      <View style={styles.inline}>
        <Text variant="body" strong style={styles.shrink}>
          {label}
        </Text>
        {changed ? <View accessible accessibilityRole="image" accessibilityLabel={t('kit.set.changed')} style={[styles.dot, { backgroundColor: colors.warning }]} /> : null}
      </View>
      {detail ? (
        <Text variant="caption" tone="inkMuted">
          {detail}
        </Text>
      ) : null}
    </View>
  );
  const row = [styles.set, changed && { backgroundColor: colors.warningSoft }];
  if (locked) {
    const reason = locked === true ? t('kit.set.owner') : locked;
    return (
      <View style={row} accessible accessibilityLabel={[label, detail, reason].filter(Boolean).join(', ')}>
        {text}
        <View style={styles.inline}>
          <Icon name="lock" size={16} tone="inkMuted" />
          <Text variant="caption" tone="inkMuted">
            {reason}
          </Text>
        </View>
      </View>
    );
  }
  if (kind === 'toggle') {
    // The design-system Switch row carries label/detail itself; the changed dot sits on the row tint.
    return (
      <View style={[row, styles.setToggle]}>
        <Switch label={label} detail={detail} value={checked} onValueChange={onToggle} disabled={disabled} />
        {changed ? <View accessible accessibilityRole="image" accessibilityLabel={t('kit.set.changed')} style={[styles.dot, styles.dotCorner, { backgroundColor: colors.warning }]} /> : null}
      </View>
    );
  }
  if (kind === 'stepper') {
    return (
      <View style={row}>
        {text}
        <View style={styles.inline}>
          <IconButton icon="minus" variant="outline" label={t('kit.set.decrease', { label })} disabled={disabled || (min != null && n <= min)} onPress={() => onStep?.(n - 1)} />
          <Text variant="body" strong style={styles.tabular} accessibilityLiveRegion="polite">
            {unit ? `${value} ${unit}` : String(value ?? '')}
          </Text>
          <IconButton icon="plus" variant="outline" label={t('kit.set.increase', { label })} disabled={disabled || (max != null && n >= max)} onPress={() => onStep?.(n + 1)} />
        </View>
      </View>
    );
  }
  const content = (
    <>
      {text}
      <View style={styles.inline}>
        <Text variant="body" tone="inkMuted">
          {unit ? `${value} ${unit}` : String(value ?? '')}
        </Text>
        <Icon name="caret-right" size={18} tone="inkMuted" />
      </View>
    </>
  );
  return onPress && !disabled ? (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={[label, unit ? `${value} ${unit}` : value, changed ? t('kit.set.changed') : null].filter((x) => x != null && x !== '').join(', ')}
      onPress={onPress}
      {...pressFeedback(row, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
    >
      {content}
    </FocusPressable>
  ) : (
    <View style={row}>{content}</View>
  );
}

export interface ReorderItem {
  key: string;
  title: string;
  subtitle?: string | null;
}

/**
 * ReorderList (`.nb-reorder`): order categories, Home offers or FAQ items. Every row has Move up / Move down (screen
 * reader and switch users); dragging the dots-six-vertical handle is the optional shortcut. The lifted row casts the
 * overlay shadow and a primary line marks where it will drop. `onMove(from, to)` gets the final indexes once.
 */
export function ReorderList({
  items,
  onMove,
  disabled,
  trailing,
}: {
  items: ReorderItem[];
  onMove: (from: number, to: number) => void;
  disabled?: boolean;
  /** Extra per-row control after the arrows (e.g. Remove). */
  trailing?: (item: ReorderItem, index: number) => ReactNode;
}) {
  const { colors, elevation } = useTheme();
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const rowHeight = useRef(60);
  const dy = useMemo(() => new Animated.Value(0), []);
  // The drag handlers must stay the same object for a whole gesture, so they read the latest props through refs.
  const latest = useRef({ count: items.length, onMove });
  useEffect(() => {
    latest.current = { count: items.length, onMove };
  });
  const handlers = useMemo<DragHandlers>(() => {
    const target = (index: number, moved: number) => Math.max(0, Math.min(latest.current.count - 1, index + Math.round(moved / rowHeight.current)));
    return {
      start: (index) => {
        dy.setValue(0);
        setDrag({ from: index, to: index });
      },
      move: (index, moved) => {
        dy.setValue(moved);
        const to = target(index, moved);
        setDrag((d) => (d && d.to !== to ? { from: index, to } : d));
      },
      end: (index, moved) => {
        dy.setValue(0);
        setDrag(null);
        const to = moved == null ? index : target(index, moved);
        if (to !== index) latest.current.onMove(index, to);
      },
    };
  }, [dy]);
  return (
    <View accessibilityRole="list" accessibilityLabel={t('kit.reorder.label')} style={[styles.reorder, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {items.map((item, i) => {
        const lifted = drag?.from === i;
        const dropLine = drag && drag.to === i && drag.from !== i;
        return (
          <Animated.View
            key={item.key}
            onLayout={
              i === 0
                ? (e) => {
                    rowHeight.current = e.nativeEvent.layout.height || 60;
                  }
                : undefined
            }
            style={[
              styles.reorderItem,
              { backgroundColor: lifted ? colors.surfaceRaised : colors.surface },
              i > 0 && { borderTopWidth: 1, borderTopColor: colors.line },
              dropLine && { borderTopWidth: 3, borderTopColor: colors.primary },
              lifted && [elevation.overlay, styles.lifted, { transform: [{ translateY: dy }] }],
            ]}
          >
            <DragHandle index={i} disabled={!!disabled} handlers={handlers} />
            <View style={styles.flex}>
              <Text variant="body" strong>
                {`${i + 1}. ${item.title}`}
              </Text>
              {item.subtitle ? (
                <Text variant="caption" tone="inkMuted">
                  {item.subtitle}
                </Text>
              ) : null}
            </View>
            <IconButton icon="arrow-up" label={t('kit.reorder.up', { title: item.title })} disabled={disabled || i === 0} onPress={() => onMove(i, i - 1)} />
            <IconButton icon="arrow-down" label={t('kit.reorder.down', { title: item.title })} disabled={disabled || i === items.length - 1} onPress={() => onMove(i, i + 1)} />
            {trailing?.(item, i)}
          </Animated.View>
        );
      })}
    </View>
  );
}

type DragHandlers = { start: (index: number) => void; move: (index: number, dy: number) => void; end: (index: number, dy: number | null) => void };

/** The dots-six-vertical grip: hidden from screen readers (they use Move up / Move down). Keeps the gesture once started. */
function DragHandle({ index, disabled, handlers }: { index: number; disabled: boolean; handlers: DragHandlers }) {
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        // The surrounding ScrollView can't take the gesture over once the row is lifted.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => handlers.start(index),
        onPanResponderMove: (_e, g) => handlers.move(index, g.dy),
        onPanResponderRelease: (_e, g) => handlers.end(index, g.dy),
        onPanResponderTerminate: () => handlers.end(index, null),
      }),
    [index, disabled, handlers],
  );
  return (
    <View
      {...responder.panHandlers}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      testID={`reorder-handle-${index}`}
      style={styles.handle}
    >
      <Icon name="dots-six-vertical" size={20} tone={disabled ? 'inkDisabled' : 'inkMuted'} />
    </View>
  );
}

/** Moves one entry of a list (ReorderList `onMove`). */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it as T);
  return next;
}

/**
 * SimpleTextEditor (`.nb-editor`): plain text for descriptions, FAQ answers, policies and replies, with a character
 * counter against `max`. The toolbar (DS: Bold, Bulleted list, Add link) writes `**bold**`, "• " lines and
 * `[label](https://…)`; customer screens render that markup with RichText (R5-DEV-5).
 */
export function SimpleTextEditor({
  label,
  value,
  onChangeText,
  max = 600,
  error,
  rows = 5,
  disabled,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  max?: number;
  error?: string;
  rows?: number;
  disabled?: boolean;
}) {
  const { colors, type } = useTheme();
  const [selection, setSelection] = useState({ start: value.length, end: value.length });
  // Set once after a toolbar edit so the cursor lands inside the new markup; native owns the selection otherwise.
  const [placed, setPlaced] = useState<{ start: number; end: number }>();
  const over = value.length > max;
  const bullet = () => {
    const lineStart = value.lastIndexOf('\n', Math.max(0, selection.start - 1)) + 1;
    if (value.startsWith('• ', lineStart)) return;
    onChangeText(value.slice(0, lineStart) + '• ' + value.slice(lineStart));
  };
  // Wraps the selection: Bold `**sel**` (cursor inside when nothing is selected); Add link `[sel](https://)` with
  // "https://" selected, so pasting the address replaces it (cursor in the label when nothing is selected).
  const wrap = (kind: 'bold' | 'link') => {
    const { start, end } = selection;
    const sel = value.slice(start, end);
    const [before, after] = kind === 'bold' ? ['**', '**'] : ['[', '](https://)'];
    onChangeText(value.slice(0, start) + before + sel + after + value.slice(end));
    const inLabel = start + before.length;
    if (kind === 'bold' || !sel) setPlaced({ start: inLabel, end: inLabel + sel.length });
    else setPlaced({ start: inLabel + sel.length + 2, end: inLabel + sel.length + after.length - 1 });
  };
  return (
    <View style={styles.field}>
      <Text variant="label" tone={disabled ? 'inkDisabled' : 'ink'}>
        {label}
      </Text>
      <View style={[styles.editor, { backgroundColor: colors.surface, borderColor: error ? colors.danger : colors.lineStrong, borderWidth: error ? 2 : 1.5 }]}>
        <View accessibilityRole="toolbar" accessibilityLabel={t('kit.editor.toolbar')} style={[styles.editorBar, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.line }]}>
          <IconButton icon="text-b" label={t('kit.editor.bold')} disabled={disabled} onPress={() => wrap('bold')} />
          <IconButton icon="list-bullets" label={t('kit.editor.list')} disabled={disabled} onPress={bullet} />
          <IconButton icon="link" label={t('kit.editor.link')} disabled={disabled} onPress={() => wrap('link')} />
        </View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          selection={placed}
          onSelectionChange={(e) => {
            setSelection(e.nativeEvent.selection);
            setPlaced(undefined);
          }}
          multiline
          editable={!disabled}
          accessibilityLabel={label}
          accessibilityHint={error}
          aria-invalid={!!error}
          textAlignVertical="top"
          style={[type('body'), styles.editorArea, { fontSize: 16, lineHeight: 24, minHeight: rows * 24 + space['3'] * 2, color: disabled ? colors.inkDisabled : colors.ink }]}
        />
      </View>
      <View style={styles.editorFoot}>
        {error ? (
          <View style={[styles.message, styles.flex]} accessibilityLiveRegion="assertive">
            <Icon name="warning-circle" size={16} tone="danger" />
            <Text variant="caption" tone="danger" style={styles.flex}>
              {error}
            </Text>
          </View>
        ) : (
          <View style={styles.flex} />
        )}
        <Text variant="caption" tone={over ? 'danger' : 'inkMuted'} style={styles.tabular} accessibilityLabel={t('kit.editor.count', { n: value.length, max })}>
          {`${value.length} / ${max}`}
        </Text>
      </View>
    </View>
  );
}

/**
 * StatTile (`.nb-stat`): one number with change against the last period (always written with an arrow, never colour
 * alone) and a small bar history, the last bar highlighted. `empty` says "No data yet"; `loading` is a skeleton.
 */
export function StatTile({
  label,
  value,
  change,
  trend = 'up',
  bars = [],
  state = 'ready',
  period = t('kit.stat.period'),
}: {
  label: string;
  value?: string;
  change?: string;
  trend?: 'up' | 'down';
  bars?: number[];
  state?: 'ready' | 'empty' | 'loading';
  period?: string;
}) {
  const { colors } = useTheme();
  const box = [styles.stat, { backgroundColor: colors.surface, borderColor: colors.line }];
  if (state === 'loading') {
    return (
      <View style={box}>
        <Skeleton lines={2} media={false} />
      </View>
    );
  }
  const top = Math.max(1, ...bars);
  const tone = trend === 'up' ? 'success' : 'danger';
  return (
    <View style={box} accessible accessibilityLabel={[label, state === 'empty' ? t('kit.stat.empty') : value, change ? `${t(trend === 'up' ? 'kit.stat.up' : 'kit.stat.down', { change })} ${period}` : null].filter(Boolean).join(', ')}>
      <Text variant="caption" tone="inkMuted">
        {label}
      </Text>
      {state === 'empty' ? (
        <Text variant="body" tone="inkMuted">
          {t('kit.stat.empty')}
        </Text>
      ) : (
        <>
          <Text variant="amount" style={styles.tabular}>
            {value}
          </Text>
          {change ? (
            <View style={styles.inline}>
              <Icon name={trend === 'up' ? 'arrow-up' : 'arrow-down'} size={14} tone={tone} />
              <Text variant="caption" tone={tone}>
                {change}{' '}
                <Text variant="caption" tone="inkMuted">
                  {period}
                </Text>
              </Text>
            </View>
          ) : null}
          {bars.length ? (
            <View style={styles.bars}>
              {bars.map((b, i) => (
                <View key={i} style={[styles.bar, { height: Math.max(4, (b / top) * 32), backgroundColor: i === bars.length - 1 ? colors.primary : colors.surfaceTint }]} />
              ))}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

export type QueueStatus = 'new' | 'progress' | 'waiting' | 'done';
const QSTATE: Record<QueueStatus, [Tone, 'kit.queue.new' | 'kit.queue.progress' | 'kit.queue.waiting' | 'kit.queue.done']> = {
  new: ['info', 'kit.queue.new'],
  progress: ['warning', 'kit.queue.progress'],
  waiting: ['neutral', 'kit.queue.waiting'],
  done: ['success', 'kit.queue.done'],
};

/** QueueItem (`.nb-row.nb-queue`): one row in a staff queue (requests, matches, support inbox), status badge + since. */
export function QueueItem({
  icon = 'tray',
  title,
  subtitle,
  status = 'new',
  since,
  onPress,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string | null;
  status?: QueueStatus;
  since?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const [tone, word] = QSTATE[status];
  const content = (
    <>
      <View style={[styles.rowIcon, { backgroundColor: status === 'new' ? colors.surfaceTint : colors.surfaceMuted }]}>
        <Icon name={icon} size={20} color={status === 'new' ? colors.onTint : colors.ink} />
      </View>
      <View style={styles.flex}>
        <Text variant="body" strong>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="inkMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.queueMeta}>
        <Badge tone={tone} icon={null}>
          {t(word)}
        </Badge>
        {since ? (
          <Text variant="caption" tone="inkMuted">
            {since}
          </Text>
        ) : null}
      </View>
    </>
  );
  const label = [title, subtitle, t(word), since].filter(Boolean).join(', ');
  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <FocusPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} {...pressFeedback(styles.row, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}>
      {content}
    </FocusPressable>
  );
}

/**
 * DateTimeRange (`.nb-dtr`): "When it runs" with the Starts / Ends fields (pass them as children, e.g. two
 * WallTimeFields with icon calendar-blank), the clinic time-zone caption and an optional warning Banner.
 */
export function DateTimeRange({ label = t('kit.dtr.label'), tz = 'PT', warning, children }: { label?: string; tz?: string; warning?: string | null; children: ReactNode }) {
  return (
    <View style={styles.dtr}>
      <Text variant="label" accessibilityRole="header" style={styles.dtrLegend}>
        {label}
      </Text>
      <View style={styles.dtrGrid}>{children}</View>
      <View style={styles.inline}>
        <Icon name="clock" size={16} tone="inkMuted" />
        <Text variant="caption" tone="inkMuted" style={styles.shrink}>
          {t('kit.dtr.tz', { tz })}
        </Text>
      </View>
      {warning ? <Banner tone="warning">{warning}</Banner> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  center: { textAlign: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['1'] },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: space['1'] },
  field: { gap: space['2'] },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space['1'] },
  // FormSection
  fsec: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  fsecHead: { flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: 56, paddingVertical: space['3'], paddingHorizontal: space['4'] },
  fsecTitles: { flex: 1, gap: 2 },
  fsecBody: { gap: space['4'], paddingHorizontal: space['4'], paddingBottom: space['4'] },
  fsecTwo: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space['3'], rowGap: space['4'], alignItems: 'flex-start' },
  fsecFull: { width: '100%' },
  // ImagePicker / MediaTile
  pick: { width: '100%', borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  pickEmpty: { alignItems: 'center', gap: space['1'], padding: space['4'] },
  progress: { position: 'absolute', left: space['4'], right: space['4'], bottom: space['4'], height: 6, borderRadius: radius.full, overflow: 'hidden' },
  media: { gap: space['1'], padding: space['2'], borderRadius: radius.md, minWidth: 0 },
  mediaImg: { aspectRatio: 4 / 3, borderRadius: radius.sm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  // SettingRow
  set: { flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: 64, paddingVertical: space['3'], paddingHorizontal: space['4'] },
  setToggle: { paddingVertical: 0, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'center' },
  dot: { width: 8, height: 8, marginLeft: space['2'], borderRadius: radius.full },
  dotCorner: { position: 'absolute', top: space['3'], left: space['1'], marginLeft: 0 },
  // ReorderList
  reorder: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  reorderItem: { flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: 60, paddingVertical: space['2'], paddingRight: space['2'], paddingLeft: space['3'] },
  lifted: { zIndex: 1 },
  handle: { width: 28, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  // SimpleTextEditor
  editor: { borderRadius: radius.md, overflow: 'hidden' },
  editorBar: { flexDirection: 'row', gap: space['1'], padding: space['1'], borderBottomWidth: 1 },
  editorArea: { paddingVertical: space['3'], paddingHorizontal: space['4'] },
  editorFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space['2'] },
  // StatTile
  stat: { gap: space['1'], padding: space['4'], borderRadius: radius.md, borderWidth: 1, minWidth: 0 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 32, marginTop: space['2'] },
  bar: { flex: 1, borderRadius: 2 },
  // QueueItem (ListRow metrics)
  row: { flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: 56, paddingVertical: space['2'], paddingHorizontal: space['4'] },
  rowIcon: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  queueMeta: { alignItems: 'flex-end', gap: 2, flexShrink: 0 },
  // DateTimeRange
  // ISSUE-1 / R4-DS-6: absoluteFill lets Android size a bundled image to its own pixels; explicit 100% covers the frame.
  fillImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  dtr: { gap: space['2'], minWidth: 0 },
  dtrLegend: { marginBottom: space['2'] },
  dtrGrid: { gap: space['3'] },
});
