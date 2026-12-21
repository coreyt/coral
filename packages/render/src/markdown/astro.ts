/**
 * `@coral-viz/render/astro` — zero-extra-dependency Astro integration that
 * registers {@link remarkCoral} in `markdown.remarkPlugins`.
 */
import {
  CoralMarkdownRenderError,
  remarkCoral,
  type CoralMarkdownDiagnostic,
  type CoralMarkdownDirection,
  type CoralMarkdownErrorMode,
  type CoralMarkdownFenceMeta,
  type CoralMarkdownPluginOptions,
  type CoralMarkdownRenderOptions,
  type CoralMarkdownRenderResult,
  type CoralMarkdownStyle,
  type CoralMarkdownTheme,
  type CoralSourceResolveContext,
  type RemarkAstNode,
  type RemarkCoralOptions,
  type RemarkTransformer,
  type RemarkVFile,
} from './remark.js';

export type {
  CoralMarkdownDiagnostic,
  CoralMarkdownDirection,
  CoralMarkdownErrorMode,
  CoralMarkdownFenceMeta,
  CoralMarkdownPluginOptions,
  CoralMarkdownRenderOptions,
  CoralMarkdownRenderResult,
  CoralMarkdownStyle,
  CoralMarkdownTheme,
  CoralSourceResolveContext,
  RemarkAstNode,
  RemarkCoralOptions,
  RemarkTransformer,
  RemarkVFile,
};
export { CoralMarkdownRenderError, remarkCoral };

export type CoralAstroIntegrationOptions = RemarkCoralOptions;

export interface AstroConfigLike {
  markdown?: {
    remarkPlugins?: unknown[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface AstroUserConfigUpdate {
  markdown?: {
    remarkPlugins?: unknown[];
  };
}

export interface AstroConfigSetupContext {
  config?: AstroConfigLike;
  updateConfig: (config: AstroUserConfigUpdate) => void;
}

export interface AstroIntegrationLike {
  name: string;
  hooks: {
    'astro:config:setup': (context: AstroConfigSetupContext) => void;
  };
}

function hasRemarkCoralRegistered(plugins: readonly unknown[] | undefined): boolean {
  if (!Array.isArray(plugins)) return false;
  return plugins.some(
    (entry) => entry === remarkCoral || (Array.isArray(entry) && entry[0] === remarkCoral),
  );
}

/**
 * Astro integration registering `@coral-viz/render/remark` so ` ```coral `
 * blocks compile into zero-JS, dual-theme accessible SVG figures during build.
 */
export function coralAstroIntegration(
  options: CoralAstroIntegrationOptions = {},
): AstroIntegrationLike {
  return {
    name: '@coral-viz/render/astro',
    hooks: {
      'astro:config:setup': ({ config, updateConfig }) => {
        if (hasRemarkCoralRegistered(config?.markdown?.remarkPlugins)) {
          return;
        }
        updateConfig({
          markdown: {
            remarkPlugins: [[remarkCoral, options]],
          },
        });
      },
    },
  };
}

export default coralAstroIntegration;
