import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { Portal } from '../../primitives/Portal.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { YElement } from '../../core/dom.js';
import { Timeout, Z } from '../controls/internal.js';
import { Typewriter } from '../retro/Typewriter.js';

export type ToastVariant = 'default' | 'success' | 'warning' | 'error';
/** How a toast marks its tone: an icon (`✓ ✕ ! •`) or a terse system code (`OK ERR WARN INFO`). */
export type ToastVoice = 'icon' | 'system';
export type ToastPosition = 'top' | 'top-left' | 'top-right' | 'bottom' | 'bottom-left' | 'bottom-right';

export interface ToastOptions {
  /** What happened, past tense, with the object: *Saved invoices.xlsx*. */
  message: ReactNode;
  /** Optional bold lead-in before the message. */
  title?: string | undefined;
  /** Tone. `error` uses the red mark (`danger`); the text stays legible grey. */
  variant?: ToastVariant | undefined;
  /** Milliseconds before it hides itself; `null` keeps it until dismissed. Defaults come from the provider. */
  duration?: number | null | undefined;
  /** One small action, such as Undo. Clicking it also dismisses the toast. */
  action?: { label: string; onClick: () => void } | undefined;
  /** Replace a toast with the same id instead of stacking a new one (its timer starts over). */
  id?: string | undefined;
  /** Type a string message out, like a terminal printing a reply. Default: the provider's `typed`. */
  typed?: boolean | undefined;
  /** Tone mark. Default: the provider's `voice`. */
  voice?: ToastVoice | undefined;
}

export interface ToastApi {
  /** Show a toast; returns its id. */
  show: (options: ToastOptions | string) => string;
  success: (message: ReactNode, options?: Omit<ToastOptions, 'message' | 'variant'>) => string;
  warning: (message: ReactNode, options?: Omit<ToastOptions, 'message' | 'variant'>) => string;
  error: (message: ReactNode, options?: Omit<ToastOptions, 'message' | 'variant'>) => string;
  dismiss: (id: string) => void;
  /** Remove every toast. */
  clear: () => void;
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Where toasts stack. Default `bottom` (centre). */
  position?: ToastPosition | undefined;
  /** Default lifetime in ms. Default 3000. */
  duration?: number | undefined;
  /** Lifetime of `error` toasts; `null` (default) keeps them until dismissed, as YBZ asks. */
  errorDuration?: number | null | undefined;
  /** Lifetime of toasts that have an action. Default 8000. */
  actionDuration?: number | undefined;
  /** Most toasts shown at once; older ones are dropped. Default 4. */
  max?: number | undefined;
  /** Maximum toast width in cells. Default 60. */
  maxWidth?: number | undefined;
  /** Portal stacking order. Default 40. */
  zIndex?: number | undefined;
  /** Tone mark of every toast: `icon` (default) or `system` (`OK`, `ERR`, `WARN`, `INFO`). */
  voice?: ToastVoice | undefined;
  /** Type string messages out on the app clock (instant under reduced motion). Default false. */
  typed?: boolean | undefined;
  /** Milliseconds per typed character. Default 18. */
  typeSpeed?: number | undefined;
  /** Toast ground (`surface`). */
  bg?: ColorValue | undefined;
  /** Toast edge (`borderInput`). */
  borderColor?: ColorValue | undefined;
  /** Message colour (`textSecondary`). */
  color?: ColorValue | undefined;
  /** Error mark colour (`danger`). */
  errorColor?: ColorValue | undefined;
}

interface ToastItem extends ToastOptions {
  id: string;
  variant: ToastVariant;
  duration: number | null;
  /** Bumped on every show, so a replaced toast restarts its timer. */
  rev: number;
  typed: boolean;
  voice: ToastVoice;
}

const ToastContext = createContext<ToastApi | null>(null);

/**
 * Access the toast API of the nearest `ToastProvider`.
 *
 * ```tsx
 * const toast = useToast();
 * toast.success('Saved invoices.xlsx');
 * toast.error("Couldn't read the folder: permission denied.");
 * ```
 */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (api === null) throw new Error('useToast() must be used inside a <ToastProvider>.');
  return api;
}

const ICONS: Record<ToastVariant, string> = { default: '•', success: '✓', warning: '!', error: '✕' };
const CODES: Record<ToastVariant, string> = { default: 'INFO', success: 'OK', warning: 'WARN', error: 'ERR' };

function SmallButton(props: {
  label: string;
  onPress: () => void;
  color: ColorValue;
  bold?: boolean;
  onFocusChange: (focused: boolean) => void;
}): ReactNode {
  const { label, onPress, color, bold = false, onFocusChange } = props;
  const [hovered, hoverProps] = useHover();
  const { isFocused, focusProps } = useFocus();
  // Where focus was before Tab reached this button; restored when the toast closes.
  const previous = useRef<YElement | null>(null);
  return (
    <Box
      {...focusProps}
      {...hoverProps}
      onMouseDown={(e) => {
        // A click must not move focus away from the app.
        e.preventDefault();
      }}
      onFocus={(e) => {
        previous.current = e.relatedTarget;
        onFocusChange(true);
      }}
      onBlur={() => {
        onFocusChange(false);
      }}
      onClick={() => {
        if (isFocused) previous.current?.focus();
        onPress();
      }}
      paddingX={1}
      bg={hovered || isFocused ? 'active' : undefined}
      flexShrink={0}
    >
      <Text color={hovered || isFocused ? 'text' : color} bold={bold} underline={isFocused}>
        {label}
      </Text>
    </Box>
  );
}

