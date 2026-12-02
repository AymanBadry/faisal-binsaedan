
'use strict';

const { surveys } = window.FBS_SCHEMA;
const slug = document.body.dataset.survey;
const survey = surveys[slug];

const projects = slug === 'after-signing'
    ? [
        'ملفى المكيمن',
        'ملفى جدة',
        'ملفى الحوية',
        'ملفى تبوك هيلز',
        'ملفى الأصالة 2',
        'نزل خيالا'
    ]
    : [
        'ملفى المكيمن',
        'ملفى جدة',
        'ملفى الحوية',
        'ملفى تبوك هيلز',
        'ملفى الأصالة 2',
        'نزل الدار',
        'نزل خيالا',
        'ملفى الأصالة 1'
    ];
const form = document.querySelector('#surveyForm');
const statusEl = document.querySelector('#status');
const button = document.querySelector('#submitBtn');

const el = (tag, attrs = {}, text) => {
    const n = document.createElement(tag);

    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') n.className = v;
        else n.setAttribute(k, v);
    }

    if (text !== undefined) n.textContent = text;
    return n;
};

projects.forEach(p => {
    document.querySelector('#project')
        .append(el('option', { value: p }, p));
});

function option(q, value, text, star = false) {
    const label = el('label', {
        class: star ? '' : 'choice'
    });

    const inp = el('input', {
        type: 'radio',
        name: q.id,
        value,
        class: 'visually-hidden',
        'aria-label': star ? `${value} من 5` : text
    });

    label.append(
        inp,
        el('span', {
            class: star ? 'star' : ''
        }, star ? '★' : text)
    );

    return label;
}

for (const [i, q] of survey.questions.entries()) {
    const fs = el('fieldset', {
        'data-question': q.id,
        class: 'field'
    });

    const legend = el('legend');

    legend.append(
        el('span', { class: 'q-num' }, i + 1),
        document.createTextNode(q.label + ' ')
    );

    if (q.required) {
        legend.append(el('span', { class: 'req' }, '*'));
    }

    fs.append(legend);

    if (q.kind === 'rating' || q.kind === 'nps') {
        const wrap = el('div', {
            class: q.kind === 'rating' ? 'stars' : 'nps'
        });

        const min = q.kind === 'nps' ? 0 : 1;
        const max = q.kind === 'nps' ? 10 : 5;

        for (let v = min; v <= max; v++) {
            wrap.append(
                option(q, v, String(v), q.kind === 'rating')
            );
        }

        fs.append(wrap);

        if (q.kind === 'rating') {
            const rating = el('div', {
                class: 'rating-value',
                'aria-live': 'polite'
            }, 'اختر من 1 إلى 5 نجوم');

            fs.append(rating);

            wrap.addEventListener('change', () => {
                const v = Number(form.elements[q.id].value);

                wrap.querySelectorAll('.star').forEach((s, j) => {
                    s.classList.toggle('filled', j < v);
                });

                rating.textContent = `${v} / 5`;
            });
        } else {
            const labels = el('div', {
                class: 'nps-labels'
            });

            labels.append(
                el('span', {}, 'غير محتمل إطلاقاً'),
                el('span', {}, 'محتمل جداً')
            );

            fs.append(labels);
        }

    } else if (q.kind === 'choice') {
        const wrap = el('div', {
            class: 'choices'
        });

        q.options.forEach(v => {
            wrap.append(option(q, v, v));
        });

        fs.append(wrap);

    } else if (q.kind === 'multi') {
        const wrap = el('div', {
            class: 'multi'
        });

        for (const v of [
            ...q.options,
            ...(q.other ? ['__other'] : [])
        ]) {
            const l = el('label');

            const c = el('input', {
                type: 'checkbox',
                name: q.id,
                value: v
            });

            l.append(
                c,
                el('span', {},
                    v === '__other'
                        ? 'أخرى (يرجى التحديد)'
                        : v
                )
            );

            wrap.append(l);
        }

        fs.append(wrap);

        if (q.other) {
            const other = el('input', {
                name: q.id + '_other',
                class: 'other',
                placeholder: 'يرجى التحديد',
                maxlength: '300',
                'aria-label': 'تحديد مصدر آخر',
                hidden: ''
            });

            other.disabled = true;
            fs.append(other);

            wrap.addEventListener('change', () => {
                const checked = wrap.querySelector(
                    '[value="__other"]'
                ).checked;

                other.hidden = !checked;
                other.disabled = !checked;

                if (!checked) other.value = '';
            });
        }

    } else {
        fs.append(el('textarea', {
            name: q.id,
            rows: '3',
            maxlength: '2000',
            'aria-label': q.label,
            placeholder: 'اكتب إجابتك هنا'
        }));
    }

    fs.append(el('div', {
        class: 'err',
        'aria-live': 'polite'
    }));

    document.querySelector('#questions').append(fs);
}

