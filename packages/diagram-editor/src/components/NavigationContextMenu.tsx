import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface NavigationContextMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface NavigationContextMenuState {
  x: number;
  y: number;
  returnFocusTo?: HTMLElement | null;
}

export interface NavigationContextMenuProps {
  menu: NavigationContextMenuState | null;
  items: readonly NavigationContextMenuItem[];
  ariaLabel: string;
  onClose: () => void;
  theme: Record<string, string>;
}

/**
 * Accessible keyboard-navigable context menu (`role="menu"` / `role="menuitem"`)
 * shared across source, canvas, and sequence surfaces.
 */
export function NavigationContextMenu({
  menu,
  items,
  ariaLabel,
  onClose,
  theme,
}: NavigationContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [position, setPosition] = useState<{ left: number; top: number }>({ left: menu?.x ?? 0, top: menu?.y ?? 0 });

  useLayoutEffect(() => {
    if (!menu) return;
    const width = menuRef.current?.offsetWidth ?? 188;
    const height = menuRef.current?.offsetHeight ?? Math.max(36, items.length * 32 + 8);
    const maxLeft = Math.max(8, (typeof window !== 'undefined' ? window.innerWidth : 1280) - width - 8);
    const maxTop = Math.max(8, (typeof window !== 'undefined' ? window.innerHeight : 720) - height - 8);
    setPosition({
      left: Math.min(Math.max(8, menu.x), maxLeft),
      top: Math.min(Math.max(8, menu.y), maxTop),
    });
  }, [items.length, menu]);

  useEffect(() => {
    if (!menu) return;
    const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
    first?.focus({ preventScroll: true });

    const handleOutsidePointer = (event: Event) => {
      if (menuRef.current && event.target instanceof Node && menuRef.current.contains(event.target)) return;
      onCloseRef.current();
    };
    const handleDismiss = () => onCloseRef.current();
    document.addEventListener('pointerdown', handleOutsidePointer, true);
    document.addEventListener('mousedown', handleOutsidePointer, true);
    window.addEventListener('blur', handleDismiss);
    window.addEventListener('resize', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer, true);
      document.removeEventListener('mousedown', handleOutsidePointer, true);
      window.removeEventListener('blur', handleDismiss);
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
    };
  }, [menu]);

  if (!menu || items.length === 0) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={ariaLabel}
      data-testid="navigation-context-menu"
      style={{
        position: 'fixed',
        left: position.left,
        top: position.top,
        zIndex: 1000,
        minWidth: 180,
        padding: '4px',
        borderRadius: 6,
        border: `1px solid ${theme.inspectorBorder ?? '#cbd5e1'}`,
        background: theme.floatingToolbarBg ?? theme.inspectorBg ?? '#ffffff',
        color: theme.controlText ?? theme.inspectorText ?? '#0f172a',
        boxShadow: theme.floatingToolbarShadow
          ? `0 8px 24px ${theme.floatingToolbarShadow}`
          : '0 8px 24px rgba(15, 23, 42, 0.18)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        const enabled = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];
        const currentIndex = enabled.indexOf(document.activeElement as HTMLButtonElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          const restore = menu.returnFocusTo;
          onClose();
          if (restore?.isConnected) restore.focus({ preventScroll: true });
          return;
        }
        if (event.key === 'Tab') {
          onClose();
          return;
        }
        if (enabled.length === 0) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          event.stopPropagation();
          enabled[(currentIndex + 1 + enabled.length) % enabled.length]?.focus({ preventScroll: true });
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          event.stopPropagation();
          enabled[(currentIndex - 1 + enabled.length) % enabled.length]?.focus({ preventScroll: true });
        } else if (event.key === 'Home') {
          event.preventDefault();
          event.stopPropagation();
          enabled[0]?.focus({ preventScroll: true });
        } else if (event.key === 'End') {
          event.preventDefault();
          event.stopPropagation();
          enabled[enabled.length - 1]?.focus({ preventScroll: true });
        }
      }}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={(event) => {
            event.stopPropagation();
            onClose();
            if (!item.disabled) item.onSelect();
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            width: '100%',
            padding: '6px 10px',
            border: 'none',
            borderRadius: 4,
            background: 'transparent',
            color: item.disabled ? (theme.controlTextMuted ?? '#94a3b8') : 'inherit',
            fontSize: 12,
            textAlign: 'left',
            cursor: item.disabled ? 'not-allowed' : 'pointer',
          }}
        >
          <span>{item.label}</span>
          {item.shortcut && (
            <span
              style={{
                fontSize: 10,
                opacity: 0.72,
                fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
              }}
            >
              {item.shortcut}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
