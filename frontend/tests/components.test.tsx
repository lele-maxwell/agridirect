import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../src/components/Button';
import { Text } from '../src/components/Text';

describe('Button', () => {
  it('shows its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Call seller" onPress={onPress} />);
    await fireEvent.press(screen.getByText('Call seller'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Send" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText('Send'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Text', () => {
  it('renders its children', async () => {
    await render(<Text>Hello</Text>);
    expect(screen.getByText('Hello')).toBeTruthy();
  });
});
