/* Recent projects: duplicate the slides once so the CSS glide loops seamlessly */
const galleryTrack = document.querySelector(".gallery__track");
if (galleryTrack) {
  [...galleryTrack.children].forEach((item) => {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("img").forEach((img) => (img.alt = ""));
    galleryTrack.appendChild(copy);
  });
}

const fadeElements = document.getElementsByClassName("scrollFade");

const scrollFade = () => {
  const viewportBottom = window.scrollY + window.innerHeight;

  for (let index = 0; index < fadeElements.length; index++) {
    const element = fadeElements[index];
    const rect = element.getBoundingClientRect();

    const elementFourth = rect.height / 4;
    const fadeInPoint = window.innerHeight - elementFourth;

    if (rect.top <= fadeInPoint) {
      element.classList.add("scrollFade--animate");
      element.style.opacity = 1;
    }
  }
};

document.addEventListener("scroll", scrollFade);
window.addEventListener("resize", scrollFade);
document.addEventListener("DOMContentLoaded", () => {
  scrollFade();
});

/* Enquiry: one question at a time, then an email. Answers are sent with Web3Forms. */
(() => {
  const quiz = document.getElementById("quiz");
  if (!quiz) return;

  const form = document.getElementById("quizForm");
  const panes = [...form.querySelectorAll(".quiz__pane")]; // the questions, then the email step
  const dots = [...document.querySelectorAll("#quizDots span")];
  const stepLabel = document.getElementById("quizStep");
  const backBtn = document.getElementById("quizBack");
  const email = document.getElementById("quizEmail");
  const err = document.getElementById("quizErr");
  const sendBtn = document.getElementById("quizSend");
  const done = document.getElementById("quizDone");
  const doneText = document.getElementById("quizDoneText");
  const total = panes.length;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const answers = {}; // question key -> chosen answer
  let current = 0;
  let sending = false;

  const show = (i, focus = true) => {
    current = Math.max(0, Math.min(total - 1, i));
    panes.forEach((p, n) => (p.hidden = n !== current));
    dots.forEach((d, n) => {
      d.classList.toggle("is-current", n === current);
      d.classList.toggle("is-done", n < current);
    });
    stepLabel.textContent = `Step ${current + 1} of ${total}`;
    backBtn.hidden = current === 0;
    // restore the previous choice when coming back
    panes[current].querySelectorAll(".quiz__opt").forEach((b) => {
      const on = answers[panes[current].dataset.key] === b.dataset.value;
      b.classList.toggle("is-selected", on);
      b.setAttribute("aria-pressed", on);
    });
    if (!focus) return;
    const target = panes[current].querySelector(
      ".quiz__opt.is-selected, .quiz__opt, input",
    );
    if (target) target.focus({ preventScroll: true });
  };

  // Choose an answer, then move on
  form.addEventListener("click", (e) => {
    const btn = e.target.closest(".quiz__opt");
    if (!btn) return;
    const pane = btn.closest(".quiz__pane");
    answers[pane.dataset.key] = btn.dataset.value;
    pane.querySelectorAll(".quiz__opt").forEach((b) => {
      b.classList.toggle("is-selected", b === btn);
      b.setAttribute("aria-pressed", b === btn);
    });
    setTimeout(() => show(current + 1), reduced ? 0 : 280);
  });

  backBtn.addEventListener("click", () => show(current - 1));

  email.addEventListener("input", () => (err.hidden = true));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!email.checkValidity() || !email.value.trim()) {
      err.hidden = false;
      email.focus();
      return;
    }
    sending = true;
    sendBtn.disabled = true;
    const label = sendBtn.firstChild.textContent;
    sendBtn.firstChild.textContent = "Sending… ";

    const payload = Object.fromEntries(new FormData(form));
    Object.assign(payload, answers);
    delete payload.botcheck; // Web3Forms reads the trap only when it is ticked
    if (form.elements.botcheck.checked) payload.botcheck = true;

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.success === false)
        throw new Error(data.message || "Request failed");
      panes.forEach((p) => (p.hidden = true));
      if (typeof fbq === "function") fbq("track", "Lead");
      backBtn.hidden = true;
      dots.forEach((d) => {
        d.classList.remove("is-current");
        d.classList.add("is-done");
      });
      stepLabel.textContent = "Sent";
      doneText.textContent = "Thank you. We'll reply within 24 hours.";
      done.hidden = false;
    } catch (error) {
      console.log(error);
      err.textContent =
        "Something went wrong. Please try again, or email hello@onebyzero.co.in.";
      err.hidden = false;
      sendBtn.disabled = false;
      sendBtn.firstChild.textContent = label;
    }
    sending = false;
  });

  // Buttons elsewhere on the page that carry data-service pre-answer the first question
  const preset = {
    Wedding: "Wedding design",
    Merch: "Website, merch or other",
    Web: "Website, merch or other",
    Other: "Website, merch or other",
    "Art&Illustration": "Album or book cover",
  };
  document.querySelectorAll("[data-service]").forEach((el) => {
    el.addEventListener("click", () => {
      const value = preset[el.dataset.service];
      if (value && done.hidden && current === 0) {
        answers[panes[0].dataset.key] = value;
        show(0, false);
      }
    });
  });

  show(0, false);
})();

// Testimonials stack
(function () {
  const stage = document.getElementById("tm");
  if (!stage) return;
  const cards = [...stage.querySelectorAll(".tm__card")];
  const count = document.getElementById("tmCount");
  const n = cards.length;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0,
    timer,
    startX = null,
    moved = false;

  function render() {
    cards.forEach((c, k) => {
      let o = k - i;
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      c.style.setProperty("--o", o);
      c.style.setProperty("--a", Math.abs(o));
      c.dataset.pos = Math.abs(o) > 2 ? "far" : o;
      c.setAttribute("aria-hidden", o !== 0);
    });
    count.textContent =
      String(i + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0");
  }
  function go(to) {
    i = (to + n) % n;
    render();
  }
  function play() {
    if (!reduce) {
      clearInterval(timer);
      timer = setInterval(() => go(i + 1), 6000);
    }
  }
  function stop() {
    clearInterval(timer);
  }

  document.getElementById("tmPrev").addEventListener("click", () => {
    go(i - 1);
    play();
  });
  document.getElementById("tmNext").addEventListener("click", () => {
    go(i + 1);
    play();
  });
  cards.forEach((c, k) =>
    c.addEventListener("click", () => {
      if (!moved && k !== i) {
        go(k);
        play();
      }
    }),
  );

  stage.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
    moved = false;
  });
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 40) {
      moved = true;
      go(i + (dx < 0 ? 1 : -1));
      play();
    }
    startX = null;
  });
  stage.addEventListener("mouseenter", stop);
  stage.addEventListener("mouseleave", play);

  render();
  play();
})();
