import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { projectInstalledSourceToSuccessor028, successorSequenceDisplay028 } from '@coral-viz/render';
import { SequenceDiagram, TextEditor } from '../src/index.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('TextEditor navigation primitives', () => {
  const longText = Array.from({ length: 80 }, (_, index) =>
    index === 50
      ? `  ${'x'.repeat(60)}targetNode service "Target"`
      : `line-${index + 1} node`,
  ).join('\n');
  const targetStart = longText.indexOf('targetNode');
  const targetEnd = targetStart + 'targetNode service "Target"'.length;

  it('clamps selection, focuses, scrolls textarea/overlay/gutter in sync, and renders transient highlight', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { rerender } = render(
      <TextEditor
        value={longText}
        onChange={onChange}
        language="coral"
        wrap="off"
        navigationRequest={null}
      />,
    );

    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    const overlay = screen.getByTestId('text-editor-overlay') as HTMLPreElement;
    const gutter = screen.getByTestId('text-editor-marker-gutter') as HTMLDivElement;
    Object.defineProperty(textarea, 'clientHeight', { configurable: true, value: 200 });
    Object.defineProperty(textarea, 'clientWidth', { configurable: true, value: 300 });

    rerender(
      <TextEditor
        value={longText}
        onChange={onChange}
        language="coral"
        wrap="off"
        navigationRequest={{ token: 1, start: targetStart, end: targetEnd }}
      />,
    );

    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(textarea);
    expect(textarea.selectionStart).toBe(targetStart);
    expect(textarea.selectionEnd).toBe(targetEnd);
    expect(textarea.scrollTop).toBeGreaterThan(500);
    expect(overlay.scrollTop).toBe(textarea.scrollTop);
    expect(gutter.scrollTop).toBe(textarea.scrollTop);
    expect(textarea.scrollLeft).toBeGreaterThan(0);
    expect(overlay.scrollLeft).toBe(textarea.scrollLeft);

    const highlighted = document.querySelectorAll('[data-navigation-target="true"]');
    expect(highlighted.length).toBeGreaterThan(0);
    expect([...highlighted].map((node) => node.textContent).join('')).toBe('targetNode service "Target"');
    const style = (highlighted[0] as HTMLElement).style;
    expect(style.animation).toBe('');

    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(document.querySelectorAll('[data-navigation-target="true"]')).toHaveLength(0);
  });

  it('respects focus=false, clamps out-of-bounds offsets, ignores duplicate tokens, and clears highlight on edit', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TextEditor
        value={'alpha\nbeta'}
        onChange={onChange}
        navigationRequest={{ token: 1, start: -5, end: 999, focus: false }}
      />,
    );

    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(document.activeElement).not.toBe(textarea);
    expect(textarea.selectionStart).toBe(0);
    expect(textarea.selectionEnd).toBe('alpha\nbeta'.length);
    expect(document.querySelectorAll('[data-navigation-target="true"]').length).toBeGreaterThan(0);

    // Same token must not re-apply selection or highlight after user edit.
    fireEvent.change(textarea, { target: { value: 'alpha!\nbeta' } });
    expect(onChange).toHaveBeenCalledWith('alpha!\nbeta');
    expect(document.querySelectorAll('[data-navigation-target="true"]')).toHaveLength(0);

    rerender(
      <TextEditor
        value={'alpha!\nbeta'}
        onChange={onChange}
        navigationRequest={{ token: 1, start: -5, end: 999, focus: false }}
      />,
    );
    textarea.setSelectionRange(2, 2);
    rerender(
      <TextEditor
        value={'alpha!\nbeta'}
        onChange={onChange}
        navigationRequest={{ token: 1, start: -5, end: 999, focus: false }}
      />,
    );
    expect(textarea.selectionStart).toBe(2);
    expect(document.querySelectorAll('[data-navigation-target="true"]')).toHaveLength(0);
  });

  it('forwards right-click context menu events with current textarea offset', () => {
    const onEditorContextMenu = vi.fn();
    render(
      <TextEditor
        value="alpha\nbeta\ngamma"
        onChange={() => {}}
        onEditorContextMenu={onEditorContextMenu}
      />,
    );
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    textarea.setSelectionRange(7, 7);
    fireEvent.contextMenu(textarea);
    expect(onEditorContextMenu).toHaveBeenCalledTimes(1);
    expect(onEditorContextMenu.mock.calls[0]?.[1]).toBe(7);
  });

  it('auto-clears navigation highlight cleanly under React StrictMode', () => {
    vi.useFakeTimers();
    render(
      <StrictMode>
        <TextEditor
          value={'alpha\ntarget service\nomega'}
          onChange={() => {}}
          navigationRequest={{ token: 42, start: 6, end: 20 }}
        />
      </StrictMode>,
    );
    expect(document.querySelectorAll('[data-navigation-target="true"]').length).toBeGreaterThan(0);
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(document.querySelectorAll('[data-navigation-target="true"]')).toHaveLength(0);
  });
});

