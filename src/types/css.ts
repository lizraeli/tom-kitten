type CSSUnit = 'px' | 'rem' | 'em' | 'vw' | 'vh' | '%' | 'ch' | 'ex';

type CSSFontKeyword =
  | 'small'
  | 'medium'
  | 'large'
  | 'x-small'
  | 'xx-small'
  | 'xxx-small'
  | 'x-large'
  | 'xx-large'
  | 'xxx-large'
  | 'smaller'
  | 'larger'
  | 'inherit'
  | 'initial'
  | 'revert'
  | 'revert-layer'
  | 'unset';

type CSSNumericSize = `${number}${CSSUnit}`;

type CSSFunction =
  | `clamp(${string})`
  | `calc(${string})`
  | `min(${string})`
  | `max(${string})`;

export type CSSFontSize = CSSFontKeyword | CSSNumericSize | CSSFunction;

export type CSSFontWeight =
  | 'normal'
  | 'bold'
  | 'lighter'
  | 'bolder'
  | 100
  | 200
  | 300
  | 400
  | 500
  | 600
  | 700
  | 800
  | 900;
