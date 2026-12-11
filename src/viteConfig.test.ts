import { describe, expect, it } from 'vitest';
import config from '../vite.config';

describe('Vite deployment base', () => {
  it('uses relative asset URLs so the app works from a subdirectory', () => {
    expect(config.base).toBe('./');
  });
});
