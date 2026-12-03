#!/usr/bin/env node
import {readFileSync} from "node:fs";
import {managedCredentialFromFile} from "./owner-local-release.mjs";
import {consentedGA4Comparison,observeWorkerRequests} from "./discovery-request-coverage.mjs";
async function main() {
  const args=process.argv.slice(2);
  if(args.length!==4 || args[0]!=="--start" || args[2]!=="--end"){
    throw Error("USE_START_AND_EXCLUSIVE_END");
  }
  const file=process.env.AGENT_SHOP_MANAGED_CREDENTIAL_FILE;
  const credentials=file
    ? managedCredentialFromFile(file)
    : {token:process.env.CLOUDFLARE_API_TOKEN,accountId:process.env.CLOUDFLARE_ACCOUNT_ID};
  const coverage=await observeWorkerRequests({...credentials,start:args[1],end:args[3]});
  const ga4File=process.env.AGENT_SHOP_CONSENTED_GA4_SUMMARY_FILE;
  const ga4=ga4File?JSON.parse(readFileSync(ga4File,"utf8")):null;
  process.stdout.write(JSON.stringify(consentedGA4Comparison(coverage,ga4),null,2)+"\n");
}
main().catch((error)=>{
  const code=String(error?.message || "");
  const safe=/^[A-Z_]{4,80}$/.test(code)?code:"COVERAGE_UNAVAILABLE";
  process.stderr.write("DISCOVERY_REQUEST_COVERAGE_FAILED:"+safe+"\n");
  process.exitCode=1;
});
