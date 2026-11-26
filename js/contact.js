/* Contact section: copy-email button + form sent through FormSubmit
   (formsubmit.co). The very first submission triggers a one-time
   activation email to aaronjhoward3@gmail.com; click the link in it
   and every message after that arrives in your inbox. */
(function () {
  var copyBtn = document.querySelector("[data-copy-email]");
  if (copyBtn) {
    var label = copyBtn.querySelector("[data-copy-label]");
    var status = document.querySelector("[data-copy-status]");
    var original = label.innerHTML;
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-copy-email");
      var done = function () {
        label.textContent = "Copied to clipboard";
        if (status) status.textContent = email + " copied";
        setTimeout(function () { label.innerHTML = original; if (status) status.textContent = ""; }, 2400);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(done, function () { fallback(email); done(); });
      } else { fallback(email); done(); }
    });
  }
  function fallback(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta);
    } catch (e) {}
  }

  var form = document.querySelector("[data-contact-form]");
  if (!form || !window.fetch) return;
  var formStatus = form.querySelector("[data-form-status]");
  var submitLabel = form.querySelector("[data-submit-label]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    submitLabel.textContent = "Sending…";
    var endpoint = form.action.replace("formsubmit.co/", "formsubmit.co/ajax/");
    fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && String(res.d.success) !== "false") {
          form.reset();
          submitLabel.textContent = "Message sent";
          formStatus.textContent = "Thanks! I'll get back to you soon.";
        } else { throw new Error(); }
      })
      .catch(function () {
        submitLabel.textContent = "Send message";
        formStatus.textContent = "Something went wrong. Please copy my email and reach out directly.";
      });
  });
})();
