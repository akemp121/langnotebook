const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const m={exports:{}};
new Function('exports',ts.transpileModule(fs.readFileSync('src/speaking/followupSession.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m.exports);
const {FollowupSession}=m.exports;
const attempt={nativeLanguage:'English',context:{targetLanguage:'Italian',translation:{english:'Hello'}},transcription:'Ciao',confirmedReference:'Ciao',azure:{words:[]}};
test('follow-ups use only current attempt, retry preserves prompt and clears conversation',async()=>{
 const calls=[];const s=new FollowupSession(async r=>{calls.push(r);return {prose:'Try this.',misunderstanding:false};});
 s.begin(attempt,'Good job!'); await s.ask('Why?');await s.ask('How?');
 assert.equal(calls[0].messages.length,0);assert.equal(calls[1].messages.length,1);assert.equal(calls[0].attempt.transcription,'Ciao');
 const context=s.retry();assert.deepEqual(context,attempt.context);assert.equal(s.turns.length,0);await s.ask('old');assert.equal(calls.length,2);
});
test('safe failure allows retry, duplicate asks blocked, late reset results discarded',async()=>{
 let finish;let fail=true; const s=new FollowupSession(async()=>{if(fail)throw Error('secret');return new Promise(r=>finish=r);});
 s.begin(attempt,'Good job!');await s.ask('Why?');assert.match(s.error,/service failed/);assert.equal(s.turns.length,0);
 fail=false;const p=s.ask('Why?');await s.ask('Duplicate');s.reset();finish({prose:'late'});await p;assert.equal(s.turns.length,0);assert.equal(s.busy,false);assert.equal(s.error,undefined);
});
test('replacement snapshots context and rejects blank/oversized questions',async()=>{
 const s=new FollowupSession(async()=>{throw Error('should not run');});s.begin(attempt,'Good job!');await s.ask(' ');await s.ask('x'.repeat(2001));assert.equal(s.error,undefined);s.reset();assert.equal(s.retry(),undefined);
});
