import {createClient} from "@/lib/supabase/server";
import {loadLocalCohort,localCohortConfig} from "../../../traderoom/local-cohort/server";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store, max-age=0","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status:number)=>new Response(JSON.stringify(body),{status,headers});
export async function GET(request:Request){
 const c=localCohortConfig();if(!c)return reply({kind:"held"},404);
 try{
  const supabase=await createClient();const {data,error}=await supabase.auth.getUser();if(error||data.user?.id!==c.principalId)return reply({kind:"held"},401);
  const url=new URL(request.url),nonce=url.searchParams.get("nonce");if([...url.searchParams.keys()].length!==1||!nonce||!/^[0-9a-f]{32}$/.test(nonce))return reply({kind:"held"},400);
  const loaded=await loadLocalCohort();if(!loaded)return reply({kind:"held"},503);
  return reply({kind:"LOCAL_SYNTHETIC_COHORT",nonce,projection:loaded.projection},200);
 }catch{return reply({kind:"held"},503)}
}
