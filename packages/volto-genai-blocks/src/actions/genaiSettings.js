export const GET_GENAI_SETTINGS = 'GET_GENAI_SETTINGS';

export const getGenAISettings = () => ({
  type: GET_GENAI_SETTINGS,
  request: {
    op: 'get',
    path: '/@genai-settings',
  },
});
