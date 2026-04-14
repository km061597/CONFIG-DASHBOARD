import { scoreHealth } from '../health';
import type { ScopeLevel, EffectiveConfig, Conflict } from '@/types';

const emptyEffective: EffectiveConfig = {
  settings: {},
  permissions: {},
  hooks: {},
  mcpServers: {},
  plugins: {},
  trace: {},
};

const mkScope = (scope: ScopeLevel['scope'], raw: ScopeLevel['raw'], error?: string): ScopeLevel => ({
  scope,
  path: '/tmp',
  raw,
  exists: true,
  error,
});

describe('scoreHealth', () => {
  it('returns 6 categories', () => {
    const health = scoreHealth([], emptyEffective, []);
    expect(health).toHaveLength(6);
    const names = health.map((h) => h.category);
    expect(names).toEqual(['Permissions', 'Hooks', 'MCP Servers', 'Plugins', 'Conflicts', 'Hygiene']);
  });

  it('penalizes too many permission rules', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      permissions: { allow: Array(51).fill('x') },
    };
    const health = scoreHealth([], effective, []);
    const perm = health.find((h) => h.category === 'Permissions')!;
    expect(perm.score).toBe(80);
    expect(perm.issues[0]).toContain('51');
  });

  it('penalizes broad wildcards', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      permissions: { allow: ['*', 'foo:*'] },
    };
    const health = scoreHealth([], effective, []);
    const perm = health.find((h) => h.category === 'Permissions')!;
    expect(perm.score).toBe(85);
    expect(perm.issues[0]).toContain('Broad wildcards');
  });

  it('penalizes double-slash patterns', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      permissions: { deny: ['foo//bar'] },
    };
    const health = scoreHealth([], effective, []);
    const perm = health.find((h) => h.category === 'Permissions')!;
    expect(perm.score).toBe(90);
    expect(perm.issues[0]).toContain('Double-slash');
  });

  it('penalizes orphaned hooks', () => {
    const conflicts: Conflict[] = [{
      key: 'hooks.orphans',
      scopes: [{ scope: 'user', value: ['orphan.sh'] }],
      severity: 'warn',
      message: 'Orphaned hook scripts: orphan.sh',
    }];
    const health = scoreHealth([], emptyEffective, conflicts);
    const hooks = health.find((h) => h.category === 'Hooks')!;
    expect(hooks.score).toBe(85);
    expect(hooks.issues[0]).toContain('Orphaned');
  });

  it('penalizes duplicate hooks', () => {
    const conflicts: Conflict[] = [{
      key: 'hooks.preToolUse::foo',
      scopes: [{ scope: 'user', value: 2 }],
      severity: 'warn',
      message: 'Hook preToolUse::foo defined 2 times',
    }];
    const health = scoreHealth([], emptyEffective, conflicts);
    const hooks = health.find((h) => h.category === 'Hooks')!;
    expect(hooks.score).toBe(90);
  });

  it('penalizes plaintext secrets in MCP servers', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      mcpServers: {
        srv1: { name: 'srv1', command: 'cmd', env: { KEY: 'sk-abc123' } },
      },
    };
    const health = scoreHealth([], effective, []);
    const mcp = health.find((h) => h.category === 'MCP Servers')!;
    expect(mcp.score).toBe(75);
    expect(mcp.issues[0]).toContain('Plaintext secret');
  });

  it('penalizes MCP servers missing command and url', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      mcpServers: {
        srv1: { name: 'srv1' },
      },
    };
    const health = scoreHealth([], effective, []);
    const mcp = health.find((h) => h.category === 'MCP Servers')!;
    expect(mcp.score).toBe(95);
    expect(mcp.issues[0]).toContain('neither command nor url');
  });

  it('penalizes disabled plugins majority', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      plugins: { a: true, b: false, c: false },
    };
    const health = scoreHealth([], effective, []);
    const plugins = health.find((h) => h.category === 'Plugins')!;
    expect(plugins.score).toBe(80);
    expect(plugins.issues[0]).toContain('disabled');
  });

  it('does not penalize plugins when none are disabled', () => {
    const effective: EffectiveConfig = {
      ...emptyEffective,
      plugins: { a: true, b: true },
    };
    const health = scoreHealth([], effective, []);
    const plugins = health.find((h) => h.category === 'Plugins')!;
    expect(plugins.score).toBe(100);
    expect(plugins.issues).toHaveLength(0);
  });

  it('penalizes conflicts', () => {
    const conflicts: Conflict[] = [{
      key: 'theme',
      scopes: [{ scope: 'user', value: 'dark' }],
      severity: 'warn',
    }];
    const health = scoreHealth([], emptyEffective, conflicts);
    const cat = health.find((h) => h.category === 'Conflicts')!;
    expect(cat.score).toBe(90);
  });

  it('penalizes hygiene errors', () => {
    const scopes = [mkScope('user', null, 'Parse error')];
    const health = scoreHealth(scopes, emptyEffective, []);
    const hygiene = health.find((h) => h.category === 'Hygiene')!;
    expect(hygiene.score).toBe(85);
    expect(hygiene.issues[0]).toContain('Parse error');
  });
});
