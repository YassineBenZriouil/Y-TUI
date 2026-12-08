import { EventEmitter } from 'node:events';
import { useEffect, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Box, Text, render, useApp, useInput, useTerminalSize, type Instance } from '../src/index.js';
import { useInterval, useReducedMotion } from '../src/hooks/motion.js';

class FakeStdout extends EventEmitter {
  isTTY = true;
  columns = 20;
  rows = 5;
  output = '';
  write(chunk: string): boolean {
    this.output += chunk;
    return true;
  }
}

class FakeStdin extends EventEmitter {
  isTTY = true;
  rawMode = false;
  paused = true;
  rawHistory: boolean[] = [];
  setRawMode(mode: boolean): this {
    this.rawMode = mode;
    this.rawHistory.push(mode);
    return this;
  }
  resume(): this {
    this.paused = false;
    return this;
  }
  pause(): this {
    this.paused = true;
    return this;
  }
  send(data: string): void {
    this.emit('data', Buffer.from(data, 'utf8'));
  }
}

class FakeProcess extends EventEmitter {
  env: Record<string, string | undefined> = { COLORTERM: 'truecolor', TERM: 'xterm-256color' };
  exitCode: number | undefined;
  exit(code?: number): void {
    this.exitCode = code ?? 0;
  }
}

/** Renders "ready" once effects (including earlier useInput registrations) have run. */
function Ready({ children }: { children?: ReactNode }): ReactNode {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  return <Text>{children}{ready ? ' ready' : ''}</Text>;
}

function setup(element: ReactNode, extra: Record<string, unknown> = {}) {
  const stdout = new FakeStdout();
  const stdin = new FakeStdin();
  const proc = new FakeProcess();
  const stderr = { text: '', write(s: string) { this.text += s; } };
  const app = render(element, { stdout, stdin, stderr, process: proc, ...extra });
  return { app, stdout, stdin, proc, stderr };
}

const tick = (ms = 30): Promise<void> => new Promise((r) => setTimeout(r, ms));
/** Retry an assertion until it passes (robust under parallel load). */
const until = (assertion: () => void): Promise<void> => vi.waitFor(assertion, { timeout: 3000, interval: 5 });
/** Wait until the first frame has been written. */
const painted = (stdout: FakeStdout): Promise<void> => until(() => { expect(stdout.output).toContain('\u001B[?2026h'); });

const RESTORE = ['\u001B[?1000l', '\u001B[?2004l', '\u001B[?25h', '\u001B[?1049l'];

let live: Instance[] = [];
afterEach(() => {
  for (const a of live) a.unmount();
  live = [];
});

