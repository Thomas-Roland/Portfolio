/* =========================================================
   Portfolio Thomas Roland – scripts
   ========================================================= */
(function () {
    'use strict';

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- En-tête + bouton retour en haut ---------- */
    function initScrollUI() {
        const header = $('#header');
        const topBtn = $('#scrollTop');

        function onScroll() {
            header.classList.toggle('is-scrolled', window.scrollY > 40);
            topBtn.classList.toggle('show', window.scrollY > 700);
        }
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        topBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    /* ---------- Menu mobile ---------- */
    function initMenu() {
        const toggle = $('.menu-toggle');
        const links = $('#nav-links');

        function setOpen(open) {
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
            links.classList.toggle('open', open);
            document.body.style.overflow = open ? 'hidden' : '';
        }

        toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
        $$('a', links).forEach(a => a.addEventListener('click', () => setOpen(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    }

    /* ---------- Lien actif dans la navigation ---------- */
    function initActiveLink() {
        const navLinks = $$('.nav__links a');
        const sections = navLinks
            .map(a => ({ link: a, el: $(a.getAttribute('href')) }))
            .filter(s => s.el);

        function update() {
            const line = window.innerHeight * 0.4;
            let current = sections[0];
            sections.forEach(s => { if (s.el.getBoundingClientRect().top <= line) current = s; });
            // tout en bas de page : on active le dernier lien
            if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = sections[sections.length - 1];
            navLinks.forEach(l => l.classList.toggle('is-current', l === current.link));
        }
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
    }

    /* ---------- Texte qui s'allume mot après mot au scroll ---------- */
    function initWordReveal() {
        $$('[data-reveal-words]').forEach(el => {
            const words = el.textContent.trim().split(/\s+/);
            el.setAttribute('aria-label', words.join(' '));
            el.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
            const spans = $$('.w', el);

            if (reduceMotion) { spans.forEach(s => s.classList.add('on')); return; }

            function update() {
                const rect = el.getBoundingClientRect();
                const vh = window.innerHeight;
                // 0 quand le haut du bloc entre à 85 % de l'écran, 1 quand son bas atteint 45 %
                const start = vh * 0.85;
                const end = vh * 0.45 - rect.height;
                const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
                const lit = Math.round(progress * spans.length);
                spans.forEach((s, i) => s.classList.toggle('on', i < lit));
            }

            let ticking = false;
            window.addEventListener('scroll', () => {
                if (!ticking) {
                    ticking = true;
                    requestAnimationFrame(() => { update(); ticking = false; });
                }
            }, { passive: true });
            window.addEventListener('resize', update);
            update();
        });
    }

    /* ---------- Filtres de projets ---------- */
    function applyFilter(selected) {
        $$('.filter').forEach(b => {
            const on = b.dataset.filter === selected;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', String(on));
        });
        $$('.group').forEach(g => {
            g.hidden = !(selected === 'all' || g.dataset.group === selected);
        });
    }

    function initFilters() {
        $$('.filter').forEach(btn => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));

        // Les liens du pied de page ouvrent directement la bonne catégorie
        $$('[data-goto-filter]').forEach(a => {
            a.addEventListener('click', () => applyFilter(a.dataset.gotoFilter));
        });
    }

    /* ---------- Visionneuse d'images ---------- */
    function initLightbox() {
        const box = $('#lightbox');
        const img = $('#lightbox-img');
        const triggers = $$('[data-lightbox]');
        // une entrée par image (les cartes ont une vignette et un bouton « Agrandir »)
        const items = [];
        triggers.forEach(t => {
            if (!items.some(i => i.src === t.dataset.lightbox)) {
                const alt = $('img', t)?.alt || $('img', t.closest('.card') || document)?.alt || '';
                items.push({ src: t.dataset.lightbox, alt });
            }
        });
        let index = 0;
        let lastFocus = null;

        function show(i) {
            index = (i + items.length) % items.length;
            img.src = items[index].src;
            img.alt = items[index].alt;
        }
        function open(i) {
            lastFocus = document.activeElement;
            show(i);
            box.hidden = false;
            document.body.style.overflow = 'hidden';
            $('.lightbox__close', box).focus();
        }
        function close() {
            box.hidden = true;
            img.src = '';
            document.body.style.overflow = '';
            if (lastFocus) lastFocus.focus();
        }

        triggers.forEach(t => t.addEventListener('click', () => open(items.findIndex(i => i.src === t.dataset.lightbox))));
        $('.lightbox__close', box).addEventListener('click', close);
        $('.lightbox__prev', box).addEventListener('click', () => show(index - 1));
        $('.lightbox__next', box).addEventListener('click', () => show(index + 1));
        box.addEventListener('click', e => { if (e.target === box) close(); });

        document.addEventListener('keydown', e => {
            if (box.hidden) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') show(index - 1);
            if (e.key === 'ArrowRight') show(index + 1);
        });
    }

    /* ---------- Formulaire de contact ---------- */
    function initContactForm() {
        const form = $('#contactForm');
        if (!form) return;
        const status = $('#formStatus');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        function say(msg, type) {
            status.textContent = msg;
            status.className = 'form__status ' + (type || '');
        }

        form.addEventListener('submit', async e => {
            e.preventDefault();
            const data = new FormData(form);
            const name = (data.get('name') || '').trim();
            const email = (data.get('email') || '').trim();
            const subject = (data.get('subject') || '').trim();
            const message = (data.get('message') || '').trim();

            $$('input, textarea', form).forEach(f => f.classList.remove('invalid'));

            if (!name || !email || !message) {
                ['name', 'email', 'message'].forEach(id => { if (!$('#' + id).value.trim()) $('#' + id).classList.add('invalid'); });
                say('Veuillez remplir les champs marqués d\u2019un astérisque.', 'err');
                return;
            }
            if (!emailRegex.test(email)) {
                $('#email').classList.add('invalid');
                say('Veuillez entrer une adresse email valide.', 'err');
                return;
            }

            const submitBtn = $('button[type="submit"]', form);
            submitBtn.disabled = true;
            say('Envoi en cours…');

            try {
                const res = await fetch(form.action, { method: 'POST', body: data });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                say('Message envoyé. Je vous réponds dans les plus brefs délais.', 'ok');
                form.reset();
            } catch (err) {
                // send_mail.php indisponible : on ouvre le client mail avec le message prérempli
                const body = `${message}\n\n— ${name} (${email})`;
                window.location.href =
                    'mailto:thomasroland1233@gmail.com?subject=' + encodeURIComponent(subject || 'Contact depuis le portfolio') +
                    '&body=' + encodeURIComponent(body);
                say('L\u2019envoi direct a échoué : votre application mail s\u2019ouvre avec le message prérempli.', 'err');
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initScrollUI();
        initMenu();
        initActiveLink();
        initWordReveal();
        initFilters();
        initLightbox();
        initContactForm();
    });
})();