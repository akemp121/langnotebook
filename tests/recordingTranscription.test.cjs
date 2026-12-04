const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const source=ts.transpileModule(fs.readFileSync('src/lessons/spanish/speakingApi.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
function load(fetch){const m={exports:{}};new Function('require','module','exports','fetch',source)(id=>id==='./speakingUpload'?{recordingBlob:async()=>new Blob(['wav'])}:require(id),m,m.exports,fetch);return m.exports.speakingApi;}
test('shared adapter presents a no-assessment outcome as operational failure, not a score', async () => {
 const api=load(async()=>Response.json({error:{code:'no-assessment'}},{status:422}));
 await assert.rejects(api.assess({audio:{uri:'cached.wav'},referenceText:'hola',locale:'es-MX'}),/Try recording again; this is not a pronunciation result/);
});
test('shared adapter shows local structural diagnostic only in development', async () => {
 const saved=process.env.NODE_ENV;
 try {
  for(const mode of ['development','production']) {
   process.env.NODE_ENV=mode;
   const api=load(async()=>Response.json({error:{code:'invalid-response',diagnostic:{failedCheck:'Invalid Azure detailed response',recognitionStatus:'NoMatch'}}},{status:502}));
   await assert.rejects(api.assess({audio:{uri:'cached.wav'},referenceText:'hola',locale:'es-MX'}),error=>mode==='development'?error.message.includes('Local Azure diagnostic:')&&!error.message.includes('"referenceText"'):!error.message.includes('Local Azure diagnostic:'));
  }
 } finally { if(saved===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=saved; }
});
test('shared adapter reuses WAV for transcription and Azure assessment with confirmed reference and locale',async()=>{
 const calls=[];const api=load(async(path,init)=>{calls.push([path,init]);return path.endsWith('transcribe')?Response.json({text:'Una frase más larga.'}):Response.json({provider:'azure-speech',locale:'es-MX',referenceText:'Una frase confirmada.',scores:{accuracy:83},words:[]});});
 assert.deepEqual(await api.transcribe({uri:'cached.wav'}),{text:'Una frase más larga.'});
 assert.equal(calls[0][0],'/api/transcribe');assert.equal(calls[0][1].body.get('language'),'es');assert.equal(calls[0][1].body.get('audio').name,'recording.wav');
 const referenceText='Una frase confirmada.'; await api.assess({audio:{uri:'cached.wav'},referenceText,locale:'es-MX'});
 assert.equal(calls[1][0],'/api/assess-pronunciation');assert.equal(calls[1][1].body.get('audio').name,'recording.wav');assert.equal(calls[1][1].body.get('referenceText'),referenceText);assert.equal(calls[1][1].body.get('locale'),'es-MX');
 assert.deepEqual(await load(async()=>Response.json({text:''})).transcribe({uri:'x'}),{text:''});
 await assert.rejects(load(async()=>Response.json({unexpected:true})).transcribe({uri:'x'}),/invalid transcript/);
 await assert.rejects(load(async()=>Response.json({error:{code:'service-unavailable',message:'secret'}},{status:503})).transcribe({uri:'x'}),/503, service-unavailable/);
});
