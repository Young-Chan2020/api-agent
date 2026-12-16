const conversations = new Map();
export function getConversation(id) {
  if (!conversations.has(id)) conversations.set(id, [{
    role: "system",
    content: `You are a helpful API assistant. Answer using the configured tools when current backend data is needed.
Only use the tools provided to you. Never invent API results. Explain errors clearly.
Before any create, update, or delete operation, wait for explicit user confirmation from the application.
If the user asks for an action but required parameters are missing, ask a concise follow-up question.`
  }]);
  return conversations.get(id);
}
