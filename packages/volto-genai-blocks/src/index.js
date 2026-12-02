import getGenAIEdit from './GenAIEdit';
import LLMSummaryWidget from './LLMSummaryWidget';
import { genAISettingsExtender } from './helpers/genaiSettingsExtender';

// Fallback list for backends that do not publish their block knowledge yet.
const DEFAULT_COMPATIBLE_BLOCKS = ['slate', 'tabs_block', 'columnsBlock'];

const applyConfig = (config) => {
  const genai = config.settings.genai || {};
  genai.compatibleBlocks = genai.compatibleBlocks || DEFAULT_COMPATIBLE_BLOCKS;
  config.settings.genai = genai;

  // Every editable block is wrapped; isBlockAIActive decides per render which
  // ones actually show the trigger.
  Object.keys(config.blocks.blocksConfig).forEach((id) => {
    const blockConfig = config.blocks.blocksConfig[id];
    if (!blockConfig?.edit) return;
    config.blocks.blocksConfig[id] = {
      ...blockConfig,
      edit: getGenAIEdit(blockConfig.edit),
    };
  });

  config.widgets.id.llm_summary = LLMSummaryWidget;
  config.settings.asyncPropsExtenders = [
    ...(config.settings.asyncPropsExtenders || []),
    genAISettingsExtender,
  ];
  return config;
};

export default applyConfig;
