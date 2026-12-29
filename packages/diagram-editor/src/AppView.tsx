import { TextExportDialog } from './components/TextExportDialog';
import { MyIcons029 } from './components/MyIcons029';
import { DiagramFontFaces } from '@coral-viz/viz';
import { CommandPalette } from './CommandPalette';
import { AuthoringDialog } from './AuthoringDialog';
import { RecoveryBanner } from './RecoveryBanner';
import { AppHeader } from './components/AppHeader';
import { SequencePane } from './components/SequencePane';
import { CanvasPane } from './components/CanvasPane';
import { StencilDock } from './components/StencilDock';
import { DeepLinkCue, restoreWorkspaceFocus } from './components/DeepLinkCue';
import { EditorPane } from './components/EditorPane';
import { InspectorPane } from './components/InspectorPane';
import { NarrowReadOnlyView0220 } from './components/NarrowReadOnlyView0220';
import { PreferencesDialog } from './components/PreferencesDialog';
import type { useEditorController } from './useEditorController';
import { AboutDialog, HelpDialog, OpenFailureList, WelcomeDialog } from './GuidanceDialogs';
import { BottomPanel } from './BottomPanel';
import { Group, Panel, Separator, useGroupRef, usePanelRef } from 'react-resizable-panels';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ON_DEVICE_MODEL_AVAILABLE } from './releaseFeatures029';
import { DEFAULT_WORKSPACE_PREFERENCES } from './workspacePreferences';

// The on-device model loads only by dynamic import behind the build constant
// (R-066); when the constant is off, nothing imports it.
const OnDevicePanel = ON_DEVICE_MODEL_AVAILABLE ? lazy(() => import('./onDeviceModel/ui/OnDevicePanel')) : null;
const OnDevicePreference = ON_DEVICE_MODEL_AVAILABLE ? lazy(() => import('./onDeviceModel/ui/OnDevicePreference')) : null;

const NARROW_VIEWPORT_MEDIA_QUERY = '(max-width: 799px)';

function readNarrowViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return Boolean(window.matchMedia(NARROW_VIEWPORT_MEDIA_QUERY)?.matches);
  } catch {
    return false;
  }
}

export interface AppViewProps {
  controller: ReturnType<typeof useEditorController>;
}

/** Presentational shell; state and transitions belong to useEditorController. */
export function AppView({ controller }: AppViewProps) {
  const [narrowViewport, setNarrowViewport] = useState<boolean>(readNarrowViewport);
  const prevDeepLinkCueRef = useRef(controller.deepLinkCue);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    let mql: MediaQueryList | undefined;
    try {
      mql = window.matchMedia(NARROW_VIEWPORT_MEDIA_QUERY);
    } catch {
      return;
    }
    if (!mql) return;
    setNarrowViewport(Boolean(mql.matches));
    const onChange = (event: MediaQueryListEvent) => setNarrowViewport(Boolean(event.matches));
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    if (typeof mql.addListener === 'function') {
      mql.addListener(onChange);
      return () => mql.removeListener(onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const hadCue = prevDeepLinkCueRef.current !== null;
    prevDeepLinkCueRef.current = controller.deepLinkCue;
    if (!hadCue || controller.deepLinkCue !== null) return;
    if (
      (document.activeElement === null || document.activeElement === document.body) &&
      !document.querySelector('[role="dialog"][aria-modal="true"]') &&
      !controller.editor.mermaidConversion
    ) {
      restoreWorkspaceFocus(narrowViewport ? true : controller.editor.sourceCollapsed);
    }
  }, [controller.deepLinkCue, controller.editor.mermaidConversion, controller.editor.sourceCollapsed, narrowViewport]);

  return narrowViewport
    ? <NarrowReadOnlyView0220 controller={controller} />
    : <DesktopAppView controller={controller} />;
}

