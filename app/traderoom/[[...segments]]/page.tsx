import TradeRoom from "../TradeRoom";
export default async function Page({params}:{params:Promise<{segments?:string[]}>}) {
 const {segments=[]}=await params;
 return <TradeRoom segments={segments}/>;
}

