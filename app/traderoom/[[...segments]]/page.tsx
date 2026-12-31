import TradeRoom from "../TradeRoom";
import {notFound} from "next/navigation";
import {resolveTradeRoomRoute} from "../model";
import {parseReplayBookmark} from "../workspace";
export default async function Page({params,searchParams}:{params:Promise<{segments?:string[]}>;searchParams:Promise<{at?:string|string[];view?:string|string[]}>}) {
 const {segments=[]}=await params;
 const q=await searchParams;
 if(!resolveTradeRoomRoute(segments).valid)notFound();
 const bookmark=parseReplayBookmark(q.at,q.view);
 return <TradeRoom key={segments.join("/")+"/"+bookmark.view+"/"+bookmark.cursor} segments={segments} bookmark={bookmark}/>;
}