function DesktopAppView({ controller }: AppViewProps) {
  const {
    edgeStyles,
    fontSettings,
    rasterExportError,
    recovery,
    header,
    themeName,
    workspace,
    editorWidthPct,
    editor,
    canvas,
    inspector,
    sequence,
    commandPalette,
    welcome,
    help,
    about,
    authoring,
    preferences,
  } = controller;
  const sourceGroupRef = useGroupRef();
  const sourcePanelRef = usePanelRef();
  const bottomPanelRef = usePanelRef();
  const bottomHostRef = useRef<HTMLDivElement>(null);
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const propertiesInvokerRef = useRef<HTMLElement | null>(null);
  const [effectivePropertiesWidth, setEffectivePropertiesWidth] = useState(0);
  const [effectiveStencilOverlayWidth, setEffectiveStencilOverlayWidth] = useState(0);
  const [collapsedBottomPx, setCollapsedBottomPx] = useState(30);
  const bottomHeight = editor.diagnosticsCollapsed ? collapsedBottomPx : workspace.preferences.bottomHeightPx;
  const safeEditorWidthPct = Number.isFinite(editorWidthPct) && editorWidthPct > 0
    ? Math.min(80, Math.max(15, editorWidthPct))
    : DEFAULT_WORKSPACE_PREFERENCES.sourceWidthPercent;

  useLayoutEffect(() => {
    if (editor.sourceCollapsed) {
      sourcePanelRef.current?.collapse();
      return;
    }
    if (sourcePanelRef.current?.isCollapsed()) sourcePanelRef.current.expand();
    sourceGroupRef.current?.setLayout({ source: safeEditorWidthPct, canvas: 100 - safeEditorWidthPct });
  }, [editor.sourceCollapsed, safeEditorWidthPct, sourceGroupRef, sourcePanelRef]);

  useEffect(() => {
    if (!editor.sourceCollapsed) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest('[aria-label="DSL editor region"]')) {
      const toggle = document.querySelector<HTMLElement>('.coral-source-toggle');
      if (toggle) toggle.focus();
      else canvasStageRef.current?.querySelector<HTMLElement>('[aria-label="Diagram editor"]')?.focus();
    }
  }, [editor.sourceCollapsed]);

  useEffect(() => {
    if (editor.diagnosticsCollapsed) {
      bottomPanelRef.current?.resize(`${collapsedBottomPx}px`);
      bottomPanelRef.current?.collapse();
      const raf = window.requestAnimationFrame(() => {
        bottomPanelRef.current?.resize(`${collapsedBottomPx}px`);
        bottomPanelRef.current?.collapse();
      });
      return () => window.cancelAnimationFrame(raf);
    }
    bottomPanelRef.current?.resize(workspace.preferences.bottomHeightPx);
  }, [bottomPanelRef, collapsedBottomPx, editor.diagnosticsCollapsed, workspace.preferences.bottomHeightPx]);

  useEffect(() => {
    const bar = bottomHostRef.current?.querySelector<HTMLElement>('.coral-bottom-panel__bar');
    if (!bar) return;
    const update = () => {
      const height = bar.getBoundingClientRect().height;
      setCollapsedBottomPx(Math.max(30, Math.ceil(height)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    update();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const stage = canvasStageRef.current;
    if (!stage || !inspector) {
      setEffectivePropertiesWidth(0);
      return;
    }
    const update = () => setEffectivePropertiesWidth(
      stage.querySelector<HTMLElement>('[aria-label="Properties panel"]')?.getBoundingClientRect().width ?? 0,
    );
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    const panel = stage.querySelector<HTMLElement>('[aria-label="Properties panel"]');
    if (panel) observer.observe(panel);
    update();
    return () => observer.disconnect();
  }, [Boolean(inspector), workspace.preferences.propertiesWidthPx]);

  const floatingStencilOpen = controller.stencil.open && !controller.stencil.wideViewport;
  useEffect(() => {
    const stage = canvasStageRef.current;
    if (!stage || !floatingStencilOpen) {
      setEffectiveStencilOverlayWidth(0);
      return;
    }
    const update = () => {
      const overlay = stage.querySelector<HTMLElement>('[data-coral-canvas-overlay="symbols"]');
      const pane = stage.querySelector<HTMLElement>('main, section.coral-sequence-pane');
      if (!overlay) {
        setEffectiveStencilOverlayWidth(0);
        return;
      }
      const overlayRight = overlay.getBoundingClientRect().right;
      const paneLeft = pane?.getBoundingClientRect().left ?? stage.getBoundingClientRect().left;
      const overlap = overlayRight > 0 ? Math.max(0, Math.ceil(overlayRight - paneLeft)) : 168;
      setEffectiveStencilOverlayWidth(overlap);
    };
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    const overlay = stage.querySelector<HTMLElement>('[data-coral-canvas-overlay="symbols"]');
    if (overlay) observer.observe(overlay);
    update();
    return () => observer.disconnect();
  }, [floatingStencilOpen, Boolean(sequence)]);

  const closeProperties = (invoker?: HTMLElement) => {
    const restoreTarget = invoker ?? propertiesInvokerRef.current ?? inspector?.restoreFocusTo;
    header.onToggleInspector();
    propertiesInvokerRef.current = null;
    if (restoreTarget) queueMicrotask(() => restoreTarget.isConnected && restoreTarget.focus());
  };

  const toggleProperties = (invoker?: HTMLElement) => {
    if (inspector) {
      closeProperties(invoker);
      return;
    }
    propertiesInvokerRef.current = invoker ?? (document.activeElement as HTMLElement);
    header.onToggleInspector();
  };

  const resizePanelFromKeyboard = (
    event: ReactKeyboardEvent,
    panel: typeof sourcePanelRef,
    shrinkingKey: string,
    growingKey: string,
    persist: (size: { asPercentage: number; inPixels: number }) => void,
    onCollapsedChange?: (collapsed: boolean) => void,
    wasCollapsed?: boolean,
  ) => {
    if (event.key !== shrinkingKey && event.key !== growingKey) return;
    const handle = panel.current;
    if (!handle) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === shrinkingKey && handle.isCollapsed()) return;
    const current = handle.getSize();
    const direction = event.key === shrinkingKey ? -1 : 1;
    handle.resize(`${current.inPixels + direction * (event.shiftKey ? 4 : 16)}px`);
    window.requestAnimationFrame(() => {
      const latest = panel.current;
      if (!latest) return;
      const collapsed = latest.isCollapsed();
      if (onCollapsedChange && wasCollapsed !== undefined && collapsed !== wasCollapsed) {
        onCollapsedChange(collapsed);
      }
      const size = latest.getSize();
      if (!collapsed && !wasCollapsed && size.asPercentage > 0 && size.inPixels > 0) {
        persist(size);
      }
    });
  };

  const documentSummaryText = `${
    editor.dslType === 'coral' ? 'Coral DSL' : editor.dslType === 'mermaid'
      ? editor.sourceOwnedImport ? 'Mermaid source' : 'Mermaid'
      : editor.dslType === 'dot' ? 'DOT source' : 'PlantUML source'
  } · ${canvas.nodes.length} nodes · ${canvas.edges.length} edges · ${canvas.notation} notation`;

  const bottomTheme = {
    bg: editor.theme.editorBg,
    text: editor.theme.editorText,
    textMuted: editor.theme.lineNumbersText,
    border: editor.theme.lineNumbersBorder,
    errorText: editor.theme.errorText,
    warningText: editor.theme.warningText,
    hoverBg: editor.theme.controlBgHover,
    inputBg: editor.theme.editorBg,
    inputText: editor.theme.editorText,
    buttonBg: editor.theme.controlBgActive,
    buttonText: editor.theme.controlText,
    successText: 'var(--coral-success)',
    infoBg: editor.theme.lineNumbersBg,
    userBg: 'transparent',
    assistantBg: editor.theme.lineNumbersBg,
    codeBg: 'var(--coral-surface-subtle)',
  };

  return (
    <div
      data-coral-theme={themeName}
      className="coral-app-shell"
      style={{ display: 'flex', flexDirection: 'column' }}
      onDragOver={controller.shell.onDragOver}
      onDrop={controller.shell.onDrop}
    >
      <style>{edgeStyles}</style>
      <DiagramFontFaces settings={fontSettings} />
      {rasterExportError && (
        <div role="alert" className="coral-notice coral-notice--error" style={{ padding: '8px 16px' }}>
          {rasterExportError}
        </div>
      )}
      {controller.openFailure && !controller.welcome.isOpen && (
        <OpenFailureList failure={controller.openFailure} onDismiss={controller.onDismissOpenFailure} />
      )}
      <div
        role="status"
        aria-live="polite"
        style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}
      >
        {controller.guidanceAnnouncement}
      </div>

      {recovery.hasData && recovery.data && (
        <RecoveryBanner
          recoveryData={recovery.data}
          onRecover={recovery.onRecover}
          onDiscard={recovery.onDiscard}
        />
      )}

      <AppHeader {...header} onToggleInspector={toggleProperties} />

      <Group
        orientation="vertical"
        className="coral-workspace"
        id="workspace-vertical"
        onLayoutChanged={(_layout, meta) => {
          if (!meta.isUserInteraction || !bottomPanelRef.current) return;
          const collapsed = bottomPanelRef.current.isCollapsed();
          if (collapsed !== editor.diagnosticsCollapsed) editor.onToggleDiagnostics();
          if (!collapsed) workspace.onBottomHeightChange(bottomPanelRef.current.getSize().inPixels);
        }}
      >
        <Panel id="upper" minSize={320}>
          <Group
            orientation="horizontal"
            className="coral-upper-workspace"
            id="workspace-horizontal"
            groupRef={sourceGroupRef}
            defaultLayout={editor.sourceCollapsed
              ? { source: 0, canvas: 100 }
              : { source: safeEditorWidthPct, canvas: 100 - safeEditorWidthPct }}
            onLayoutChanged={(layout, meta) => {
              if (!meta.isUserInteraction || !sourcePanelRef.current) return;
              const collapsed = sourcePanelRef.current.isCollapsed();
              if (collapsed !== editor.sourceCollapsed) {
                workspace.onSourceCollapsedChange(collapsed);
              }
              if (!collapsed && !editor.sourceCollapsed && layout.source > 0) {
                workspace.onSourceWidthChange(layout.source);
              }
            }}
          >
            <Panel
              id="source"
              panelRef={sourcePanelRef}
              collapsible
              collapsedSize={0}
              minSize={220}
              maxSize={520}
              defaultSize={editor.sourceCollapsed ? '0%' : `${safeEditorWidthPct}%`}
            >
              <div className="coral-source-host" hidden={editor.sourceCollapsed}>
                <EditorPane {...editor} />
              </div>
            </Panel>
            <Separator
              id="source-separator"
              aria-label="Resize source"
              className="coral-splitter coral-splitter--vertical"
              onKeyDownCapture={(event) => resizePanelFromKeyboard(
                event,
                sourcePanelRef,
                'ArrowLeft',
                'ArrowRight',
                (size) => workspace.onSourceWidthChange(size.asPercentage),
                workspace.onSourceCollapsedChange,
                editor.sourceCollapsed,
              )}
            />
            <Panel id="canvas" minSize={224}>
              <div className="coral-canvas-column">
                {controller.deepLinkCue && (
                  <DeepLinkCue
                    cue={controller.deepLinkCue}
                    sourceCollapsed={editor.sourceCollapsed}
                  />
                )}
                <div
                  ref={canvasStageRef}
                  className="coral-canvas-stage"
                  style={{
                    '--coral-properties-safe-width': `${effectivePropertiesWidth}px`,
                    '--coral-stencil-overlay-width': `${effectiveStencilOverlayWidth}px`,
                  } as CSSProperties}
                >
                  <StencilDock
                    open={controller.stencil.open}
                    wideViewport={controller.stencil.wideViewport}
                    onOpen={controller.stencil.onOpen}
                    onClose={controller.stencil.onClose}
                    notation={controller.stencil.notation}
                    entries={controller.stencil.entries}
                    readOnlyReason={controller.stencil.readOnlyReason}
                    editionHint={controller.stencil.editionHint}
                    onPlaceStencil={controller.stencil.onPlace}
                    onOpenMyIcons={controller.stencil.onOpenMyIcons}
                  />
                  {sequence
                    ? <SequencePane graph={sequence.graph} selected={sequence.selected} error={sequence.error}
                      onSelect={sequence.onSelect}
                      revealTarget={sequence.revealTarget}
                      onShowInSource={sequence.onShowInSource}
                      theme={canvas.theme} themeMode={themeName === 'dark' ? 'dark' : 'light'} fontSettings={fontSettings}
                      renderStyle028={sequence.renderStyle028}
                      onRenderStyle028Change={sequence.onRenderStyle028Change}
                      updateStatus={canvas.updateStatus}
                      stencilDropDisabled={Boolean(controller.stencil.readOnlyReason)}
                      onDropStencil={(key) => controller.stencil.onPlace(key)} />
                    : <CanvasPane {...canvas} topCueVisible={Boolean(controller.deepLinkCue)}
                      stencilDropDisabled={Boolean(controller.stencil.readOnlyReason)}
                      onDropStencil={controller.stencil.onPlace} />}
                  {inspector && <InspectorPane
                    {...inspector}
                    sequence={sequence ?? undefined}
                    activeTab={workspace.preferences.propertiesTab}
                    onTabChange={workspace.onPropertiesTabChange}
                    widthPx={workspace.preferences.propertiesWidthPx}
                    onWidthChange={workspace.onPropertiesWidthChange}
                    onClose={closeProperties}
                  />}
                </div>
              </div>
            </Panel>
          </Group>
        </Panel>
        <Separator
          id="bottom-separator"
          aria-label="Resize bottom panel"
          className="coral-splitter coral-splitter--horizontal"
          onKeyDownCapture={(event) => resizePanelFromKeyboard(
            event,
            bottomPanelRef,
            'ArrowDown',
            'ArrowUp',
            (size) => workspace.onBottomHeightChange(size.inPixels),
            (collapsed) => {
              if (collapsed !== editor.diagnosticsCollapsed) editor.onToggleDiagnostics();
            },
            editor.diagnosticsCollapsed,
          )}
        />
        <Panel
          id="bottom"
          panelRef={bottomPanelRef}
          defaultSize={bottomHeight}
          minSize={120}
          collapsedSize={collapsedBottomPx}
          collapsible
          groupResizeBehavior="preserve-pixel-size"
        >
          <div ref={bottomHostRef} style={{ height: '100%' }}>
            <BottomPanel
              activeTab={editor.bottomPanelTab}
              onTabChange={editor.onBottomPanelTabChange}
              collapsed={editor.diagnosticsCollapsed}
              onToggleCollapsed={editor.onToggleDiagnostics}
              onExpand={editor.onExpandDiagnostics}
              diagnosticEntries={editor.diagnosticEntries}
              sourceDiagnostics={editor.sourceDiagnostics}
              documentSummary={(
                <div role="status" className="coral-document-summary" title={documentSummaryText}>
                  {documentSummaryText}
                </div>
              )}
              onDiagnosticHover={editor.onDiagnosticHover}
              onAskAboutDiagnostic={editor.onAskAboutDiagnostic}
              canCheckConformance={editor.canCheckConformance}
              onCheckConformance={editor.onCheckConformance}
              notificationLevel={editor.notificationLevel}
              onNotificationLevelChange={editor.onNotificationLevelChange}
              conformanceReport={editor.conformanceReport}
              conformanceCheckError={editor.conformanceCheckError}
              conformanceNotChecked={editor.conformanceNotChecked}
              chatEntries={editor.chatEntries}
              turnCount={editor.turnCount}
              activityEntries={editor.activityEntries}
              isGenerating={editor.isGenerating}
              hasApiKey={editor.hasApiKey}
              onSubmit={editor.onPromptSubmit}
              submitDisabledReason={editor.promptDisabledReason}
              onCancelGeneration={editor.onCancelGeneration}
              onConfirmChatAction={editor.onConfirmChatAction}
              onCancelChatAction={editor.onCancelChatAction}
              onDevicePanel={OnDevicePanel && controller.onDevice.enabled
                ? <Suspense fallback={null}><OnDevicePanel host={controller.onDevice.host} /></Suspense> : undefined}
              theme={bottomTheme}
            />
          </div>
        </Panel>
      </Group>

      <CommandPalette {...commandPalette} themeName={themeName} />
      {authoring && <AuthoringDialog {...authoring} themeName={themeName} />}
      {controller.textExport && <TextExportDialog {...controller.textExport} themeName={themeName} />}
      <MyIcons029 {...controller.myIcons} />
      <PreferencesDialog {...preferences} themeName={themeName}
        onDeviceSection={OnDevicePreference ? <Suspense fallback={null}>
          <OnDevicePreference enabled={controller.onDevice.enabled} onEnabledChange={controller.onDevice.onEnabledChange}
            themeName={themeName} />
        </Suspense> : undefined} />
      <WelcomeDialog {...welcome} themeName={themeName} />
      <HelpDialog {...help} themeName={themeName} />
      <AboutDialog {...about} themeName={themeName} />
    </div>
  );
}
