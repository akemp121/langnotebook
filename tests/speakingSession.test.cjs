const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const m = { exports: {} };
new Function('exports', ts.transpileModule(fs.readFileSync('src/lessons/spanish/speakingSession.ts','utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(m.exports);
const { SpeakingSession } = m.exports;
test('same cached recording, immutable transcript, confirmed edits, retry and ordered progress', async () => {
 const audio = { uri: 'cached.wav' }; const calls=[];
 const s = new SpeakingSession({ transcribe: async a => { calls.push(a); return {text:'ola'}; }, assess: async r => {calls.push(r); return {scores:{accuracy:70},words:[]};} }, 'es-ES');
 await s.transcribe(audio); s.edit('hola'); await s.check();
 assert.equal(s.transcription.text,'ola'); assert.equal(calls[0], audio); assert.equal(calls[1].audio,audio); assert.equal(calls[1].referenceText,'hola');
 assert.equal(s.word,'hola'); s.next(); assert.equal(s.word,'casa'); s.next(); s.next(); assert.equal(s.word,'está'); s.next(); assert.equal(s.complete,true); s.repeat('niño'); assert.equal(s.word,'niño'); assert.equal(s.audio,undefined);
});
test('errors are operational, retry retains audio; invalid references and late results cannot assess', async () => {
 let resolve; let fail=true;
 const s = new SpeakingSession({ transcribe: () => new Promise(r=>resolve=r), assess: async()=> {if(fail) throw Error(); return {scores:{},words:[]};} },'es-ES');
 const pending=s.transcribe({uri:'x'}); s.reset(); resolve({text:'late'}); await pending; assert.equal(s.transcription,undefined);
 s.audio={uri:'x'}; s.edit(' '); await s.check(); assert.ok(s.error); assert.equal(s.result,undefined);
 s.edit('hola'); await s.check(); assert.ok(s.error); assert.ok(s.audio); fail=false; await s.check(); assert.equal(s.error,undefined); assert.ok(s.result);
});
