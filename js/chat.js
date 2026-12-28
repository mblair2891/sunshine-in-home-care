(function () {
  var configNode = document.getElementById("sunshine-chat");
  var config = { greeting: "Hello. How can I help?", phone: "", email: "" };
  if (configNode) {
    try { config = JSON.parse(configNode.textContent || "{}"); } catch (error) { /* keep defaults */ }
  }
  var launcher = document.createElement("button");
  launcher.className = "chat-launcher";
  launcher.type = "button";
  launcher.textContent = "Ask Sunshine";
  var panel = document.createElement("section");
  panel.className = "chat-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat with Sunshine");
  panel.innerHTML =
    '<div class="chat-head"><h2>Sunshine</h2><button class="chat-close" type="button">Close</button></div>' +
    '<div class="chat-log"></div>' +
    '<form class="chat-form"><label class="hp" aria-hidden="true">Company<input name="company" tabindex="-1" autocomplete="off"></label>' +
    '<textarea name="message" rows="2" required placeholder="Ask about care, a visit, or a job"></textarea>' +
    '<button type="submit">Send</button></form>' +
    '<form class="chat-handoff" hidden><p>Leave your number and a person will call.</p>' +
    '<input name="name" required placeholder="Your name" autocomplete="name">' +
    '<input name="phone" required placeholder="Phone" autocomplete="tel">' +
    '<input name="email" type="email" placeholder="Email (optional)" autocomplete="email">' +
    '<textarea name="note" rows="2" placeholder="What should we know?"></textarea>' +
    '<button type="submit">Ask for a call</button></form>';
  document.body.appendChild(launcher);
  document.body.appendChild(panel);
  var log = panel.querySelector(".chat-log");
  var form = panel.querySelector(".chat-form");
  var handoff = panel.querySelector(".chat-handoff");
  var sessionId = "";
  try { sessionId = sessionStorage.getItem("sunshine-chat") || ""; } catch (error) { sessionId = ""; }

  function addBubble(text, role, messageId) {
    var item = document.createElement("div");
    item.className = "chat-bubble" + (role === "user" ? " user" : "");
    var paragraph = document.createElement("p");
    paragraph.textContent = text;
    item.appendChild(paragraph);
    if (role === "assistant" && messageId) {
      var actions = document.createElement("div");
      actions.className = "chat-actions";
      actions.innerHTML = '<button type="button" data-up="1">Helpful</button><button type="button" data-down="1">Not quite</button>';
      actions.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) return;
        var helpful = button.hasAttribute("data-up");
        var correction = "";
        if (!helpful) correction = window.prompt("What should the answer have been? You can leave this blank.") || "";
        fetch("/api/public/chat/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: sessionId, messageId: messageId, helpful: helpful, correction: correction })
        });
        actions.textContent = helpful ? "Thank you." : "Thank you. The office can review that.";
      });
      item.appendChild(actions);
    }
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  function showHandoff() {
    handoff.hidden = false;
    log.scrollTop = log.scrollHeight;
  }

  addBubble(config.greeting || "Hello. How can I help?", "assistant", "");

  launcher.addEventListener("click", function () {
    panel.hidden = !panel.hidden;
    launcher.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    if (!panel.hidden) form.querySelector("textarea").focus();
  });
  panel.querySelector(".chat-close").addEventListener("click", function () { panel.hidden = true; });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (form.company && form.company.value.trim()) return;
    var message = form.message.value.trim();
    if (message.length < 2) return;
    addBubble(message, "user", "");
    form.message.value = "";
    var button = form.querySelector("[type='submit']");
    button.disabled = true;
    fetch("/api/public/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message, sessionId: sessionId, company: "" })
    }).then(function (response) {
      return response.json().then(function (body) {
        if (!response.ok) throw new Error(body.error || "The assistant is unavailable.");
        sessionId = body.sessionId || sessionId;
        try { sessionStorage.setItem("sunshine-chat", sessionId); } catch (error) { /* ignore */ }
        addBubble(body.reply || "Please call the office.", "assistant", body.messageId || "");
        if (body.handoff) showHandoff();
      });
    }).catch(function (error) {
      addBubble(error.message || "Please call the office.", "assistant", "");
      showHandoff();
    }).finally(function () { button.disabled = false; });
  });

  handoff.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = {
      sessionId: sessionId,
      name: handoff.name.value.trim(),
      phone: handoff.phone.value.trim(),
      email: handoff.email.value.trim(),
      note: handoff.note.value.trim()
    };
    fetch("/api/public/chat/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (response) {
      return response.json().then(function (body) {
        if (!response.ok) throw new Error(body.error || "The note could not be sent.");
        handoff.hidden = true;
        addBubble("Thank you. The office has your number.", "assistant", "");
      });
    }).catch(function (error) {
      addBubble(error.message || "Please call " + (config.phone || "the office") + ".", "assistant", "");
    });
  });
})();
