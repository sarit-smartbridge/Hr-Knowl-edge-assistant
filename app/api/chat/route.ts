import {NextResponse} from "next/server";
import {Zaby} from "@zaby-ai/sdk";
import {ZabyRuntime} from "@zaby-ai/sdk/runtime";

function textFrom(value:unknown):string[]{
  if(typeof value==="string") return [value];
  if(!value||typeof value!=="object") return [];
  const record=value as Record<string,unknown>;
  const direct=[record.delta,record.text,record.content,record.message,record.output]
    .flatMap(textFrom);
  return direct.length?direct:Object.values(record).flatMap(textFrom);
}

export async function POST(req:Request){
  const body=await req.json().catch(()=>null) as {message?:unknown}|null;
  const message=typeof body?.message==="string"?body.message.trim():"";
  if(!message){
    return NextResponse.json({error:"Please enter an HR question."},{status:400});
  }
  const apiKey=process.env.ZABY_API_KEY;
  const externalAppId=process.env.ZABY_EXTERNAL_APP_ID;
  const deploymentId=process.env.ZABY_AGENT_DEPLOYMENT_ID;
  if(!apiKey||!externalAppId||!deploymentId){
    return NextResponse.json({reply:"This assistant needs its Zaby API key, external app ID, and deployment ID in .env.local before it can answer."},{status:503});
  }
  try{
    const apiOrigin=process.env.ZABY_BASE_URL;
    const config=apiOrigin?{apiOrigin}:undefined;
    const zaby=new Zaby({apiKey,config});
    const issued=await zaby.runtimeTokens.create<Record<string,unknown>>({
      externalAppId,deploymentId,externalUserId:"hr-web-user",
      externalSessionId:crypto.randomUUID(),ttlSeconds:600,maxUses:5
    });
    if(!issued.quotaPolicyId){
      console.error("Zaby configuration error: the external app deployment has no quota policy");
      return NextResponse.json({
        error:"This assistant is not fully provisioned yet. Ask a Zaby administrator to assign a quota policy to the external app deployment."
      },{status:503});
    }
    const token=String(issued.token||issued.runtimeToken||issued.accessToken||"");
    if(!token) throw new Error("Zaby did not return a runtime token");
    const runtime=new ZabyRuntime({token,config});
    const started=await runtime.runs.start({input:{message}}) as Record<string,unknown>;
    const runId=String(started.runId||started.id||"");
    if(!runId) throw new Error("Zaby did not return a run ID");
    const chunks:string[]=[];
    for await(const event of runtime.runs.stream(runId)) chunks.push(...textFrom(event));
    const reply=chunks.join("").trim();
    return NextResponse.json({reply:reply||"I couldn’t find that in the approved HR knowledge. Please contact hr@thesmartbridge.com."});
  }catch(error){
    console.error("Zaby runtime error",error);
    return NextResponse.json({error:"The Zaby runtime is unavailable. Please contact hr@thesmartbridge.com."},{status:502});
  }
}
