// 生成小程序的递归模板（WXML 模板不能直接递归，按层展开 DEPTH 层）
import { fileURLToPath } from 'node:url'; import { put } from './put-same.mjs';
const DEPTH = 32;
const out = ['<!-- 自动生成：scripts/gen-tree-wxml.mjs，不要手改 -->'];
// 下面不会再套东西、又不常见的（输入框、选择器、画布……）只写一份，32 层共用（2026-12-26 主包减肥：每层抄一份要多占 48KB）
out.push(`<template name="F">
<view wx:if="{{item.n==='br'}}" class="n t-br"></view>
<input wx:elif="{{item.n==='in'}}" class="{{item.c}}" style="{{item.s}}" type="{{item.ty}}" password="{{item.pw}}" value="{{item.v}}" placeholder="{{item.ph}}" maxlength="{{item.ml}}" disabled="{{item.d}}" focus="{{item.f}}" adjust-position="{{item.ap}}" id="n{{item.i}}" data-i="{{item.i}}" bindinput="inp" bindblur="chg" bindconfirm="chg"/>
<textarea wx:elif="{{item.n==='ta'}}" class="{{item.c}}" style="{{item.s}}" value="{{item.v}}" placeholder="{{item.ph}}" maxlength="{{item.ml}}" id="n{{item.i}}" data-i="{{item.i}}" bindinput="inp" bindblur="chg"/>
<view wx:elif="{{item.n==='cb'}}" class="{{item.c}}" style="{{item.s}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap"></view>
<picker wx:elif="{{item.n==='pk'}}" range="{{item.r}}" value="{{item.x}}" disabled="{{item.d}}" data-i="{{item.i}}" bindchange="pick"><view class="{{item.c}}" style="{{item.s}}">{{item.r[item.x]}}</view></picker>
<picker wx:elif="{{item.n==='dt'}}" mode="date" value="{{item.v}}" data-i="{{item.i}}" bindchange="date"><view class="{{item.c}}" style="{{item.s}}">{{item.v||item.ph}}</view></picker>
<view wx:elif="{{item.n==='fi'}}" class="{{item.c}}" style="{{item.s}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap">选择文件</view>
<canvas wx:elif="{{item.n==='cv'}}" type="2d" id="cv{{item.i}}" class="{{item.c}}" style="{{item.s}}" data-i="{{item.i}}" catchtap="tap" bindlongpress="lp"></canvas>
<canvas wx:elif="{{item.n==='ct'}}" type="2d" id="cv{{item.i}}" class="{{item.c}}" style="{{item.s}}" data-i="{{item.i}}" catchtouchstart="mt" catchtouchmove="mt" catchtouchend="mt" catchtouchcancel="mt"></canvas>
</template>`);
for (let d = 0; d < DEPTH; d++) {
  const next = d + 1 < DEPTH ? `<template is="L${d + 1}" data="{{k:item.k,img}}"/>` : '';
  out.push(`<template name="L${d}"><block wx:for="{{k}}" wx:key="i">
<text wx:if="{{item.n==='x'}}" class="n t-text">{{item.t}}</text>
<view wx:elif="{{item.n==='v'}}" class="{{item.c}}" style="{{item.s}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap" bindlongpress="lp" hover-class="{{item.h||'none'}}" hover-stay-time="80">${next}</view>
<image wx:elif="{{item.n==='g'}}" class="{{item.c}}" style="{{item.s}}" src="{{img[item.p]}}" mode="widthFix" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap" bindlongpress="lp"/>
<image wx:elif="{{item.n==='im'}}" class="{{item.c}}" style="{{item.s}}" src="{{item.src}}" mode="{{item.m||'widthFix'}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap" bindlongpress="lp"/>
<view wx:elif="{{item.n==='bt'}}" class="{{item.c}}" style="{{item.s}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap" bindlongpress="lp" hover-class="{{item.h||'none'}}" hover-stay-time="80"><view class="bi">${next}</view></view>
<scroll-view wx:elif="{{item.n==='hs'}}" scroll-x enhanced show-scrollbar="{{false}}" id="hs{{item.i}}" class="hsv"><view class="{{item.c}} hsi" style="{{item.s}}" id="n{{item.i}}" data-i="{{item.i}}" catchtap="tap">${next}</view></scroll-view>
<template wx:else is="F" data="{{item}}"/>
</block></template>`);
}
put(fileURLToPath(new URL('../miniprogram/pages/web/tree.wxml', import.meta.url)), out.join('\n') + '\n');
console.log('✓ 生成 tree.wxml（' + DEPTH + ' 层）');
