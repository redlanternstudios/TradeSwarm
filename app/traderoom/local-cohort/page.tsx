import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {loadLocalCohort,localCohortConfig,loadPrivateFounderPlan} from "./server";
import LocalCohort from "./LocalCohort";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export default async function Page(){
 const c=localCohortConfig();if(!c)notFound();
 try{const supabase=await createClient();const {data,error}=await supabase.auth.getUser();if(error||data.user?.id!==c.principalId)notFound()}catch{notFound()}
 const loaded=await loadLocalCohort();if(!loaded)notFound();
 const plan=await loadPrivateFounderPlan();
 return <LocalCohort pins={loaded.pins} plan={plan}/>;
}
