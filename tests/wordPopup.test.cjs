const {test}=require('node:test');const assert=require('node:assert/strict');const ts=require('typescript');const fs=require('node:fs');
function load(file,imports={}){const m={exports:{}};new Function('require','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(id=>imports[id]??require(id),m.exports);return m.exports;}
const {scorePopupPosition}=load('src/speaking/scorePopupPosition.ts');
test('popup clamps every viewport edge and flips above near bottom',()=>{for(const [x,y] of [[0,0],[310,600],[-30,-50],[900,900]]){const p=scorePopupPosition({x,y,width:60,height:44},{width:320,height:640},{width:240,height:100});assert.ok(p.left>=8);assert.ok(p.left+p.width<=312);assert.ok(p.top>=8);assert.ok(p.top+100<=632);}const p=scorePopupPosition({x:100,y:600,width:40,height:30},{width:320,height:640},{width:240,height:100});assert.ok(p.top<600);const small=scorePopupPosition({x:0,y:0,width:20,height:40},{width:200,height:160},{width:240,height:300});assert.equal(small.width,184);assert.equal(small.maxHeight,144);});
for(const event of ['onHoverIn','onFocus','onPress'])for(const score of [0,50,51,70,71,100,undefined])test(`${event}, score ${score}: concise popup preserves colors, anchor, layout and dismissal`,()=>{
 let anchor;const refs=[];let i=0;const {WordFeedback}=load('src/speaking/WordFeedback.tsx',{
 react:{useState:()=>[anchor,v=>anchor=v],useRef:v=>refs[i++]??=( {current:v}),useEffect:()=>{},useCallback:f=>f},
 'react-native':{View:'View',Text:'Text',Pressable:'Pressable'},'./ScorePopup':{ScorePopup:'Popup'},'../styles/theme':{fonts:{body:'body'},palette:{text:'#303030'},radii:{sm:12},spacing:{sm:10}},
 });
 const render=()=>{i=0;return WordFeedback({word:{word:'hola',accuracyScore:score}});};
 let tree=render();const initial=tree.props.children[0].props.style;refs[0].current={measureInWindow:cb=>cb(290,600,60,44)};tree.props.children[0].props[event]();tree=render();const button=tree.props.children[0],popup=tree.props.children[1];assert.equal(popup.type,'Popup');assert.equal(button.props.accessibilityState.expanded,true);assert.equal(initial.borderWidth,button.props.style.borderWidth);assert.equal(initial.padding,button.props.style.padding);assert.equal(popup.props.label,score===undefined?'Score unavailable':`Score: ${score}`);
 assert.doesNotMatch(popup.props.label,/Azure|provider|estimate|out of 100/i);
 assert.deepEqual(popup.props.anchor,{x:290,y:600,width:60,height:44});
 assert.equal(button.props.accessibilityRole,'button');
 assert.equal(button.props.accessibilityLabel,'hola');
 assert.doesNotMatch(button.props.accessibilityHint,/Azure|provider|estimate/i);
 const background=score===undefined?'transparent':score<=50?'#ffd4d4':score<=70?'#fff0ad':'transparent';
 const color=score!==undefined&&score>70?'#167344':'#303030';
 assert.equal(initial.backgroundColor,background);
 assert.equal(button.props.style.backgroundColor,background);
 assert.equal(button.props.children.props.style.color,color);
 popup.props.dismiss();tree=render();assert.equal(tree.props.children[1],undefined);
 assert.equal(tree.props.children[0].props.accessibilityState.expanded,false);
});
test('hover exits dismiss automatically, crossing into the tooltip cancels dismissal, and focus/touch still work',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let anchor;const refs=[];let i=0;let cleanup;
 const {WordFeedback}=load('src/speaking/WordFeedback.tsx',{
  react:{useState:()=>[anchor,v=>anchor=v],useRef:v=>refs[i++]??={current:v},useCallback:f=>f,useEffect:effect=>{cleanup=effect();}},
  'react-native':{View:'View',Text:'Text',Pressable:'Pressable'},'./ScorePopup':{ScorePopup:'Popup'},
  '../styles/theme':{fonts:{body:'body'},palette:{text:'#303030'},radii:{sm:12},spacing:{sm:10}},
 });
 const render=()=>{i=0;return WordFeedback({word:{word:'hola',accuracyScore:50}});};
 let tree=render();refs[0].current={measureInWindow:cb=>cb(10,20,60,44)};
 tree.props.children[0].props.onHoverIn();tree=render();assert.ok(tree.props.children[1]);
 tree.props.children[0].props.onHoverOut();t.mock.timers.tick(100);
 tree.props.children[1].props.onHoverIn();t.mock.timers.tick(200);tree=render();assert.ok(tree.props.children[1]);
 tree.props.children[1].props.onHoverOut();t.mock.timers.tick(151);tree=render();assert.equal(tree.props.children[1],undefined);
 tree.props.children[0].props.onHoverIn();tree=render();tree.props.children[0].props.onHoverOut();
 t.mock.timers.tick(151);tree=render();assert.equal(tree.props.children[1],undefined);
 tree.props.children[0].props.onFocus();tree=render();tree.props.children[0].props.onHoverOut();
 t.mock.timers.tick(151);tree=render();assert.ok(tree.props.children[1],'keyboard focus keeps tooltip open');
 tree.props.children[0].props.onBlur();t.mock.timers.tick(151);tree=render();assert.equal(tree.props.children[1],undefined);
 tree.props.children[0].props.onPress();tree=render();t.mock.timers.tick(1000);assert.ok(tree.props.children[1],'touch does not require hover');
 tree.props.children[1].props.dismiss();tree=render();assert.equal(tree.props.children[1],undefined);
 cleanup();
});

test('dismissal ignores a late anchor measurement and permits reopening',()=>{
 let anchor;const refs=[];let i=0;let measure;
 const {WordFeedback}=load('src/speaking/WordFeedback.tsx',{
  react:{useState:()=>[anchor,v=>anchor=v],useRef:v=>refs[i++]??={current:v},useEffect:()=>{},useCallback:f=>f},
  'react-native':{View:'View',Text:'Text',Pressable:'Pressable'},'./ScorePopup':{ScorePopup:'Popup'},
  '../styles/theme':{fonts:{body:'body'},palette:{text:'#303030'},radii:{sm:12},spacing:{sm:10}},
 });
 const render=()=>{i=0;return WordFeedback({word:{word:'hola',accuracyScore:50}});};
 let tree=render();refs[0].current={measureInWindow:cb=>{measure=cb;}};
 tree.props.children[0].props.onPress();measure(10,20,60,44);tree=render();
 const dismiss=tree.props.children[1].props.dismiss;
 tree.props.children[0].props.onHoverIn();const late=measure;dismiss();late(100,200,60,44);
 tree=render();assert.equal(tree.props.children[1],undefined);
 tree.props.children[0].props.onFocus();measure(30,40,60,44);tree=render();
 assert.equal(tree.props.children[1].props.label,'Score: 50');
 assert.deepEqual(tree.props.children[1].props.anchor,{x:30,y:40,width:60,height:44});
});

test('native popup displays Score: 50, repositions measured content and dismisses via every control',()=>{
 let height=120;let dismissed=0;
 const {ScorePopup}=load('src/speaking/ScorePopup.tsx',{
  react:{useState:()=>[height,value=>{height=value;}]},
  'react-native':{Modal:'Modal',View:'View',Text:'Text',Pressable:'Pressable',ScrollView:'ScrollView',useWindowDimensions:()=>({width:320,height:640})},
  './scorePopupPosition':{scorePopupPosition},
  '../styles/theme':{fonts:{body:'body'},palette:{button:'#333',buttonText:'#fff'},radii:{sm:12},spacing:{md:16}},
 });
 const props={anchor:{x:290,y:600,width:60,height:44},label:'Score: 50',dismiss:()=>{dismissed++;}};
 let tree=ScorePopup(props);
 assert.equal(tree.type,'Modal');assert.equal(tree.props.visible,true);assert.equal(tree.props.transparent,true);
 const [backdrop,content]=tree.props.children.props.children;
 assert.equal(content.type,'ScrollView');assert.equal(content.props.accessibilityViewIsModal,true);
 assert.equal(content.props.children.props.children,'Score: 50');
 assert.equal(content.props.children.props.accessibilityLiveRegion,'polite');
 content.props.onContentSizeChange(240,180);tree=ScorePopup(props);
 const position=tree.props.children.props.children[1].props.style;
 assert.ok(position.top<600);assert.ok(position.left>=8);assert.ok(position.left+position.width<=312);
 assert.ok(position.top+180<=632);
 tree.props.onRequestClose();backdrop.props.onPress();
 assert.equal(dismissed,2);
 assert.equal(content.props.children.type,'Text');
 assert.doesNotMatch(JSON.stringify(content),/Close/);
});

test('web popup displays the score in a portal and handles dismissal events and cleanup',()=>{
 const saved={window:global.window,document:global.document,ResizeObserver:global.ResizeObserver};
 const listeners=new Map();const cleanups=[];const inside={};const outside={};let disconnected=false;let measured;let observer;
 const node={contains:target=>target===inside,offsetWidth:220,offsetHeight:110};
 const emit=(type,event={})=>{for(const fn of [...(listeners.get(type)??[])])fn(event);};
 try{
  global.document={body:{}};
  global.window={innerWidth:320,innerHeight:640,
   dispatchEvent:event=>emit(event.type,event),
   addEventListener:(type,fn)=>{if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);},
   removeEventListener:(type,fn)=>listeners.get(type)?.delete(fn),
  };
  global.ResizeObserver=class{constructor(callback){observer=callback;}observe(value){assert.equal(value,node);}disconnect(){disconnected=true;}};
  let dismissed=0;
  const {ScorePopup}=load('src/speaking/ScorePopup.web.tsx',{
   react:{useRef:()=>({current:node}),useState:()=>[{width:240,height:96},value=>{measured=value;}],useEffect:effect=>cleanups.push(effect()),useLayoutEffect:effect=>cleanups.push(effect())},
   'react-dom':{createPortal:(element,target)=>({element,target})},'./scorePopupPosition':{scorePopupPosition},
   '../styles/theme':{fonts:{body:'body'},palette:{button:'#333',buttonText:'#fff'},radii:{sm:12},spacing:{md:16}},
  });
  let entered=0;let left=0;
  const portal=ScorePopup({anchor:{x:290,y:600,width:60,height:44},label:'Score: 50',dismiss:()=>{dismissed++;},onHoverIn:()=>entered++,onHoverOut:()=>left++});
  assert.equal(portal.target,document.body);
  const popup=portal.element;assert.equal(popup.props.children,'Score: 50');
  assert.equal(popup.props.role,'tooltip');assert.equal(popup.props['aria-live'],'polite');
  assert.equal(popup.props.style.position,'fixed');assert.equal(popup.props.style.overflowY,'auto');
  assert.ok(popup.props.style.left>=8);assert.ok(popup.props.style.left+popup.props.style.width<=312);assert.ok(popup.props.style.top<600);
  observer();assert.deepEqual(measured,{width:220,height:110});
  emit('keydown',{key:'Enter'});emit('pointerdown',{target:inside});emit('scroll',{target:inside});assert.equal(dismissed,0);
  let prevented=false;emit('keydown',{key:'Escape',preventDefault:()=>{prevented=true;}});assert.equal(prevented,true);
  emit('pointerdown',{target:outside});emit('scroll',{target:outside});emit('resize');emit('word-estimate-open');
  popup.props.onPointerEnter({pointerType:'mouse'});popup.props.onPointerLeave({pointerType:'mouse'});
  assert.equal(entered,1);assert.equal(left,1);
  popup.props.onPointerEnter({pointerType:'touch'});popup.props.onPointerLeave({pointerType:'touch'});
  assert.equal(entered,1);assert.equal(left,1);
  assert.doesNotMatch(JSON.stringify(popup),/Close|button/);
  assert.equal(dismissed,5);
  cleanups.forEach(cleanup=>cleanup?.());assert.equal(disconnected,true);
  for(const handlers of listeners.values())assert.equal(handlers.size,0);
  emit('resize');assert.equal(dismissed,5);
 }finally{
  for(const [key,value]of Object.entries(saved)){if(value===undefined)delete global[key];else global[key]=value;}
 }
});

test('web portal and native modal escape clipping and expose dismissal',()=>{const web=fs.readFileSync('src/speaking/ScorePopup.web.tsx','utf8'),native=fs.readFileSync('src/speaking/ScorePopup.tsx','utf8');assert.match(web,/createPortal/);assert.match(web,/document.body/);assert.match(web,/e.key === 'Escape'/);assert.match(web,/pointerdown/);assert.match(web,/ResizeObserver/);assert.match(native,/<Modal/);assert.match(native,/onRequestClose=\{dismiss\}/);assert.match(native,/ScrollView/);});
