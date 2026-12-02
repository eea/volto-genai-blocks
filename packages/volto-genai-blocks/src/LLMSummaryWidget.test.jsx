import React from 'react';
import { IntlProvider } from 'react-intl';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { toast } from 'react-toastify';
import Toast from '@plone/volto/components/manage/Toast/Toast';

import LLMSummaryWidget from './LLMSummaryWidget';

const mockPost = vi.fn();

vi.mock('@plone/volto/helpers/Api/Api', () => ({
  __esModule: true,
  default: vi.fn(() => ({ post: mockPost })),
}));

vi.mock('@plone/volto/helpers/Url/Url', () => ({
  __esModule: true,
  flattenToAppURL: (url) => url,
}));

vi.mock('@plone/volto/components/theme/Icon/Icon', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: () => React.createElement('span', null, 'Icon'),
  };
});

vi.mock('@plone/volto/components/manage/Widgets/TextareaWidget', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props) =>
      React.createElement('textarea', {
        'aria-label': 'summary',
        value: props.value || '',
        onChange: (e) => props.onChange(props.id, e.target.value),
      }),
  };
});

const { useSelectorMock } = vi.hoisted(() => ({ useSelectorMock: vi.fn() }));

vi.mock('react-redux', () => ({
  __esModule: true,
  useSelector: useSelectorMock,
}));

const genAIState = (enabled = true) => ({
  content: { data: { '@id': 'http://localhost/page' } },
  reduxAsyncConnect: {
    genAISettings: { enabled, features: { blocks: { enabled } } },
  },
});

vi.mock('react-toastify', () => ({
  __esModule: true,
  toast: { success: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('./icons/genai.svg', () => ({ default: 'genai.svg' }));

const renderWidget = (props = {}) => {
  const onChange = vi.fn();
  render(
    <IntlProvider locale="en" messages={{}}>
      <LLMSummaryWidget
        id="llm_summary"
        title="Summary"
        value=""
        onChange={onChange}
        formData={{ title: 'Hello' }}
        {...props}
      />
    </IntlProvider>,
  );
  return { onChange };
};

describe('LLMSummaryWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSelectorMock.mockImplementation((selector) => selector(genAIState()));
  });

  it('hides the AI action when the form opted out', () => {
    renderWidget({ formData: { title: 'Hello', allow_llm_summary: false } });

    expect(screen.queryByText('Generate AI summary')).toBeNull();
  });

  it('hides the AI action when GenAI is disabled', () => {
    useSelectorMock.mockImplementation((selector) =>
      selector(genAIState(false)),
    );

    renderWidget();

    expect(screen.queryByText('Generate AI summary')).toBeNull();
  });

  it('shows the generate label when there is no value', () => {
    renderWidget();
    expect(screen.getByText('Generate AI summary')).toBeInTheDocument();
  });

  it('shows the regenerate label and hint when a value exists', () => {
    renderWidget({ value: 'existing summary' });
    expect(screen.getByText('Regenerate')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Manual edits welcome. Regenerating overwrites current text.',
      ),
    ).toBeInTheDocument();
  });

  it('generates a summary and reports success', async () => {
    mockPost.mockResolvedValueOnce({ llm_summary: 'A fresh summary' });
    const { onChange } = renderWidget();

    await act(async () => {
      fireEvent.click(screen.getByText('Generate AI summary'));
    });

    expect(mockPost).toHaveBeenCalledWith(
      'http://localhost/page/@llm-summary',
      {
        data: { properties: { title: 'Hello' } },
      },
    );
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith('llm_summary', 'A fresh summary'),
    );
    expect(toast.success).toHaveBeenCalled();
    const [notification] = toast.success.mock.calls[0];
    expect(notification.type).toBe(Toast);
    expect(notification.props).toMatchObject({
      success: true,
      title: 'Success',
      content: 'AI summary generated',
    });
  });

  it('warns when the backend returns an empty summary', async () => {
    mockPost.mockResolvedValueOnce({ llm_summary: '   ' });
    const { onChange } = renderWidget();

    await act(async () => {
      fireEvent.click(screen.getByText('Generate AI summary'));
    });

    await waitFor(() => expect(toast.warn).toHaveBeenCalled());
    const [notification] = toast.warn.mock.calls[0];
    expect(notification.type).toBe(Toast);
    expect(notification.props).toMatchObject({
      warning: true,
      title: 'Warning',
      content: 'Empty summary returned',
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports an error when generation fails', async () => {
    mockPost.mockRejectedValueOnce(new Error('boom'));
    renderWidget();

    await act(async () => {
      fireEvent.click(screen.getByText('Generate AI summary'));
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    const [notification] = toast.error.mock.calls[0];
    expect(notification.type).toBe(Toast);
    expect(notification.props).toMatchObject({
      error: true,
      title: 'Error',
      content: 'Summary generation failed: boom',
    });
  });

  it('asks for confirmation before overwriting an existing summary', async () => {
    renderWidget({ value: 'existing summary' });

    fireEvent.click(screen.getByText('Regenerate'));

    expect(screen.getByText('Regenerate AI summary?')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
