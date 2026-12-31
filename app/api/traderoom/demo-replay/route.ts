import {createClient} from "@/lib/supabase/server";
import {createReplaySnapshot,validReplayNonce} from "../../../traderoom/replay-transport";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status:number)=>new Response(JSON.stringify(body),{status,headers});
export async function GET(request:Request){
 // The existing app middleware protects this route too. Independently verify
 // the real signed-in principal here: do not trust incoming identity headers.
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.auth.getUser();
  if(error||!data.user)return reply({error:"Authentication required"},401);
 }catch{return reply({error:"Authentication unavailable"},503)}
 const url=new URL(request.url);
 const nonce=url.searchParams.get("nonce");
 if([...url.searchParams.keys()].length!==1||!validReplayNonce(nonce))return reply({error:"Invalid request"},400);
 return reply(createReplaySnapshot(nonce),200);
}
