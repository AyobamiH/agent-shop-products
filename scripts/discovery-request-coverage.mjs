/**
 * Read-only aggregate Worker invocations. Not human visitors or conversions.
 * No cookies, raw paths, referrers or IPs are collected.
 */
const ACCOUNT = /^[0-9a-f]{32}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const QUERY = [
  "query AgentShopRequestCoverage($accountTag: String!, $start: Time!, $end: Time!) {",
  " viewer { accounts(filter: {accountTag: $accountTag}) {",
  "  workersInvocationsAdaptive(limit: 1,",
  "   filter: {scriptName: \"agent-shop\", datetime_geq: $start, datetime_lt: $end})",
  "  { sum { requests errors } }",
  " } }",
  "}",
].join("\n");

function day(value) {
  if (typeof value !== "string" || !DAY.test(value)) throw Error("UTC_DATE_INVALID");
  const stamp = Date.parse(value + "T00:00:00.000Z");
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== value) {
    throw Error("UTC_DATE_INVALID");
  }
  return stamp;
}
export function coverageWindow(start, end) {
  const first = day(start), last = day(end);
  const days = (last - first) / 86400000;
  if (!Number.isInteger(days) || days < 1 || days > 31) throw Error("COVERAGE_WINDOW_INVALID");
  if (last > Date.now() + 86400000) throw Error("COVERAGE_FUTURE_WINDOW");
  return {startUTC: new Date(first).toISOString(),
    endUTCExclusive: new Date(last).toISOString(), days};
}
function count(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw Error("COVERAGE_COUNT_INVALID");
  return value;
}
export function parseCoverageResponse(payload, window, observedAt) {
  if (!payload || typeof payload !== "object" || !payload.data ||
      (payload.errors?.length ?? 0) !== 0) throw Error("COVERAGE_PROVIDER_REJECTED");
  const accounts = payload.data?.viewer?.accounts;
  if (!Array.isArray(accounts) || accounts.length !== 1) throw Error("COVERAGE_ACCOUNT_AMBIGUOUS");
  const rows = accounts[0]?.workersInvocationsAdaptive;
  if (!Array.isArray(rows) || rows.length > 1) throw Error("COVERAGE_ROWS_INVALID");
  const base = {schemaVersion:1,metric:"worker_invocations",source:"Cloudflare Workers Analytics",
    script:"agent-shop",...window,observedAt,visits:null,uniqueHumans:null,conversions:null};
  if (!rows.length) return {...base,status:"not_observed",requests:null,errors:null,
    interpretation:"No provider rows; NOT evidence of zero visitors."};
  const requests=count(rows[0]?.sum?.requests), errors=count(rows[0]?.sum?.errors);
  if (errors > requests) throw Error("COVERAGE_COUNT_CONTRADICTORY");
  return {...base,status:"observed",requests,errors,
    interpretation:"Requests include bots, assets, crawlers and repeat calls. NOT unique people, assistant citations, consented sessions or purchases."};
}
export function consentedGA4Comparison(coverage, ga4) {
  if (!ga4) return {...coverage,consentedGA4:{status:"not_supplied",sessions:null}};
  if (ga4.source !== "Google Analytics Data API" ||
      ga4.host !== "agents.proofandstate.com" ||
      ga4.streamId !== "16129921164" ||
      ga4.startUTC !== coverage.startUTC ||
      ga4.endUTCExclusive !== coverage.endUTCExclusive ||
      !Number.isSafeInteger(ga4.rowCount) || ga4.rowCount < 0) {
    throw Error("GA4_COMPARISON_SCOPE_INVALID");
  }
  if (ga4.rowCount === 0) return {...coverage,consentedGA4:{
    status:"no_rows_returned",sessions:null,scope:"consented_only",
    interpretation:"No GA4 row does not imply zero visitors."}};
  return {...coverage,consentedGA4:{status:"observed",sessions:count(ga4.sessions),
    scope:"consented_only",
    interpretation:"Only consented GA4 sessions, a different unit from Worker requests."}};
}
export async function observeWorkerRequests({
  accountId, token, start, end, fetcher=fetch, at=()=>new Date(),
}={}) {
  if (!ACCOUNT.test(accountId || "") || typeof token !== "string" || token.length < 8 ||
      typeof fetcher !== "function" || typeof at !== "function") {
    throw Error("COVERAGE_CONFIGURATION_INVALID");
  }
  const window=coverageWindow(start,end);
  let payload;
  try {
    const response=await fetcher("https://api.cloudflare.com/client/v4/graphql",{
      method:"POST",redirect:"error",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({query:QUERY,variables:{
        accountTag:accountId,start:window.startUTC,end:window.endUTCExclusive,
      }}),
      signal:AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error("COVERAGE_PROVIDER_HTTP");
    const raw=await response.text();
    if(raw.length>20000) throw Error("COVERAGE_RESPONSE_TOO_LARGE");
    payload=JSON.parse(raw);
  } catch(error) {
    if(error?.message==="COVERAGE_RESPONSE_TOO_LARGE") throw error;
    throw Error("COVERAGE_PROVIDER_UNAVAILABLE");
  }
  const observation=at();
  if (!(observation instanceof Date) || !Number.isFinite(observation.getTime())) {
    throw Error("COVERAGE_CLOCK_INVALID");
  }
  return parseCoverageResponse(payload,window,observation.toISOString());
}
