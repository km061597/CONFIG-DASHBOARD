import { redactSecrets, writeScope } from '../writer';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { PatchRequest } from '@/types';

describe('redactSecrets', () => {
  it('leaves plain strings alone', () => {
    expect(redactSecrets('hello')).toBe('hello');
  });

  it('redacts entire string when it contains a Bearer token', () => {
    expect(redactSecrets('Authorization: Bearer abc123')).toBe('***REDACTED***');
  });

  it('redacts sk- keys', () => {
    expect(redactSecrets('sk-test12345')).toBe('***REDACTED***');
  });

  it('redacts by key name', () => {
    const obj = { apiKey: 'secret-value', normal: 'ok' };
    expect(redactSecrets(obj)).toEqual({ apiKey: '***REDACTED***', normal: 'ok' });
  });

  it('recursively redacts nested objects and arrays', () => {
    const obj = { list: ['ghp_xxx', 'safe'], nested: { token: 't0k3n' } };
    expect(redactSecrets(obj)).toEqual({
      list: ['***REDACTED***', 'safe'],
      nested: { token: '***REDACTED***' },
    });
  });
});

describe('writeScope', () => {
  let tmpDir: string;
  let originalCwd: string;
  let homeSpy: jest.SpyInstance;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-writer-test-'));
    originalCwd = process.cwd();
    process.chdir(tmpDir);
    homeSpy = jest.spyOn(os, 'homedir').mockReturnValue(tmpDir);
  });

  afterEach(async () => {
    homeSpy.mockRestore();
    process.chdir(originalCwd);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('writes a new user settings file', async () => {
    const patch: PatchRequest = { scope: 'user', key: 'theme', value: 'dark' };
    await writeScope('user', patch);
    const text = await fs.readFile(path.join(tmpDir, '.claude', 'settings.json'), 'utf8');
    const parsed = JSON.parse(text);
    expect(parsed.theme).toBe('dark');
  });

  it('deep-patches nested keys', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), '{"permissions": {"allow": ["a"]}}', 'utf8');

    const patch: PatchRequest = { scope: 'user', key: 'permissions.deny', value: ['b'] };
    await writeScope('user', patch);

    const text = await fs.readFile(path.join(claudeDir, 'settings.json'), 'utf8');
    const parsed = JSON.parse(text);
    expect(parsed.permissions).toEqual({ allow: ['a'], deny: ['b'] });
  });

  it('rejects defaults scope', async () => {
    const patch: PatchRequest = { scope: 'defaults', key: 'x', value: 1 };
    await expect(writeScope('defaults', patch)).rejects.toThrow('read-only');
  });

  it('rejects mismatched scope', async () => {
    const patch: PatchRequest = { scope: 'user', key: 'x', value: 1 };
    await expect(writeScope('local', patch)).rejects.toThrow('Scope mismatch');
  });

  it('rejects invalid scope', async () => {
    const patch = { scope: 'invalid', key: 'x', value: 1 } as unknown as PatchRequest;
    await expect(writeScope('invalid' as any, patch)).rejects.toThrow('Invalid scope');
  });

  it('creates a backup when file exists', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), '{"x": 1}', 'utf8');

    const patch: PatchRequest = { scope: 'user', key: 'y', value: 2 };
    await writeScope('user', patch);

    const files = await fs.readdir(claudeDir);
    const backups = files.filter((f) => f.startsWith('settings.json.bak'));
    expect(backups.length).toBeGreaterThanOrEqual(1);
  });
});

describe('writeScope error branches', () => {
  let tmpDir: string;
  let originalCwd: string;
  let homeSpy: jest.SpyInstance;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-writer-err-'));
    originalCwd = process.cwd();
    process.chdir(tmpDir);
    homeSpy = jest.spyOn(os, 'homedir').mockReturnValue(tmpDir);
  });

  afterEach(async () => {
    homeSpy.mockRestore();
    process.chdir(originalCwd);
    await fs.rm(tmpDir, { recursive: true, force: true });
    jest.restoreAllMocks();
  });

  it('throws permission denied on read', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), '{}', 'utf8');

    const spy = jest.spyOn(fs, 'readFile').mockRejectedValue(
      Object.assign(new Error('EACCES'), { code: 'EACCES' }),
    );

    const patch: PatchRequest = { scope: 'user', key: 'x', value: 1 };
    await expect(writeScope('user', patch)).rejects.toThrow('Permission denied');
    spy.mockRestore();
  });

  it('throws when lockfile is busy', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });

    const spy = jest.spyOn(fs, 'open').mockRejectedValue(
      Object.assign(new Error('EEXIST'), { code: 'EEXIST' }),
    );

    const patch: PatchRequest = { scope: 'user', key: 'x', value: 1 };
    await expect(writeScope('user', patch)).rejects.toThrow('busy');
    spy.mockRestore();
  });

  it('falls back to copy+unlink on cross-device rename', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });

    const renameSpy = jest.spyOn(fs, 'rename').mockRejectedValue(
      Object.assign(new Error('EXDEV'), { code: 'EXDEV' }),
    );
    const copySpy = jest.spyOn(fs, 'copyFile').mockResolvedValue(undefined);
    const unlinkSpy = jest.spyOn(fs, 'unlink').mockResolvedValue(undefined);

    const patch: PatchRequest = { scope: 'user', key: 'x', value: 1 };
    await writeScope('user', patch);

    expect(copySpy).toHaveBeenCalled();
    expect(unlinkSpy).toHaveBeenCalled();

    renameSpy.mockRestore();
    copySpy.mockRestore();
    unlinkSpy.mockRestore();
  });
});
