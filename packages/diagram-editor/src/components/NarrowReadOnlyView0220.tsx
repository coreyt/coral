import { useEffect, useState } from 'react';
import { baseRenderStyle028, caveatFontCss028 } from '@coral-viz/render';
import { DiagramFontFaces, SequenceDiagram } from '@coral-viz/viz';
import { AboutDialog, HelpDialog, OpenFailureList, WelcomeDialog } from '../GuidanceDialogs';
import { RecoveryBanner, UnsavedIndicator } from '../RecoveryBanner';
import type { useEditorController } from '../useEditorController';
import { DeepLinkCue } from './DeepLinkCue';
import { MermaidConversionBanner } from './MermaidConversionBanner';

export interface NarrowReadOnlyView0220Props {
  controller: ReturnType<typeof useEditorController>;
}

/**
 * Independent responsive read-only view rendered for viewports narrower than
 * 800px (`(max-width: 799px)`). Avoids desktop `Panel`/`Group` constraints
 * while preserving recovery, deep-link guidance, modals, preview, and .coral access.
 */
export function NarrowReadOnlyView0220({ controller }: NarrowReadOnlyView0220Props) {
  const {
    fontSettings,
    rasterExportError,
    recovery,
    header,
    themeName,
    editor,
    canvas,
    sequence,
    welcome,
    help,
    about,
  } = controller;

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const hasSequence = sequence !== null;
  const renderPreviewSvg = canvas.renderPreviewSvg;

  useEffect(() => {
    setCopyFeedback(null);
  }, [editor.dsl]);

  useEffect(() => {
    if (hasSequence) {
      setPreviewUrl(null);
      return;
    }
    const svg = renderPreviewSvg?.() ?? null;
    if (!svg || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    setPreviewUrl(objectUrl);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    hasSequence,
    renderPreviewSvg,
    editor.dsl,
    canvas.nodes,
    canvas.edges,
    canvas.isLoading,
    canvas.sceneError028,
    canvas.renderStyle028,
    themeName,
  ]);

  const handleCopySource = async () => {
    try {
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
      if (!clipboard || typeof clipboard.writeText !== 'function') {
        setCopyFeedback('Clipboard copy unavailable in this browser.');
        return;
      }
      await clipboard.writeText(editor.dsl);
      setCopyFeedback('Copied .coral source.');
    } catch {
      setCopyFeedback('Could not copy .coral source.');
    }
  };

  const hasBlockingParseError = controller.sourceErrorsLocked
    || editor.parseErrors.some((entry) => entry.severity === undefined || entry.severity === 'error');
  const fallbackPreviewText = canvas.isLoading
    ? 'Loading diagram preview...'
    : canvas.sceneError028
      ? `Diagram preview unavailable: ${canvas.sceneError028}`
      : hasBlockingParseError
        ? 'Diagram preview is unavailable while source has syntax errors.'
        : canvas.nodes.length === 0
          ? 'No diagram nodes to preview.'
          : 'Diagram preview is unavailable in this environment.';

  const sourceLabel = editor.dslType === 'coral'
    ? 'Coral source (.coral)'
    : editor.dslType === 'mermaid'
      ? 'Mermaid source'
      : editor.dslType === 'dot'
        ? 'DOT source'
        : 'PlantUML source';

  const liveAnnouncement = [controller.guidanceAnnouncement, copyFeedback].filter(Boolean).join(' ');

  return (
    <div data-coral-theme={themeName} className="coral-narrow-readonly">
      <DiagramFontFaces settings={fontSettings} />
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: 0,
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {liveAnnouncement}
      </div>

      {rasterExportError && (
        <div role="alert" className="coral-notice coral-notice--error" style={{ padding: '8px 16px' }}>
          {rasterExportError}
        </div>
      )}
      {controller.openFailure && !welcome.isOpen && (
        <OpenFailureList failure={controller.openFailure} onDismiss={controller.onDismissOpenFailure} />
      )}
      {recovery.hasData && recovery.data && (
        <RecoveryBanner
          recoveryData={recovery.data}
          onRecover={recovery.onRecover}
          onDiscard={recovery.onDiscard}
        />
      )}

      <header className="coral-narrow-readonly__header">
        <div className="coral-narrow-readonly__identity">
          <span aria-hidden="true" className="coral-narrow-readonly__brand">◇</span>
          <span className="coral-narrow-readonly__title">{header.documentName}</span>
          <span className="coral-narrow-readonly__notation">{canvas.notation}</span>
          <UnsavedIndicator isDirty={header.isDirty} lastSaveTime={header.lastSaveTime} />
        </div>
        <div className="coral-narrow-readonly__actions">
          <button
            type="button"
            data-coral-control="save"
            className="coral-button coral-button--primary"
            title={header.saveTitle ?? 'Save diagram'}
            onClick={() => {
              void header.onSaveClick?.();
            }}
          >
            Save
          </button>
          {header.onHelp && (
            <button
              type="button"
              className="coral-button coral-button--quiet"
              data-coral-narrow-focus=""
              aria-label="Help"
              title="Help"
              onClick={header.onHelp}
            >
              Help
            </button>
          )}
        </div>
      </header>

      {controller.deepLinkCue && (
        <DeepLinkCue cue={controller.deepLinkCue} sourceCollapsed />
      )}
      {editor.mermaidConversion && (
        <MermaidConversionBanner
          conversion={editor.mermaidConversion}
          onConvert={editor.onConvertMermaidToCoral}
          onCancel={editor.onCancelMermaidConversion}
          theme={editor.theme}
        />
      )}

      <div
        role="note"
        data-coral-narrow-notice=""
        className="coral-narrow-readonly__notice"
      >
        Read-only preview on narrow screens. Full editing requires desktop Chrome (800×600 or larger).
      </div>

      <main className="coral-narrow-readonly__main">
        <section aria-label="Diagram preview" className="coral-narrow-readonly__preview">
          {sequence ? (
            <>
              <style>{caveatFontCss028()}</style>
              {sequence.error && (
                <div role="alert" className="coral-narrow-readonly__status">
                  {sequence.error}
                </div>
              )}
              <SequenceDiagram
                graph={sequence.graph}
                themeMode={themeName === 'dark' ? 'dark' : 'light'}
                fontSettings={fontSettings}
                renderStyle028={baseRenderStyle028(sequence.renderStyle028)}
                renderStyle0214={sequence.renderStyle028}
              />
            </>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={`Read-only diagram preview of ${header.documentName}`}
              className="coral-narrow-readonly__preview-img"
            />
          ) : (
            <div
              role={canvas.sceneError028 ? 'alert' : undefined}
              className="coral-narrow-readonly__fallback"
            >
              {fallbackPreviewText}
            </div>
          )}
        </section>

        <section aria-label="Read-only source" className="coral-narrow-readonly__source-section">
          <div className="coral-narrow-readonly__source-bar">
            <span className="coral-narrow-readonly__source-label">{sourceLabel}</span>
            <div className="coral-narrow-readonly__source-actions">
              {copyFeedback && (
                <span className="coral-narrow-readonly__copy-feedback" data-testid="narrow-copy-feedback">
                  {copyFeedback}
                </span>
              )}
              <button
                type="button"
                className="coral-button coral-button--secondary"
                onClick={() => {
                  void handleCopySource();
                }}
              >
                Copy .coral
              </button>
            </div>
          </div>
          <pre
            className="coral-narrow-readonly__source"
            tabIndex={0}
            aria-label="Read-only diagram source"
          >
            {editor.dsl}
          </pre>
        </section>
      </main>

      <WelcomeDialog {...welcome} themeName={themeName} />
      <HelpDialog {...help} themeName={themeName} />
      <AboutDialog {...about} themeName={themeName} />
    </div>
  );
}
