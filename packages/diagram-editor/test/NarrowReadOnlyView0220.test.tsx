import { EXPECTED_RELEASE_VERSION } from '../src/guidanceContent';
import { projectInstalledSourceToSuccessor028, successorSequenceDisplay028 } from '@coral-viz/render';
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { useEditorController } from '../src/useEditorController';
import { lightTheme } from '../src/theme';

function successfulElkLayout(graph: { children?: Array<Record<string, unknown>> }) {
  const children = graph.children ?? [];
  return Promise.resolve({
    children: children.map((child, index) => ({
      ...child,
      x: index * 220,
      y: index * 120,
    })),
    edges: [],
  });
}

const elkMock = vi.hoisted(() => vi.fn(successfulElkLayout));

vi.mock('elkjs/lib/elk.bundled.js', () => ({
  default: class MockELK {
    layout(graph: { children?: Array<Record<string, unknown>> }) {
      return elkMock(graph);
    }
  },
}));

vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@xyflow/react');
  return {
    ...actual,
    ReactFlow: ({ children, nodes = [] }: { children?: React.ReactNode; nodes?: unknown[] }) => (
      <div className="react-flow" data-testid="react-flow" data-node-count={nodes.length}>
        {children}
      </div>
    ),
    ReactFlowProvider: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    Background: () => null,
    MiniMap: () => null,
    Controls: () => null,
    useReactFlow: () => ({
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
      fitView: vi.fn(),
      setViewport: vi.fn(),
      screenToFlowPosition: ({ x, y }: { x: number; y: number }) => ({ x, y }),
      viewportInitialized: true,
    }),
    useViewport: () => ({ zoom: 1, x: 0, y: 0 }),
  };
});

import App from '../src/App';
import { DeepLinkCue, restoreWorkspaceFocus } from '../src/components/DeepLinkCue';
import { NarrowReadOnlyView0220 } from '../src/components/NarrowReadOnlyView0220';
import { useEditorController as useRealEditorController } from '../src/useEditorController';

type Controller = ReturnType<typeof useEditorController>;

function makeMatchMediaController(initialMatches: boolean) {
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();
  let narrowMatches = initialMatches;

  const matchMedia = vi.fn((query: string) => {
    const isNarrowQuery = query === '(max-width: 799px)';
    return {
      get matches() {
        return isNarrowQuery ? narrowMatches : false;
      },
      media: query,
      onchange: null,
      addListener: (cb: (event: MediaQueryListEvent) => void) => {
        if (!listeners.has(query)) listeners.set(query, new Set());
        listeners.get(query)!.add(cb);
      },
      removeListener: (cb: (event: MediaQueryListEvent) => void) => {
        listeners.get(query)?.delete(cb);
      },
      addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        if (!listeners.has(query)) listeners.set(query, new Set());
        listeners.get(query)!.add(cb);
      },
      removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.get(query)?.delete(cb);
      },
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  });

  const setNarrow = (next: boolean) => {
    narrowMatches = next;
    const event = { matches: next, media: '(max-width: 799px)' } as MediaQueryListEvent;
    for (const cb of listeners.get('(max-width: 799px)') ?? []) {
      cb(event);
    }
  };

  return { matchMedia, setNarrow };
}

