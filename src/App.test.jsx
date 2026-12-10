import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

// Tells React this is a test environment, so act() flushes the render before the test continues.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it('renders without crashing', () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  act(() => root.render(<App />));
  expect(div.querySelector('svg')).not.toBeNull();
  act(() => root.unmount());
});
