import React from 'react';

import applyConfig from './index';
import LLMSummaryWidget from './LLMSummaryWidget';
import { genAISettingsExtender } from './helpers/genaiSettingsExtender';

vi.mock('./GenAIEdit', () => ({
  __esModule: true,
  default: (edit) => ({ wrappedEdit: edit }),
}));

vi.mock('./LLMSummaryWidget', () => ({
  __esModule: true,
  default: () => null,
}));

const SlateEdit = () => null;
const TabsEdit = () => null;
const MemoEdit = React.memo(() => null);

const makeConfig = () => ({
  blocks: {
    blocksConfig: {
      slate: { id: 'slate', edit: SlateEdit },
      tabs_block: { id: 'tabs_block', edit: TabsEdit },
      image: { id: 'image', edit: MemoEdit },
      viewOnly: { id: 'viewOnly' },
    },
  },
  settings: {},
  widgets: { id: {} },
});

describe('applyConfig', () => {
  it('wraps every editable block, memoized editors included', () => {
    const config = applyConfig(makeConfig());

    expect(config.blocks.blocksConfig.slate.edit).toEqual({
      wrappedEdit: SlateEdit,
    });
    expect(config.blocks.blocksConfig.image.edit).toEqual({
      wrappedEdit: MemoEdit,
    });
  });

  it('leaves view-only blocks untouched', () => {
    const config = applyConfig(makeConfig());

    expect(config.blocks.blocksConfig.viewOnly.edit).toBeUndefined();
  });

  it('does not mutate the original block entries', () => {
    const config = makeConfig();
    const original = config.blocks.blocksConfig.slate;

    applyConfig(config);

    expect(original.edit).toBe(SlateEdit);
  });

  it('preserves other block config properties', () => {
    const config = applyConfig(makeConfig());

    expect(config.blocks.blocksConfig.slate.id).toBe('slate');
  });

  it('registers the default list of compatible blocks', () => {
    const config = applyConfig(makeConfig());

    expect(config.settings.genai.compatibleBlocks).toEqual([
      'slate',
      'tabs_block',
      'columnsBlock',
    ]);
  });

  it('keeps compatible blocks configured by the project', () => {
    const config = makeConfig();
    config.settings.genai = { compatibleBlocks: ['slate'] };

    expect(applyConfig(config).settings.genai.compatibleBlocks).toEqual([
      'slate',
    ]);
  });

  it('registers the LLM summary widget by id', () => {
    const config = applyConfig(makeConfig());

    expect(config.widgets.id.llm_summary).toBe(LLMSummaryWidget);
  });

  it('registers the GenAI settings extender once', () => {
    const config = makeConfig();
    config.settings.asyncPropsExtenders = ['existing'];

    expect(applyConfig(config).settings.asyncPropsExtenders).toEqual([
      'existing',
      genAISettingsExtender,
    ]);
  });

  it('returns the same config object it received', () => {
    const config = makeConfig();

    expect(applyConfig(config)).toBe(config);
  });
});