describe('SequenceDiagram navigation primitives', () => {
  const source = [
    '@diagram uml-sequence',
    'a participant as "Alice"',
    'b participant as "Bob"',
    'team = participants a, b [label: "Team"]',
    'act = activation b {',
    '  frag = alt "ok" {',
    '    m1 = a -#> b as "Request"',
    '    n1 = note "Check" on m1',
    '  } else "fail" {',
    '    reg = region "Fallback" {',
    '      m2 = b -.-> a as "Retry"',
    '    }',
    '  }',
    '}',
  ].join('\n');
  const projected = projectInstalledSourceToSuccessor028(source);
  const graph = successorSequenceDisplay028(projected.graph!);

  it('emits onContextMenu with exact selection payload for every selectable kind', () => {
    const onContextMenu = vi.fn();
    const { container } = render(
      <SequenceDiagram graph={graph} onSelect={() => {}} onContextMenu={onContextMenu} />,
    );

    const cases: Array<[string, { kind: string; id: string }]> = [
      ['g[data-coral-sequence-participant="a"]', { kind: 'participant', id: 'a' }],
      ['g[data-coral-sequence-message="m1"]', { kind: 'message', id: 'm1' }],
      ['g[data-coral-sequence-activation="act"]', { kind: 'activation', id: 'act' }],
      ['g[data-coral-sequence-note="n1"]', { kind: 'note', id: 'n1' }],
      ['g[data-coral-fragment-frame="frag"]', { kind: 'fragment', id: 'frag' }],
      ['g[data-coral-sequence-operand="frag-operand-2"]', { kind: 'operand', id: 'frag-operand-2' }],
      ['g[data-coral-sequence-region="reg"]', { kind: 'region', id: 'reg' }],
      ['g[data-coral-sequence-group="team"]', { kind: 'group', id: 'team' }],
    ];

    for (const [selector, expected] of cases) {
      const element = container.querySelector(selector);
      expect(element, selector).not.toBeNull();
      fireEvent.contextMenu(element!);
      expect(onContextMenu).toHaveBeenLastCalledWith(expected, expect.any(Object));
    }
  });

  it('scrolls, focuses, highlights, and expires revealTarget for participants, messages, and fragments', () => {
    vi.useFakeTimers();
    const scrollIntoViewMock = vi.fn();
    const focusMock = vi.fn();
    const originalScroll = Element.prototype.scrollIntoView;
    const originalFocus = SVGElement.prototype.focus;
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    Object.defineProperty(SVGElement.prototype, 'focus', {
      configurable: true,
      value: focusMock,
    });

    try {
      const { container, rerender } = render(
        <SequenceDiagram
          graph={graph}
          onSelect={() => {}}
          revealTarget={{ token: 1, kind: 'fragment', id: 'frag' }}
        />,
      );

      const frame = container.querySelector('g[data-coral-fragment-frame="frag"]');
      expect(frame).not.toBeNull();
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'center', inline: 'center' });
      expect(focusMock).toHaveBeenCalledTimes(1);
      expect(frame?.getAttribute('data-coral-nav-highlight')).toBe('true');

      // Duplicate token does not re-trigger scroll/focus after highlight clears.
      act(() => {
        vi.advanceTimersByTime(2100);
      });
      expect(frame?.getAttribute('data-coral-nav-highlight')).toBeNull();

      rerender(
        <SequenceDiagram
          graph={graph}
          onSelect={() => {}}
          revealTarget={{ token: 1, kind: 'fragment', id: 'frag' }}
        />,
      );
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);

      // New token targets message.
      rerender(
        <SequenceDiagram
          graph={graph}
          onSelect={() => {}}
          revealTarget={{ token: 2, kind: 'message', id: 'm2' }}
        />,
      );
      const message = container.querySelector('g[data-coral-sequence-message="m2"]');
      expect(message?.getAttribute('data-coral-nav-highlight')).toBe('true');
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
    } finally {
      Element.prototype.scrollIntoView = originalScroll;
      if (originalFocus) {
        Object.defineProperty(SVGElement.prototype, 'focus', {
          configurable: true,
          value: originalFocus,
        });
      }
    }
  });

  it('auto-clears revealTarget highlight cleanly under React StrictMode', () => {
    vi.useFakeTimers();
    const { container } = render(
      <StrictMode>
        <SequenceDiagram
          graph={graph}
          onSelect={() => {}}
          revealTarget={{ token: 99, kind: 'participant', id: 'a' }}
        />
      </StrictMode>,
    );
    const participant = container.querySelector('g[data-coral-sequence-participant="a"]');
    expect(participant?.getAttribute('data-coral-nav-highlight')).toBe('true');
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(participant?.getAttribute('data-coral-nav-highlight')).toBeNull();
  });
});
