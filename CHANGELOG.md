# Changelog

## 0.1.6

- Skip parent selector expansion in local mode to reduce memory use.
- Bound resolved selector expansion to 4,096 characters and fall back to local selectors when the estimated size exceeds the limit.
- Refresh the parse cache when switching selector modes.

## 0.1.5

- Increase the default edit debounce from 150ms to 500ms, following HTML End Tag Labels.

## 0.1.4

- Keep labels visible while typing and replace them after the debounced parse to avoid flickering.

## 0.1.3

- Prepare a new release to retry Marketplace publishing; extension behavior is unchanged.

## 0.1.2

- Synchronize package metadata with the release version.
- Include actual and expected release tags in CI validation errors.

## 0.1.0

- Default to local selectors without the parent selector chain.
- Initial local preview for CSS, SCSS and Less closing brace labels.
- Parent selector resolution, configurable filtering, theme colors and commands.
- Debounced updates, split-editor cache, conservative syntax-error recovery.
