import { describe, it, expect, beforeEach } from 'vitest';
import { createController } from '../controller';
import type { Beat, Book } from '../types';

function makeContainer(): HTMLElement {
  const container = document.createElement('div');
  const main = document.createElement('main');
  main.className = 'beat-main';
  const textContainer = document.createElement('div');
  textContainer.className = 'beat-text';
  main.appendChild(textContainer);
  container.appendChild(main);
  document.body.appendChild(container);
  return container;
}

function makeBeat(id: number): Beat {
  return {
    id,
    text: [{ lines: [`Beat ${id}`] }],
    background: '#fff',
    transition: 'replace',
  };
}

function essayWithOpening(): Book {
  return {
    id: 'test',
    title: 'T',
    author: 'A',
    opening: {
      content: '<button class="start-btn">Go</button>',
      background: '#fff',
    },
    beats: [makeBeat(0), makeBeat(1)],
  };
}

describe('controller — opening screen', () => {
  let container: HTMLElement;

  beforeEach(() => {
    window.location.hash = '';
    container = makeContainer();
  });

  it('shows the opening and does not render a beat on start', () => {
    const controller = createController({
      container,
      book: essayWithOpening(),
    });
    controller.start();

    expect(container.dataset.opening).toBe('true');
    expect(container.querySelector('.opening')).not.toBeNull();
    expect(container.querySelector('.beat-block')).toBeNull();
  });

  it('does not advance when the body is clicked while the opening is shown', () => {
    const controller = createController({
      container,
      book: essayWithOpening(),
    });
    controller.start();

    container.click();

    expect(container.querySelector('.beat-block')).toBeNull();
    expect(container.querySelector('.opening')).not.toBeNull();
  });

  it('begins the book when the start button is clicked', () => {
    const controller = createController({
      container,
      book: essayWithOpening(),
    });
    controller.start();

    container.querySelector<HTMLElement>('.start-btn')!.click();

    expect(container.querySelector('.opening')).toBeNull();
    expect(container.dataset.opening).toBeUndefined();
    expect(container.querySelector('.beat-block')).not.toBeNull();
  });

  it('skips the opening for a deep link and jumps to the target beat', () => {
    window.location.hash = '#1';
    const controller = createController({
      container,
      book: essayWithOpening(),
    });
    controller.start();

    expect(container.querySelector('.opening')).toBeNull();
    expect(container.dataset.opening).toBeUndefined();
    expect(container.querySelector('.beat-block')).not.toBeNull();
  });

  it('renders the first beat directly for essays without an opening', () => {
    const book: Book = {
      id: 'test',
      title: 'T',
      author: 'A',
      beats: [makeBeat(0), makeBeat(1)],
    };
    const controller = createController({ container, book });
    controller.start();

    expect(container.querySelector('.opening')).toBeNull();
    expect(container.querySelector('.beat-block')).not.toBeNull();
  });
});

describe('controller — restart button', () => {
  let container: HTMLElement;

  beforeEach(() => {
    window.location.hash = '';
    container = makeContainer();
  });

  it('restarts when the restart button is clicked after a deep link to the last beat', () => {
    const lastBeat: Beat = {
      id: 1,
      text: [
        { lines: ['THE END'] },
        { lines: ['<button class="restart-btn">Read Again</button>'] },
      ],
      background: '#fff',
      transition: 'replace',
    };
    const book: Book = {
      id: 'test',
      title: 'T',
      author: 'A',
      beats: [makeBeat(0), lastBeat],
    };

    window.location.hash = '#1';
    const controller = createController({ container, book });
    controller.start();

    expect(container.querySelector('.restart-btn')).not.toBeNull();
    container.querySelector<HTMLElement>('.restart-btn')!.click();

    expect(window.location.hash).toBe('#0');
    expect(container.querySelector('.beat-line')!.textContent).toBe('Beat 0');
  });
});