// ========================================
// Validation
// ========================================

function digits(s) {
    return s.replace(/[٠-٩۰-۹]/g, c =>
        String(
            c.charCodeAt(0) -
            (c.charCodeAt(0) >= 1776 ? 1776 : 1632)
        )
    );
}

function phone(s) {
    let p = digits(s).replace(/[\s()-]/g, '');

    p = p.replace(/^(?:\+966|00966|966)/, '0');

    return /^05\d{8}$/.test(p) ? p : null;
}

function error(field, message) {
    field.classList.toggle('invalid', !!message);
    field.querySelector('.err').textContent = message || '';

    field.querySelectorAll('input,select,textarea')
        .forEach(n => {
            if (message) {
                n.setAttribute('aria-invalid', 'true');
            } else {
                n.removeAttribute('aria-invalid');
            }
        });
}

function validate() {
    let first = null;

    const bad = (f, m) => {
        error(f, m);
        first ||= f;
    };

    form.querySelectorAll('.field')
        .forEach(f => error(f, ''));

    const name = form.custName.value.trim();
    const p = phone(form.custPhone.value);
    const project = form.project.value;

    if (name.length < 2) {
        bad(
            form.custName.closest('.field'),
            'يرجى إدخال الاسم الكامل.'
        );
    }

    if (!p) {
        bad(
            form.custPhone.closest('.field'),
            'يرجى إدخال رقم جوال سعودي صحيح.'
        );
    }

    if (!projects.includes(project)) {
        bad(
            form.project.closest('.field'),
            'يرجى اختيار المشروع.'
        );
    }

    const answers = {};

    for (const q of survey.questions) {
        const fs = form.querySelector(
            `[data-question="${q.id}"]`
        );

        let v;

        if (q.kind === 'multi') {
            v = [
                ...fs.querySelectorAll(
                    'input[type=checkbox]:checked'
                )
            ].map(x => x.value);

            const other = fs.querySelector('.other');

            if (v.includes('__other')) {
                if (!other.value.trim()) {
                    bad(fs, 'يرجى تحديد المصدر الآخر.');
                }

                v = v.map(x =>
                    x === '__other'
                        ? 'أخرى: ' + other.value.trim()
                        : x
                );
            }

            if (q.required && !v.length) {
                bad(fs, 'يرجى اختيار إجابة واحدة على الأقل.');
            }

        } else if (q.kind === 'text') {
            v = fs.querySelector('textarea').value.trim();

            if (q.required && !v) {
                bad(fs, 'يرجى كتابة الإجابة.');
            }

        } else {
            v = fs.querySelector('input:checked')?.value ?? '';

            if (q.required && v === '') {
                bad(fs, 'يرجى اختيار إجابة.');
            }

            if (
                ['rating', 'nps'].includes(q.kind) &&
                v !== ''
            ) {
                v = Number(v);
            }
        }

        answers[q.id] = v;
    }

    if (first) {
        first.scrollIntoView({
            block: 'center',
            behavior: 'smooth'
        });

        first.querySelector(
            'input:not([disabled]),select,textarea'
        )?.focus({
            preventScroll: true
        });

        return null;
    }

    return {
        name,
        phone: p,
        project,
        answers
    };
}

