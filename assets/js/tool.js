/* Your Cardiometabolic Age — vanilla state machine.
   Ported from the design handoff (Cardiometabolic Age screen).

   The risk model is the Framingham General Cardiovascular Risk Profile
   (D'Agostino RB et al., Circulation 2008;117:743-753) in its
   non-laboratory (BMI-based) form. Implemented exactly as specified.

   Privacy by architecture: everything runs here. State lives in memory
   only. Nothing is written to storage and nothing is sent anywhere. */
(function () {
  var app = document.getElementById('app');
  if (!app) return;

  var defaults = { age: 45, sex: null, smoke: null, bp: null, diabetes: null, heightCm: 170, weightKg: 78 };
  var state = { step: 0, answers: Object.assign({}, defaults) };

  var QS = [
    { key: 'age', type: 'slider', title: 'First, how old are you?', help: 'Move the slider to your age.', min: 20, max: 85, unit: 'years' },
    { key: 'sex', type: 'options', title: 'Which best matches your biological sex?', help: 'The risk model is built on this. It does not change anything else.', options: [{ v: 'female', label: 'Female' }, { v: 'male', label: 'Male' }] },
    { key: 'smoke', type: 'options', title: 'Do you smoke?', help: 'Cigarettes or tobacco, currently.', options: [{ v: false, label: 'No' }, { v: true, label: 'Yes, currently' }] },
    { key: 'bp', type: 'options', title: 'How is your blood pressure, as far as you know?', help: 'If you are not sure, that is fine. Most people are not, and you can choose that.', options: [{ v: 'normal', label: 'Usually normal' }, { v: 'little', label: 'A little high' }, { v: 'high', label: 'High' }, { v: 'meds', label: 'I take medication for it' }, { v: 'unknown', label: 'I am not sure' }] },
    { key: 'diabetes', type: 'options', title: 'Have you been told you have diabetes?', help: 'Type 1 or type 2.', options: [{ v: false, label: 'No' }, { v: true, label: 'Yes' }] },
    { key: 'body', type: 'bmi', title: 'Roughly, your height and weight?', help: 'We use these only to estimate body mass index. Nothing is saved.' }
  ];

  /* ---------------- risk model ---------------- */
  function coef(sex) {
    return sex === 'male'
      ? { age: 3.11296, bmi: 0.79277, sbpU: 1.85508, sbpT: 1.92672, smk: 0.70953, dia: 0.53160, s0: 0.88431, mean: 23.9388 }
      : { age: 2.72107, bmi: 0.51125, sbpU: 2.81291, sbpT: 2.88267, smk: 0.61868, dia: 0.77763, s0: 0.94833, mean: 26.0145 };
  }
  function bpMap(key) {
    switch (key) {
      case 'normal': return { sbp: 118, treated: false };
      case 'little': return { sbp: 134, treated: false };
      case 'high':   return { sbp: 150, treated: false };
      case 'meds':   return { sbp: 140, treated: true };
      default:       return { sbp: 125, treated: false };
    }
  }
  function bx(c, age, bmi, sbp, treated, smoke, dia) {
    return c.age * Math.log(age) + c.bmi * Math.log(bmi) + (treated ? c.sbpT : c.sbpU) * Math.log(sbp) + c.smk * (smoke ? 1 : 0) + c.dia * (dia ? 1 : 0);
  }
  function ageFrom(c, bxv) { return Math.exp((bxv - c.bmi * Math.log(22) - c.sbpU * Math.log(120)) / c.age); }
  function risk(c, bxv) { return 1 - Math.pow(c.s0, Math.exp(bxv - c.mean)); }

  function compute(a) {
    var c = coef(a.sex === 'male' ? 'male' : 'female');
    var bmi = Math.max(15, Math.min(50, a.weightKg / Math.pow(a.heightCm / 100, 2)));
    var bp = bpMap(a.bp);
    var age = a.age;
    var bxUser = bx(c, age, bmi, bp.sbp, bp.treated, !!a.smoke, !!a.diabetes);
    var clamp = function (x) { return Math.max(18, Math.min(95, x)); };
    var heart = clamp(ageFrom(c, bxUser));
    var levers = [];
    if (a.smoke) {
      var hs = clamp(ageFrom(c, bx(c, age, bmi, bp.sbp, bp.treated, false, !!a.diabetes)));
      var ds = heart - hs; if (ds >= 0.5) levers.push({ d: ds, label: 'if you became a non-smoker' });
    }
    if (bmi > 25) {
      var hw = clamp(ageFrom(c, bx(c, age, 23.5, bp.sbp, bp.treated, !!a.smoke, !!a.diabetes)));
      var dw = heart - hw; if (dw >= 0.5) levers.push({ d: dw, label: 'if you reached a healthy weight' });
    }
    if (bp.sbp >= 134) {
      var hb = clamp(ageFrom(c, bx(c, age, bmi, 120, bp.treated, !!a.smoke, !!a.diabetes)));
      var db = heart - hb; if (db >= 0.5) levers.push({ d: db, label: 'if your blood pressure were in a healthy range' });
    }
    levers.sort(function (x, y) { return y.d - x.d; });
    return { bmi: bmi, age: age, heart: heart, risk: risk(c, bxUser), levers: levers.slice(0, 3), diabetes: !!a.diabetes };
  }

  /* ---------------- helpers ---------------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function set(k, v) { state.answers[k] = v; }
  function go(step) { state.step = step; render(); }

  var OPT_SEL = "display:block;width:100%;text-align:left;padding:16px 18px;border-radius:13px;cursor:pointer;font:500 16px/1.2 'IBM Plex Sans',sans-serif;transition:background .15s,border-color .15s;border:1px solid #5fd0ff;background:rgba(95,208,255,.12);color:#f3f7ff";
  var OPT_UN = "display:block;width:100%;text-align:left;padding:16px 18px;border-radius:13px;cursor:pointer;font:500 16px/1.2 'IBM Plex Sans',sans-serif;transition:background .15s,border-color .15s;border:1px solid rgba(255,255,255,.13);background:#0b1029;color:#c3cbe2";
  var NEXT_BASE = "display:inline-flex;align-items:center;gap:9px;padding:14px 24px;border:none;border-radius:999px;font:600 15px/1 'IBM Plex Sans',sans-serif;";

  /* ---------------- views ---------------- */
  function renderIntro() {
    app.innerHTML =
      '<div style="animation:cmd-rise .5s ease both">' +
        '<span style="display:block;font:500 12px/1 \'Space Grotesk\',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#5fd0ff;margin:0 0 20px">The flagship tool</span>' +
        '<h1 style="margin:0 0 18px;font:600 clamp(34px,6vw,52px)/1.05 \'Space Grotesk\',sans-serif;letter-spacing:-.022em;color:#f3f7ff;text-wrap:balance">Your cardiometabolic age</h1>' +
        '<p style="margin:0 0 26px;font:400 clamp(16px,2vw,19px)/1.6 \'IBM Plex Sans\',sans-serif;color:#c3cbe2;max-width:520px">Answer six plain questions and see an estimate of how your heart and metabolism are tracking, compared with your actual age. Then see what could move it.</p>' +
        '<ul style="list-style:none;margin:0 0 30px;padding:0;display:flex;flex-direction:column;gap:14px">' +
          '<li style="display:flex;gap:12px;align-items:flex-start;font:400 15px/1.5 \'IBM Plex Sans\',sans-serif;color:#aeb8d8"><span style="color:#5fd0ff;font-weight:600">&middot;</span><span>An educational estimate and a conversation starter, never a diagnosis.</span></li>' +
          '<li style="display:flex;gap:12px;align-items:flex-start;font:400 15px/1.5 \'IBM Plex Sans\',sans-serif;color:#aeb8d8"><span style="color:#5fd0ff;font-weight:600">&middot;</span><span>Everything runs here, on your device. Nothing you enter is saved or sent anywhere.</span></li>' +
          '<li style="display:flex;gap:12px;align-items:flex-start;font:400 15px/1.5 \'IBM Plex Sans\',sans-serif;color:#aeb8d8"><span style="color:#5fd0ff;font-weight:600">&middot;</span><span>It takes about two minutes.</span></li>' +
        '</ul>' +
        '<button id="begin" style="display:inline-flex;align-items:center;gap:10px;padding:16px 28px;border:none;border-radius:999px;background:#5fd0ff;color:#06222e;font:600 16px/1 \'IBM Plex Sans\',sans-serif;cursor:pointer">Begin <span style="font-size:18px">&rarr;</span></button>' +
        '<p style="margin:26px 0 0;font:400 12.5px/1.55 \'IBM Plex Sans\',sans-serif;color:#6f7aaa;max-width:520px">The estimate uses a published, peer-reviewed model (the Framingham general cardiovascular risk profile, D\'Agostino and colleagues, 2008). It is general information, not personal medical advice.</p>' +
      '</div>';
    document.getElementById('begin').addEventListener('click', function () { go(1); });
  }

  function renderQuestion() {
    var step = state.step, a = state.answers;
    var qd = QS[step - 1];
    var qNum = step;
    var progressPct = Math.round((qNum - 1) / 6 * 100 + 8) + '%';

    var inputHtml = '';
    if (qd.type === 'slider') {
      inputHtml =
        '<div>' +
          '<div style="display:flex;align-items:baseline;gap:10px;margin:0 0 22px">' +
            '<span id="sliderVal" style="font:600 clamp(48px,10vw,72px)/0.9 \'Space Grotesk\',sans-serif;letter-spacing:-.03em;color:#5fd0ff">' + a[qd.key] + '</span>' +
            '<span style="font:500 18px/1 \'IBM Plex Sans\',sans-serif;color:#8f9abb">' + qd.unit + '</span>' +
          '</div>' +
          '<input id="slider" type="range" min="' + qd.min + '" max="' + qd.max + '" value="' + a[qd.key] + '" aria-label="' + esc(qd.title) + '">' +
          '<div style="display:flex;justify-content:space-between;margin:10px 2px 0;font:400 12px/1 \'IBM Plex Sans\',sans-serif;color:#6f7aaa"><span>' + qd.min + '</span><span>' + qd.max + '</span></div>' +
        '</div>';
    } else if (qd.type === 'bmi') {
      inputHtml =
        '<div style="display:flex;flex-direction:column;gap:26px">' +
          '<div>' +
            '<div style="display:flex;justify-content:space-between;align-items:baseline;margin:0 0 12px"><span style="font:500 14px/1 \'IBM Plex Sans\',sans-serif;color:#c3cbe2">Height</span><span id="hLabel" style="font:600 22px/1 \'Space Grotesk\',sans-serif;color:#eef2ff">' + a.heightCm + ' cm</span></div>' +
            '<input id="height" type="range" min="140" max="205" value="' + a.heightCm + '" aria-label="Height in centimetres">' +
          '</div>' +
          '<div>' +
            '<div style="display:flex;justify-content:space-between;align-items:baseline;margin:0 0 12px"><span style="font:500 14px/1 \'IBM Plex Sans\',sans-serif;color:#c3cbe2">Weight</span><span id="wLabel" style="font:600 22px/1 \'Space Grotesk\',sans-serif;color:#eef2ff">' + a.weightKg + ' kg</span></div>' +
            '<input id="weight" type="range" min="40" max="160" value="' + a.weightKg + '" aria-label="Weight in kilograms">' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;padding:14px 16px;border-radius:12px;background:rgba(95,208,255,.06);border:1px solid rgba(95,208,255,.14)">' +
            '<span style="font:400 13px/1.4 \'IBM Plex Sans\',sans-serif;color:#9fb0d0">Estimated body mass index</span>' +
            '<span id="bmiLabel" style="margin-left:auto;font:600 19px/1 \'Space Grotesk\',sans-serif;color:#5fd0ff">' + (a.weightKg / Math.pow(a.heightCm / 100, 2)).toFixed(1) + '</span>' +
          '</div>' +
        '</div>';
    } else { // options
      var opts = qd.options.map(function (o, idx) {
        var selected = a[qd.key] === o.v;
        return '<button data-opt="' + idx + '" style="' + (selected ? OPT_SEL : OPT_UN) + '">' + esc(o.label) + '</button>';
      }).join('');
      inputHtml = '<div style="display:flex;flex-direction:column;gap:11px">' + opts + '</div>';
    }

    var ready = true;
    if (qd.type === 'options') ready = (a[qd.key] !== null && a[qd.key] !== undefined);
    var nextLabel = (step === 6) ? 'See my estimate' : 'Next';
    var nextStyle = ready
      ? NEXT_BASE + 'background:#5fd0ff;color:#06222e;cursor:pointer'
      : NEXT_BASE + 'background:rgba(95,208,255,.25);color:rgba(6,34,46,.5);cursor:not-allowed';

    app.innerHTML =
      '<div style="animation:cmd-rise .35s ease both">' +
        '<div style="display:flex;align-items:center;gap:14px;margin:0 0 26px">' +
          '<div style="flex:1;height:5px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden">' +
            '<div style="height:100%;border-radius:999px;background:linear-gradient(90deg,#5fd0ff,#9fe3ff);width:' + progressPct + ';transition:width .4s ease"></div>' +
          '</div>' +
          '<span style="font:500 12px/1 \'Space Grotesk\',sans-serif;letter-spacing:.04em;color:#7f8bb0;white-space:nowrap">' + qNum + ' of 6</span>' +
        '</div>' +
        '<h2 style="margin:0 0 10px;font:600 clamp(24px,4vw,34px)/1.12 \'Space Grotesk\',sans-serif;letter-spacing:-.018em;color:#eef2ff;text-wrap:balance">' + esc(qd.title) + '</h2>' +
        '<p style="margin:0 0 28px;font:400 15px/1.55 \'IBM Plex Sans\',sans-serif;color:#8f9abb;max-width:480px">' + esc(qd.help) + '</p>' +
        inputHtml +
        '<div style="display:flex;align-items:center;gap:12px;margin:34px 0 0">' +
          '<button id="back" style="padding:14px 20px;border-radius:999px;background:transparent;border:1px solid rgba(207,219,255,.24);color:#cfd7ec;font:600 15px/1 \'IBM Plex Sans\',sans-serif;cursor:pointer">Back</button>' +
          '<button id="next"' + (ready ? '' : ' disabled') + ' style="' + nextStyle + '">' + nextLabel + '</button>' +
        '</div>' +
      '</div>';

    // wire inputs
    if (qd.type === 'slider') {
      var sl = document.getElementById('slider'), sv = document.getElementById('sliderVal');
      sl.addEventListener('input', function () { var n = Number(sl.value); set(qd.key, n); sv.textContent = n; });
    } else if (qd.type === 'bmi') {
      var hi = document.getElementById('height'), wi = document.getElementById('weight');
      var hl = document.getElementById('hLabel'), wl = document.getElementById('wLabel'), bl = document.getElementById('bmiLabel');
      var refresh = function () {
        set('heightCm', Number(hi.value)); set('weightKg', Number(wi.value));
        hl.textContent = a.heightCm + ' cm'; wl.textContent = a.weightKg + ' kg';
        bl.textContent = (a.weightKg / Math.pow(a.heightCm / 100, 2)).toFixed(1);
      };
      hi.addEventListener('input', refresh);
      wi.addEventListener('input', refresh);
    } else {
      Array.prototype.forEach.call(app.querySelectorAll('[data-opt]'), function (btn) {
        btn.addEventListener('click', function () {
          set(qd.key, qd.options[+btn.getAttribute('data-opt')].v);
          render();
        });
      });
    }

    document.getElementById('back').addEventListener('click', function () { go(Math.max(0, state.step - 1)); });
    var nextBtn = document.getElementById('next');
    if (ready) nextBtn.addEventListener('click', function () { go(Math.min(7, state.step + 1)); });
  }

  function renderResult() {
    var a = state.answers;
    var r = compute(a);
    var heart = Math.round(r.heart), actual = Math.round(r.age);
    var diff = heart - actual;
    var heartColor = diff > 1 ? '#ffb15c' : '#5fd0ff';
    var lo = Math.min(actual, heart) - 6, hi = Math.max(actual, heart) + 6;
    var pos = function (v) { return Math.round((v - lo) / (hi - lo) * 100) + '%'; };

    var verdict;
    if (diff <= 0) verdict = 'Your estimate is in line with, or below, your actual age. That is a good sign, and a sign that the everyday things are working in your favour.';
    else if (diff <= 2) verdict = 'Your estimate is a little above your actual age. That is very common, and the gap is the kind of thing that tends to respond well to small, steady changes.';
    else if (diff <= 6) verdict = 'Your estimate sits a few years above your actual age. That is common, and much of what shapes it can be understood and influenced over time.';
    else verdict = 'Your estimate is a fair way above your actual age. That can feel like a lot, but it is not fixed: the factors below are exactly the ones that tend to respond to change and to good care.';

    var leversHtml = '';
    if (r.levers.length > 0) {
      var rows = r.levers.map(function (l) {
        var yrs = Math.max(1, Math.round(l.d));
        var years = 'about ' + yrs + (yrs === 1 ? ' year' : ' years');
        var label = 'younger, ' + l.label;
        return '<div style="display:flex;align-items:center;gap:16px;padding:15px 17px;border-radius:13px;background:rgba(95,208,255,.06);border:1px solid rgba(95,208,255,.14)">' +
                 '<span style="flex:none;font:600 clamp(22px,4vw,28px)/1 \'Space Grotesk\',sans-serif;color:#5fd0ff;min-width:96px">' + years + '</span>' +
                 '<span style="font:400 15px/1.45 \'IBM Plex Sans\',sans-serif;color:#cfd7ec">' + label + '</span>' +
               '</div>';
      }).join('');
      leversHtml =
        '<div style="background:#0b1029;border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:clamp(20px,3vw,28px);margin:0 0 22px">' +
          '<h2 style="margin:0 0 6px;font:600 19px/1.2 \'Space Grotesk\',sans-serif;color:#eef2ff">What could move it</h2>' +
          '<p style="margin:0 0 18px;font:400 14px/1.5 \'IBM Plex Sans\',sans-serif;color:#8f9abb">These are illustrative estimates from the same model. They show direction, not a promise.</p>' +
          '<div style="display:flex;flex-direction:column;gap:12px">' + rows + '</div>' +
        '</div>';
    } else {
      leversHtml =
        '<div style="background:#0b1029;border:1px solid rgba(95,208,255,.18);border-radius:18px;padding:clamp(20px,3vw,28px);margin:0 0 22px">' +
          '<p style="margin:0;font:400 16px/1.55 \'IBM Plex Sans\',sans-serif;color:#cfd7ec">On the factors we asked about, you are already doing a lot of what helps. Keeping it steady over the years is what counts most.</p>' +
        '</div>';
    }

    var diabetesHtml = r.diabetes
      ? '<p style="margin:0 0 22px;font:400 15px/1.55 \'IBM Plex Sans\',sans-serif;color:#aeb8d8;padding-left:14px;border-left:2px solid rgba(255,177,92,.5)">Managing blood sugar well, with your GP or diabetes team, is one of the most valuable things you can do for your heart over time.</p>'
      : '';

    app.innerHTML =
      '<div aria-live="polite" style="animation:cmd-rise .5s ease both">' +
        '<span style="display:block;font:500 12px/1 \'Space Grotesk\',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#5fd0ff;margin:0 0 18px">Your estimate</span>' +
        '<div style="display:flex;gap:18px;flex-wrap:wrap;margin:0 0 8px">' +
          '<div style="flex:1;min-width:150px">' +
            '<div style="font:500 13px/1 \'IBM Plex Sans\',sans-serif;color:#8f9abb;margin:0 0 8px">Your actual age</div>' +
            '<div style="font:600 clamp(44px,9vw,64px)/0.9 \'Space Grotesk\',sans-serif;letter-spacing:-.03em;color:#eef2ff">' + actual + '</div>' +
          '</div>' +
          '<div style="flex:1;min-width:150px">' +
            '<div style="font:500 13px/1 \'IBM Plex Sans\',sans-serif;color:#8f9abb;margin:0 0 8px">Estimated cardiometabolic age</div>' +
            '<div style="font:600 clamp(44px,9vw,64px)/0.9 \'Space Grotesk\',sans-serif;letter-spacing:-.03em;color:' + heartColor + '">' + heart + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="position:relative;height:46px;margin:14px 0 26px">' +
          '<div style="position:absolute;top:21px;left:0;right:0;height:4px;border-radius:999px;background:rgba(255,255,255,.12)"></div>' +
          '<div style="position:absolute;top:14px;width:18px;height:18px;border-radius:50%;background:#eef2ff;border:3px solid #0a0e22;left:' + pos(actual) + ';transform:translateX(-50%)" title="Actual age"></div>' +
          '<div style="position:absolute;top:14px;width:18px;height:18px;border-radius:50%;background:' + heartColor + ';border:3px solid #0a0e22;left:' + pos(heart) + ';transform:translateX(-50%)" title="Cardiometabolic age"></div>' +
        '</div>' +
        '<p style="margin:0 0 24px;font:400 clamp(17px,2.1vw,20px)/1.5 \'IBM Plex Sans\',sans-serif;color:#dce3f2;text-wrap:pretty">' + verdict + '</p>' +
        leversHtml +
        diabetesHtml +
        '<div style="display:flex;gap:13px;align-items:flex-start;padding:18px 20px;border-radius:14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);margin:0 0 26px">' +
          '<span aria-hidden="true" style="flex:none;color:#ffb15c;font-size:18px;line-height:1.4">&#9873;</span>' +
          '<p style="margin:0;font:400 14.5px/1.55 \'IBM Plex Sans\',sans-serif;color:#c3cbe2">This is an educational estimate, not a diagnosis. To understand your real numbers, a GP or pharmacist can check your blood pressure and more. If anything here concerns you, that is the right next step.</p>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">' +
          '<button id="restart" style="display:inline-flex;align-items:center;gap:9px;padding:14px 22px;border-radius:999px;background:#5fd0ff;color:#06222e;font:600 15px/1 \'IBM Plex Sans\',sans-serif;border:none;cursor:pointer">Start again</button>' +
          '<a href="index.html" style="display:inline-flex;align-items:center;padding:14px 20px;border-radius:999px;background:transparent;border:1px solid rgba(207,219,255,.24);color:#cfd7ec;font:600 15px/1 \'IBM Plex Sans\',sans-serif;text-decoration:none">Back to home</a>' +
          '<span style="font:400 12px/1.4 \'IBM Plex Sans\',sans-serif;color:#6f7aaa;margin-left:auto">Nothing was saved.</span>' +
        '</div>' +
      '</div>';

    document.getElementById('restart').addEventListener('click', function () {
      state.answers = Object.assign({}, defaults);
      go(0);
    });
  }

  function render() {
    var step = state.step;
    if (step === 0) renderIntro();
    else if (step >= 1 && step <= 6) renderQuestion();
    else renderResult();
  }

  render();
})();
