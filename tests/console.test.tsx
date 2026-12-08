import { EventEmitter } from 'node:events';
import { useEffect, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Text, render, type Instance, type RenderOptions } from '../src/index.js';

class FakeStdout extends EventEmitter {
  isTTY = true;
  columns = 30;
  rows = 4;
  output = '';
  write(chunk: string): boolean {
    this.output += chunk;
    return true;
  }
}

class FakeStdin extends EventEmitter {
  isTTY = true;
  setRawMode(): this {
    return this;
  }
  resume(): this {
    return this;
  }
  pause(): this {
    return this;
  }
}

class FakeProcess extends EventEmitter {
  env: Record<string, string | undefined> = { COLORTERM: 'truecolor', TERM: 'xterm-256color' };
  exit(): void {
    // ignore
  }
}

function setup(element: ReactNode, extra: RenderOptions = {}) {
  const stdout = new FakeStdout();
  const stderr = { text: '', write(s: string) { this.text += s; } };
  const app = render(element, { stdout, stdin: new FakeStdin(), stderr, process: new FakeProcess(), ...extra });
  live.push(app);
  return { app, stdout, stderr };
}

const until = (assertion: () => void): Promise<void> => vi.waitFor(assertion, { timeout: 3000, interval: 5 });
const EXIT_ALT = '\u001B[?1049l';

let live: Instance[] = [];
afterEach(() => {
  for (const a of live) a.unmount();
  live = [];
  vi.restoreAllMocks();
});

function Logger({ tag }: { tag: string }): ReactNode {
  useEffect(() => {
    console.log(`${tag} log`, { n: 1 });
    console.info(`${tag} info`);
    console.debug(`${tag} debug`);
    console.warn(`${tag} warn`);
    console.error(`${tag} error %d`, 42);
  }, [tag]);
  return <Text>{tag}</Text>;
}

describe('patchConsole', () => {
  it('captures console output while running and prints it after the terminal is restored', async () => {
    const original = { log: console.log, error: console.error };
    const spy = vi.fn();
    console.log = spy;
    try {
      const { app, stdout, stderr } = setup(<Logger tag="A" />);
      expect(console.log).not.toBe(spy);
      await until(() => { expect(stdout.output).toContain('A'); });
      await until(() => { expect(stdout.output).not.toContain('A log'); });
      expect(spy).not.toHaveBeenCalled();
      expect(stderr.text).toBe('');
      app.unmount();
      await app.waitUntilExit();
      expect(console.log).toBe(spy);
      expect(console.error).toBe(original.error);
      const after = stdout.output.slice(stdout.output.lastIndexOf(EXIT_ALT));
      expect(after).toContain("A log { n: 1 }\nA info\nA debug\n");
      expect(stderr.text).toBe('A warn\nA error 42\n');
      expect(spy).not.toHaveBeenCalled();
    } finally {
      console.log = original.log;
    }
  });

  it('flushes captured logs before a crash report', async () => {
    const proc = new FakeProcess();
    const { stdout, stderr } = setup(<Logger tag="B" />, { process: proc });
    await until(() => { expect(stdout.output).toContain('B'); });
    proc.emit('uncaughtException', new Error('boom'));
    expect(stderr.text.indexOf('B warn')).toBeGreaterThanOrEqual(0);
    expect(stderr.text.indexOf('B warn')).toBeLessThan(stderr.text.indexOf('boom'));
    expect(stdout.output.slice(stdout.output.lastIndexOf(EXIT_ALT))).toContain('B log');
  });

  it('patchConsole: false leaves the console alone', async () => {
    const before = console.log;
    const spy = vi.fn();
    console.log = spy;
    try {
      const { app, stdout } = setup(<Text>x</Text>, { patchConsole: false });
      expect(console.log).toBe(spy);
      await until(() => { expect(stdout.output).toContain('x'); });
      console.log('direct');
      expect(spy).toHaveBeenCalledWith('direct');
      app.unmount();
      await app.waitUntilExit();
      expect(console.log).toBe(spy);
    } finally {
      console.log = before;
    }
  });

  it('two overlapping instances restore the original console in any order', async () => {
    const before = console.log;
    const spy = vi.fn();
    console.log = spy;
    try {
      const a = setup(<Text>a</Text>);
      const b = setup(<Text>b</Text>);
      console.log('during both');
      a.app.unmount();
      await a.app.waitUntilExit();
      // b's patch is still on top; a's is spliced out from under it.
      console.log('only b');
      b.app.unmount();
      await b.app.waitUntilExit();
      expect(console.log).toBe(spy);
      console.log('after');
      expect(spy.mock.calls).toEqual([['after']]);
      expect(b.stdout.output).toContain('during both\nonly b\n');
      expect(a.stdout.output).not.toContain('during both');
    } finally {
      console.log = before;
    }
  });
});

describe('render hyperlinks option', () => {
  it('emits OSC 8 only when enabled (detection can be overridden)', async () => {
    const on = setup(<Text href="https://a.dev">link</Text>, { hyperlinks: true });
    const off = setup(<Text href="https://a.dev">link</Text>, { hyperlinks: false });
    await until(() => { expect(on.stdout.output).toContain('link'); });
    await until(() => { expect(off.stdout.output).toContain('link'); });
    expect(on.stdout.output).toContain('\u001B]8;id=');
    expect(on.stdout.output).toContain('https://a.dev');
    expect(off.stdout.output).not.toContain('\u001B]8;');
  });
});