// ========================================
// Banner Video Controls
// ========================================

const video = document.querySelector('#banner');
const play = document.querySelector('#play');
const sound = document.querySelector('#sound');

function sync() {
    play.textContent = video.paused ? '▶' : 'Ⅱ';

    play.setAttribute(
        'aria-label',
        video.paused ? 'تشغيل الفيديو' : 'إيقاف الفيديو'
    );

    play.setAttribute(
        'aria-pressed',
        String(video.paused)
    );

    sound.textContent = video.muted ? '🔇' : '🔊';

    sound.setAttribute(
        'aria-label',
        video.muted ? 'تشغيل الصوت' : 'كتم الصوت'
    );

    sound.setAttribute(
        'aria-pressed',
        String(!video.muted)
    );
}

video.addEventListener('play', sync);
video.addEventListener('pause', sync);

play.addEventListener('click', () => {
    if (video.paused) {
        video.play().catch(() => {});
    } else {
        video.pause();
    }

    sync();
});

sound.addEventListener('click', () => {
    video.muted = !video.muted;
    sync();
});

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.autoplay = false;
    video.pause();
}

sync();

// ========================================
// Submission Confirmation
// ========================================

const delay = ms => new Promise(r => setTimeout(r, ms));

function receipt(endpoint, id) {
    return new Promise(resolve => {
        const callback =
            'fbsReceipt_' +
            crypto.randomUUID().replaceAll('-', '');

        const s = document.createElement('script');
        const url = new URL(endpoint);

        let done = false;

        const finish = v => {
            if (done) return;

            done = true;

            clearTimeout(timer);
            delete window[callback];
            s.remove();

            resolve(v);
        };

        const timer = setTimeout(
            () => finish(false),
            15000
        );

        window[callback] = r => {
            finish(r?.saved === true && r.id === id);
        };

        url.search = new URLSearchParams({
            action: 'receipt',
            survey: slug,
            id,
            callback,
            t: String(Date.now())
        });

        s.src = url;
        s.onerror = () => finish(false);

        document.head.append(s);
    });
}

// ========================================
// Duplicate Submission Protection
// ========================================

const storageKey = 'fbs-survey-pending:' + slug;

function loadPending() {
    try {
        const v = JSON.parse(
            sessionStorage.getItem(storageKey) || 'null'
        );

        return (
            v &&
            typeof v.id === 'string' &&
            typeof v.fingerprint === 'string' &&
            Date.now() - v.created < 86400000
        ) ? v : null;

    } catch (_) {
        return null;
    }
}

function storePending(v) {
    try {
        if (v) {
            sessionStorage.setItem(
                storageKey,
                JSON.stringify(v)
            );
        } else {
            sessionStorage.removeItem(storageKey);
        }
    } catch (_) {}
}

async function fingerprintFor(values) {
    const bytes = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(JSON.stringify(values))
    );

    return Array.from(
        new Uint8Array(bytes),
        x => x.toString(16).padStart(2, '0')
    ).join('');
}

let pending = null;

function message(text, err = false) {
    statusEl.textContent = text;
    statusEl.classList.toggle('error', err);
}

// ========================================
// Submit Survey
// ========================================

