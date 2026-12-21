/**
 * `@coral-viz/render/diff` — pure-XML (`saxes`) anchor-aligned visual diff
 * engine for Coral SVG diagrams.
 */
export {
  SvgDiffParseError,
  extractSvgAnchors,
  type ExtractedSvgDocument,
  type ExtractedSvgEdgeAnchor,
  type ExtractedSvgNodeAnchor,
  type SvgAnchorKind,
  type SvgBounds,
  type SvgDiffErrorCode,
  type SvgViewBox,
} from './extractSvgAnchors.js';

export {
  diffCoralSvg,
  formatDiffSummaryMarkdown,
  renderAlignedDiffOverlaySvg,
  type CoralSvgChangedEdge,
  type CoralSvgDiffOptions,
  type CoralSvgDiffResult,
  type CoralSvgDiffStatus,
  type CoralSvgEdgeDiff,
  type CoralSvgEdgeSummary,
  type CoralSvgFrameShift,
  type CoralSvgMarkdownOptions,
  type CoralSvgMovedNode,
  type CoralSvgNodeDiff,
  type CoralSvgNodeSummary,
  type CoralSvgOverlayOptions,
  type CoralSvgRelabeledNode,
  type CoralSvgStyledNode,
} from './svgDiff.js';
