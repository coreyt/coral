import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeepLinkCue } from '../../src/components/DeepLinkCue';

describe('DeepLinkCue', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('renders message, one contextual action, and Dismiss without stealing focus or using auto-dismiss timers', async () => {
    vi.useFakeTimers();
    const invoker = document.createElement('button');
    invoker.textContent = 'External focus';
    document.body.append(invoker);
    invoker.focus();

    const onAction = vi.fn();
    const onDismiss = vi.fn();
    render(
      <DeepLinkCue
        cue={{
          kind: 'example',
          message: 'Opened "An order, from request to storage" — uncomment the dead-letter queue lines and click Reflow to see pinned nodes hold.',
          actionLabel: 'Reflow',
          onAction,
          onDismiss,
        }}
        sourceCollapsed={false}
      />,
    );

    const region = screen.getByRole('region', { name: 'Deep-link guidance' });
    expect(region.className).toContain('coral-notice');
    expect(region.className).toContain('coral-notice--cue');
    expect(document.activeElement).toBe(invoker);

    // No auto-dismiss timer removes or invokes onDismiss.
    vi.advanceTimersByTime(60_000);
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Reflow' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('restores focus to DSL editor on Dismiss when source is visible, or to .coral-source-toggle when collapsed', async () => {
    const editor = document.createElement('textarea');
    editor.setAttribute('aria-label', 'DSL editor');
    const sourceToggle = document.createElement('button');
    sourceToggle.className = 'coral-source-toggle';
    document.body.append(editor, sourceToggle);

    const onDismiss = vi.fn();
    const { rerender } = render(
      <DeepLinkCue
        cue={{
          kind: 'mermaid-paste',
          message: 'Mermaid paste mode — paste Mermaid in the editor and click Convert to Editable Coral.',
          actionLabel: 'Convert to Editable Coral',
          onAction: vi.fn(),
          onDismiss,
        }}
        sourceCollapsed={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.activeElement).toBe(editor));

    rerender(
      <DeepLinkCue
        cue={{
          kind: 'example',
          message: 'Opened example.',
          actionLabel: 'Open Welcome and Examples',
          onAction: vi.fn(),
          onDismiss,
        }}
        sourceCollapsed
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(document.activeElement).toBe(sourceToggle));
  });

  it('falls back to Diagram editor focus on Dismiss if neither editor nor source toggle is available', async () => {
    const diagram = document.createElement('div');
    diagram.setAttribute('aria-label', 'Diagram editor');
    diagram.tabIndex = -1;
    document.body.append(diagram);

    const onDismiss = vi.fn();
    render(
      <DeepLinkCue
        cue={{
          kind: 'example',
          message: 'Opened example.',
          actionLabel: 'Open Welcome and Examples',
          onAction: vi.fn(),
          onDismiss,
        }}
        sourceCollapsed
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(onDismiss).toHaveBeenCalledOnce();
    await waitFor(() => expect(document.activeElement).toBe(diagram));
  });

  it('dismisses on Escape from any control inside the cue region and restores workspace focus', async () => {
    const editor = document.createElement('textarea');
    editor.setAttribute('aria-label', 'DSL editor');
    const sourceToggle = document.createElement('button');
    sourceToggle.className = 'coral-source-toggle';
    document.body.append(editor, sourceToggle);

    const parentKeyDown = vi.fn();
    const onDismiss = vi.fn();
    const { rerender } = render(
      <div onKeyDown={parentKeyDown}>
        <DeepLinkCue
          cue={{
            kind: 'example',
            message: 'Opened example.',
            actionLabel: 'Reflow',
            onAction: vi.fn(),
            onDismiss,
          }}
          sourceCollapsed={false}
        />
      </div>,
    );

    const actionButton = screen.getByRole('button', { name: 'Reflow' });
    actionButton.focus();
    const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    actionButton.dispatchEvent(escEvent);

    expect(escEvent.defaultPrevented).toBe(true);
    expect(parentKeyDown).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.activeElement).toBe(editor));

    rerender(
      <div onKeyDown={parentKeyDown}>
        <DeepLinkCue
          cue={{
            kind: 'example',
            message: 'Opened example.',
            actionLabel: 'Reflow',
            onAction: vi.fn(),
            onDismiss,
          }}
          sourceCollapsed
        />
      </div>,
    );

    const dismissButton = screen.getByRole('button', { name: 'Dismiss notice' });
    dismissButton.focus();
    fireEvent.keyDown(dismissButton, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(document.activeElement).toBe(sourceToggle));
  });
});
