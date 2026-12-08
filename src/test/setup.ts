import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
});
