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
test('more than twelve exchanges retain full history, including after a later service error',async()=>{
 const calls=[];let fail=false;
 const s=new FollowupSession(async request=>{calls.push(request);if(fail)throw Error('secret');return {prose:`Answer ${request.messages.length+1}`,misunderstanding:false};});
 s.begin(attempt,'Good job!');
 for(let i=1;i<=20;i++){
  const previous=structuredClone(s.turns);
  if(i===15){fail=true;await s.ask(`Question ${i}`);assert.deepEqual(s.turns,previous);assert.match(s.error,/service failed/);fail=false;}
  await s.ask(`Question ${i}`);
  assert.deepEqual(calls.at(-1).messages,previous);
  assert.equal(s.turns.length,i);assert.equal(s.error,undefined);
  assert.deepEqual(s.turns.at(-1),{question:`Question ${i}`,answer:`Answer ${i}`});
 }
 const count=calls.length;await s.ask(' ');await s.ask('x'.repeat(2001));assert.equal(calls.length,count);
});

test('replacement snapshots context and rejects blank/oversized questions',async()=>{
 const s=new FollowupSession(async()=>{throw Error('should not run');});s.begin(attempt,'Good job!');await s.ask(' ');await s.ask('x'.repeat(2001));assert.equal(s.error,undefined);s.reset();assert.equal(s.retry(),undefined);
});
