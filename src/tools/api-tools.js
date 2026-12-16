import { callFixedApi } from "../services/api-client.js";

// Illustrative endpoint mappings. Replace them with your real API contract.
export const toolDefinitions = [
  { type:"function", function:{ name:"listUsers", description:"List users. Use this when the user asks to view or search users.", parameters:{ type:"object", properties:{ search:{type:"string",description:"Optional name or email search keyword."}, limit:{type:"integer",minimum:1,maximum:100,description:"Maximum number of users."} }, additionalProperties:false } } },
  { type:"function", function:{ name:"getUser", description:"Get one user by ID.", parameters:{ type:"object", properties:{ userId:{type:"string",description:"User ID."} }, required:["userId"], additionalProperties:false } } },
  { type:"function", function:{ name:"createUser", description:"Create a user. This changes data and requires user confirmation.", parameters:{ type:"object", properties:{ name:{type:"string"},email:{type:"string"} }, required:["name","email"], additionalProperties:false } } },
  { type:"function", function:{ name:"updateUser", description:"Update an existing user. This changes data and requires user confirmation.", parameters:{ type:"object", properties:{ userId:{type:"string"},name:{type:"string"},email:{type:"string"} }, required:["userId"], additionalProperties:false } } },
  { type:"function", function:{ name:"deleteUser", description:"Delete a user. This is destructive and requires user confirmation.", parameters:{ type:"object", properties:{ userId:{type:"string"} }, required:["userId"], additionalProperties:false } } }
];
function requireString(value,name){if(typeof value!=="string"||!value.trim())throw new Error(`${name} must be a non-empty string`);}
const definitions = {
  listUsers:{write:false,validate:a=>{if(a.search!==undefined&&typeof a.search!=="string")throw new Error("search must be a string");if(a.limit!==undefined&&(!Number.isInteger(a.limit)||a.limit<1||a.limit>100))throw new Error("limit must be between 1 and 100");},run:a=>{const q=new URLSearchParams();if(a.search)q.set("search",a.search);if(a.limit)q.set("limit",String(a.limit));return callFixedApi({method:"GET",path:`/users${q.size?`?${q}`:""}`});}},
  getUser:{write:false,validate:a=>requireString(a.userId,"userId"),run:a=>callFixedApi({method:"GET",path:`/users/${encodeURIComponent(a.userId)}`})},
  createUser:{write:true,validate:a=>{requireString(a.name,"name");requireString(a.email,"email");},run:a=>callFixedApi({method:"POST",path:"/users",body:{name:a.name,email:a.email}})},
  updateUser:{write:true,validate:a=>{requireString(a.userId,"userId");if(a.name===undefined&&a.email===undefined)throw new Error("Provide name and/or email to update.");if(a.name!==undefined)requireString(a.name,"name");if(a.email!==undefined)requireString(a.email,"email");},run:a=>{const body={};if(a.name!==undefined)body.name=a.name;if(a.email!==undefined)body.email=a.email;return callFixedApi({method:"PATCH",path:`/users/${encodeURIComponent(a.userId)}`,body});}},
  deleteUser:{write:true,validate:a=>requireString(a.userId,"userId"),run:a=>callFixedApi({method:"DELETE",path:`/users/${encodeURIComponent(a.userId)}`})}
};
export function getTool(name){const tool=definitions[name];if(!tool)throw new Error(`Tool is not allowed: ${name}`);return tool;}
