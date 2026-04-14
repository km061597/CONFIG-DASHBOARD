import { SettingsSchema, PatchRequestSchema, validateBeforeWrite } from '../schema';

describe('validateBeforeWrite', () => {
  it('passes through valid settings', () => {
    const data = { permissions: { allow: ['a'] } };
    expect(validateBeforeWrite(SettingsSchema, data)).toEqual(data);
  });

  it('passes through unknown keys (passthrough)', () => {
    const data = { customKey: 123 };
    expect(validateBeforeWrite(SettingsSchema, data)).toEqual(data);
  });

  it('throws on invalid permissions type', () => {
    const data = { permissions: 'oops' };
    expect(() => validateBeforeWrite(SettingsSchema, data)).toThrow('Validation failed');
  });

  it('throws on invalid patch request scope', () => {
    const data = { scope: 'invalid', key: 'x', value: 1 };
    expect(() => validateBeforeWrite(PatchRequestSchema, data)).toThrow('Validation failed');
  });

  it('throws on empty patch key', () => {
    const data = { scope: 'user', key: '', value: 1 };
    expect(() => validateBeforeWrite(PatchRequestSchema, data)).toThrow('Validation failed');
  });
});
