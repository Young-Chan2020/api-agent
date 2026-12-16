const messagesEl = document.querySelector("#messages");
const form = document.querySelector("#composer");
const promptEl = document.querySelector("#prompt");
const sendButton = document.querySelector("#send");
const confirmationEl = document.querySelector("#confirmation");
const confirmationText = document.querySelector("#confirmationText");
const requestPreview = document.querySelector("#requestPreview");
const approveButton = document.querySelector("#approveAction");
const cancelButton = document.querySelector("#cancelAction");

let conversationId = null;
let pending = false;

function addMessage(role, text, extraClass = "") {
  document.querySelector(".welcome")?.remove();
  const el = document.createElement("div");
  el.className = `message ${role} ${extraClass}`;
  el.textContent = text;
  messagesEl.append(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}

function setBusy(value) {
  sendButton.disabled = value;
  promptEl.disabled = value;
}

function showConfirmation(data) {
  pending = true;
  confirmationText.textContent = `${data.request.method} ${data.request.path}`;
  requestPreview.textContent = JSON.stringify(data.request.body, null, 2);
  confirmationEl.classList.remove("hidden");
  approveButton.focus();
}

async function postJson(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

async function submitMessage(message) {
  setBusy(true);
  const typing = addMessage("assistant", "Thinking…");
  try {
    const data = await postJson("/api/chat", { conversationId, message });
    conversationId = data.conversationId;
    typing.remove();
    if (data.confirmationRequired) showConfirmation(data.confirmation);
    else addMessage("assistant", data.reply || "No response.");
  } catch (error) {
    typing.remove();
    addMessage("assistant", error.message, "error");
  } finally {
    setBusy(false);
    promptEl.focus();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = promptEl.value.trim();
  if (!message || pending) return;
  promptEl.value = "";
  await submitMessage(message);
});

promptEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

async function resolveAction(approved) {
  if (!conversationId || !pending) return;
  approveButton.disabled = cancelButton.disabled = true;
  try {
    const data = await postJson("/api/confirm", { conversationId, approved });
    confirmationEl.classList.add("hidden");
    pending = false;
    addMessage("assistant", data.reply || "Completed.");
  } catch (error) {
    addMessage("assistant", error.message, "error");
  } finally {
    approveButton.disabled = cancelButton.disabled = false;
  }
}

approveButton.addEventListener("click", () => resolveAction(true));
cancelButton.addEventListener("click", () => resolveAction(false));