function ToastView(props: {
  item: ToastItem;
  onDismiss: (id: string) => void;
  maxWidth: number;
  typeSpeed: number;
  colors: Pick<ToastProviderProps, 'bg' | 'borderColor' | 'color' | 'errorColor'>;
}): ReactNode {
  const { item, onDismiss, maxWidth, typeSpeed, colors } = props;
  const theme = useTheme();
  const [hoverPaused, setPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const paused = hoverPaused || focusPaused;
  const iconColor: ColorValue =
    item.variant === 'error' ? (colors.errorColor ?? 'danger') : item.variant === 'warning' ? 'text' : item.variant === 'success' ? 'textSecondary' : 'iconInactive';
  return (
    <Box
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      pointerEvents="auto"
      maxWidth={maxWidth}
      flexShrink={0}
      borderStyle={theme.borderStyle}
      borderColor={colors.borderColor ?? 'borderInput'}
      bg={colors.bg ?? 'surface'}
      paddingLeft={1}
      gap={1}
      alignItems="flex-start"
    >
      {/* Auto-dismiss is a timer, not motion: it also runs under reduced motion. Keyed so a replacement starts over. */}
      <Timeout
        key={item.rev}
        ms={item.duration === null || paused ? null : item.duration}
        onFire={() => {
          onDismiss(item.id);
        }}
      />
      <Text color={iconColor} bold>
        {item.voice === 'system' ? CODES[item.variant].padEnd(4) : ICONS[item.variant]}
      </Text>
      <Box flexShrink={1} flexGrow={1}>
        {typeof item.message === 'string' ? (
          <Text color={colors.color ?? 'textSecondary'}>
            {item.title !== undefined ? (
              <Text bold color="text">
                {item.title}{' '}
              </Text>
            ) : null}
            {item.typed ? <Typewriter key={item.rev} text={item.message} speed={typeSpeed} /> : item.message}
          </Text>
        ) : (
          item.message
        )}
      </Box>
      {item.action !== undefined ? (
        <SmallButton
          label={item.action.label}
          color="text"
          bold
          onFocusChange={setFocusPaused}
          onPress={() => {
            item.action?.onClick();
            onDismiss(item.id);
          }}
        />
      ) : null}
      <SmallButton
        label="×"
        color="textMuted"
        onFocusChange={setFocusPaused}
        onPress={() => {
          onDismiss(item.id);
        }}
      />
    </Box>
  );
}

let nextId = 0;
let nextRev = 0;

/**
 * Provides `useToast()` and renders the toast stack in a portal. Toasts appear
 * and disappear instantly; with `typed` their message types out. Hovering
 * one pauses its timer.
 *
 * ```tsx
 * <ToastProvider position="bottom-right"><App /></ToastProvider>
 * ```
 */
export function ToastProvider(props: ToastProviderProps): ReactNode {
  const { children, position = 'bottom', duration = 3000, errorDuration = null, actionDuration = 8000, max = 4, maxWidth = 60, voice = 'icon', typed = false, typeSpeed = 18 } = props;
  const [items, setItems] = useState<ToastItem[]>([]);
  const defaults = useRef({ duration, errorDuration, actionDuration, max, voice, typed });
  defaults.current = { duration, errorDuration, actionDuration, max, voice, typed };

  const dismiss = useCallback((id: string) => {
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);

  const api = useMemo<ToastApi>(() => {
    const show = (input: ToastOptions | string): string => {
      const o: ToastOptions = typeof input === 'string' ? { message: input } : input;
      const id = o.id ?? `toast-${++nextId}`;
      const variant = o.variant ?? 'default';
      const d = defaults.current;
      const life = o.duration !== undefined ? o.duration : variant === 'error' ? d.errorDuration : o.action !== undefined ? d.actionDuration : d.duration;
      const item: ToastItem = { ...o, id, variant, duration: life, rev: ++nextRev, typed: o.typed ?? d.typed, voice: o.voice ?? d.voice };
      setItems((list) => {
        const i = list.findIndex((t) => t.id === id);
        if (i >= 0) return list.map((t) => (t.id === id ? item : t));
        return [...list, item].slice(-Math.max(1, d.max));
      });
      return id;
    };
    const tone =
      (variant: ToastVariant) =>
      (message: ReactNode, options: Omit<ToastOptions, 'message' | 'variant'> = {}): string =>
        show({ ...options, message, variant });
    return {
      show,
      success: tone('success'),
      warning: tone('warning'),
      error: tone('error'),
      dismiss,
      clear: () => {
        setItems([]);
      },
    };
  }, [dismiss]);

  const top = position.startsWith('top');
  const align = position.endsWith('left') ? 'flex-start' : position.endsWith('right') ? 'flex-end' : 'center';
  return (
    <ToastContext.Provider value={api}>
      {children}
      {items.length > 0 ? (
        <Portal zIndex={props.zIndex ?? Z.toast}>
          <Box
            position="absolute"
            top={0}
            left={0}
            width="100%"
            height="100%"
            pointerEvents="none"
            flexDirection="column"
            justifyContent={top ? 'flex-start' : 'flex-end'}
            alignItems={align}
            paddingX={2}
            paddingY={1}
          >
            {items.map((item) => (
              <ToastView key={item.id} item={item} onDismiss={dismiss} maxWidth={maxWidth} typeSpeed={typeSpeed} colors={props} />
            ))}
          </Box>
        </Portal>
      ) : null}
    </ToastContext.Provider>
  );
}
