import { randomUUID } from "node:crypto";
import { createChatCompletion } from "../providers/openai-compatible.js";
import { toolDefinitions, getTool } from "../tools/api-tools.js";
import { getConversation } from "./conversations.js";

const MAX_TOOL_ROUNDS = 4;
const pending = new Map();

function parseArguments(raw) {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    throw new Error("The model returned invalid tool arguments.");
  }
}

function makeConfirmation(name, args, toolCallId) {
  const tool = getTool(name);
  const body = { name: args.name, username: args.username, email: args.email };
  if (args.phone !== undefined) body.phone = args.phone;
  if (args.website !== undefined) body.website = args.website;
  return {
    id: randomUUID(),
    toolCallId,
    name,
    arguments: args,
    description: "Create a user in JSONPlaceholder",
    request: { method: tool.method, path: tool.path, body }
  };
}

export function savePending(conversationId, confirmation) {
  pending.set(conversationId, confirmation);
}

export async function sendMessage(conversationId, content) {
  const messages = getConversation(conversationId);
  messages.push({ role: "user", content });

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const assistantMessage = await createChatCompletion(messages, toolDefinitions);
    if (!assistantMessage) throw new Error("The model returned an empty response.");
    messages.push(assistantMessage);

    const calls = assistantMessage.tool_calls || [];
    if (!calls.length) {
      return { reply: assistantMessage.content || "I couldn't produce a text response." };
    }

    // This MVP deliberately handles one tool call at a time.
    const call = calls[0];
    const name = call.function?.name;
    const args = parseArguments(call.function?.arguments);
    const tool = getTool(name);
    tool.validate(args);

    if (tool.write) {
      return {
        confirmationRequired: true,
        confirmation: makeConfirmation(name, args, call.id)
      };
    }

    const result = await tool.run(args);
    messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
  }

  throw new Error("The agent reached its tool-call limit. Please narrow the request.");
}

export async function resolveConfirmation(conversationId, approved) {
  const confirmation = pending.get(conversationId);
  if (!confirmation) {
    throw new Error("No pending action was found. Please send your request again.");
  }
  pending.delete(conversationId);

  const messages = getConversation(conversationId);
  if (!approved) {
    messages.push({
      role: "tool",
      tool_call_id: confirmation.toolCallId,
      content: JSON.stringify({ cancelled: true, message: "The user declined. No API request was made." })
    });
  } else {
    const tool = getTool(confirmation.name);
    let result;
    try {
      result = await tool.run(confirmation.arguments);
    } catch (error) {
      result = { error: error.message };
    }
    messages.push({
      role: "tool",
      tool_call_id: confirmation.toolCallId,
      content: JSON.stringify(result)
    });
  }

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const assistantMessage = await createChatCompletion(messages, toolDefinitions);
    if (!assistantMessage) throw new Error("The model returned an empty response.");
    messages.push(assistantMessage);

    const calls = assistantMessage.tool_calls || [];
    if (!calls.length) {
      return { reply: assistantMessage.content || "Done." };
    }

    const call = calls[0];
    const name = call.function?.name;
    const args = parseArguments(call.function?.arguments);
    const tool = getTool(name);
    tool.validate(args);
    if (tool.write) {
      const next = makeConfirmation(name, args, call.id);
      savePending(conversationId, next);
      return { confirmationRequired: true, confirmation: next };
    }
    const result = await tool.run(args);
    messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
  }

  throw new Error("The agent reached its tool-call limit.");
}