form.addEventListener('submit', async e => {
    e.preventDefault();

    if (button.disabled) return;

    const values = validate();

    if (!values) return;

    const endpoint = window.FBS_ENDPOINT;

    if (
        !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)
    ) {
        message(
            'وضع المعاينة: لم يتم إعداد رابط الحفظ بعد. لم تُرسل البيانات.',
            true
        );

        return;
    }

    button.disabled = true;
    button.textContent = 'جارٍ التحقق…';

    message('جارٍ التحقق من حفظ إجاباتك…');

    try {
        const fingerprint = await fingerprintFor(values);
        const restored = loadPending();

        if (pending && pending.fingerprint !== fingerprint) {
            message(
                'لم نتأكد من حفظ الإرسال السابق. يرجى إعادة البيانات السابقة والمحاولة مرة أخرى لتجنب تسجيل رد مكرر.',
                true
            );

            return;
        }

        if (
            !pending &&
            restored &&
            restored.fingerprint === fingerprint
        ) {
            pending = restored;
        }

        const retry = !!pending;

        if (!pending) {
            pending = {
                id: crypto.randomUUID(),
                fingerprint,
                created: Date.now()
            };

            storePending(pending);
        }

        const id = pending.id;

        let saved = retry && await receipt(endpoint, id);

        if (!saved) {
            button.textContent = 'جارٍ إرسال التقييم…';

            const data = {
                ...values,
                id,
                survey: slug,
                website: form.website.value
            };

            const controller = new AbortController();

            const timeout = setTimeout(
                () => controller.abort(),
                20000
            );

            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    mode: 'cors',
                    credentials: 'omit',
                    redirect: 'follow',
                    body: new URLSearchParams({
                        payload: JSON.stringify(data)
                    }),
                    signal: controller.signal
                });
                
                const result = await response.json();
                
                saved = response.ok && result.saved === true;

            } catch (_) {
                // The response may already be saved.
                // Verify using the same response ID.

            } finally {
                clearTimeout(timeout);
            }

            for (let i = 0; i < 5 && !saved; i++) {
                if (i) await delay(2000);

                saved = await receipt(endpoint, id);
            }
        }

        if (!saved) {
            throw Error('unconfirmed');
        }

        form.hidden = true;

        const success = document.querySelector('#success');

        success.hidden = false;
        success.focus();

        success.scrollIntoView({
            block: 'center',
            behavior: 'smooth'
        });

        pending = null;
        storePending(null);

    } catch (_) {
        message(
            'قد يكون ردك قد تم حفظه بالفعل، لكن لم يصل تأكيد الحفظ بعد. اضغط التحقق مرة أخرى دون تغيير الإجابات أو فتح صفحة جديدة.',
            true
        );

    } finally {
        button.disabled = false;

        button.textContent = pending
            ? 'التحقق من الإرسال'
            : 'إرسال التقييم';
    }
});


// ========================================
// Two-Step Survey
// ========================================

