import config from '@plone/volto/registry';

export const GENAI_SETTINGS_KEY = 'genAISettings';

const settingsOf = (state) => state?.reduxAsyncConnect?.[GENAI_SETTINGS_KEY];

// Missing or failed SSR settings never enable AI.
export const isGenAIEnabled = (state) =>
  Boolean(
    !state?.reduxAsyncConnect?.loadState?.[GENAI_SETTINGS_KEY]?.error &&
      settingsOf(state)?.enabled === true,
  );

export const getBlockSettings = (state) => settingsOf(state)?.features?.blocks;

export const isBlockAIActive = (state, blockType) => {
  const blocks = getBlockSettings(state);
  if (!isGenAIEnabled(state) || blocks?.enabled !== true || !blockType) {
    return false;
  }
  const blockTypes = Array.isArray(blocks.compatible_block_types)
    ? blocks.compatible_block_types
    : config.settings.genai?.compatibleBlocks ?? [];
  return blockTypes.includes(blockType);
};
