// 把 esbuild 转出来的 CommonJS 改成微信认的样子（12-26）：
// esbuild 会写 module.exports = 新对象；两个文件互相引用时（app.js ↔ study.js），微信给对方的是换之前的旧对象，里面是空的 →「xx is not a function」。
// 改成往原来的 exports 上加，就不会断。pack-mini.mjs 和后台自测 bg-lib.mjs 共用
export function keepExports(code, name = '') {
  let n = 0;
  const out = code.replace(/\bmodule\.exports\s*=\s*[\w$]+\(([\w$]+)\)\s*([;,])/g, (_, o, end) => { n++; return `Object.defineProperties(exports,Object.getOwnPropertyDescriptors(${o})),Object.defineProperty(exports,"__esModule",{value:!0})${end}`; });
  if (n !== 1) throw new Error(`${name}：导出的写法认不出来（${n} 处），esbuild 换版本了？看 scripts/mini-cjs.mjs`);
  return out;
}
export const isEsm = (src) => /^\s*(export|import)\b/m.test(src);
