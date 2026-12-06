// Standalone Node tests: no Vite/browser, network, React or third-party test runner.
// Consume actual synthetic SQL-backed HTTP payloads from export_contract.py.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
if (!process.env.AGORA_TEST_ANALYTICS_CLIENT || !process.env.AGORA_TEST_ANALYTICS_CONTRACT) {
  throw new Error('Compile src/api/analytics.ts and export the synthetic HTTP contract; set both AGORA_TEST_ANALYTICS_CLIENT and AGORA_TEST_ANALYTICS_CONTRACT.');
}
const {analyticsClient,decodeAnalysis,decodeInterpretation,AnalyticsContractError} = await import(pathToFileURL(process.env.AGORA_TEST_ANALYTICS_CLIENT).href);
const fixture=JSON.parse(await readFile(process.env.AGORA_TEST_ANALYTICS_CONTRACT,'utf8'));
assert.equal(fixture.fixture_only,true);
const copy=x=>structuredClone(x);

test('all six actual SQL-backed HTTP result kinds decode',()=>{
  for (const kind of ['summary','total','ranking','comparison','correlation','trend']) {
    const r=decodeAnalysis(fixture.analyses[kind]);
    assert.equal(r.status,'ok');assert.equal(r.result.kind,kind);
  }
});
test('ready and clarification interpretations decode',()=>{
  assert.equal(decodeInterpretation(fixture.interpretations.ready).status,'ready');
  assert.equal(decodeInterpretation(fixture.interpretations.clarification).status,'needs_clarification');
});
test('unavailable and clarification are not zero-valued answers',()=>{
  for (const kind of ['unavailable','clarification']) {
    const r=decodeAnalysis(fixture.analyses[kind]);assert.equal(r.result,null);assert.notEqual(r.status,'ok');
  }
});
test('client delegates exact query body, method and signal to existing transport',async()=>{
  const calls=[];const input={question:'Summarize housing across Indiana counties'};
  const signal=new AbortController().signal;
  const client=analyticsClient({request:async(...args)=>{calls.push(args);return fixture.analyses.summary;}});
  assert.equal((await client.query(input,signal)).result.kind,'summary');
  assert.equal(calls[0][0],'/analytics/query');assert.equal(calls[0][1].signal,signal);
  assert.equal(calls[0][2],'POST');assert.equal(calls[0][3],input);
});
test('interpret uses its own no-query endpoint',async()=>{
  const calls=[];const client=analyticsClient({request:async(...args)=>{calls.push(args);return fixture.interpretations.ready;}});
  assert.equal((await client.interpret({question:'Summarize housing across Indiana counties'})).status,'ready');
  assert.equal(calls[0][0],'/analytics/interpret');assert.equal(calls[0][2],'POST');
});
test('current capabilities decode and advertise tract-only ACS',async()=>{
  const client=analyticsClient({request:async()=>fixture.capabilities});const caps=await client.capabilities();
  assert.equal(caps.version,'curated-descriptive-v2');
  assert.deepEqual(caps.measures.find(m=>m.code==='B19013_001').geographies,['tract']);
});
test('legacy backend is rejected rather than silently trusted',async()=>{
  const old={...fixture.capabilities,version:'curated-descriptive-v1'};
  await assert.rejects(()=>analyticsClient({request:async()=>old}).capabilities(),AnalyticsContractError);
});
test('network and cancellation errors propagate unchanged',async()=>{
  const failure=new Error('cancelled');
  const client=analyticsClient({request:async()=>{throw failure;}});
  await assert.rejects(()=>client.query({question:'x'}),e=>e===failure);
});
test('numeric source values must retain decimal strings',()=>{
  const bad=copy(fixture.analyses.summary);bad.result.median=20;
  assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
});
test('nonfinite/invalid correlation coefficients are rejected',()=>{
  for (const r of [NaN,Infinity,-Infinity,1.1,-1.1]) {
    const bad=copy(fixture.analyses.correlation);bad.result.r=r;
    assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
  }
});
test('result kind must agree with interpreted operation',()=>{
  const bad=copy(fixture.analyses.summary);bad.plan.operation='total';
  assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
});
test('coverage arithmetic must reconcile',()=>{
  const bad=copy(fixture.analyses.summary);bad.coverage.missing_areas=999;
  assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
});
test('paired missingness and axis labels must agree with the plan',()=>{
  const bad=copy(fixture.analyses.correlation);bad.coverage.x_without_y=999;
  assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
  const swapped=copy(fixture.analyses.correlation);swapped.result.axes.x.code='MHLTH';
  assert.throws(()=>decodeAnalysis(swapped),AnalyticsContractError);
});
test('success without provenance is rejected',()=>{
  const bad=copy(fixture.analyses.summary);bad.sources=[];
  assert.throws(()=>decodeAnalysis(bad),AnalyticsContractError);
});
test('unknown measures and duplicate correlation measures are rejected',()=>{
  const bad=copy(fixture.interpretations.ready);bad.plan.measures=['UNKNOWN'];
  assert.throws(()=>decodeInterpretation(bad),AnalyticsContractError);
  bad.plan.operation='correlation';bad.plan.measures=['MHLTH','MHLTH'];
  assert.throws(()=>decodeInterpretation(bad),AnalyticsContractError);
});
test('decoding preserves original payload values and does not rewrite requests',()=>{
  const before=JSON.stringify(fixture);decodeAnalysis(fixture.analyses.summary);decodeInterpretation(fixture.interpretations.ready);
  assert.equal(JSON.stringify(fixture),before);
});
