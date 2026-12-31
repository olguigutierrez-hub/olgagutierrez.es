/* mentoring/cuestionario.js · Orientador interactivo 100 % en local.
   Sin cookies, sin librerías externas y sin JavaScript incrustado en el HTML. */
(function () {
  "use strict";

  var EMAIL = "yo@olgagutierrez.es";
  var WHATSAPP_NUM = "34985330480";
  var MAX_SUMMARY_CHARS = 640;

  var QUESTIONS = [
    {
      id: "p1",
      title: "1. ¿Sobre qué tema principal necesitas ayuda?",
      help: "Elige la opción que mejor encaje con el foco de la sesión.",
      options: [
        { key: "a", label: "Validar una idea, modelo de negocio o giro profesional.", short: "Modelo de negocio / giro profesional", points: 0, cutoff: false },
        { key: "b", label: "Ordenar herramientas, archivos, datos o uso de IA.", short: "Ordenar herramientas, datos o IA", points: 0, cutoff: false },
        { key: "c", label: "Revisar mi web, mis datos o mis cuentas digitales.", short: "Web, datos o cuentas digitales", points: 0, cutoff: false },
        { key: "d", label: "Preparar una decisión o reunión con un proveedor tecnológico.", short: "Decisión o reunión con proveedor", points: 0, cutoff: false },
        { key: "e", label: "Varios temas mezclados / no lo tengo claro.", short: "Varios temas mezclados / sin definir", points: 2, cutoff: false }
      ]
    },
    {
      id: "p2",
      title: "2. ¿Qué tipo de ayuda esperas ahora mismo?",
      help: "Esto marca la diferencia entre una sesión de contraste y un trabajo de consultoría.",
      options: [
        { key: "a", label: "Contraste y criterio para decidir y hacerlo yo.", short: "Contraste y criterio para hacerlo yo", points: 0, cutoff: false },
        { key: "b", label: "Revisar avances paso a paso durante varias semanas.", short: "Seguimiento paso a paso varias semanas", points: 1, cutoff: false },
        { key: "c", label: "Que entres a revisarlo, auditarlo o ejecutarlo conmigo.", short: "Auditoría o ejecución conjunta", points: 0, cutoff: true }
      ]
    },
    {
      id: "p3",
      title: "3. ¿Cuál es el alcance del proyecto o equipo?",
      help: "Piensa en cuántas personas, cuentas o frentes intervienen.",
      options: [
        { key: "a", label: "Solo yo o mi proyecto personal.", short: "Proyecto personal / solo yo", points: 0, cutoff: false },
        { key: "b", label: "Un equipo pequeño (2–4 personas) o un par de herramientas.", short: "Equipo pequeño (2–4) o 2 herramientas", points: 1, cutoff: false },
        { key: "c", label: "Varias áreas o proveedores externos.", short: "Varias áreas o proveedores", points: 0, cutoff: true }
      ]
    },
    {
      id: "p4",
      title: "4. ¿Cuál es tu punto de partida hoy?",
      help: "No hace falta tenerlo perfecto: solo saber desde dónde arrancamos.",
      options: [
        { key: "a", label: "Reto concreto que puedo contar en 5 líneas.", short: "Reto concreto en 5 líneas", points: 0, cutoff: false },
        { key: "b", label: "Tengo cosas sueltas y necesito ordenarlas.", short: "Cosas sueltas por ordenar", points: 1, cutoff: false },
        { key: "c", label: "Necesitaría que antes miremos cómo está todo por dentro.", short: "Revisar primero cómo está por dentro", points: 2, cutoff: false }
      ]
    },
    {
      id: "p5",
      title: "5. ¿En qué horizonte de tiempo te mueves?",
      help: "Sirve para ajustar si basta con desbloquear hoy o conviene acompañar en el tiempo.",
      options: [
        { key: "a", label: "Desbloquearlo esta semana o la próxima.", short: "Esta semana o la próxima", points: 0, cutoff: false },
        { key: "b", label: "Avanzar durante 1–2 meses.", short: "Avanzar durante 1–2 meses", points: 1, cutoff: false },
        { key: "c", label: "Dirección o acompañamiento continuo en el tiempo.", short: "Acompañamiento continuo", points: 2, cutoff: false }
      ]
    }
  ];

  function evaluateAnswers(answers) {
    var cutoff = answers.p2 === "c" || answers.p3 === "c";
    var points = 0;

    for (var i = 0; i < QUESTIONS.length; i++) {
      var q = QUESTIONS[i];
      var chosen = findOption(q, answers[q.id]);
      if (chosen) {
        points += chosen.points;
      }
    }

    var code;
    if (cutoff || points >= 5) {
      code = "C";
    } else if (points >= 3) {
      code = "B";
    } else {
      code = "A";
    }

    return {
      code: code,
      points: points,
      cutoff: cutoff
    };
  }

  function findOption(question, key) {
    for (var i = 0; i < question.options.length; i++) {
      if (question.options[i].key === key) return question.options[i];
    }
    return null;
  }

  function buildDynamicConsultancyNote(answers) {
    var parts = [];
    if (answers.p1 === "b") {
      parts.push("Por el tema que señalas, suele encajar empezar por «Gobierno del dato» o «Adopción de IA», según lo que haya que ordenar primero.");
    } else if (answers.p1 === "c") {
      parts.push("Por el tema que señalas, suele encajar una «Auditoría digital exprés».");
    } else if (answers.p1 === "d") {
      parts.push("Por el tema que señalas, suele encajar una «Auditoría digital exprés» antes de decidir con el proveedor.");
    } else if (answers.p1 === "e") {
      parts.push("Con varios frentes mezclados conviene revisar primero el alcance exacto para proponerte la combinación más útil sin hacerte pagar horas de más.");
    } else {
      parts.push("Conviene revisar primero el alcance concreto de lo que necesitas trabajar o delegar para proponerte el formato más útil sin hacerte pagar horas de más.");
    }

    if (answers.p5 === "c") {
      parts.push("Además, al buscar continuidad en el tiempo, podemos valorar un mentoring para proyecto en marcha.");
    }
    return parts.join(" ");
  }

  function getResultConfig(result, answers) {
    if (result.code === "A") {
      return {
        badge: "Orientación · Sesión puntual (2 h)",
        title: "Una sesión de 2 horas suele ser suficiente para desbloquear esto.",
        copy: "Con un reto acotado y un punto de partida claro, dos horas bien aprovechadas permiten contrastar opciones, tomar decisiones y salir con un plan concreto.",
        ctaLabel: "Enviar este resumen y pedir hueco (2 h)",
        subject: "Mentoring 2 h · Resumen del orientador",
        outcomeShort: "Sesión puntual de 2 h",
        entra: [
          "Lectura previa de tu resumen para ir al grano desde el minuto uno.",
          "Dos horas de trabajo práctico 1 a 1 (online o en Gijón).",
          "Notas escritas con decisiones y próximos pasos."
        ],
        noEntra: [
          "Auditorías técnicas profundas ni configuración dentro de tus herramientas.",
          "Ejecución de webs o entregables cerrados.",
          "Seguimiento continuo entre semanas."
        ],
        note: ""
      };
    }

    if (result.code === "B") {
      return {
        badge: "Orientación · Plan breve de sesiones",
        title: "Dos horas se quedarían cortas: te encaja un plan breve de sesiones.",
        copy: "Podemos empezar con una primera sesión para fijar el orden y las prioridades, y a partir de ahí valorar un bono breve de sesiones con seguimiento entre encuentros para que no se quede en papel mojado.",
        ctaLabel: "Enviar resumen y proponer un plan",
        subject: "Mentoring · Propuesta de plan breve",
        outcomeShort: "Plan breve de sesiones",
        entra: null,
        noEntra: null,
        note: "Antes de reservar nada te confirmo por correo o WhatsApp el enfoque recomendado y la tarifa correspondiente."
      };
    }

    return {
      badge: "Orientación · Valoración previa",
      title: "Con lo que me planteas, necesito más información antes de proponerte horas.",
      copy: "Por el alcance o el nivel de implicación que necesitas, una sesión suelta se quedaría corta. Envíame este resumen para ver qué parte encaja como mentoring y qué parte conviene abordar como consultoría.",
      ctaLabel: "Enviar resumen para valorar un plan",
      subject: "Mentoring / Consultoría · Valoración de caso",
      outcomeShort: "Valorar plan o consultoría previa",
      entra: null,
      noEntra: null,
      note: buildDynamicConsultancyNote(answers)
    };
  }

  function buildSummaryText(result, answers, noteText) {
    var cfg = getResultConfig(result, answers);
    var p1 = findOption(QUESTIONS[0], answers.p1);
    var p2 = findOption(QUESTIONS[1], answers.p2);
    var p3 = findOption(QUESTIONS[2], answers.p3);
    var p4 = findOption(QUESTIONS[3], answers.p4);
    var p5 = findOption(QUESTIONS[4], answers.p5);

    var lines = [
      "Hola Olga, he completado el orientador de mentoring:",
      "- Resultado orientativo: " + cfg.outcomeShort + ".",
      "- Tema: " + (p1 ? p1.short : "-") + ".",
      "- Ayuda: " + (p2 ? p2.short : "-") + ".",
      "- Alcance: " + (p3 ? p3.short : "-") + ".",
      "- Punto de partida: " + (p4 ? p4.short : "-") + ".",
      "- Horizonte: " + (p5 ? p5.short : "-") + "."
    ];

    var cleanNote = (noteText || "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (cleanNote) {
      lines.push("- Atasco actual: " + cleanNote);
    }

    lines.push("¿Me confirmas disponibilidad y tarifa orientativa?");

    var text = lines.join("\n");
    if (text.length > MAX_SUMMARY_CHARS) {
      text = text.slice(0, MAX_SUMMARY_CHARS - 1).trimEnd() + "…";
    }
    return text;
  }

  function init() {
    var root = document.getElementById("orientador-app");
    if (!root) return;

    var progressWrap = document.getElementById("orient-progress-wrap");
    var progressLabel = document.getElementById("orient-progress-label");
    var progressPct = document.getElementById("orient-progress-pct");
    var progressTrack = document.getElementById("orient-progress-track");
    var progressBar = document.getElementById("orient-progress-bar");

    var stepPanel = document.getElementById("orient-step");
    var qTitle = document.getElementById("orient-q-title");
    var qHelp = document.getElementById("orient-q-help");
    var optionsBox = document.getElementById("orient-options");

    var optionalPanel = document.getElementById("orient-optional");
    var noteInput = document.getElementById("orient-note");
    var noteCounter = document.getElementById("orient-counter");

    var navWrap = document.getElementById("orient-nav");
    var backBtn = document.getElementById("orient-back");
    var calcBtn = document.getElementById("orient-calc");
    var privacyNote = document.getElementById("orient-privacy");

    var resultPanel = document.getElementById("orient-result");
    var resBadge = document.getElementById("orient-res-badge");
    var resTitle = document.getElementById("orient-res-title");
    var resCopy = document.getElementById("orient-res-copy");
    var resLists = document.getElementById("orient-res-lists");
    var resEntra = document.getElementById("orient-res-entra");
    var resNoEntra = document.getElementById("orient-res-noentra");
    var resNote = document.getElementById("orient-res-note");
    var summaryArea = document.getElementById("orient-summary");
    var summaryCount = document.getElementById("orient-summary-count");
    var mailtoLink = document.getElementById("orient-mailto");
    var waLink = document.getElementById("orient-wa");
    var copyBtn = document.getElementById("orient-copy");
    var reservaBox = document.getElementById("orient-reserva");
    var calLink = document.getElementById("orient-cal");
    var copyStatus = document.getElementById("orient-copy-status");
    var restartBtn = document.getElementById("orient-restart");

    var state = {
      step: 0, // 0..4 preguntas, 5 opcional, 6 resultado
      answers: { p1: null, p2: null, p3: null, p4: null, p5: null },
      note: "",
      currentSubject: "Mentoring · Resumen del orientador"
    };

    function updateLinksFromSummary() {
      var text = summaryArea.value;
      summaryCount.textContent = text.length + " caracteres";
      mailtoLink.href = "mailto:" + EMAIL +
        "?subject=" + encodeURIComponent(state.currentSubject) +
        "&body=" + encodeURIComponent(text);
      waLink.href = "https://wa.me/" + WHATSAPP_NUM +
        "?text=" + encodeURIComponent(text);
    }

    function updateProgress() {
      var totalSteps = QUESTIONS.length + 1; // 5 preguntas + paso opcional
      if (state.step < QUESTIONS.length) {
        var n = state.step + 1;
        var pct = Math.round((n / totalSteps) * 100);
        progressWrap.hidden = false;
        progressLabel.textContent = "Pregunta " + n + " de " + QUESTIONS.length;
        progressPct.textContent = pct + " %";
        progressBar.style.width = pct + "%";
        progressTrack.setAttribute("aria-valuenow", String(pct));
      } else if (state.step === QUESTIONS.length) {
        progressWrap.hidden = false;
        progressLabel.textContent = "Último paso (opcional)";
        progressPct.textContent = "100 %";
        progressBar.style.width = "100%";
        progressTrack.setAttribute("aria-valuenow", "100");
      } else {
        progressWrap.hidden = true;
      }
    }

    function renderQuestion(focusFirst) {
      var q = QUESTIONS[state.step];
      stepPanel.hidden = false;
      optionalPanel.hidden = true;
      resultPanel.hidden = true;
      navWrap.hidden = false;
      calcBtn.hidden = true;
      privacyNote.hidden = false;
      backBtn.disabled = state.step === 0;

      qTitle.textContent = q.title;
      qHelp.textContent = q.help;
      optionsBox.innerHTML = "";

      for (var i = 0; i < q.options.length; i++) {
        (function (opt) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "orient-opt";
          btn.setAttribute("data-key", opt.key);
          btn.setAttribute("aria-pressed", state.answers[q.id] === opt.key ? "true" : "false");

          var keySpan = document.createElement("span");
          keySpan.className = "orient-opt-key";
          keySpan.setAttribute("aria-hidden", "true");
          keySpan.textContent = opt.key.toUpperCase();

          var txtSpan = document.createElement("span");
          txtSpan.textContent = opt.label;

          btn.appendChild(keySpan);
          btn.appendChild(txtSpan);

          btn.addEventListener("click", function () {
            state.answers[q.id] = opt.key;
            state.step += 1;
            render(true);
          });

          optionsBox.appendChild(btn);
        })(q.options[i]);
      }

      updateProgress();

      if (focusFirst) {
        var firstBtn = optionsBox.querySelector(".orient-opt");
        if (firstBtn) firstBtn.focus();
      }
    }

    function renderOptional(focusField) {
      stepPanel.hidden = true;
      optionalPanel.hidden = false;
      resultPanel.hidden = true;
      navWrap.hidden = false;
      calcBtn.hidden = false;
      privacyNote.hidden = false;
      backBtn.disabled = false;

      noteInput.value = state.note;
      noteCounter.textContent = state.note.length + " / 200 caracteres";
      updateProgress();

      if (focusField) {
        noteInput.focus();
      }
    }

    function renderList(ul, items) {
      ul.innerHTML = "";
      for (var i = 0; i < items.length; i++) {
        var li = document.createElement("li");
        li.textContent = items[i];
        ul.appendChild(li);
      }
    }

    function renderResult() {
      var result = evaluateAnswers(state.answers);
      var cfg = getResultConfig(result, state.answers);
      state.currentSubject = cfg.subject;

      stepPanel.hidden = true;
      optionalPanel.hidden = true;
      navWrap.hidden = true;
      privacyNote.hidden = true;
      resultPanel.hidden = false;
      updateProgress();

      resBadge.textContent = cfg.badge;
      resTitle.textContent = cfg.title;
      resCopy.textContent = cfg.copy;

      if (cfg.entra && cfg.noEntra) {
        resLists.hidden = false;
        renderList(resEntra, cfg.entra);
        renderList(resNoEntra, cfg.noEntra);
      } else {
        resLists.hidden = true;
      }

      if (cfg.note) {
        resNote.hidden = false;
        resNote.textContent = cfg.note;
      } else {
        resNote.hidden = true;
        resNote.textContent = "";
      }

      summaryArea.value = buildSummaryText(result, state.answers, state.note);
      mailtoLink.textContent = cfg.ctaLabel;
      // El calendario solo ofrece sesiones de 2 h: se muestra solo en el resultado A
      reservaBox.hidden = result.code !== "A";
      copyStatus.textContent = "";
      updateLinksFromSummary();

      resTitle.focus();
    }

    function render(shouldFocus) {
      if (state.step < QUESTIONS.length) {
        renderQuestion(shouldFocus);
      } else if (state.step === QUESTIONS.length) {
        renderOptional(shouldFocus);
      } else {
        renderResult();
      }
    }

    backBtn.addEventListener("click", function () {
      if (state.step > 0) {
        state.step -= 1;
        render(true);
      }
    });

    noteInput.addEventListener("input", function () {
      if (noteInput.value.length > 200) {
        noteInput.value = noteInput.value.slice(0, 200);
      }
      state.note = noteInput.value;
      noteCounter.textContent = state.note.length + " / 200 caracteres";
    });

    calcBtn.addEventListener("click", function () {
      state.note = noteInput.value.slice(0, 200);
      state.step = QUESTIONS.length + 1;
      render(true);
    });

    summaryArea.addEventListener("input", updateLinksFromSummary);

    function copySummary() {
      var text = summaryArea.value;
      function done() {
        copyStatus.textContent = "Resumen copiado al portapapeles.";
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(done, function () {
          summaryArea.select();
          document.execCommand("copy");
          done();
        });
      } else {
        summaryArea.select();
        document.execCommand("copy");
        done();
      }
    }

    copyBtn.addEventListener("click", copySummary);
    // El resumen nunca viaja en la URL: se copia y la persona decide si lo pega
    calLink.addEventListener("click", copySummary);

    restartBtn.addEventListener("click", function () {
      state.step = 0;
      state.answers = { p1: null, p2: null, p3: null, p4: null, p5: null };
      state.note = "";
      noteInput.value = "";
      copyStatus.textContent = "";
      render(true);
    });

    // Mostrar interfaz interactiva (oculta solo si no hay JS)
    root.hidden = false;
    render(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
