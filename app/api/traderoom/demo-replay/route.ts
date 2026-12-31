import {createClient} from "@/lib/supabase/server";
import {isExactPreviewOwner,ownerPreviewMode,ownerPreviewPath} from "@/lib/supabase/owner-preview";
import {createReplaySnapshot,validReplayNonce} from "../../../traderoom/replay-transport";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status:number)=>new Response(JSON.stringify(body),{status,headers});
export async function GET(request:Request){
 // The route independently enforces the opt-in server policy even if middleware is absent.
 // Never authorize from request headers, user-controlled metadata, or a public flag alone.
 const mode=ownerPreviewMode(process.env);
 if(mode.kind==="held")return reply({error:"Paper preview unavailable"},503);
 if(mode.kind==="owner"&&ownerPreviewPath(new URL(request.url).pathname)!=="demo")return reply({error:"Unavailable"},404);
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.auth.getUser();
  if(error||!data.user)return reply({error:"Authentication required"},401);
  if(mode.kind==="owner"&&!isExactPreviewOwner(mode,data.user))return reply({error:"Unavailable"},403);
 }catch{return reply({error:"Authentication unavailable"},503)}
 const url=new URL(request.url);
 const nonce=url.searchParams.get("nonce");
 if([...url.searchParams.keys()].length!==1||!validReplayNonce(nonce))return reply({error:"Invalid request"},400);
 return reply(createReplaySnapshot(nonce),200);
}
