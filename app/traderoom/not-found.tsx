import Link from "next/link";
import "./traderoom.css";
export default function TradeRoomNotFound(){return <div className="tr-app"><main className="tr-page"><span className="tr-eyebrow">TRADEROOM</span><h1>TradeRoom page not found</h1><p>This room or work role doesn’t match the requested route. No agent or evidence is shown.</p><Link href="/traderoom" className="tr-outline">Return to the trading floor</Link></main></div>}
