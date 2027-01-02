// 代码写法检查（12-27）：只开「报出来就是真错」的几条，不管格式。约 5 秒，在 check.sh 里叫「代码写法」
//   单独跑：scripts/mini-test/node_modules/.bin/eslint .   或者 npm run lint --prefix scripts/mini-test
//   eslint 装在 scripts/mini-test（仓库根目录没有 node_modules）：先 npm ci --prefix scripts/mini-test
//   仓库根目录不能放 package.json：放了以后 Node 每次直接读 public/js 都会在屏幕上多一句警告，造桥的自测（bg-bridge）会因此不过
//   生成的文件（miniprogram/web、miniprogram/*/lib）不查，查 public/ 里的原文件就够了
import { createRequire } from 'node:module';
const globals = createRequire(new URL('./scripts/mini-test/package.json', import.meta.url))('globals');
const on = (list) => Object.fromEntries(list.map((k) => [k, 'readonly']));

const rules = {
  'no-undef': 'error', // 用了没定义的名字：跑到那一行才报错
  'no-dupe-keys': 'error', // 一个对象里同一个键写了两遍，前一个白写
  'no-dupe-args': 'error',
  'no-unreachable': 'error', // return 后面还有代码
  'no-const-assign': 'error',
  'no-self-assign': 'error',
  'no-unsafe-negation': 'error', // !a in b 这种，多半是想写 !(a in b)
  'valid-typeof': 'error', // typeof x === 'strnig'
  'no-redeclare': 'error',
};
// 小程序自带的名字
const wx = on(['wx', 'App', 'Page', 'Component', 'getApp', 'getCurrentPages', 'require', 'module', 'exports', 'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'globalThis', 'performance' /* 有的手机没有，用之前都先 typeof 过 */]);

export default [
  { ignores: ['**/node_modules/**', 'dist/**', '.claude/**' /* AI 工具自己建的临时文件夹 */, 'miniprogram/web/**', 'miniprogram/*/lib/**', 'public/vendor/**', 'public/_mock/**', 'scripts/mini-test/**', 'scripts/archive/**', 'data/**', 'cloud-backups/**', 'art-inbox/**', 'docs/**'] },
  { linterOptions: { reportUnusedDisableDirectives: 'off' }, languageOptions: { ecmaVersion: 'latest', sourceType: 'module' }, rules },
  // 网页版
  { files: ['public/js/**/*.js'], languageOptions: { globals: { ...globals.browser, wx: 'readonly' /* 只用来认「现在是不是在小程序里」，都先 typeof 过 */ } } },
  { files: ['public/door.js'], languageOptions: { sourceType: 'script', globals: { ...globals.browser } } },
  { files: ['public/sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker } } },
  // 服务器和脚本
  { files: ['server.js', 'paper-ai.js', 'admin-data.js', 'use-store.js', 'families.js', 'switches.js', 'meter.js', 'pulse.js', 'seen.js', 'family-store.js', 'make-cli.js', 'coop-rooms.js', 'ai-hub.js', 'ai-try.js', 'ask-ai.js', 'ask-recipe.js', 'admin/*.js', 'deploy/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } } },
  { files: ['admin/public/*.js'], languageOptions: { globals: { ...globals.browser } } }, // 管理后台的页面
  { files: ['scripts/*.mjs', 'scripts/gun3/*.mjs', 'scripts/weapon/**/*.{mjs,js}', 'scripts/kat/*.mjs', 'scripts/art-audit/*.mjs', '.agents/**/*.mjs', 'eslint.config.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { files: ['feel/*.{mjs,js}'], languageOptions: { globals: { ...globals.node, ...globals.browser } } }, // 雾海传说试手感的屋子和假人
  { files: ['scripts/test-motion-page.mjs'], languageOptions: { globals: on(['wx', '__said']) } }, // 这个自测自己往 globalThis 上挂了假的 wx
  // 小程序自己写的那部分
  { files: ['miniprogram/**/*.js'], languageOptions: { globals: wx } },
];
