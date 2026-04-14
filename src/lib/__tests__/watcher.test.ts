import { createWatcher } from '../watcher';

const mockWatcher = {
  on: jest.fn(),
  close: jest.fn().mockResolvedValue(undefined),
};

let watchThrow = false;
jest.mock('chokidar', () => ({
  watch: jest.fn(() => {
    if (watchThrow) throw new Error('boom');
    return mockWatcher;
  }),
}));

describe('createWatcher', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockWatcher.on.mockClear();
    mockWatcher.close.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('calls onChange after debounce on add/change/unlink', () => {
    const onChange = jest.fn();
    createWatcher(onChange);

    const handlers: Record<string, (p: string) => void> = {};
    for (const [event, fn] of mockWatcher.on.mock.calls) {
      handlers[event as string] = fn as (p: string) => void;
    }

    handlers.add!('/tmp/x.json');
    handlers.change!('/tmp/x.json');

    jest.advanceTimersByTime(200);
    expect(onChange).toHaveBeenCalledWith('/tmp/x.json');
  });

  it('returns a cleanup function', () => {
    const cleanup = createWatcher(jest.fn());
    cleanup();
    expect(mockWatcher.close).toHaveBeenCalled();
  });

  it('handles EMFILE errors gracefully', () => {
    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    createWatcher(jest.fn());

    const errorHandler = mockWatcher.on.mock.calls.find((c) => c[0] === 'error')?.[1] as (e: Error) => void;
    const err = Object.assign(new Error('too many files'), { code: 'EMFILE' });
    errorHandler(err);

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('file handle limit'));
    consoleSpy.mockRestore();
  });

  it('handles watcher initialization failure', () => {
    watchThrow = true;
    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    createWatcher(jest.fn());
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('failed to initialize'), expect.anything());
    consoleSpy.mockRestore();
    watchThrow = false;
  });
});
