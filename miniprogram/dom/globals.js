// 网页代码里用到的浏览器全局对象，统一从这里拿
// 小程序会把每个文件里的 window / document / location / localStorage / history 等名字强制设成 undefined，
// 同步脚本会给 web/*.js 自动加上 import { ... } from '../dom/globals.js'，绕过这个限制
import { globals as G } from './bom.js';
export const window = G.window;
export const self = G.window;
export const document = G.document;
export const location = G.location;
export const navigator = G.navigator;
export const localStorage = G.localStorage;
export const sessionStorage = G.sessionStorage;
export const history = G.history;
export const screen = G.window.screen;
export const alert = G.window.alert;
export const confirm = G.window.confirm;
export const fetch = G.fetch;
export const Blob = G.Blob;
export const File = G.File;
export const Image = G.Image;
export const MutationObserver = G.MutationObserver;
export const requestAnimationFrame = G.requestAnimationFrame;
export const cancelAnimationFrame = G.cancelAnimationFrame;
export const requestIdleCallback = G.window.requestIdleCallback;
export const matchMedia = G.matchMedia;
export const getComputedStyle = G.getComputedStyle;
export const performance = G.performance;
export const URL = G.URL;
export const URLSearchParams = G.URLSearchParams;
export const AbortSignal = G.AbortSignal;
export const AudioContext = G.AudioContext;
export const webkitAudioContext = G.webkitAudioContext;
export const Event = G.Event;
export const CustomEvent = G.CustomEvent;
export const HTMLElement = G.HTMLElement;
export const scrollTo = G.scrollTo;
// 小程序里没有的：保持 undefined，网页代码本来就有判断
export const speechSynthesis = undefined;
export const SpeechSynthesisUtterance = undefined;
export const Notification = undefined;
