// 手机微信的画布有哪些功能（2027-01-02，TAI-114）：自测用的画布比手机多好几样，用了也不报错，真机上画面就停住（打敲钟的大王时 roundRect is not a function）
//   HAVE：手机有的方法。来源是微信基础库 3.18.3 自己写的手机画布名单，加上游戏在真机上一直用着的（椭圆、虚线）。不在这里的一律当作没有：自测里读到的是 undefined，一调就报错，和手机一样
//   SOFT：只是一个值，手机不认：写了没效果、也不报错（'filter' in ctx 是 false）
//   官方类型定义里写着有 roundRect，不准；微信社区的回复是「真机暂未支持」。以后真机上试过能用的，再加进 HAVE
//   两处共用：假手机的画布（bg-lib.mjs）、代码检查（scripts/test-phone-api.mjs）
export const HAVE = new Set(['save', 'restore', 'rotate', 'scale', 'translate', 'transform', 'setTransform', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'rect', 'arc', 'arcTo', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'clip', 'isPointInPath', 'clearRect', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'measureText', 'drawImage', 'createLinearGradient', 'createRadialGradient', 'createPattern', 'createImageData', 'getImageData', 'putImageData', 'setLineDash']);
export const GONE = ['roundRect', 'createConicGradient', 'getTransform', 'resetTransform', 'reset', 'isPointInStroke', 'getLineDash', 'drawFocusIfNeeded', 'scrollPathIntoView', 'getContextAttributes', 'isContextLost'];
export const SOFT = ['filter', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps', 'textRendering', 'lang'];

/** 把电脑上的画布包成手机那样。自测自己要量位置的，用 ctx._real，或者在原型上包的函数里用 this（都是没包过的那个） */
export const phoneCtx = (x) => {
  const own = {}; const soft = {}; const isSoft = new Set(SOFT);
  return new Proxy(x, {
    get(_, k) { if (k in own) return own[k]; if (k === '_real') return x; if (isSoft.has(k)) return soft[k]; const v = x[k]; if (typeof v !== 'function' || typeof k !== 'string') return v; if (k === 'constructor') return v; return HAVE.has(k) ? (own[k] = v.bind(x)) : undefined; },
    set(_, k, v) { if (isSoft.has(k)) soft[k] = v; else if (typeof v === 'function') own[k] = v; else x[k] = v; return true; },
    has(_, k) { return isSoft.has(k) ? k in soft : typeof x[k] === 'function' ? HAVE.has(k) || k in own : k in x; },
  });
};
