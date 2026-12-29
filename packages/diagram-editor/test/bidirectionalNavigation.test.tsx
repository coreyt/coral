import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEditorControllerWithProperties as useEditorController } from './fixtures/useEditorControllerWithProperties';
import { EXPECTED_RELEASE_VERSION } from '../src/guidanceContent';
import { NavigationContextMenu } from '../src/components/NavigationContextMenu';
import { EditorPane } from '../src/components/EditorPane';
import { InspectorPane } from '../src/components/InspectorPane';
import { SequenceInspector } from '../src/components/SequenceInspector';
import { DEFAULT_DIAGRAM_FONT_SETTINGS, DEFAULT_LAYOUT_SETTINGS } from '@coral-viz/viz';
import type { GraphIR } from '../src/printer';

const theme: Record<string, string> = {
  editorBg: '#fff',
  editorHeaderBg: '#f1f5f9',
  editorHeaderText: '#0f172a',
  editorText: '#0f172a',
  controlBg: '#e2e8f0',
  controlBgActive: '#fff',
  controlText: '#0f172a',
  controlTextMuted: '#64748b',
  lineNumbersBg: '#f8fafc',
  lineNumbersBorder: '#cbd5e1',
  lineNumbersText: '#64748b',
  successBg: '#dcfce7',
  successText: '#166534',
  errorBg: '#fee2e2',
  errorText: '#991b1b',
  warningText: '#92400e',
  inspectorBg: '#fff',
  inspectorHeaderBg: '#f8fafc',
  inspectorBorder: '#cbd5e1',
  inspectorText: '#0f172a',
  tabActiveText: '#0f172a',
  tabInactiveText: '#64748b',
  tabActiveIndicator: '#2563eb',
  floatingToolbarBg: '#fff',
  floatingToolbarShadow: 'rgba(15,23,42,0.18)',
};

describe('NavigationContextMenu accessibility', () => {
  it('auto-focuses, cycles with arrows/Home/End, dismisses on outside click, and restores focus on Escape', () => {
    const invoker = document.createElement('button');
    invoker.textContent = 'Invoker';
    document.body.appendChild(invoker);
    invoker.focus();

    const onClose = vi.fn();
    const first = vi.fn();
    const second = vi.fn();

    const { rerender } = render(
      <NavigationContextMenu
        menu={{ x: 100, y: 120, returnFocusTo: invoker }}
        ariaLabel="Test nav menu"
        onClose={onClose}
        theme={theme}
        items={[
          { id: 'one', label: 'First', onSelect: first },
          { id: 'two', label: 'Second', onSelect: second },
        ]}
      />,
    );

    const items = screen.getAllByRole('menuitem');
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'End' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(invoker);

    rerender(
      <NavigationContextMenu
        menu={{ x: 100, y: 120, returnFocusTo: invoker }}
        ariaLabel="Test nav menu"
        onClose={onClose}
        theme={theme}
        items={[{ id: 'one', label: 'First', onSelect: first }]}
      />,
    );
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(2);
    invoker.remove();
  });
});

