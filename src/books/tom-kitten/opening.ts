import html from '../../engine/html';
import { startButton } from './html';

export const opening = html.elements([
  html.div('The Tale of Tom Kitten', { className: 'opening-title' }),
  html.div(`By Beatrix Potter`),
  html.img({
    src: 'tom04.png',
    className: 'inline-image',
  }),
  html.div(`Frederick Warne & Co., 1907`),
  startButton('Begin Reading'),
]);
