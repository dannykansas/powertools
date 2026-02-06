const config = window.__APP_CONFIG__ || {};
const defaultApiBase = config.API_BASE_URL || "http://localhost:8080";

const apiBaseInput = document.getElementById("apiBase");
const saveServerButton = document.getElementById("saveServer");
const bunnyForm = document.getElementById("bunnyForm");
const bunnyText = document.getElementById("bunnyText");
const avaFlag = document.getElementById("avaFlag");
const noSignoffFlag = document.getElementById("noSignoffFlag");
const sendButton = document.getElementById("sendButton");
const statusEl = document.getElementById("status");
const outputEl = document.getElementById("output");

let apiBaseUrl =
  window.localStorage.getItem("apiBaseUrl") || defaultApiBase;
apiBaseInput.value = apiBaseUrl;

saveServerButton.addEventListener("click", () => {
  apiBaseUrl = apiBaseInput.value.trim() || defaultApiBase;
  window.localStorage.setItem("apiBaseUrl", apiBaseUrl);
  setStatus(`Server saved: ${apiBaseUrl}`, "ok");
});

bunnyForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = bunnyText.value.trim();
  if (!text) {
    setStatus("Please enter text to speak.", "error");
    return;
  }

  sendButton.disabled = true;
  setStatus("Sending bunny say...", "");
  outputEl.hidden = true;
  outputEl.textContent = "";

  try {
    const response = await fetch(`${apiBaseUrl}/api/bunny-say`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        ava: avaFlag.checked,
        noSignoff: noSignoffFlag.checked,
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = payload.error || "Request failed.";
      setStatus(message, "error");
      return;
    }

    setStatus("Bunny say triggered.", "ok");

    const detail = [payload.stdout, payload.stderr]
      .filter(Boolean)
      .join("\n")
      .trim();

    if (detail) {
      outputEl.textContent = detail;
      outputEl.hidden = false;
    }
  } catch (error) {
    setStatus(error.message || "Network error.", "error");
  } finally {
    sendButton.disabled = false;
  }
});

function setStatus(message, tone) {
  statusEl.textContent = message;
  statusEl.classList.remove("ok", "error");
  if (tone === "ok") statusEl.classList.add("ok");
  if (tone === "error") statusEl.classList.add("error");
}
