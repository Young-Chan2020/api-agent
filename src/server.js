import "./load-env.js";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { sendMessage, savePending, resolveConfirmation } from "./agent/agent.js";
const __dirname=fileURLToPath(new URL(".",import.meta.url));
const publicDir=join(__dirname,"..","public");
const port=Number(process.env.PORT||3000);
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
async function readJson(req){let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>1_000_000)throw new Error("Request body is too large.");}return JSON.parse(raw||"{}");}
function send(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,`http://${req.headers.host||"localhost"}`);
  if(req.method==="POST"&&url.pathname==="/api/chat"){
   const body=await readJson(req);if(typeof body.message!=="string"||!body.message.trim())return send(res,400,{error:"Message is required."});
   const conversationId=typeof body.conversationId==="string"?body.conversationId:randomUUID();
   const result=await sendMessage(conversationId,body.message.trim());if(result.confirmationRequired)savePending(conversationId,result.confirmation);
   return send(res,200,{conversationId,...result});
  }
  if(req.method==="POST"&&url.pathname==="/api/confirm"){
   const body=await readJson(req);if(typeof body.conversationId!=="string"||typeof body.approved!=="boolean")return send(res,400,{error:"conversationId and approved are required."});
   return send(res,200,{conversationId:body.conversationId,...(await resolveConfirmation(body.conversationId,body.approved))});
  }
  if(req.method!=="GET"&&req.method!=="HEAD")return send(res,405,{error:"Method not allowed."});
  const requested=url.pathname==="/ "||url.pathname==="/"? "index.html":decodeURIComponent(url.pathname.slice(1));
  const safePath=normalize(requested).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath=join(publicDir,safePath);if(!filePath.startsWith(publicDir))return send(res,403,{error:"Forbidden."});
  const data=await readFile(filePath);res.writeHead(200,{"Content-Type":mime[extname(filePath)]||"application/octet-stream"});res.end(req.method==="HEAD"?undefined:data);
 }catch(error){send(res,error.code==="ENOENT"?404:500,{error:error.message||"Internal server error."});}
});
server.listen(port,()=>console.log(`API Agent running at http://localhost:${port}`));
