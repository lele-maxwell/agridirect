import { render, screen } from '@testing-library/react-native';

import Home from '../src/app/Home';

test('shows the AgriDirect name', async () => {
  await render(<Home />);
  expect(screen.getByText('AgriDirect')).toBeTruthy();
  expect(screen.getByText('Farm produce, direct from farmers')).toBeTruthy();
});
