const elem = ({
  tag,
  content,
  params = {},
}: {
  tag: string;
  content?: string;
  params?: {
    className?: string;
    style?: string;
    src?: string;
    data?: string;
  };
}) => {
  const attrs = [];

  for (const [key, value] of Object.entries(params)) {
    if (key === 'className') {
      attrs.push(`class="${value}"`);
    } else {
      attrs.push(`${key}="${value}"`);
    }
  }

  if (!content) {
    return `<${tag} ${attrs.join(' ')} />`;
  }

  return `<${tag} ${attrs.join(' ')}>${content}</${tag}>`;
};

export const div = (
  content: string,
  params?: {
    className?: string;
    style?: string;
  },
) =>
  elem({
    tag: 'div',
    content,
    params,
  });

export const em = (
  content: string,
  params?: {
    className?: string;
    style?: string;
  },
) =>
  elem({
    tag: 'em',
    content,
    params,
  });

export const strong = (
  content: string,
  params?: {
    className?: string;
    style?: string;
  },
) =>
  elem({
    tag: 'strong',
    content,
    params,
  });

export const span = (
  content: string,
  params?: {
    className?: string;
    style?: string;
  },
) =>
  elem({
    tag: 'span',
    content,
    params,
  });

export const button = (
  content: string,
  params?: {
    className?: string;
    style?: string;
  },
) =>
  elem({
    tag: 'button',
    content,
    params,
  });

export const img = (params: {
  src: string;
  className?: string;
  style?: string;
}) => elem({ tag: 'img', params });

export const object = (params: {
  data: string;
  className?: string;
  style?: string;
}) => elem({ tag: 'object', params });

export const a = (
  content: string,
  params: {
    className?: string;
    href: string;
    style?: string;
  },
) =>
  `<a ${params.className ? `class="${params.className}"` : ''} ${params.style ? `style="${params.style}"` : ''} href="${params.href}">${content}</a>`;

export const br = '<br/>';

export const elements = (elements: string[]) => elements.join(' ');

export default {
  div,
  em,
  strong,
  span,
  button,
  img,
  object,
  a,
  br,
  elements,
};
