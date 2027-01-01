import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {isExactPreviewOwner,ownerPreviewMode,ownerPreviewPath} from "@/lib/supabase/owner-preview";
import BeautyFloor from "./BeautyFloor";
export const dynamic="force-dynamic";
export const metadata={title:"Beauty by Red | By Red, LLC"};
export default async function FloorTwoPage(){
 const mode=ownerPreviewMode(process.env);
 if(mode.kind!=="owner"||ownerPreviewPath("/traderoom/floor-two")!=="read")notFound();
 let allowed=false;
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.auth.getUser();
  allowed=!error&&isExactPreviewOwner(mode,data.user);
 }catch{allowed=false;}
 if(!allowed)notFound();
 return <BeautyFloor/>;
}
