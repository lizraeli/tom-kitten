import type { Book } from '../../engine/types';
import html from '../../engine/html';

import { opening } from './opening';
import { restartButton } from './html';

import './styles.css';

const book: Book = {
  id: 'tom-kitten',
  title: 'The Tale of Tom Kitten',
  author: 'Beatrix Potter',
  attribution: 'Originally published 1907. Public domain.',
  palette: {
    // Backgrounds
    'off-white': '#eee',
    yellow: '#fff899',
    gray: '#ddd',
    cyan: '#62d5f9',
    dark: '#333',
    charcoal: '#333',
    darker: '#222',
    darkest: '#111',
    black: '#000',
    mint: '#d0f0a8',
    'cyan-light': '#b2e0e5',
    lavender: '#d9c2ea',
    agassiz: '#eee',
    fish: '#636363',
    floralwhite: '#fffaf0',
    // Text
    khaki: '#807c4d',
    'gray-text': '#777',
    white: '#fff',
    'dark-text': '#ccc',
    'darker-text': '#aaa',
    'darkest-text': '#888',
    'green-text': '#687854',
    'blue-text': '#597073',
    'purple-text': 'rgba(0,0,0,0.5)',
  },
  opening: {
    background: 'floralwhite',
    color: 'black',
    content: opening,
  },
  beats: [
    {
      id: 0,
      text: [
        {
          lines: [
            'Tap or click on the right edge of the screen, or press the space bar or right arrow key, to go forward.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      transition: 'replace',
      textAlign: 'center',
    },
    {
      id: 0.5,
      text: [
        {
          lines: [
            'Tap or click on the left edge of the screen, or press the left arrow key, to go back.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      transition: 'replace',
      textAlign: 'center',
    },
    {
      id: 0.75,
      text: [
        {
          lines: [
            'Tap or click on the book title in the lower left corner to return to the opening screen.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      transition: 'replace',
      textAlign: 'center',
    },
    {
      id: 1,
      text: [
        {
          lines: [
            'Once upon a time there were three little kittens, and their names were Mittens, Tom Kitten, and Moppet.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'replace',
      textAlign: 'left',
    },
    {
      id: 2,
      text: [
        {
          lines: [
            'Once upon a time there were three little kittens, and their names were Mittens, Tom Kitten, and Moppet.',
          ],
          size: 'lg',
        },
        {
          lines: [
            'They had dear little fur coats of their own; and they tumbled about the doorstep and played in the dust.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'append',
      appendTo: 'new-block',
      textAlign: 'center-left',
    },
    {
      id: 2.5,
      text: [],
      background: 'floralwhite',
      transition: 'replace',
      textAlign: 'center',
      media: {
        src: 'tom08.png',
        type: 'image',
        role: 'background',
      },
    },
    {
      id: 3,
      text: [
        {
          lines: [
            'But one day their mother—Mrs. Tabitha Twitchit—expected friends to tea; so she fetched the kittens indoors, to wash and dress them, before the fine company arrived.',
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'replace',
      textAlign: 'left',
    },
    {
      id: 3.5,
      text: [],
      background: 'floralwhite',
      transition: 'replace',
      textAlign: 'center',
      media: {
        src: 'tom11.png',
        type: 'image',
        role: 'background',
      },
    },
    {
      id: 4,
      text: [
        {
          lines: ['First she scrubbed their faces (this one is Moppet).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom12.png',
              className: 'inline-image',
            }),
          ],
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'replace',
      textAlign: 'left',
      verticalAlign: 'top',
    },
    {
      id: 5,
      text: [
        {
          lines: ['First she scrubbed their faces (this one is Moppet).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom12.png',
              className: 'inline-image',
            }),
          ],
        },
        {
          lines: ['Then she brushed their fur, (this one is Mittens).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom15.png',
              className: 'inline-image',
            }),
          ],
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'append',
      appendTo: 'new-block',
      textAlign: 'left',
      verticalAlign: 'top',
    },
    {
      id: 6,
      text: [
        {
          lines: ['First she scrubbed their faces (this one is Moppet).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom12.png',
              className: 'inline-image',
            }),
          ],
        },
        {
          lines: ['Then she brushed their fur, (this one is Mittens).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom15.png',
              className: 'inline-image',
            }),
          ],
        },
        {
          lines: [
            'Then she combed their tails and whiskers (this is Tom Kitten).',
          ],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom16.png',
              className: 'inline-image',
            }),
          ],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'append',
      appendTo: 'new-block',
      textAlign: 'left',
      verticalAlign: 'top',
    },
    {
      id: 6.1,
      text: [
        {
          lines: ['First she scrubbed their faces (this one is Moppet).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom12.png',
              className: 'inline-image',
            }),
          ],
        },
        {
          lines: ['Then she brushed their fur, (this one is Mittens).'],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom15.png',
              className: 'inline-image',
            }),
          ],
        },
        {
          lines: [
            'Then she combed their tails and whiskers (this is Tom Kitten).',
          ],
          size: 'lg',
        },
        {
          lines: [
            html.img({
              src: 'tom16.png',
              className: 'inline-image',
            }),
          ],
          size: 'lg',
        },
        {
          lines: ['Tom was very naughty, and he scratched.'],
          size: 'lg',
        },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'append',
      appendTo: 'new-block',
      textAlign: 'left',
      verticalAlign: 'top',
    },
    {
      id: 63,
      text: [
        { lines: ['THE END'], size: 'lg' },
        { lines: [restartButton('Read Again')] },
      ],
      background: 'floralwhite',
      color: 'black',
      transition: 'replace',
      textAlign: 'center',
      className: 'card-showcursor',
    },
  ],
};

export default book;