describe('EditorPane & InspectorPane navigation controls', () => {
  it('keeps typing/caret movement quiet and invokes onShowInDiagram only on button, context menu, or Shift+F10', () => {
    const onShowInDiagram = vi.fn();
    const onCursorChange = vi.fn();
    const dsl = '@diagram architecture\napi service as "API"\ndb database as "DB"';
    render(
      <EditorPane
        dsl={dsl}
        dslType="coral"
        isDslReadOnly={false}
        parseErrors={[]}
        editorAnalysis={{ source: dsl, language: 'coral', diagnostics: [], decorations: [], entityHighlighting: true }}
        entityHighlightingEnabled
        onCursorChange={onCursorChange}
        onShowInDiagram={onShowInDiagram}
        debugInfo="ok"
        onDslChange={() => {}}
        onDslTypeChange={() => {}}
        bottomPanelTab="diagnostics"
        onBottomPanelTabChange={() => {}}
        diagnosticsCollapsed
        onToggleDiagnostics={() => {}}
        diagnosticEntries={[]}
        onDiagnosticHover={() => {}}
        onAskAboutDiagnostic={() => {}}
        chatEntries={[]}
        turnCount={0}
        isGenerating={false}
        hasApiKey={false}
        onPromptSubmit={() => true}
        theme={theme}
      />,
    );

    const textarea = screen.getByRole('textbox', { name: 'DSL editor' }) as HTMLTextAreaElement;
    textarea.setSelectionRange(25, 25);
    fireEvent.select(textarea);
    expect(onCursorChange).toHaveBeenLastCalledWith(25, 25);
    expect(onShowInDiagram).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Show in Diagram' }));
    expect(onShowInDiagram).toHaveBeenCalledTimes(1);
    expect(onShowInDiagram).toHaveBeenLastCalledWith(25);

    fireEvent.contextMenu(textarea);
    expect(screen.getByRole('menu', { name: 'Source navigation menu' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: /Show in Diagram/ }));
    expect(onShowInDiagram).toHaveBeenCalledTimes(2);

    textarea.setSelectionRange(44, 44);
    fireEvent.keyDown(textarea, { key: 'F10', shiftKey: true });
    fireEvent.click(screen.getByRole('menuitem', { name: /Show in Diagram/ }));
    expect(onShowInDiagram).toHaveBeenCalledTimes(3);
    expect(onShowInDiagram).toHaveBeenLastCalledWith(44);
  });

  it('renders Show in Source in InspectorPane for nodes/edges and in SequenceInspector', () => {
    const onShowInSource = vi.fn();
    const { rerender, unmount } = render(
      <InspectorPane
        selectedNode={{ id: 'api', position: { x: 0, y: 0 }, data: { label: 'API' } }}
        selectedEdge={null}
        selectionSummary={{ kind: 'node', count: 1, label: 'API' }}
        onDeselectNode={() => {}}
        onShowInSource={onShowInSource}
        documentSettings={{ notation: 'architecture', layout: DEFAULT_LAYOUT_SETTINGS }}
        selectedPreset="balanced"
        fontDraft={DEFAULT_DIAGRAM_FONT_SETTINGS}
        onFontDraftChange={() => {}}
        documentKey={1}
        availableNotations={[{ id: 'architecture', name: 'Architecture' }]}
        onDocumentSettingsChange={() => {}}
        onPresetChange={() => {}}
        onApplyLayout={() => {}}
        onPropertyChange={() => {}}
        onAddProperty={() => {}}
        onRemoveProperty={() => {}}
        theme={theme}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show in Source' }));
    expect(onShowInSource).toHaveBeenLastCalledWith({ kind: 'node', id: 'api' });

    rerender(
      <InspectorPane
        selectedNode={null}
        selectedEdge={{ id: 'e1', source: 'api', target: 'db', label: 'reads' }}
        selectionSummary={{ kind: 'edge', count: 1, label: 'reads' }}
        onDeselectNode={() => {}}
        onShowInSource={onShowInSource}
        sourceOwnedEdgeLabels
        edgeLabelEditable
        onEdgeLabelEdit={() => true}
        documentSettings={{ notation: 'architecture', layout: DEFAULT_LAYOUT_SETTINGS }}
        selectedPreset="balanced"
        fontDraft={DEFAULT_DIAGRAM_FONT_SETTINGS}
        onFontDraftChange={() => {}}
        documentKey={1}
        availableNotations={[{ id: 'architecture', name: 'Architecture' }]}
        onDocumentSettingsChange={() => {}}
        onPresetChange={() => {}}
        onApplyLayout={() => {}}
        onPropertyChange={() => {}}
        onAddProperty={() => {}}
        onRemoveProperty={() => {}}
        theme={theme}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show in Source' }));
    expect(onShowInSource).toHaveBeenLastCalledWith({ kind: 'edge', id: 'e1' });
    unmount();

    const onSeqShow = vi.fn();
    const seqGraph: GraphIR = {
      version: '3.0.0',
      id: 'seq',
      metadata: { notation: 'uml-sequence' },
      nodes: [{ id: 'a', type: 'participant', label: 'Alice' }],
      edges: [],
      interaction: {
        participants: [{ id: 'a', nodeId: 'a' }],
        participantOrder: ['a'],
        messages: [],
        messageOrder: [],
      },
    };
    render(
      <SequenceInspector
        graph={seqGraph}
        selected={{ kind: 'participant', id: 'a' }}
        error={null}
        onSelect={() => {}}
        onOperation={() => ({ ok: true, graph: seqGraph })}
        onShowInSource={onSeqShow}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show in Source' }));
    expect(onSeqShow).toHaveBeenCalledWith({ kind: 'participant', id: 'a' });
  });
});

describe('useEditorController bidirectional navigation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(`coral-welcome-seen:${EXPECTED_RELEASE_VERSION}`, 'true');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    });
  });

  const architectureSource = [
    '@diagram architecture',
    '@coralVersion "0.2.24"',
    'platform group as "Platform" {',
    '  edge group as "Edge" {',
    '    api service as "API"',
    '  }',
    '  db database as "DB"',
    '}',
    'platform.edge.api -> platform.db as "query"',
  ].join('\n');

  it('keeps cursor movement quiet, auto-expands collapsed source on Show in Source, registers Command Palette, and handles Alt+Shift+D/S without mutating source', async () => {
    const { result } = renderHook(() => useEditorController());
    await waitFor(() => expect(result.current.canvas.nodes.length).toBeGreaterThan(0));

    act(() => {
      result.current.editor.onDslChange(architectureSource);
    });
    await waitFor(() => expect(result.current.canvas.nodes.some((n) => n.id === 'platform.edge.api')).toBe(true));

    // Command Palette entries exist with transfersFocus: true.
    const showDiagramCmd = result.current.commandPalette.commands.find((c) => c.id === 'show-in-diagram');
    const showSourceCmd = result.current.commandPalette.commands.find((c) => c.id === 'show-in-source');
    expect(showDiagramCmd).toMatchObject({ label: 'Show in Diagram', shortcut: 'Alt+Shift+D', transfersFocus: true });
    expect(showSourceCmd).toMatchObject({ label: 'Show in Source', shortcut: 'Alt+Shift+S', transfersFocus: true });

    // Quiet editing: moving cursor NEVER sets revealRequest or changes selection.
    const beforeReveal = result.current.canvas.revealRequest;
    const apiOffset = architectureSource.indexOf('api service');
    act(() => {
      result.current.editor.onCursorChange?.(apiOffset, apiOffset);
    });
    expect(result.current.canvas.revealRequest).toBe(beforeReveal);
    expect(result.current.inspector?.selectedNode).toBeNull();

    // Alt+Shift+D triggers Show in Diagram from the DSL editor textarea,
    // and unrelated textareas never trigger Alt+Shift+D or Alt+Shift+S.
    const otherTextarea = document.createElement('textarea');
    otherTextarea.value = architectureSource;
    otherTextarea.setAttribute('aria-label', 'Unrelated notes');
    document.body.appendChild(otherTextarea);
    otherTextarea.setSelectionRange(apiOffset, apiOffset);
    act(() => {
      otherTextarea.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'D',
        code: 'KeyD',
        altKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }));
    });
    expect(result.current.canvas.revealRequest).toBe(beforeReveal);
    otherTextarea.remove();

    const fakeTextarea = document.createElement('textarea');
    fakeTextarea.setAttribute('aria-label', 'DSL editor');
    fakeTextarea.value = architectureSource;
    document.body.appendChild(fakeTextarea);
    fakeTextarea.setSelectionRange(apiOffset, apiOffset);
    act(() => {
      fakeTextarea.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'D',
        code: 'KeyD',
        altKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }));
    });
    expect(result.current.canvas.revealRequest).toMatchObject({ kind: 'node', id: 'platform.edge.api' });
    expect(result.current.guidanceAnnouncement).toContain('API');
    expect(result.current.editor.dsl).toBe(architectureSource);
    fakeTextarea.remove();

    // Collapse source, then Show in Source auto-expands source pane and jumps to exact line without mutating source.
    act(() => {
      result.current.workspace.onSourceCollapsedChange(true);
    });
    expect(result.current.editor.sourceCollapsed).toBe(true);

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'S',
        code: 'KeyS',
        altKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }));
    });
    expect(result.current.editor.sourceCollapsed).toBe(false);
    expect(result.current.editor.navigationRequest?.start).toBe(architectureSource.indexOf('api service'));
    expect(result.current.guidanceAnnouncement).toContain('line 5');
    expect(result.current.editor.dsl).toBe(architectureSource);

    // Nested group cursor line resolves to container header.
    const edgeGroupOffset = architectureSource.indexOf('edge group');
    act(() => {
      result.current.editor.onShowInDiagram?.(edgeGroupOffset);
    });
    expect(result.current.canvas.revealRequest).toMatchObject({ kind: 'node', id: 'platform.edge' });
    expect(result.current.editor.dsl).toBe(architectureSource);

    // Edge navigation round-trip.
    const edgeOffset = architectureSource.indexOf('platform.edge.api ->');
    act(() => {
      result.current.editor.onShowInDiagram?.(edgeOffset);
    });
    expect(result.current.canvas.revealRequest).toMatchObject({ kind: 'edge' });
    expect(result.current.editor.dsl).toBe(architectureSource);

    act(() => {
      result.current.canvas.onShowInSource?.({
        kind: 'edge',
        id: result.current.canvas.revealRequest!.id,
      });
    });
    expect(result.current.guidanceAnnouncement).toContain('line 9');
    expect(result.current.editor.dsl).toBe(architectureSource);
  });

  it('supports sequence round-trip navigation via useEditorController', async () => {
    const seqSource = [
      '@diagram uml-sequence',
      'a participant as "Alice"',
      'b participant as "Bob"',
      'm1 = a -#> b as "Ping"',
    ].join('\n');
    const { result } = renderHook(() => useEditorController());
    await waitFor(() => expect(result.current.canvas.nodes.length).toBeGreaterThan(0));

    act(() => {
      result.current.editor.onDslChange(seqSource);
    });
    await waitFor(() => expect(result.current.sequence).not.toBeNull());

    act(() => {
      result.current.editor.onShowInDiagram?.(seqSource.indexOf('m1 ='));
    });
    expect(result.current.sequence?.selected).toEqual({ kind: 'message', id: 'm1' });
    expect(result.current.sequence?.revealTarget).toMatchObject({ kind: 'message', id: 'm1' });

    act(() => {
      result.current.sequence?.onShowInSource?.({ kind: 'participant', id: 'b' });
    });
    expect(result.current.editor.navigationRequest?.start).toBe(seqSource.indexOf('b participant'));
    expect(result.current.guidanceAnnouncement).toContain('line 3');
    expect(result.current.editor.dsl).toBe(seqSource);
  });

  it('reveals nested alt fragments and else operands in pure-alt sequence diagrams (recursiveFragments028)', async () => {
    const pureAltSource = [
      '@diagram uml-sequence',
      'a participant as "Alice"',
      'b participant as "Bob"',
      'outer = alt "outer ok" {',
      '  inner = alt "inner ok" {',
      '    m1 = a -#> b as "Inner request"',
      '  } else "inner fail" {',
      '    m2 = b -.-> a as "Inner fallback"',
      '  }',
      '} else "outer fail" {',
      '  m3 = b -.-> a as "Outer fallback"',
      '}',
    ].join('\n');
    const { result } = renderHook(() => useEditorController());
    await waitFor(() => expect(result.current.canvas.nodes.length).toBeGreaterThan(0));

    act(() => {
      result.current.editor.onDslChange(pureAltSource);
    });
    await waitFor(() => expect(result.current.sequence).not.toBeNull());
    await waitFor(() => expect(
      (result.current.sequence?.graph as { recursiveFragments028?: { fragments: { id: string }[] } })
        ?.recursiveFragments028?.fragments?.some((frag) => frag.id === 'inner'),
    ).toBe(true));

    act(() => {
      result.current.editor.onShowInDiagram?.(pureAltSource.indexOf('inner = alt'));
    });
    expect(result.current.sequence?.selected).toEqual({ kind: 'fragment', id: 'inner' });
    expect(result.current.sequence?.revealTarget).toMatchObject({ kind: 'fragment', id: 'inner' });

    act(() => {
      result.current.editor.onShowInDiagram?.(pureAltSource.indexOf('} else "inner fail"'));
    });
    expect(result.current.sequence?.selected).toEqual({ kind: 'operand', id: 'inner-operand-2' });
    expect(result.current.sequence?.revealTarget).toMatchObject({ kind: 'operand', id: 'inner-operand-2' });
    expect(result.current.editor.dsl).toBe(pureAltSource);
  });

  it('reveals lost and found messages in uml-sequence diagrams via Show in Diagram', async () => {
    const lostFoundSource = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.24"',
      'a participant as "Alice"',
      'a -> * as "Dropped"',
      '* -> a as "External"',
    ].join('\n');
    const { result } = renderHook(() => useEditorController());
    await waitFor(() => expect(result.current.canvas.nodes.length).toBeGreaterThan(0));

    act(() => {
      result.current.editor.onDslChange(lostFoundSource);
    });
    await waitFor(() => expect(result.current.sequence).not.toBeNull());
    await waitFor(() => expect(
      (result.current.sequence?.graph as { sourceTimeline028?: { messages?: { id: string }[] } })
        ?.sourceTimeline028?.messages?.length,
    ).toBe(2));

    act(() => {
      result.current.editor.onShowInDiagram?.(lostFoundSource.indexOf('a -> *'));
    });
    expect(result.current.sequence?.selected).toEqual({ kind: 'message', id: 'edge-1' });
    expect(result.current.sequence?.revealTarget).toMatchObject({ kind: 'message', id: 'edge-1' });

    act(() => {
      result.current.editor.onShowInDiagram?.(lostFoundSource.indexOf('* -> a'));
    });
    expect(result.current.sequence?.selected).toEqual({ kind: 'message', id: 'edge-2' });
    expect(result.current.sequence?.revealTarget).toMatchObject({ kind: 'message', id: 'edge-2' });
    expect(result.current.editor.dsl).toBe(lostFoundSource);
  });
});
