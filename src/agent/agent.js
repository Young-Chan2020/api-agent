import { randomUUID } from "node:crypto";
import { createChatCompletion } from "../providers/openai-compatible.js";
import { toolDefinitions, getTool } from "../tools/api-tools.js";
import { getConversation } from "./conversations.js";
const MAX_TOOL_ROUNDS=6;
function parseArguments(raw){try{return JSON.parse(raw||"{}");}catch{throw new Error("The model returned invalid tool arguments.");}}
function describeAction(name,args){const labels={createUser:`Create user ${args.name} (${args.email})`,updateUser:`Update user ${args.userId}`,deleteUser:`Delete user ${args.userId}`};return labels[name]||`Execute ${name}`;}
const pending=new Map();
export function savePending(conversationId,confirmation){pending.set(conversationId,confirmation);}
export async function sendMessage(conversationId,content){
 const messages=getConversation(conversationId);messages.push({role:"user",content});
 for(let round=0;round<MAX_TOOL_ROUNDS;round++){
  const assistantMessage=await createChatCompletion(messages,toolDefinitions);
  if(!assistantMessage)throw new Error("The model returned an empty response.");
  messages.push(assistantMessage);
  const calls=assistantMessage.tool_calls||[];
  if(!calls.length)return {reply:assistantMessage.content||"I couldn't produce a text response."};
  for(const call of calls){
   const name=call.function?.name;const args=parseArguments(call.function?.arguments);const tool=getTool(name);tool.validate(args);
   if(tool.write)return {confirmationRequired:true,confirmation:{id:randomUUID(),toolCallId:call.id,name,arguments:args,description:describeAction(name,args)}};
   let result;try{result=await tool.run(args);}catch(error){result={error:error.message};}
   messages.push({role:"tool",tool_call_id:call.id,content:JSON.stringify(result)});
  }
 }
 throw new Error("The agent reached its tool-call limit. Please narrow the request.");
}
export async function resolveConfirmation(conversationId,approved){
 const confirmation=pending.get(conversationId);if(!confirmation)throw new Error("No pending action was found. Please send your request again.");pending.delete(conversationId);
 const messages=getConversation(conversationId);
 if(!approved)messages.push({role:"tool",tool_call_id:confirmation.toolCallId,content:JSON.stringify({cancelled:true,message:"The user declined this action. No API request was made."})});
 else{const tool=getTool(confirmation.name);let result;try{result=await tool.run(confirmation.arguments);}catch(error){result={error:error.message};}messages.push({role:"tool",tool_call_id:confirmation.toolCallId,content:JSON.stringify(result)});}
 for(let round=0;round<MAX_TOOL_ROUNDS;round++){
  const assistantMessage=await createChatCompletion(messages,toolDefinitions);if(!assistantMessage)throw new Error("The model returned an empty response.");messages.push(assistantMessage);
  const calls=assistantMessage.tool_calls||[];if(!calls.length)return {reply:assistantMessage.content||"Done."};
  for(const call of calls){const name=call.function?.name;const args=parseArguments(call.function?.arguments);const tool=getTool(name);tool.validate(args);
   if(tool.write){const next={id:randomUUID(),toolCallId:call.id,name,arguments:args,description:describeAction(name,args)};savePending(conversationId,next);return {confirmationRequired:true,confirmation:next};}
   let result;try{result=await tool.run(args);}catch(error){result={error:error.message};}messages.push({role:"tool",tool_call_id:call.id,content:JSON.stringify(result)});
  }
 }
 throw new Error("The agent reached its tool-call limit.");
}