describe('terminal lifecycle', () => {
  it('enters raw mode, the alternate screen, mouse and paste modes, then renders', async () => {
    const { app, stdout, stdin } = setup(<Text>hello</Text>);
    live.push(app);
    expect(stdin.rawMode).toBe(true);
    expect(stdin.paused).toBe(false);
    for (const seq of ['\u001B[?1049h', '\u001B[?25l', '\u001B[?1006h', '\u001B[?1003h', '\u001B[?2004h']) expect(stdout.output).toContain(seq);
    await until(() => { expect(stdout.output).toContain('hello'); });
    expect(stdout.output).toContain('\u001B[0;38;2;255;255;255;48;2;0;0;0m');
  });

  it('does not write anything before render() is called', async () => {
    const before = process.listenerCount('exit');
    await import('../src/index.js');
    expect(process.listenerCount('exit')).toBe(before);
  });

  it('restores the terminal on unmount and removes every listener', async () => {
    const { app, stdout, stdin, proc } = setup(<Text>x</Text>);
    await painted(stdout);
    expect(proc.listenerCount('exit')).toBe(1);
    expect(stdin.listenerCount('data')).toBe(1);
    expect(stdout.listenerCount('resize')).toBe(1);
    app.unmount();
    await app.waitUntilExit();
    for (const seq of RESTORE) expect(stdout.output).toContain(seq);
    expect(stdin.rawMode).toBe(false);
    expect(stdin.paused).toBe(true);
    for (const ev of ['exit', 'SIGINT', 'SIGTERM', 'uncaughtException', 'unhandledRejection']) expect(proc.listenerCount(ev)).toBe(0);
    expect(stdin.listenerCount('data')).toBe(0);
    expect(stdout.listenerCount('resize')).toBe(0);
    // Idempotent.
    const len = stdout.output.length;
    app.unmount();
    expect(stdout.output.length).toBe(len);
  });

  it('exits on Ctrl+C', async () => {
    const { app, stdin, stdout } = setup(<Text>x</Text>);
    stdin.send('\u0003');
    await app.waitUntilExit();
    expect(stdout.output).toContain('\u001B[?1049l');
  });

  it('exits via useApp().exit(error) and rejects waitUntilExit', async () => {
    function App(): ReactNode {
      const { exit } = useApp();
      useInput((e) => {
        if (e.key === 'q') exit(new Error('bye'));
      });
      return <Ready>q to quit</Ready>;
    }
    const { app, stdin, stdout } = setup(<App />);
    await until(() => { expect(stdout.output).toContain('ready'); });
    stdin.send('q');
    await expect(app.waitUntilExit()).rejects.toThrow('bye');
    expect(stdout.output).toContain('\u001B[?25h');
  });

  it('restores and reports on render errors', async () => {
    function Boom(): ReactNode {
      throw new Error('kaboom');
    }
    const { app, stdout, stderr, stdin } = setup(<Boom />);
    await expect(app.waitUntilExit()).rejects.toThrow('kaboom');
    expect(stdout.output).toContain('\u001B[?1049l');
    expect(stderr.text).toContain('kaboom');
    expect(stdin.rawMode).toBe(false);
  });

  it('restores on uncaught exceptions and exits non-zero', async () => {
    const { proc, stdout, stderr, stdin } = setup(<Text>x</Text>);
    await painted(stdout);
    proc.emit('uncaughtException', new Error('async boom'));
    expect(stdout.output).toContain('\u001B[?1049l');
    expect(stderr.text).toContain('async boom');
    expect(proc.exitCode).toBe(1);
    expect(stdin.rawMode).toBe(false);
  });

  it('restores on unhandled rejections', async () => {
    const { proc, stdout } = setup(<Text>x</Text>);
    await painted(stdout);
    proc.emit('unhandledRejection', new Error('rejected'));
    expect(stdout.output).toContain('\u001B[?25h');
    expect(proc.exitCode).toBe(1);
  });

  it('restores on SIGINT / SIGTERM with the conventional exit codes', async () => {
    const a = setup(<Text>x</Text>);
    a.proc.emit('SIGTERM');
    expect(a.stdout.output).toContain('\u001B[?1049l');
    expect(a.proc.exitCode).toBe(143);
    const b = setup(<Text>x</Text>);
    b.proc.emit('SIGINT');
    expect(b.proc.exitCode).toBe(130);
    await tick();
  });

  it('restores on process exit', async () => {
    const { proc, stdout } = setup(<Text>x</Text>);
    proc.emit('exit', 0);
    expect(stdout.output).toContain('\u001B[?1049l');
    await tick();
  });

  it('handles input, resize and diff rendering', async () => {
    function App(): ReactNode {
      const [n, setN] = useState(0);
      const { columns, rows } = useTerminalSize();
      useInput((e) => {
        if (e.key === 'up') setN((v) => v + 1);
      });
      return (
        <Box flexDirection="column">
          <Text>n={n}</Text>
          <Text>{columns}x{rows}</Text>
          <Ready />
        </Box>
      );
    }
    const { app, stdin, stdout } = setup(<App />);
    live.push(app);
    await until(() => { expect(stdout.output).toContain('20x5'); });
    await until(() => { expect(stdout.output).toContain('ready'); });
    stdout.output = '';
    stdin.send('\u001B[A');
    await until(() => { expect(stdout.output).toContain('\u001B[1;3H'); });
    // Only the changed cell is written.
    expect(stdout.output).toContain('\u001B[1;3H');
    expect(stdout.output.replace(/\u001B\[[0-9;?]*[A-Za-z]/g, '')).toBe('1');
    stdout.columns = 30;
    stdout.emit('resize');
    await until(() => { expect(stdout.output).toContain('30x5'); });
    expect(stdout.output).toContain('\u001B[2J');
  });

  it('resolves a lone ESC after a short delay', async () => {
    const keys: string[] = [];
    function App(): ReactNode {
      useInput((e) => keys.push(e.key));
      return <Ready />;
    }
    const { app, stdin, stdout } = setup(<App />);
    live.push(app);
    await until(() => { expect(stdout.output).toContain('ready'); });
    stdin.send('\u001B');
    expect(keys).toEqual([]);
    await until(() => { expect(keys).toEqual(['escape']); });
  });

  it('decodes UTF-8 split across chunks', async () => {
    const keys: string[] = [];
    function App(): ReactNode {
      useInput((e) => keys.push(e.key));
      return <Ready />;
    }
    const { app, stdin, stdout } = setup(<App />);
    live.push(app);
    await until(() => { expect(stdout.output).toContain('ready'); });
    const bytes = Buffer.from('é', 'utf8');
    stdin.emit('data', bytes.subarray(0, 1));
    stdin.emit('data', bytes.subarray(1));
    expect(keys).toEqual(['é']);
  });

  it('falls back to 256 and 16 colours from the environment or an override', async () => {
    const a = setup(<Text color="#ff3b30">x</Text>, { colorDepth: '16' });
    live.push(a.app);
    await until(() => { expect(a.stdout.output).toContain('\u001B[0;91;40m'); });
    const stdout = new FakeStdout();
    const proc = new FakeProcess();
    proc.env = { TERM: 'xterm-256color' };
    const b = render(<Text color="#ff3b30">x</Text>, { stdout, stdin: new FakeStdin(), process: proc });
    live.push(b);
    await until(() => { expect(stdout.output).toMatch(/\u001B\[0;38;5;\d+;48;5;16m/); });
  });

  it('can run without mouse and alternate screen', async () => {
    const { app, stdout } = setup(<Text>x</Text>, { mouse: false, altScreen: false });
    await painted(stdout);
    app.unmount();
    expect(stdout.output).not.toContain('\u001B[?1003h');
    expect(stdout.output).not.toContain('\u001B[?1049h');
  });

  it('rerender replaces the element', async () => {
    const { app, stdout } = setup(<Text>first</Text>);
    live.push(app);
    await painted(stdout);
    app.rerender(<Text>second</Text>);
    await until(() => { expect(stdout.output).toContain('second'); });
  });

  it('throttles renders', async () => {
    let renders = 0;
    function Ticker(): ReactNode {
      const [n, setN] = useState(0);
      useEffect(() => {
        const id = setInterval(() => { setN((v) => v + 1); }, 1);
        return () => { clearInterval(id); };
      }, []);
      return <Text>{n}</Text>;
    }
    const { app, stdout } = setup(<Ticker />, { fps: 10 });
    live.push(app);
    const origWrite = (chunk: string): boolean => FakeStdout.prototype.write.call(stdout, chunk);
    stdout.write = (chunk: string) => {
      if (chunk.includes('\u001B[?2026h')) renders++;
      return origWrite(chunk);
    };
    await tick(250);
    expect(renders).toBeGreaterThan(0);
    expect(renders).toBeLessThanOrEqual(4);
  });
});

describe('motion on the real clock', () => {
  function Probe({ onTick }: { onTick: () => void }): ReactNode {
    const reduced = useReducedMotion();
    useInterval(onTick, 2);
    return <Text>{reduced ? 'still' : 'moving'}</Text>;
  }

  it('reads reduced motion from the environment, and the option overrides it', async () => {
    const mount = (extra: Record<string, unknown>): FakeStdout => {
      const stdout = new FakeStdout();
      const proc = new FakeProcess();
      proc.env.NO_MOTION = '1';
      live.push(render(<Probe onTick={() => undefined} />, { stdout, stdin: new FakeStdin(), stderr: { write: () => true }, process: proc, ...extra }));
      return stdout;
    };
    const fromEnv = mount({});
    const forcedOff = mount({ reducedMotion: false });
    await painted(fromEnv);
    await painted(forcedOff);
    expect(fromEnv.output).toContain('still');
    expect(forcedOff.output).toContain('moving');
  });

  it('ticks useInterval on real time and stops after unmount', async () => {
    let n = 0;
    const { app, stdout } = setup(<Probe onTick={() => { n++; }} />);
    await painted(stdout);
    await until(() => { expect(n).toBeGreaterThan(2); });
    app.unmount();
    await tick(5);
    const after = n;
    await tick(30);
    expect(n).toBe(after);
  });
});