function makeFakeController(overrides: Partial<Controller> = {}): Controller {
  const base: Partial<Controller> = {
    fontSettings: { family: 'inter', size: 14 },
    edgeStyles: '',
    rasterExportError: null,
    guidanceAnnouncement: '',
    deepLinkCue: null,
    openFailure: null,
    onDismissOpenFailure: vi.fn(),
    sourceErrorsLocked: false,
    recovery: {
      hasData: false,
      data: null,
      onRecover: vi.fn(),
      onDiscard: vi.fn(),
    },
    header: {
      documentName: 'Order Service',
      onDocumentNameChange: vi.fn(),
      isDirty: false,
      lastSaveTime: null,
      sourceCollapsed: false,
      onToggleSource: vi.fn(),
      inspectorCollapsed: true,
      onToggleInspector: vi.fn(),
      onToggleCommandPalette: vi.fn(),
      onTogglePreferences: vi.fn(),
      onHelp: vi.fn(),
      onAbout: vi.fn(),
      onSave: vi.fn(),
      onSaveClick: vi.fn(),
      saveTitle: 'Save raw .coral source (Ctrl+S)',
      onLoad: vi.fn(),
      overflowMenuOpen: false,
      onToggleOverflowMenu: vi.fn(),
      onCloseOverflowMenu: vi.fn(),
      theme: lightTheme as unknown as Record<string, string>,
    } as unknown as Controller['header'],
    themeName: 'light',
    editor: {
      dsl: '@diagram architecture\napi service as "API"\n',
      dslType: 'coral',
      sourceCollapsed: false,
      isDslReadOnly: false,
      parseErrors: [],
      mermaidConversion: null,
      onConvertMermaidToCoral: vi.fn(),
      onCancelMermaidConversion: vi.fn(),
      theme: lightTheme as unknown as Record<string, string>,
    } as unknown as Controller['editor'],
    canvas: {
      notation: 'architecture',
      nodes: [{ id: 'api', type: 'symbol', position: { x: 0, y: 0 }, data: { label: 'API', nodeType: 'service' } }],
      edges: [],
      isLoading: false,
      sceneError028: undefined,
      renderStyle028: 'anemone',
      renderPreviewSvg: vi.fn(() => '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"></svg>'),
    } as unknown as Controller['canvas'],
    sequence: null,
    welcome: {
      isOpen: false,
      hasRecovery: false,
      announcement: '',
      onRecover: vi.fn(),
      onDiscardRecovery: vi.fn(),
      onBlank: vi.fn(),
      onExample: vi.fn(),
      onOpenFile: vi.fn(),
      onAnnouncement: vi.fn(),
      onClose: vi.fn(),
      theme: lightTheme as unknown as Record<string, string>,
    },
    help: {
      isOpen: false,
      onClose: vi.fn(),
      onOpenWelcome: vi.fn(),
      theme: lightTheme as unknown as Record<string, string>,
    },
    about: {
      isOpen: false,
      identity: null,
      onClose: vi.fn(),
      theme: lightTheme as unknown as Record<string, string>,
    },
  };

  return {
    ...base,
    ...overrides,
    header: { ...base.header, ...overrides.header } as Controller['header'],
    editor: { ...base.editor, ...overrides.editor } as Controller['editor'],
    canvas: { ...base.canvas, ...overrides.canvas } as Controller['canvas'],
    recovery: { ...base.recovery, ...overrides.recovery } as Controller['recovery'],
    welcome: { ...base.welcome, ...overrides.welcome } as Controller['welcome'],
    help: { ...base.help, ...overrides.help } as Controller['help'],
    about: { ...base.about, ...overrides.about } as Controller['about'],
  } as Controller;
}

