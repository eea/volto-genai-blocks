vi.mock('@plone/volto/registry', () => ({
  __esModule: true,
  default: { settings: { genai: { compatibleBlocks: ['slate'] } } },
}));

const { getBlockSettings, isBlockAIActive, isGenAIEnabled } = await import(
  './genaiSettings'
);

const state = ({
  enabled = true,
  blocks = { enabled: true },
  error = false,
  types = ['slate', 'columnsBlock'],
} = {}) => ({
  reduxAsyncConnect: {
    loadState: { genAISettings: { error } },
    genAISettings: {
      enabled,
      features: {
        blocks: { ...blocks, compatible_block_types: types },
      },
    },
  },
});

describe('genaiSettings', () => {
  it('enables AI only on explicit settings', () => {
    expect(isGenAIEnabled(state())).toBe(true);
    expect(isGenAIEnabled(state({ enabled: false }))).toBe(false);
    expect(isGenAIEnabled({})).toBe(false);
  });

  it('never enables AI when the SSR fetch failed', () => {
    expect(isGenAIEnabled(state({ error: true }))).toBe(false);
    expect(isBlockAIActive(state({ error: true }), 'slate')).toBe(false);
  });

  it('exposes the block feature payload', () => {
    expect(getBlockSettings(state()).compatible_block_types).toEqual([
      'slate',
      'columnsBlock',
    ]);
  });

  it('requires the block feature to be enabled', () => {
    expect(
      isBlockAIActive(state({ blocks: { enabled: false } }), 'slate'),
    ).toBe(false);
  });

  it('uses the block types published by the backend', () => {
    expect(isBlockAIActive(state(), 'slate')).toBe(true);
    expect(isBlockAIActive(state(), 'image')).toBe(false);
  });

  it('treats an empty backend list as no block types', () => {
    expect(isBlockAIActive(state({ types: [] }), 'slate')).toBe(false);
  });

  it('falls back to the configured blocks when the backend publishes none', () => {
    const withoutTypes = state();
    delete withoutTypes.reduxAsyncConnect.genAISettings.features.blocks
      .compatible_block_types;

    expect(isBlockAIActive(withoutTypes, 'slate')).toBe(true);
    expect(isBlockAIActive(withoutTypes, 'columnsBlock')).toBe(false);
  });

  it('ignores a missing block type', () => {
    expect(isBlockAIActive(state(), undefined)).toBe(false);
  });
});
