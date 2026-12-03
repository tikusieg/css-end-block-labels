declare module 'postcss-less' {
  import { Root, ProcessOptions } from 'postcss';
  const less: { parse(css: string, options?: ProcessOptions): Root };
  export default less;
}