describe('Workstream C: controller.canvas.renderPreviewSvg & NarrowReadOnlyView0220', () => {
  const originalMatchMedia = window.matchMedia;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalClipboard = navigator.clipboard;

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(`coral-welcome-seen:${EXPECTED_RELEASE_VERSION}`, 'true');
    window.history.replaceState(null, '', '/');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    elkMock.mockReset();
    elkMock.mockImplementation(successfulElkLayout);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.matchMedia = originalMatchMedia;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: originalClipboard,
    });
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('exposes non-mutating controller.canvas.renderPreviewSvg() guarded against loading, errors, and empty nodes', async () => {
    const mm = makeMatchMediaController(false);
    window.matchMedia = mm.matchMedia;

    const { result } = renderHook(() => useRealEditorController());
    // During initial loading before layout completes, renderPreviewSvg returns null.
    expect(result.current.canvas.renderPreviewSvg()).toBeNull();

    await waitFor(() => expect(result.current.canvas.isLoading).toBe(false));
    await waitFor(() => expect(result.current.canvas.nodes.length).toBeGreaterThan(0));

    const baselineDsl = result.current.editor.dsl;
    const svg = result.current.canvas.renderPreviewSvg();
    expect(svg).toContain('<svg');
    expect(result.current.editor.dsl).toBe(baselineDsl);

    // Invalid unparsed/blocked source returns null rather than throwing or rendering stale diagram.
    act(() => {
      result.current.editor.onDslChange('@diagram flowchart\nbroken =\n');
    });
    expect(result.current.canvas.renderPreviewSvg()).toBeNull();
    await waitFor(() => expect(result.current.sourceErrorsLocked).toBe(true));
    expect(result.current.canvas.renderPreviewSvg()).toBeNull();

    // Blank valid document with 0 nodes returns null.
    act(() => {
      result.current.header.onOpenFile?.({ name: 'blank.coral', text: '@diagram flowchart\n' });
    });
    await waitFor(() => expect(result.current.canvas.nodes).toHaveLength(0));
    await waitFor(() => expect(result.current.canvas.isLoading).toBe(false));
    expect(result.current.canvas.renderPreviewSvg()).toBeNull();
  });

  it('branches cleanly in AppView between < 800px NarrowReadOnlyView0220 and >= 800px DesktopAppView across resize toggles', async () => {
    const mm = makeMatchMediaController(true);
    window.matchMedia = mm.matchMedia;
    URL.createObjectURL = vi.fn(() => 'blob:narrow-preview-1') as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;

    render(<App />);

    await waitFor(() => expect(document.querySelector('.coral-narrow-readonly')).not.toBeNull());
    expect(document.querySelector('.coral-app-shell')).toBeNull();
    expect(screen.queryByLabelText('DSL editor')).toBeNull();
    const notice = document.querySelector('[data-coral-narrow-notice]');
    expect(notice?.textContent).toMatch(/desktop Chrome/i);
    expect(notice?.textContent).toMatch(/800/);

    // Resize to >= 800px: unmounts narrow view and mounts desktop shell cleanly.
    act(() => mm.setNarrow(false));
    await waitFor(() => expect(document.querySelector('.coral-app-shell')).not.toBeNull());
    expect(document.querySelector('.coral-narrow-readonly')).toBeNull();
    expect(screen.getByLabelText('DSL editor')).toBeDefined();

    // Resize back to < 800px: unmounts desktop shell cleanly and restores narrow view.
    act(() => mm.setNarrow(true));
    await waitFor(() => expect(document.querySelector('.coral-narrow-readonly')).not.toBeNull());
    expect(document.querySelector('.coral-app-shell')).toBeNull();
  });

  it('defaults cleanly to desktop view when window.matchMedia is unavailable or throws', async () => {
    window.matchMedia = ((query: string) => {
      if (query === '(max-width: 799px)') {
        throw new Error('matchMedia unsupported');
      }
      return {
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      };
    }) as unknown as typeof window.matchMedia;

    render(<App />);
    await waitFor(() => expect(document.querySelector('.coral-app-shell')).not.toBeNull());
    expect(document.querySelector('.coral-narrow-readonly')).toBeNull();
  });

  it('renders header metadata, Save button with saveTitle & onSaveClick, RecoveryBanner, OpenFailureList, and HelpDialog', () => {
    const onSaveClick = vi.fn();
    const onHelp = vi.fn();
    const onRecover = vi.fn();
    const onDiscard = vi.fn();
    const onDismissOpenFailure = vi.fn();

    URL.createObjectURL = vi.fn(() => 'blob:preview') as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;

    const baseController = makeFakeController({
      rasterExportError: 'PNG export failed',
      guidanceAnnouncement: 'Saved Order Service.',
      openFailure: {
        fileName: 'bad.coral',
        reasons: [{ severity: 'error', code: 'coral.open.failed', message: 'Invalid syntax' }],
      },
      onDismissOpenFailure,
      recovery: {
        hasData: true,
        data: {
          timestamp: Date.now(),
          documentName: 'Recovered Draft',
          dslType: 'coral',
          dsl: '@diagram architecture\napi service\n',
          notation: 'architecture',
          nodePositions: {},
        },
        onRecover,
        onDiscard,
      },
      header: {
        documentName: 'Checkout Flow',
        saveTitle: 'Save raw .coral source (Ctrl+S)',
        onSaveClick,
        onHelp,
      } as unknown as Controller['header'],
    });

    const { rerender } = render(<NarrowReadOnlyView0220 controller={baseController} />);

    expect(screen.getByText('Checkout Flow')).toBeDefined();
    expect(screen.getByText('architecture')).toBeDefined();
    const saveBtn = screen.getByRole('button', { name: 'Save' });
    expect(saveBtn.getAttribute('title')).toBe('Save raw .coral source (Ctrl+S)');
    fireEvent.click(saveBtn);
    expect(onSaveClick).toHaveBeenCalledOnce();

    const helpBtn = document.querySelector<HTMLElement>('.coral-narrow-readonly [data-coral-narrow-focus]');
    expect(helpBtn).not.toBeNull();
    fireEvent.click(helpBtn!);
    expect(onHelp).toHaveBeenCalledOnce();

    expect(screen.getByText('Recovered diagram found')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Restore recovered diagram' }));
    expect(onRecover).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Discard recovered diagram' }));
    expect(onDiscard).toHaveBeenCalledOnce();

    expect(screen.getByText('PNG export failed')).toBeDefined();
    expect(screen.getByText(/Could not open bad\.coral/)).toBeDefined();

    const liveStatus = document.querySelector('[role="status"][aria-live="polite"]');
    expect(liveStatus?.textContent).toContain('Saved Order Service.');

    // Opening HelpDialog renders accessible dialog.
    rerender(
      <NarrowReadOnlyView0220
        controller={{
          ...baseController,
          help: {
            isOpen: true,
            onClose: vi.fn(),
            theme: lightTheme as unknown as Record<string, string>,
          },
        }}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Help' })).toBeDefined();
  });

  it('hides OpenFailureList while WelcomeDialog is open and renders MermaidConversionBanner & AboutDialog', () => {
    URL.createObjectURL = vi.fn(() => 'blob:preview') as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;
    const onConvert = vi.fn();
    const onCancel = vi.fn();

    const baseController = makeFakeController({
      openFailure: {
        fileName: 'hidden.coral',
        reasons: [{ severity: 'error', code: 'coral.open.failed', message: 'Hidden behind welcome' }],
      },
      editor: {
        mermaidConversion: {
          kind: 'refused',
          sourceText: 'pie title Pets\n',
          flowchartTarget: 'flowchart',
          result: {
            ok: false,
            detectedKind: 'unsupported',
            diagnostics: [{ severity: 'error', code: 'mermaid.unsupported', message: 'Unsupported kind' }],
            lossSummary: { warningCount: 0, infoCount: 0, lossy: false, semanticCount: 0, layoutCount: 0, cosmeticCount: 0, byCode: {} },
          },
        },
        onConvertMermaidToCoral: onConvert,
        onCancelMermaidConversion: onCancel,
      } as unknown as Controller['editor'],
    });

    const { rerender } = render(<NarrowReadOnlyView0220 controller={baseController} />);

    // With welcome closed, MermaidConversionBanner & OpenFailureList are visible.
    expect(screen.getByText(/Could not open hidden\.coral/)).toBeDefined();
    const banner = screen.getByTestId('mermaid-conversion-banner');
    expect(banner).toBeDefined();
    fireEvent.click(within(banner).getByRole('button', { name: 'Dismiss' }));
    expect(onCancel).toHaveBeenCalledOnce();

    // With WelcomeDialog open, OpenFailureList is suppressed.
    rerender(
      <NarrowReadOnlyView0220
        controller={{
          ...baseController,
          welcome: {
            isOpen: true,
            hasRecovery: false,
            announcement: '',
            onRecover: vi.fn(),
            onDiscardRecovery: vi.fn(),
            onBlank: vi.fn(),
            onExample: vi.fn(),
            onOpenFile: vi.fn(),
            onAnnouncement: vi.fn(),
            onClose: vi.fn(),
            theme: lightTheme as unknown as Record<string, string>,
          },
        }}
      />,
    );
    expect(screen.queryByText(/Could not open hidden\.coral/)).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Welcome to Coral' })).toBeDefined();

    // With AboutDialog open, AboutDialog renders cleanly.
    rerender(
      <NarrowReadOnlyView0220
        controller={{
          ...baseController,
          about: {
            isOpen: true,
            identity: { product: 'coral', version: EXPECTED_RELEASE_VERSION, commit: 'a'.repeat(40) },
            onClose: vi.fn(),
            theme: lightTheme as unknown as Record<string, string>,
          },
        }}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'About Coral' })).toBeDefined();
  });

  it('creates and revokes SVG Blob preview URLs on updates/unmount and falls back cleanly when unavailable', () => {
    let urlCounter = 0;
    const createSpy = vi.fn(() => `blob:svg-${++urlCounter}`);
    const revokeSpy = vi.fn();
    URL.createObjectURL = createSpy as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeSpy as typeof URL.revokeObjectURL;

    const firstController = makeFakeController();
    const { rerender, unmount } = render(<NarrowReadOnlyView0220 controller={firstController} />);

    const img1 = document.querySelector<HTMLImageElement>('img.coral-narrow-readonly__preview-img');
    expect(img1).not.toBeNull();
    expect(img1?.getAttribute('src')).toBe('blob:svg-1');
    expect(createSpy).toHaveBeenCalledTimes(1);

    // Updating dsl triggers a new SVG Blob URL and revokes the previous URL.
    const updatedController = makeFakeController({
      editor: { dsl: '@diagram architecture\ndb database as "DB"\n' } as unknown as Controller['editor'],
    });
    rerender(<NarrowReadOnlyView0220 controller={updatedController} />);
    expect(revokeSpy).toHaveBeenCalledWith('blob:svg-1');
    expect(document.querySelector('img.coral-narrow-readonly__preview-img')?.getAttribute('src')).toBe('blob:svg-2');

    // When renderPreviewSvg returns null (e.g. sceneError028), revokes previous URL and shows fallback.
    const errorController = makeFakeController({
      canvas: {
        sceneError028: 'Missing port route',
        renderPreviewSvg: vi.fn(() => null),
      } as unknown as Controller['canvas'],
    });
    rerender(<NarrowReadOnlyView0220 controller={errorController} />);
    expect(revokeSpy).toHaveBeenCalledWith('blob:svg-2');
    expect(document.querySelector('img.coral-narrow-readonly__preview-img')).toBeNull();
    expect(screen.getByText(/Missing port route/)).toBeDefined();

    // Also test unmount revocation after valid render.
    const thirdController = makeFakeController({
      editor: { dsl: '@diagram architecture\nweb service\n' } as unknown as Controller['editor'],
    });
    rerender(<NarrowReadOnlyView0220 controller={thirdController} />);
    expect(document.querySelector('img.coral-narrow-readonly__preview-img')?.getAttribute('src')).toBe('blob:svg-3');
    unmount();
    expect(revokeSpy).toHaveBeenCalledWith('blob:svg-3');

    // Missing URL.createObjectURL falls back cleanly without throwing.
    URL.createObjectURL = undefined as unknown as typeof URL.createObjectURL;
    render(<NarrowReadOnlyView0220 controller={makeFakeController()} />);
    expect(document.querySelector('img.coral-narrow-readonly__preview-img')).toBeNull();
    expect(screen.getByText(/Diagram preview is unavailable/i)).toBeDefined();
  });

  it('renders SequenceDiagram directly for sequence documents without calling renderPreviewSvg', () => {
    const renderPreviewSvg = vi.fn(() => '<svg></svg>');
    const seqSource = [
      '@diagram uml-sequence',
      'client participant as "Client"',
      'server participant as "Server"',
      'load = client -#> server [sync] as "GET /orders"',
      'reply = server -.-> client [return] as "200 OK"',
      '',
    ].join('\n');
    const projected = projectInstalledSourceToSuccessor028(seqSource);
    const sequenceGraph = successorSequenceDisplay028(projected.graph!);

    const controller = makeFakeController({
      themeName: 'dark',
      canvas: { notation: 'uml-sequence', renderPreviewSvg } as unknown as Controller['canvas'],
      sequence: {
        graph: sequenceGraph,
        error: null,
        renderStyle028: 'anemone',
        selected: null,
        mutationsDisabled: true,
        sourceMessageLabelEditable: false,
        onSourceMessageLabelEdit: vi.fn(),
        sourceMessageDeleteEditable: false,
        onSourceMessageDelete: vi.fn(),
        sourceMessageInsertEditable: false,
        onSourceAddMessageAfter: vi.fn(),
        sourceParticipantLabelEditable: false,
        onSourceParticipantLabelEdit: vi.fn(),
        sourceParticipantDeleteEditable: false,
        onSourceParticipantDelete: vi.fn(),
        onSelect: vi.fn(),
        onOperation: vi.fn(),
        onDismissError: vi.fn(),
        onRenderStyle028Change: vi.fn(),
      },
    });

    render(<NarrowReadOnlyView0220 controller={controller} />);

    expect(renderPreviewSvg).not.toHaveBeenCalled();
    expect(document.querySelector('img.coral-narrow-readonly__preview-img')).toBeNull();
    expect(document.querySelector('.coral-narrow-readonly__preview svg.coral-sequence-diagram')).not.toBeNull();
  });

  it('restores focus to narrow focus target on DeepLinkCue Escape/Dismiss and AppView cue dismissal', async () => {
    const mm = makeMatchMediaController(true);
    window.matchMedia = mm.matchMedia;
    URL.createObjectURL = vi.fn(() => 'blob:cue') as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;

    // End-to-end App deep link at < 800px: Dismiss restores focus to [data-coral-narrow-focus].
    window.history.replaceState(null, '', '/?example=order-service&catalog=1.0.0');
    const { unmount } = render(<App />);

    const cue = await screen.findByRole('region', { name: 'Deep-link guidance' });
    const helpTarget = document.querySelector<HTMLElement>('.coral-narrow-readonly [data-coral-narrow-focus]')!;
    expect(helpTarget).not.toBeNull();

    const dismissBtn = within(cue).getByRole('button', { name: 'Dismiss notice' });
    dismissBtn.focus();
    fireEvent.click(dismissBtn);

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Deep-link guidance' })).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(helpTarget));
    unmount();

    // Direct DeepLinkCue Escape + fallback to .coral-narrow-readonly__source when [data-coral-narrow-focus] is absent.
    const onDismiss = vi.fn();
    const wrapper = document.createElement('div');
    wrapper.className = 'coral-narrow-readonly';
    const pre = document.createElement('pre');
    pre.className = 'coral-narrow-readonly__source';
    pre.tabIndex = 0;
    wrapper.append(pre);
    document.body.append(wrapper);
    try {
      render(
        <DeepLinkCue
          cue={{
            kind: 'example',
            message: 'Opened example',
            actionLabel: 'Reflow',
            onAction: vi.fn(),
            onDismiss,
          }}
          sourceCollapsed
        />,
      );
      const renderedCue = screen.getByRole('region', { name: 'Deep-link guidance' });
      fireEvent.keyDown(renderedCue, { key: 'Escape' });
      expect(onDismiss).toHaveBeenCalledOnce();
      await waitFor(() => expect(document.activeElement).toBe(pre));

      restoreWorkspaceFocus(true);
      await waitFor(() => expect(document.activeElement).toBe(pre));
    } finally {
      wrapper.remove();
    }
  });

  it('copies .coral source safely with navigator.clipboard and handles missing or failing clipboard without throwing', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:copy') as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;
    const sourceText = '@diagram architecture\napi service as "API"\n';

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const { rerender } = render(<NarrowReadOnlyView0220 controller={makeFakeController({
      editor: { dsl: sourceText } as unknown as Controller['editor'],
    })} />);

    const pre = document.querySelector<HTMLElement>('pre.coral-narrow-readonly__source')!;
    expect(pre.textContent).toBe(sourceText);
    expect(pre.tabIndex).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Copy .coral' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(sourceText));
    await waitFor(() => expect(screen.getByTestId('narrow-copy-feedback').textContent).toBe('Copied .coral source.'));
    expect(document.querySelector('[role="status"][aria-live="polite"]')?.textContent).toContain('Copied .coral source.');

    // Missing clipboard does not throw and reports unavailable status.
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    rerender(<NarrowReadOnlyView0220 controller={makeFakeController({
      editor: { dsl: `${sourceText}db database\n` } as unknown as Controller['editor'],
    })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy .coral' }));
    await waitFor(() =>
      expect(screen.getByTestId('narrow-copy-feedback').textContent).toMatch(/Clipboard copy unavailable/i),
    );

    // Rejected writeText does not throw and reports copy failure.
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Copy .coral' }));
    await waitFor(() =>
      expect(screen.getByTestId('narrow-copy-feedback').textContent).toMatch(/Could not copy \.coral source/i),
    );
  });
});
