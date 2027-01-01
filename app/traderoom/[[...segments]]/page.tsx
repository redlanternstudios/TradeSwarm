import TradeRoom from "../TradeRoom";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {isExactPreviewOwner,ownerPreviewMode,ownerPreviewPath} from "@/lib/supabase/owner-preview";
import {resolveTradeRoomRoute} from "../model";
import {parseReplayBookmark} from "../workspace";
export default async function Page({params,searchParams}:{params:Promise<{segments?:string[]}>;searchParams:Promise<{at?:string|string[];view?:string|string[]}>}) {
 const {segments=[]}=await params;
 const mode=ownerPreviewMode(process.env);
 if(mode.kind==="held")notFound();
 if(!resolveTradeRoomRoute(segments).valid)notFound();
 if(mode.kind==="owner"){
  const path="/traderoom"+(segments.length?"/"+segments.join("/"):"");
  if(ownerPreviewPath(path)!=="read")notFound();
  let allowed=false;
  try{
   const supabase=await createClient();
   const {data,error}=await supabase.auth.getUser();
   allowed=!error&&isExactPreviewOwner(mode,data.user);
  }catch{allowed=false;}
  if(!allowed)notFound();
 }
 const q=await searchParams;
 const bookmark=parseReplayBookmark(q.at,q.view);
 return <TradeRoom key={segments.join("/")+"/"+bookmark.view+"/"+bookmark.cursor} segments={segments} bookmark={bookmark} ownerFloorSelector={mode.kind==="owner"}/>;
}
