/* Sunshine In Home Care — navigation, call sheet, and forms.
   Set FORM_ENDPOINT to a Formspree (or similar) URL before launch.
   Until then, a valid form opens the visitor's email app with the request. */
(function () {
  var FORM_ENDPOINT = "";
  var mailLink = document.querySelector(".site-footer a[href^='mailto:']");
  var AGENCY_EMAIL = mailLink
    ? mailLink.getAttribute("href").replace(/^mailto:/i, "").split("?")[0]
    : "sunshine.inhomecare07@outlook.com";

  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var yearNodes = document.querySelectorAll("[data-year]");
  var callButtons = document.querySelectorAll(".js-call");
  var callPop = document.getElementById("call-pop");
  var lastFocus = null;

  yearNodes.forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    header.querySelectorAll(".nav-drop > button").forEach(function (button) {
      button.addEventListener("click", function () {
        var item = button.parentElement;
        var open = item.classList.toggle("open");
        button.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });

    header.querySelectorAll(".nav a").forEach(function (link) {
      link.addEventListener("click", function () {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function closeCall() {
    if (!callPop || callPop.hidden) return;
    callPop.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  function openCall(event) {
    if (!callPop) return;
    if (event) event.preventDefault();
    lastFocus = document.activeElement;
    callPop.hidden = false;
    document.body.style.overflow = "hidden";
    var first = callPop.querySelector("a, button");
    if (first) first.focus();
  }

  callButtons.forEach(function (button) {
    button.addEventListener("click", openCall);
  });

  if (callPop) {
    callPop.addEventListener("click", function (event) {
      if (event.target === callPop || event.target.closest("[data-close-call]")) closeCall();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeCall();
      if (header) {
        header.classList.remove("nav-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    }
  });

  document.querySelectorAll("form[data-sunshine-form]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors(form);
      var trap = form.querySelector("input[name='company']");
      if (trap && trap.value.trim()) return;
      var valid = validate(form);
      if (!valid) {
        var firstInvalid = form.querySelector("[aria-invalid='true']");
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var kind = form.getAttribute("data-sunshine-form") || "consultation";
      if (kind === "application") {
        submitApplication(form);
        return;
      }
      var data = formData(form);
      var endpoint = kind === "referral" ? "/api/public/referral" : "/api/public/consultation";
      submitJson(form, data, endpoint);
    });
  });

  function clearErrors(form) {
    form.querySelectorAll(".field-error").forEach(function (node) { node.remove(); });
    form.querySelectorAll("[aria-invalid]").forEach(function (field) {
      field.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".form-success, .form-error").forEach(function (node) { node.remove(); });
  }

  function setError(field, message) {
    field.setAttribute("aria-invalid", "true");
    var note = document.createElement("p");
    note.className = "field-error";
    note.textContent = message;
    field.closest("label").appendChild(note);
  }

  function validate(form) {
    var ok = true;
    form.querySelectorAll("[required]").forEach(function (field) {
      if (field.type === "checkbox") {
        if (!field.checked) {
          setError(field, "Please check this box so we know we can call you back.");
          ok = false;
        }
        return;
      }
      if (!String(field.value || "").trim()) {
        setError(field, "This field is required.");
        ok = false;
      }
    });

    var email = form.querySelector("input[type='email']");
    if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      setError(email, "Enter a valid email address.");
      ok = false;
    }

    form.querySelectorAll("input[type='tel']").forEach(function (phone) {
      if (!phone.value.trim()) return;
      if (phone.value.replace(/\D/g, "").length < 10) {
        setError(phone, "Enter a 10-digit phone number so we can reach you.");
        ok = false;
      }
    });
    if (form.getAttribute("data-sunshine-form") === "application") {
      var boxes = form.querySelectorAll("input[name='availability']");
      var any = false;
      boxes.forEach(function (box) { if (box.checked) any = true; });
      if (boxes.length && !any) {
        setError(boxes[0], "Choose at least one time of day you can work.");
        ok = false;
      }
      var file = form.querySelector("input[type='file']");
      if (file) {
        if (!file.files || !file.files.length) {
          setError(file, "Attach a resume as a PDF or Word file.");
          ok = false;
        } else {
          var resume = file.files[0];
          if (!/\.(pdf|doc|docx)$/i.test(resume.name)) {
            setError(file, "Use a PDF, DOC, or DOCX file.");
            ok = false;
          } else if (resume.size > 5 * 1024 * 1024) {
            setError(file, "That file is larger than 5 MB.");
            ok = false;
          }
        }
      }
    }
    return ok;
  }

  function formData(form) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      data[key] = String(value).trim();
    });
    data.form = form.getAttribute("data-sunshine-form") || "consultation";
    return data;
  }

  function showSuccess(form, data) {
    form.reset();
    var box = document.createElement("div");
    box.className = "form-success";
    box.setAttribute("role", "status");
    var mailto = buildMailto(data);
    var phones = document.querySelector(".utility-phones");
    box.innerHTML =
      "<h3>Your request is ready to send.</h3>" +
      "<p>The fastest way to reach a person is still the phone. If you would rather write, use the email button and your mail app will open with this request filled in.</p>" +
      "<p><a class=\"btn btn-primary\" href=\"" + mailto + "\">Email this request</a></p>" +
      "<p>" + (phones ? phones.innerHTML : "") + "</p>";
    form.prepend(box);
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function buildMailto(data) {
    var subject = data.form === "careers"
      ? "Caregiver application — Sunshine In Home Care"
      : "Free in-home consultation request";
    var lines = Object.keys(data).map(function (key) {
      return key + ": " + data[key];
    });
    return "mailto:" + AGENCY_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
  }

  function showError(form, message) {
    var box = document.createElement("div");
    box.className = "form-error";
    box.setAttribute("role", "alert");
    box.textContent = message;
    form.prepend(box);
  }

  function submitJson(form, data, endpoint) {
    var button = form.querySelector("[type='submit']");
    if (button) button.disabled = true;
    fetch(endpoint, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok) throw new Error(body.error || "Request failed");
        form.reset();
        var box = document.createElement("div");
        box.className = "form-success";
        box.setAttribute("role", "status");
        box.innerHTML = "<h3>Thank you. The office has your message.</h3><p>If you need help today, call the office nearest you.</p>";
        form.prepend(box);
      });
    }).catch(function (error) {
      if (endpoint.indexOf("consultation") !== -1) showSuccess(form, data);
      else showError(form, error.message || "The form could not be sent. Please call the office.");
    }).finally(function () {
      if (button) button.disabled = false;
    });
  }

  function submitApplication(form) {
    var button = form.querySelector("[type='submit']");
    if (button) button.disabled = true;
    fetch("/api/public/apply", { method: "POST", body: new FormData(form) })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          if (!response.ok) throw new Error(body.error || "The application could not be sent.");
          form.reset();
          var box = document.createElement("div");
          box.className = "form-success";
          box.setAttribute("role", "status");
          box.innerHTML = "<h3>Your application is in.</h3><p>The office will read it and contact you. If you do not hear back in a few days, call.</p>";
          form.prepend(box);
        });
      })
      .catch(function (error) {
        showError(form, error.message || "The application could not be sent. Please call the office.");
      })
      .finally(function () {
        if (button) button.disabled = false;
      });
  }

  function submitRemote(form, data) {
    var button = form.querySelector("[type='submit']");
    if (button) button.disabled = true;
    fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (response) {
      if (!response.ok) throw new Error("Request failed");
      form.reset();
      var box = document.createElement("div");
      box.className = "form-success";
      box.setAttribute("role", "status");
      box.innerHTML = "<h3>Thank you. A coordinator will call you.</h3><p>If you need help today, call the office nearest you.</p>";
      form.prepend(box);
    }).catch(function () {
      showSuccess(form, data);
    }).finally(function () {
      if (button) button.disabled = false;
    });
  }
})();
