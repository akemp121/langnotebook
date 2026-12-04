const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const m = { exports: {} };
new Function('exports', ts.transpileModule(fs.readFileSync('src/speaking/combinedFeedback.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(m.exports);
const { CombinedFeedbackSession } = m.exports;
const context = { targetLanguage: 'Spanish', translation: { english: 'Hello', pair: { target: 'Hola', sourceUrl: 'source', targetUrl: 'target', attribution: 'credit' } } };
test('only publishes combined feedback; text-only reviewer; conditional example', async () => {
 let finish; let input;
 const audio = { uri: 'private.wav' }; const assessment = { words: [] };
 const s = new CombinedFeedbackSession({ transcribe: async a => { assert.equal(a,audio); return {text:'Buenas'}; }, assess: async (a,r) => { assert.equal(a,audio); assert.equal(r,'Buenas'); return assessment; }, review: i => { input=i; return new Promise(r=>finish=r); } });
 await s.start(audio,context); assert.equal(s.state.stage,'confirmation'); assert.equal(s.state.feedback,undefined);
 const pending=s.confirm('Buenas'); await Promise.resolve(); assert.equal(s.state.stage,'review'); assert.equal(s.state.feedback,undefined);
 assert.equal(JSON.stringify(input).includes('private.wav'),false); assert.equal(input.transcription,'Buenas');
 finish({prose:'Good job!',misunderstanding:false}); await pending; assert.equal(s.state.feedback.canonicalExample,undefined);
 await s.start(audio,context); const next=s.confirm('Buenas'); await Promise.resolve(); finish({prose:'Try a greeting.',misunderstanding:true}); await next; assert.equal(s.state.feedback.canonicalExample,'Hola');
});
for (const failed of ['transcription','assessment','review']) test(`${failed} failure stops without partial feedback and permits retry`, async () => {
 let failing=true; const calls=[];
 const run = stage => { calls.push(stage); if(failing && stage===failed) throw Error('secret'); };
 const s=new CombinedFeedbackSession({transcribe:async()=>{run('transcription');return {text:'hola'};},assess:async()=>{run('assessment');return {};},review:async()=>{run('review');return {prose:'Good job!',misunderstanding:false};}});
 await s.start({},context); if(failed!=='transcription') await s.confirm('hola');
 assert.equal(s.state.failedStage,failed); assert.equal(s.state.feedback,undefined); assert.equal(JSON.stringify(s.state).includes('secret'),false);
 assert.equal(calls.at(-1),failed); failing=false;
 if(failed==='transcription') await s.start({},context); await s.confirm('hola'); assert.equal(s.state.stage,'complete');
});
test('reset discards late transcription',async()=>{let resolve;const s=new CombinedFeedbackSession({transcribe:()=>new Promise(r=>resolve=r)});const p=s.start({},context);s.reset();resolve({text:'late'});await p;assert.deepEqual(s.state,{stage:'ready'});});
