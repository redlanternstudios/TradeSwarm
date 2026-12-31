import "server-only";
import {createHash} from "node:crypto";
import {readFile,stat,lstat} from "node:fs/promises";
import {isAbsolute} from "node:path";
import {z} from "zod";
import {validateLocalCohort,type CohortPins} from "../local-cohort";
import {validateFounderPlan} from "../founder-plan";
const sha=z.string().regex(/^[0-9a-f]{64}$/);
const manifestSchema=z.strictObject({kind:z.literal("TRUSTED_LOCAL_COHORT_MANIFEST_V1"),receiptIndexSha256:sha,wireSha256:sha,projectionSha256:sha,registrySha256:sha,clock:z.string(),eventCount:z.number().int().min(2).max(500),projection:z.unknown()});
/** Dev-only opt-in. No URL, path, principal, clock or pin is supplied by a request. */
export function localCohortConfig(){
 if(process.env.NODE_ENV!=="development"||process.env.TRADEROOM_LOCAL_COHORT_TEST!=="true")return null;
 const path=process.env.TRADEROOM_LOCAL_COHORT_MANIFEST,manifestSha256=process.env.TRADEROOM_LOCAL_COHORT_MANIFEST_SHA256,receiptIndexSha256=process.env.TRADEROOM_LOCAL_COHORT_RECEIPTS_SHA256,wireSha256=process.env.TRADEROOM_LOCAL_COHORT_WIRE_SHA256,principalId=process.env.TRADEROOM_LOCAL_COHORT_PRINCIPAL;
 if(!path||!isAbsolute(path)||!principalId||!sha.safeParse(manifestSha256).success||!sha.safeParse(receiptIndexSha256).success||!sha.safeParse(wireSha256).success)return null;
 return {path,manifestSha256,receiptIndexSha256,wireSha256,principalId};
}
export async function loadLocalCohort(){
 const c=localCohortConfig();if(!c)return null;
 try{
  const info=await stat(c.path);if(!info.isFile()||info.size>250000)return null;
  const raw=await readFile(c.path);if(raw.length>250000||createHash("sha256").update(raw).digest("hex")!==c.manifestSha256)return null;
  const m=manifestSchema.safeParse(JSON.parse(raw.toString("utf8")));if(!m.success||m.data.receiptIndexSha256!==c.receiptIndexSha256||m.data.wireSha256!==c.wireSha256)return null;
  const {projectionSha256,registrySha256,clock,eventCount}=m.data,pins:CohortPins={projectionSha256,registrySha256,clock,eventCount};
  const view=await validateLocalCohort(m.data.projection,pins);
  return view?{projection:view.projection,pins}:null;
 }catch{return null}
}

/** Private plan available only through the authenticated, opt-in local cohort page. No request parameter or public route. */
export async function loadPrivateFounderPlan(){
 if(!localCohortConfig())return null;
 const path=process.env.TRADEROOM_LOCAL_FOUNDER_PLAN,expected=process.env.TRADEROOM_LOCAL_FOUNDER_PLAN_SHA256;
 if(!path||!isAbsolute(path)||!sha.safeParse(expected).success)return null;
 try{const info=await lstat(path);if(!info.isFile()||info.isSymbolicLink()||info.size>16000)return null;
 const raw=await readFile(path);if(raw.length>16000||createHash("sha256").update(raw).digest("hex")!==expected)return null;
 return validateFounderPlan(JSON.parse(raw.toString("utf8")));
 }catch{return null}
}
