const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { renderToString } = require('react-dom/server');
function load(imports) { const m = { exports: {} }; new Function('require','exports',ts.transpileModule(fs.readFileSync('src/hooks/useResponsiveWidth.web.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(id=>imports[id],m.exports); return m.exports; }
test('SSR always emits the compact snapshot independently of browser viewport', () => {
 const previous = global.window;
 try { for (const width of [360,820,1440]) {
  global.window = {innerWidth:width};
  const {useResponsiveWidth}=load({react:React});
  function Layout(){return React.createElement('div',{'data-width':useResponsiveWidth()});}
  assert.equal(renderToString(React.createElement(Layout)),'<div data-width="0"></div>');
 } } finally { global.window=previous; }
});
test('hydration uses server snapshot, then live width and resize subscription with cleanup',()=>{
 const previous=global.window;let notify,removed=false;
 global.window={innerWidth:1440,addEventListener:(event,fn)=>{assert.equal(event,'resize');notify=fn;},removeEventListener:(event,fn)=>{assert.equal(event,'resize');assert.equal(fn,notify);removed=true;}};
 try {
  let subscribe,snapshot,server;
  const {useResponsiveWidth}=load({react:{useSyncExternalStore:(...args)=>{[subscribe,snapshot,server]=args;return server();}}});
  assert.equal(useResponsiveWidth(),0);assert.equal(snapshot(),1440);
  let updates=0;const cleanup=subscribe(()=>updates++);global.window.innerWidth=360;notify();assert.equal(updates,1);assert.equal(snapshot(),360);cleanup();assert.equal(removed,true);
 } finally {global.window=previous;}
});
test('all startup render-time viewport branches use the hydration-safe hook',()=>{
 for(const file of ['src/components/ScreenShell.tsx','src/components/LessonLayout.tsx','src/components/ActivityCard.tsx','src/app/index.tsx']) {const source=fs.readFileSync(file,'utf8');assert.match(source,/useResponsiveWidth\(\)/);assert.doesNotMatch(source,/useWindowDimensions/);}
});
