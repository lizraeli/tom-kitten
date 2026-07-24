import html from '../../engine/html';

export const thing1 = (content: string) =>
  html.span(content, { className: 'thing1' });
export const thing2 = (content: string) =>
  html.span(content, { className: 'thing2' });
export const thing3 = (content: string) =>
  html.span(content, { className: 'thing3' });

export const invisible = (content: string) =>
  html.span(content, { className: 'invisible' });

export const tweak1 = (content: string) =>
  html.span(content, { className: 'tweak1' });
export const tweak2 = (content: string) =>
  html.span(content, { className: 'tweak2' });

export const colophon = (content: string) =>
  html.div(content, { className: 'colophon' });

export const restartButton = (content: string) =>
  html.button(content, { className: 'restart-btn' });

export const startButton = (content: string) =>
  html.button(content, { className: 'start-btn' });
