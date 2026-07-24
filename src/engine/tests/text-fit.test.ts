import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTextFitter } from '../text-fit';
import type { Book } from '../types';

function makeEssay(): Book {
  return {
    id: 'test',
    title: 'Test',
    author: 'Test',
    beats: [
      {
        id: 0,
        text: [{ lines: ['Hello'] }],
        background: '#fff',
        transition: 'replace',
      },
    ],
  };
}

function makeContainer(): HTMLElement {
  const container = document.createElement('div');
  const main = document.createElement('main');
  main.className = 'beat-main';
  main.style.paddingLeft = '20px';
  main.style.paddingRight = '20px';
  Object.defineProperty(main, 'clientWidth', {
    configurable: true,
    get: () => 412,
  });
  const textContainer = document.createElement('div');
  textContainer.className = 'beat-text';
  main.appendChild(textContainer);
  container.appendChild(main);
  document.body.appendChild(container);
  return container;
}

function appendLine(
  container: HTMLElement,
  options: { nowrap?: boolean; text?: string },
): HTMLElement {
  const textContainer = container.querySelector('.beat-text')!;
  const block = document.createElement('div');
  block.className = 'beat-block';
  if (options.nowrap) {
    block.style.whiteSpace = 'nowrap';
  }

  const line = document.createElement('div');
  line.className = 'beat-line';
  line.textContent =
    options.text ??
    '1. There is no going back, only forward, so I recommend you read this in one big gulp!';
  Object.defineProperty(line, 'scrollWidth', {
    configurable: true,
    get: () => 500,
  });

  block.appendChild(line);
  textContainer.appendChild(block);
  return line;
}

describe('text-fit — nowrap gate', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = makeContainer();
  });

  afterEach(() => {
    container.remove();
  });

  it('does not set inline font-size on wrapping lines', () => {
    const line = appendLine(container, {});

    createTextFitter(container, makeEssay()).fitAfterBeatRender(0);

    expect(line.style.fontSize).toBe('');
  });

  it('shrinks nowrap lines that overflow', () => {
    const line = appendLine(container, { nowrap: true });
    line.parentElement!.style.fontSize = '20px';

    createTextFitter(container, makeEssay()).fitAfterBeatRender(0);

    expect(line.style.fontSize).toMatch(/^\d+(\.\d+)?px$/);
  });
});
