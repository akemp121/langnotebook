const {test}=require('node:test');const assert=require('node:assert/strict');const ts=require('typescript');const fs=require('node:fs');
function load(file,imports={}){const m={exports:{}};new Function('require','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(id=>imports[id]??require(id),m.exports);return m.exports;}
const {scorePopupPosition}=load('src/speaking/scorePopupPosition.ts');
test('popup clamps every viewport edge and flips above near bottom',()=>{for(const [x,y] of [[0,0],[310,600],[-30,-50],[900,900]]){const p=scorePopupPosition({x,y,width:60,height:44},{width:320,height:640},{width:240,height:100});assert.ok(p.left>=8);assert.ok(p.left+p.width<=312);assert.ok(p.top>=8);assert.ok(p.top+100<=632);}const p=scorePopupPosition({x:100,y:600,width:40,height:30},{width:320,height:640},{width:240,height:100});assert.ok(p.top<600);const small=scorePopupPosition({x:0,y:0,width:20,height:40},{width:200,height:160},{width:240,height:300});assert.equal(small.width,184);assert.equal(small.maxHeight,144);});
for(const event of ['onHoverIn','onFocus','onPress'])for(const score of [0,50,51,70,71,100,undefined])test(`${event}, score ${score}: concise popup preserves colors, anchor, layout and dismissal`,()=>{
 let anchor;const refs=[];let i=0;const {WordFeedback}=load('src/speaking/WordFeedback.tsx',{
 react:{useState:()=>[anchor,v=>anchor=v],useRef:v=>refs[i++]??=( {current:v}),useCallback:f=>f},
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
test('dismissal ignores a late anchor measurement and permits reopening',()=>{
 let anchor;const refs=[];let i=0;let measure;
 const {WordFeedback}=load('src/speaking/WordFeedback.tsx',{
  react:{useState:()=>[anchor,v=>anchor=v],useRef:v=>refs[i++]??={current:v},useCallback:f=>f},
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

test('web portal and native modal escape clipping and expose dismissal',()=>{const web=fs.readFileSync('src/speaking/ScorePopup.web.tsx','utf8'),native=fs.readFileSync('src/speaking/ScorePopup.tsx','utf8');assert.match(web,/createPortal/);assert.match(web,/document.body/);assert.match(web,/e.key === 'Escape'/);assert.match(web,/pointerdown/);assert.match(web,/ResizeObserver/);assert.match(native,/<Modal/);assert.match(native,/onRequestClose=\{dismiss\}/);assert.match(native,/ScrollView/);});
