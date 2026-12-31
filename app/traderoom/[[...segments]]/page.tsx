import TradeRoom from "../TradeRoom";
import {notFound} from "next/navigation";
import {resolveTradeRoomRoute} from "../model";
export default async function Page({params}:{params:Promise<{segments?:string[]}>}) {
 const {segments=[]}=await params;
 if(!resolveTradeRoomRoute(segments).valid)notFound();
 return <TradeRoom segments={segments}/>;
}

