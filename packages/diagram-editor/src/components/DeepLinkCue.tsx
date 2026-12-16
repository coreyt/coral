import type { DeepLinkCueViewModel } from '../useEditorController';

export interface DeepLinkCueProps {
  readonly cue: DeepLinkCueViewModel;
  readonly sourceCollapsed: boolean;
}

export function restoreWorkspaceFocus(sourceCollapsed: boolean): void {
  queueMicrotask(() => {
    if (!sourceCollapsed) {
      const editor = document.querySelector<HTMLElement>('[aria-label="DSL editor"]');
      if (editor && editor.isConnected && !editor.closest('[hidden]')) {
        editor.focus();
        return;
      }
    }
    const toggle = document.querySelector<HTMLElement>('.coral-source-toggle');
    if (toggle && toggle.isConnected) {
      toggle.focus();
      return;
    }
    const diagram = document.querySelector<HTMLElement>('[aria-label="Diagram editor"]');
    if (diagram && diagram.isConnected) {
      diagram.focus();
      return;
    }
    const narrowTarget =
      document.querySelector<HTMLElement>('.coral-narrow-readonly [data-coral-narrow-focus]') ??
      document.querySelector<HTMLElement>('.coral-narrow-readonly__source');
    if (narrowTarget && narrowTarget.isConnected) {
      narrowTarget.focus();
    }
  });
}

/**
 * Lightweight, non-blocking dismissible notice rendered above the canvas stage
 * when opening a direct deep link or Mermaid-paste workspace.
 */
export function DeepLinkCue({ cue, sourceCollapsed }: DeepLinkCueProps) {
  return (
    <div
      role="region"
      aria-label="Deep-link guidance"
      className="coral-notice coral-notice--cue"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        cue.onDismiss();
        restoreWorkspaceFocus(sourceCollapsed);
      }}
    >
      <span className="coral-notice__title">{cue.message}</span>
      <div className="coral-notice__actions">
        <button
          type="button"
          className="coral-button coral-button--secondary"
          onClick={cue.onAction}
        >
          {cue.actionLabel}
        </button>
        <button
          type="button"
          className="coral-button coral-button--quiet"
          aria-label="Dismiss notice"
          onClick={() => {
            cue.onDismiss();
            restoreWorkspaceFocus(sourceCollapsed);
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
