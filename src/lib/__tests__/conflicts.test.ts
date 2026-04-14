import { detectConflicts } from '../conflicts';
import type { ScopeLevel } from '@/types';
import fs from 'node:fs/promises';

jest.mock('node:fs/promises', () => ({
  ...jest.requireActual('node:fs/promises'),
  readdir: jest.fn().mockResolvedValue([]),
}));

const mk = (scope: ScopeLevel['scope'], raw: ScopeLevel['raw']): ScopeLevel => ({
  scope,
  path: '/tmp',
  raw,
  exists: true,
});

describe('detectConflicts', () => {
  it('returns empty array for no conflicts', async () => {
    const scopes = [mk('user', { theme: 'dark' }), mk('local', { fontSize: 14 })];
    const conflicts = await detectConflicts(scopes);
    expect(conflicts).toHaveLength(0);
  });

  it('detects top-level key differences across scopes', async () => {
    const scopes = [mk('user', { theme: 'dark' }), mk('local', { theme: 'light' })];
    const conflicts = await detectConflicts(scopes);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].key).toBe('theme');
    expect(conflicts[0].severity).toBe('warn');
  });

  it('marks managed key differences as error', async () => {
    const scopes = [mk('user', { theme: 'dark' }), mk('managed', { theme: 'light' })];
    const conflicts = await detectConflicts(scopes);
    expect(conflicts[0].severity).toBe('error');
  });

  it('ignores permissions, hooks, and mcpServers for top-level conflicts', async () => {
    const scopes = [
      mk('user', { permissions: { allow: ['a'] } }),
      mk('local', { permissions: { allow: ['b'] } }),
    ];
    const conflicts = await detectConflicts(scopes);
    const topLevel = conflicts.filter((c) => c.key === 'permissions');
    expect(topLevel).toHaveLength(0);
  });

  it('detects enableAllProjectMcpServers contradiction', async () => {
    const scopes = [
      mk('user', { enableAllProjectMcpServers: true }),
      mk('local', { enableAllProjectMcpServers: false }),
    ];
    const conflicts = await detectConflicts(scopes);
    const specific = conflicts.find((c) => c.message?.includes('both true and false'));
    expect(specific).toBeDefined();
    expect(specific!.severity).toBe('error');
  });

  it('detects duplicate permission rules in user + local', async () => {
    const scopes = [
      mk('user', { permissions: { allow: ['a', 'b'] } }),
      mk('local', { permissions: { allow: ['b', 'c'] } }),
    ];
    const conflicts = await detectConflicts(scopes);
    const dupes = conflicts.filter((c) => c.key === 'permissions.allow');
    expect(dupes).toHaveLength(1);
    expect(dupes[0].severity).toBe('warn');
    expect(dupes[0].message).toContain('b');
  });

  it('detects duplicate hooks in user scope', async () => {
    const scopes = [
      mk('user', {
        hooks: {
          preToolUse: [
            { matcher: 'foo', command: 'echo 1' },
            { matcher: 'foo', command: 'echo 2' },
          ],
        },
      }),
    ];
    const conflicts = await detectConflicts(scopes);
    const dupes = conflicts.filter((c) => c.key.startsWith('hooks.'));
    expect(dupes).toHaveLength(1);
    expect(dupes[0].message).toContain('defined 2 times');
  });

  it('detects double-slash patterns in permissions', async () => {
    const scopes = [
      mk('user', { permissions: { allow: ['foo//bar'] } }),
    ];
    const conflicts = await detectConflicts(scopes);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].key).toBe('permissions.allow');
    expect(conflicts[0].message).toContain('Double-slash');
  });

  it('gracefully handles missing hooks dir during orphan scan', async () => {
    (fs.readdir as jest.Mock).mockRejectedValueOnce(new Error('ENOENT'));
    const scopes = [mk('user', { hooks: {} })];
    const conflicts = await detectConflicts(scopes);
    const orphan = conflicts.find((c) => c.key === 'hooks.orphans');
    expect(orphan).toBeUndefined();
  });
});