(() => {
    const cards = form.querySelectorAll(':scope > section.card');

    const customerCard = cards[0];
    const questionsCard = cards[1];
    const submitCard = cards[2];

    let currentStep = 1;

    // Progress indicator
    const progress = document.createElement('section');

    progress.className = 'card';
    progress.style.padding = '18px 20px';

    progress.innerHTML = `
        <div style="
            display:flex;
            align-items:center;
            gap:10px;
            justify-content:space-between;
        ">
            <div style="display:flex;align-items:center;gap:7px">
                <span id="stepCircle1" style="
                    width:30px;
                    height:30px;
                    display:grid;
                    place-items:center;
                    border-radius:50%;
                    font-weight:800;
                ">1</span>

                <span id="stepLabel1" style="
                    font-size:13px;
                    font-weight:700;
                ">بيانات العميل</span>
            </div>

            <div id="stepLine" style="
                flex:1;
                height:4px;
                border-radius:10px;
                background:#cfdae2;
            "></div>

            <div style="display:flex;align-items:center;gap:7px">
                <span id="stepCircle2" style="
                    width:30px;
                    height:30px;
                    display:grid;
                    place-items:center;
                    border-radius:50%;
                    font-weight:800;
                ">2</span>

                <span id="stepLabel2" style="
                    font-size:13px;
                    font-weight:700;
                ">تقييم تجربتك</span>
            </div>
        </div>

        <div id="stepCounter" aria-live="polite" style="
            text-align:center;
            font-size:12px;
            color:#5f7585;
            margin-top:12px;
        ">الخطوة 1 من 2</div>
    `;

    form.prepend(progress);

    // Next button
    const nextBtn = document.createElement('button');

    nextBtn.type = 'button';
    nextBtn.className = 'submit';
    nextBtn.textContent = 'التالي ←';
    nextBtn.style.marginTop = '22px';

    customerCard.append(nextBtn);

    // Previous button
    const backBtn = document.createElement('button');

    backBtn.type = 'button';
    backBtn.className = 'submit';
    backBtn.textContent = 'السابق';
    backBtn.style.background = '#e8f1f6';
    backBtn.style.color = '#0e3a5c';
    backBtn.style.flex = '0 0 28%';

    // Navigation buttons container
    const actions = document.createElement('div');

    actions.style.display = 'flex';
    actions.style.gap = '10px';

    button.before(actions);

    button.style.flex = '1';
    button.style.minWidth = '0';

    actions.append(backBtn, button);

    // Update progress
    function updateProgress() {
        const first = progress.querySelector('#stepCircle1');
        const second = progress.querySelector('#stepCircle2');
        const line = progress.querySelector('#stepLine');

        first.style.background = '#0e3a5c';
        first.style.color = '#ffffff';
        first.textContent = currentStep === 2 ? '✓' : '1';

        second.style.background =
            currentStep === 2 ? '#0e3a5c' : '#deeaf1';

        second.style.color =
            currentStep === 2 ? '#ffffff' : '#0e3a5c';

        line.style.background =
            currentStep === 2 ? '#0e3a5c' : '#cfdae2';

        progress.querySelector('#stepCounter').textContent =
            `الخطوة ${currentStep} من 2`;

        progress.querySelector('#stepLabel1').style.color =
            '#0e3a5c';

        progress.querySelector('#stepLabel2').style.color =
            currentStep === 2 ? '#0e3a5c' : '#5f7585';

        first.removeAttribute('aria-current');
        second.removeAttribute('aria-current');

        (currentStep === 1 ? first : second)
            .setAttribute('aria-current', 'step');
    }

    // Show selected step
    function showStep(step, scroll = true) {
        currentStep = step;

        customerCard.hidden = step !== 1;
        questionsCard.hidden = step !== 2;
        submitCard.hidden = step !== 2;

        updateProgress();

        if (scroll) {
            progress.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });

            const heading = (
                step === 1 ? customerCard : questionsCard
            ).querySelector('h2');

            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
        }
    }

    // Validate customer information
    function validateCustomer() {
        let firstInvalid = null;

        const name = form.custName.value.trim();
        const mobile = phone(form.custPhone.value);
        const project = form.project.value;

        customerCard.querySelectorAll('.field')
            .forEach(field => error(field, ''));

        function invalid(input, text) {
            error(input.closest('.field'), text);

            if (!firstInvalid) {
                firstInvalid = input;
            }
        }

        if (name.length < 2) {
            invalid(
                form.custName,
                'يرجى إدخال الاسم الكامل.'
            );
        }

        if (!mobile) {
            invalid(
                form.custPhone,
                'يرجى إدخال رقم جوال سعودي صحيح.'
            );
        }

        if (!projects.includes(project)) {
            invalid(
                form.project,
                'يرجى اختيار المشروع.'
            );
        }

        if (firstInvalid) {
            showStep(1, false);

            firstInvalid.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });

            firstInvalid.focus({
                preventScroll: true
            });

            return false;
        }

        return true;
    }

    // Next step
    function goNext() {
        if (!validateCustomer()) return;

        showStep(2);
    }

    nextBtn.addEventListener('click', goNext);

    // Previous step
    backBtn.addEventListener('click', () => {
        if (button.disabled || pending) return;

        showStep(1);
    });

    // Handle Enter key and prevent early submission
    form.addEventListener('submit', event => {
        if (button.disabled) return;

        if (currentStep === 1) {
            event.preventDefault();
            event.stopImmediatePropagation();

            goNext();
            return;
        }

        if (!validateCustomer()) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    // Start on customer information page
    showStep(1, false);
})();

