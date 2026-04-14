import { stripJsonc, scanAllScopes, safeReadJson } from '../scanner';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

describe('stripJsonc', () => {
  it('parses plain JSON unchanged', () => {
    const json = '{"a": 1}';
    expect(stripJsonc(json)).toBe(json);
  });

  it('removes line comments', () => {
    const input = `{
      // comment
      "a": 1
    }`;
    expect(stripJsonc(input)).toBe(`{
      
      "a": 1
    }`);
  });

  it('removes block comments', () => {
    const input = '{"a": /* comment */ 1}';
    expect(stripJsonc(input)).toBe('{"a":  1}');
  });

  it('preserves comments inside strings', () => {
    const input = '{"a": "// not a comment"}';
    expect(stripJsonc(input)).toBe(input);
  });

  it('preserves block comment syntax inside strings', () => {
    const input = '{"a": "/* not a comment */"}';
    expect(stripJsonc(input)).toBe(input);
  });

  it('strips BOM', () => {
    const input = '\uFEFF{"a": 1}';
    expect(stripJsonc(input)).toBe('{"a": 1}');
  });

  it('handles single-quoted strings', () => {
    const input = "{'a': '// ok'}";
    expect(stripJsonc(input)).toBe(input);
  });

  it('handles escaped quotes', () => {
    const input = '{"a": "say \\"hello\\""}';
    expect(stripJsonc(input)).toBe(input);
  });
});

describe('scanAllScopes', () => {
  let tmpDir: string;
  let originalCwd: string;
  let homeSpy: jest.SpyInstance;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-dash-test-'));
    originalCwd = process.cwd();
    process.chdir(tmpDir);
    homeSpy = jest.spyOn(os, 'homedir').mockReturnValue(tmpDir);
  });

  afterEach(async () => {
    homeSpy.mockRestore();
    process.chdir(originalCwd);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns all scopes with defaults', async () => {
    const scopes = await scanAllScopes();
    const names = scopes.map((s) => s.scope);
    expect(names).toEqual(['managed', 'local', 'project', 'user', 'defaults']);
  });

  it('reads user settings.json', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), '{"theme": "dark"}', 'utf8');

    const scopes = await scanAllScopes();
    const user = scopes.find((s) => s.scope === 'user');
    expect(user?.exists).toBe(true);
    expect(user?.raw).toEqual({ theme: 'dark' });
  });

  it('reads project settings.json by walking up', async () => {
    const projectDir = path.join(tmpDir, 'project', '.claude');
    const nested = path.join(tmpDir, 'project', 'src');
    await fs.mkdir(projectDir, { recursive: true });
    await fs.mkdir(nested, { recursive: true });
    await fs.writeFile(path.join(projectDir, 'settings.json'), '{"theme": "light"}', 'utf8');
    process.chdir(nested);

    const scopes = await scanAllScopes();
    const project = scopes.find((s) => s.scope === 'project');
    expect(project?.exists).toBe(true);
    expect(project?.raw).toEqual({ theme: 'light' });
  });

  it('reports parse errors gracefully', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), 'not json', 'utf8');

    const scopes = await scanAllScopes();
    const user = scopes.find((s) => s.scope === 'user');
    expect(user?.exists).toBe(true);
    expect(user?.raw).toBeNull();
    expect(user?.error).toMatch(/Parse error/);
  });

  it('folds .mcp.json into user scope via deepMergeInto', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(
      path.join(claudeDir, 'settings.json'),
      '{"mcpServers": {"srv1": {"command": "cmd1", "env": {"A": "1"}}}}',
      'utf8',
    );
    await fs.writeFile(
      path.join(claudeDir, '.mcp.json'),
      '{"mcpServers": {"srv1": {"args": ["--x"]}, "srv2": {"command": "cmd2"}}}',
      'utf8',
    );

    const scopes = await scanAllScopes();
    const user = scopes.find((s) => s.scope === 'user');
    const mcp = user?.raw?.mcpServers as Record<string, unknown>;
    expect(mcp?.srv1).toMatchObject({ command: 'cmd1', args: ['--x'], env: { A: '1' } });
    expect(mcp?.srv2).toMatchObject({ command: 'cmd2' });
  });
});

describe('scanAllScopes edge cases', () => {
  let tmpDir: string;
  let originalCwd: string;
  let homeSpy: jest.SpyInstance;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-scan-edge-'));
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

  it('propagates .mcp.json parse error into user scope error', async () => {
    const claudeDir = path.join(tmpDir, '.claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await fs.writeFile(path.join(claudeDir, 'settings.json'), '{}', 'utf8');
    await fs.writeFile(path.join(claudeDir, '.mcp.json'), 'bad json', 'utf8');

    const scopes = await scanAllScopes();
    const user = scopes.find((s) => s.scope === 'user')!;
    expect(user.error).toMatch(/Parse error/);
  });

  it('returns null projectPath when realpath throws', async () => {
    const spy = jest.spyOn(fs, 'realpath').mockRejectedValue(new Error('EPERM'));
    const scopes = await scanAllScopes();
    const project = scopes.find((s) => s.scope === 'project');
    expect(project?.exists).toBe(false);
    spy.mockRestore();
  });
});

describe('safeReadJson', () => {
  let tmpFile: string;

  afterEach(async () => {
    try {
      await fs.unlink(tmpFile);
    } catch {
      // ignore
    }
  });

  it('returns empty object for empty file', async () => {
    tmpFile = path.join(os.tmpdir(), `safe-empty-${Date.now()}.json`);
    await fs.writeFile(tmpFile, '', 'utf8');
    const result = await safeReadJson(tmpFile);
    expect(result.raw).toEqual({});
    expect(result.exists).toBe(true);
  });

  it('returns error for JSON array root', async () => {
    tmpFile = path.join(os.tmpdir(), `safe-arr-${Date.now()}.json`);
    await fs.writeFile(tmpFile, '[]', 'utf8');
    const result = await safeReadJson(tmpFile);
    expect(result.raw).toBeNull();
    expect(result.error).toContain('Expected JSON object');
  });

  it('returns error for permission denied', async () => {
    tmpFile = path.join(os.tmpdir(), `safe-denied-${Date.now()}.json`);
    await fs.writeFile(tmpFile, '{}', 'utf8');
    await fs.chmod(tmpFile, 0o000);
    const result = await safeReadJson(tmpFile);
    expect(result.raw).toBeNull();
    expect(result.error).toMatch(/Permission denied/i);
    await fs.chmod(tmpFile, 0o644);
  });
});
