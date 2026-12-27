import { getGenAISettings } from '../actions/genaiSettings';
import { GENAI_SETTINGS_KEY } from './genaiSettings';

export const genAISettingsExtender = {
  path: '/',
  extend: (dispatchActions) => {
    if (!dispatchActions.some((action) => action.key === GENAI_SETTINGS_KEY)) {
      dispatchActions.push({
        key: GENAI_SETTINGS_KEY,
        promise: ({ store: { dispatch } }) =>
          __SERVER__ && dispatch(getGenAISettings()),
      });
    }
    return dispatchActions;
  },
};
