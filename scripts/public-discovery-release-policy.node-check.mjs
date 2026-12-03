import test from "node:test";
import assert from "node:assert/strict";
import {expectedPublicDiscoveryCounts,matchesPublicDiscoveryCounts}
  from "./public-discovery-release-policy.mjs";

test("current 59-product canonical catalogue replaces obsolete 37-product release gate",()=>{
  const expected=expectedPublicDiscoveryCounts();
  assert.deepEqual(expected,{products:59,externalCapabilities:990,codingBugs:28});
  assert.equal(matchesPublicDiscoveryCounts({status:"PASS",...expected}),true);
  assert.equal(matchesPublicDiscoveryCounts({
    status:"PASS",products:37,externalCapabilities:990,codingBugs:28,
  }),false);
});
test("all source dimensions must match exactly and have a successful result",()=>{
  const e=expectedPublicDiscoveryCounts();
  for(const change of [
    {status:"FAIL"},{products:58},{products:60},
    {externalCapabilities:989},{codingBugs:27},{products:"59"},
    {codingBugs:null},
  ]) assert.equal(matchesPublicDiscoveryCounts({status:"PASS",...e,...change}),false);
});
test("the next authorised catalogue growth changes the required count automatically",()=>{
  const sample={catalogue:{schemaVersion:"1.0.0",products:[{id:"a"},{id:"b"}]},
    inventory:{skills:[{name:"s"}],tools:[{name:"t"}],
      orchestrationControls:[],counts:{uniqueSkills:1,advertisedTools:1,orchestrationControls:0}},
    bugs:{bugs:[{id:"b"}]}};
  const e=expectedPublicDiscoveryCounts(sample);
  assert.deepEqual(e,{products:2,externalCapabilities:2,codingBugs:1});
  assert.equal(matchesPublicDiscoveryCounts({status:"PASS",...e},e),true);
  assert.equal(matchesPublicDiscoveryCounts({status:"PASS",products:59,externalCapabilities:2,codingBugs:1},e),false);
});
test("untrusted or stale source projections fail closed",()=>{
  assert.throws(()=>expectedPublicDiscoveryCounts({catalogue:{products:[]}}),/SCHEMA/);
  assert.throws(()=>expectedPublicDiscoveryCounts({catalogue:{schemaVersion:"1.0.0",products:[{}]},
    inventory:{skills:[],tools:[],orchestrationControls:[],counts:{uniqueSkills:1,advertisedTools:0,orchestrationControls:0}},bugs:{bugs:[]}}),/DRIFT/);
});
