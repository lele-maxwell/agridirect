import { fireEvent, render, screen } from '@testing-library/react-native';

import '../src/i18n';
import { StateNotice } from '../src/components/StateNotice';

describe('StateNotice', () => {
  it('says it is loading', async () => {
    await render(<StateNotice kind="loading" />);
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('offers a retry when loading failed', async () => {
    const onRetry = jest.fn();
    await render(<StateNotice kind="error" onRetry={onRetry} />);
    await fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
