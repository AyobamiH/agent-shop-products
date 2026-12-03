import test from "node:test";
import assert from "node:assert/strict";
import {coverageWindow,parseCoverageResponse,consentedGA4Comparison,observeWorkerRequests}
  from "./discovery-request-coverage.mjs";
const accountId="a".repeat(32),token="fixture-token",start="2026-11-25",end="2026-12-03";
const at=()=>new Date("2026-12-03T04:00:00Z");
const payload=(rows=[{sum:{requests:14863,errors:0}}])=>
  ({data:{viewer:{accounts:[{workersInvocationsAdaptive:rows}]}}});
const fetcher=(body,ok=true)=>async(url,opts)=>{
  assert.equal(url,"https://api.cloudflare.com/client/v4/graphql");
  assert.equal(opts.method,"POST");
  assert.equal(opts.redirect,"error");
  assert.equal(opts.headers.Authorization,"Bearer "+token);
  const query=JSON.parse(opts.body);
  assert.equal(query.variables.accountTag,accountId);
  assert.equal(query.variables.start,start+"T00:00:00.000Z");
  assert.equal(query.variables.end,end+"T00:00:00.000Z");
  assert.ok(query.query.includes("agent-shop"));
  assert.ok(!opts.body.includes("cookie")&&!opts.body.includes("referrer"));
  return {ok,text:async()=>JSON.stringify(body)};
};
test("requests are observable without inferring people",async()=>{
  const v=await observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload()),at});
  assert.equal(v.status,"observed");
  assert.equal(v.requests,14863);
  assert.equal(v.errors,0);
  assert.equal(v.days,8);
  assert.equal(v.uniqueHumans,null);
  assert.equal(v.visits,null);
  assert.equal(v.conversions,null);
  assert.ok(!JSON.stringify(v).includes(token));
});
test("missing provider rows and GA4 empty rows do not become zero visitors",async()=>{
  const v=await observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload([])),at});
  assert.equal(v.status,"not_observed");
  assert.equal(v.requests,null);
  const joined=consentedGA4Comparison(v,{
    source:"Google Analytics Data API",host:"agents.proofandstate.com",
    streamId:"16129921164",startUTC:v.startUTC,endUTCExclusive:v.endUTCExclusive,rowCount:0,
  });
  assert.equal(joined.consentedGA4.status,"no_rows_returned");
  assert.equal(joined.consentedGA4.sessions,null);
});
test("consented sessions remain a separate unit",async()=>{
  const v=await observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload()),at});
  const joined=consentedGA4Comparison(v,{
    source:"Google Analytics Data API",host:"agents.proofandstate.com",
    streamId:"16129921164",startUTC:v.startUTC,endUTCExclusive:v.endUTCExclusive,rowCount:1,sessions:2,
  });
  assert.equal(joined.consentedGA4.sessions,2);
  assert.equal(joined.requests,14863);
  assert.equal(joined.uniqueHumans,null);
});
test("reject invalid ranges and contradicting provider counts",async()=>{
  for(const [a,b] of [["2026-02-30",end],[end,start],["2026-01-01",end]]){
    assert.throws(()=>coverageWindow(a,b));
  }
  for(const rows of [[{sum:{requests:-1,errors:0}}],
     [{sum:{requests:5,errors:6}}],[{sum:{requests:1.1,errors:0}}],
     [{sum:{requests:1,errors:0}},{sum:{requests:1,errors:0}}]]) {
    await assert.rejects(observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload(rows)),at}));
  }
  const v=await observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload()),at});
  assert.throws(()=>consentedGA4Comparison(v,{source:"Google Analytics Data API",host:"wrong",rowCount:0}),/SCOPE/);
});
test("provider errors fail closed and do not print private response data",async()=>{
  await assert.rejects(observeWorkerRequests({accountId:"invalid",token,start,end,fetcher:fetcher(payload()),at}),/CONFIGURATION/);
  await assert.rejects(observeWorkerRequests({accountId,token,start,end,fetcher:fetcher({errors:[{message:"secret"}]}),at}),/REJECTED/);
  await assert.rejects(observeWorkerRequests({accountId,token,start,end,fetcher:fetcher(payload(),false),at}),/UNAVAILABLE/);
  assert.throws(()=>parseCoverageResponse({data:{viewer:{accounts:[]}}},coverageWindow(start,end),at().toISOString()),/AMBIGUOUS/);
});
