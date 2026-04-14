import { computeEffective, mergeDeep } from '../effective';
import type { ScopeLevel } from '@/types';

describe('mergeDeep', () => {
  it('merges shallow objects', () => {
    expect(mergeDeep({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 });
  });

  it('overwrites scalars', () => {
    expect(mergeDeep({ a: 1 }, { a: 2 })).toEqual({ a: 2 });
  });

  it('recursively merges nested objects', () => {
    expect(mergeDeep({ a: { b: 1 } }, { a: { c: 2 } })).toEqual({ a: { b: 1, c: 2 } });
  });

  it('overwrites arrays', () => {
    expect(mergeDeep({ a: [1] }, { a: [2] })).toEqual({ a: [2] });
  });
});

describe('computeEffective', () => {
  const mk = (scope: ScopeLevel['scope'], raw: ScopeLevel['raw'], path = '/tmp'): ScopeLevel => ({
    scope,
    path,
    raw,
    exists: true,
  });

  it('applies defaults when no other scopes present', () => {
    const scopes = [mk('defaults', { permissions: { allow: [], ask: [], deny: [] } })];
    const eff = computeEffective(scopes);
    expect(eff.permissions).toEqual({ allow: [], ask: [], deny: [] });
    expect(eff.settings.permissions).toEqual({ allow: [], ask: [], deny: [] });
  });

  it('user overrides defaults for scalars', () => {
    const scopes = [
      mk('defaults', { theme: 'dark', permissions: { allow: [], ask: [], deny: [] } }),
      mk('user', { theme: 'light' }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.settings.theme).toBe('light');
  });

  it('managed overrides user', () => {
    const scopes = [
      mk('defaults', { permissions: { allow: [], ask: [], deny: [] } }),
      mk('user', { theme: 'light' }),
      mk('managed', { theme: 'dark' }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.settings.theme).toBe('dark');
    expect(eff.trace.theme).toEqual({ scope: 'managed', path: '/tmp' });
  });

  it('concatenates and deduplicates permissions', () => {
    const scopes = [
      mk('user', { permissions: { allow: ['a', 'b'] } }),
      mk('local', { permissions: { allow: ['b', 'c'] } }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.permissions.allow).toEqual(['a', 'b', 'c']);
  });

  it('merges mcpServers by name', () => {
    const scopes = [
      mk('user', { mcpServers: { srv1: { command: 'cmd1' } } }),
      mk('local', { mcpServers: { srv1: { args: ['--flag'] } } }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.mcpServers.srv1).toMatchObject({ name: 'srv1', command: 'cmd1', args: ['--flag'] });
  });

  it('replaces non-permission arrays', () => {
    const scopes = [
      mk('user', { someArray: [1, 2] }),
      mk('local', { someArray: [3] }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.settings.someArray).toEqual([3]);
  });

  it('ignores scopes with null raw', () => {
    const scopes = [mk('user', null), mk('defaults', { permissions: { allow: [], ask: [], deny: [] } })];
    const eff = computeEffective(scopes);
    expect(eff.settings.permissions).toEqual({ allow: [], ask: [], deny: [] });
  });

  it('passthroughs scalar permission keys across scopes', () => {
    const scopes = [
      mk('user', { permissions: { custom: 'a' } }),
      mk('local', { permissions: { custom: 'b' } }),
    ];
    const eff = computeEffective(scopes);
    expect(eff.permissions.custom).toBe('b');
  });
});
