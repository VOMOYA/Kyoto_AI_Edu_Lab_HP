document.addEventListener('DOMContentLoaded', function () {
    // ---------- Mobile nav (hamburger) ----------
    const bar = document.querySelector('nav.bar');
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('nav-menu');
    if (bar && toggle && menu) {
        const setOpen = (open) => {
            bar.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        toggle.addEventListener('click', () => setOpen(!bar.classList.contains('open')));
        // タップで各リンクへ移動したらメニューを閉じる
        menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
        // Escで閉じる
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
        // デスクトップ幅に戻ったら状態リセット
        window.addEventListener('resize', () => { if (window.innerWidth > 760) setOpen(false); }, { passive: true });
    }

    // ---------- Smooth scrolling ----------
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#' || href.length < 2) return;
            const target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
        });
    });

    // ---------- Reveal on scroll ----------
    const revealTargets = document.querySelectorAll('.rv, .reveal, .reveal-stagger');
    if ('IntersectionObserver' in window && revealTargets.length) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    entry.target.classList.add('visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealTargets.forEach(el => io.observe(el));
    } else {
        revealTargets.forEach(el => { el.classList.add('in'); el.classList.add('visible'); });
    }

    // ---------- News（開催日を過ぎたカードは自動で隠す・カウントダウン・早割表示） ----------
    // 日付は日本時間で判定する（海外からの閲覧でもずれないように）
    const todayJST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
    const news = document.getElementById('news');
    if (news) {
        const today = todayJST();
        const cards = [...news.querySelectorAll('.ev[data-date]')];
        cards.forEach(card => {
            const left = dayDiff(card.dataset.date, today);
            if (left < 0) { card.hidden = true; return; }
            const cnt = card.querySelector('.ev-count');
            if (cnt) cnt.textContent = left === 0 ? '本日開催' : left === 1 ? '明日開催' : `あと${left}日`;
            card.querySelectorAll('[data-until]').forEach(el => { if (today > el.dataset.until) el.remove(); });
        });
        const live = cards.filter(c => !c.hidden);
        // 開催日の近い順に並べ替え
        live.sort((a, b) => a.dataset.date.localeCompare(b.dataset.date)).forEach(c => c.parentNode.appendChild(c));
        const grid = news.querySelector('.news-grid');
        if (grid) grid.classList.toggle('one', live.length === 1);
        if (!live.length) {
            news.hidden = true;
            document.querySelectorAll('a[href="#news"]').forEach(a => { const li = a.closest('li'); (li || a).remove(); });
        }
    }

    // ---------- Records（カテゴリ絞り込み） ----------
    const log = document.getElementById('act-log');
    if (log) {
        const rows = [...log.querySelectorAll('.act-row')];
        rows.forEach(row => row.classList.add('in'));

        const chips = [...document.querySelectorAll('.log-tools .chip')];
        const months = [...log.querySelectorAll('.log-month')];
        chips.forEach(chip => {
            const filter = chip.dataset.f;
            const count = filter === 'all' ? rows.length : rows.filter(row => row.dataset.cat === filter).length;
            const label = chip.querySelector('.n');
            if (label) label.textContent = count;
            chip.hidden = count === 0;

            chip.addEventListener('click', () => {
                chips.forEach(button => {
                    const selected = button === chip;
                    button.classList.toggle('is-on', selected);
                    button.setAttribute('aria-pressed', String(selected));
                });
                rows.forEach(row => {
                    row.hidden = filter !== 'all' && row.dataset.cat !== filter;
                });
                months.forEach(month => {
                    month.hidden = !month.querySelector('.act-row:not([hidden])');
                });
            });
        });
    }

    // ---------- Floating CTA visibility ----------
    const floating = document.querySelector('.floating-cta');
    if (floating) {
        const heroEl = document.querySelector('.hero-home, .hero');
        const heroHeight = (heroEl && heroEl.offsetHeight) || 600;
        const toggleFloating = () => {
            floating.style.opacity = (window.scrollY > heroHeight * 0.6) ? '1' : '0';
        };
        floating.style.transition = 'opacity 0.3s ease';
        floating.style.opacity = '0';
        toggleFloating();
        window.addEventListener('scroll', toggleFloating, { passive: true });
        const contactEl = document.querySelector('#contact, section.cta');
        if (contactEl && 'IntersectionObserver' in window) {
            new IntersectionObserver((es) => {
                floating.classList.toggle('off', es[0].isIntersecting);
            }, { rootMargin: '0px 0px -10% 0px' }).observe(contactEl);
        }
    }

    // ---------- Reel（画面内で自動再生・音声トグル） ----------
    const reelFrame = document.querySelector('.reel-frame');
    const reel = reelFrame && reelFrame.querySelector('.reel-video');
    if (reel) {
        const soundBtn = document.querySelector('.reel-sound');
        const playBtn = reelFrame.querySelector('.reel-play');
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let userPaused = reduce;
        const sync = () => reelFrame.classList.toggle('paused', reel.paused);
        const tryPlay = () => { const p = reel.play(); if (p && p.catch) p.catch(() => sync()); };
        reel.addEventListener('play', sync);
        reel.addEventListener('pause', sync);
        sync();
        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => {
                entries.forEach(e => {
                    if (e.isIntersecting && !userPaused) tryPlay();
                    else if (!e.isIntersecting) reel.pause();
                });
            }, { threshold: 0.45 }).observe(reelFrame);
        } else if (!reduce) { tryPlay(); }
        const toggle = () => { if (reel.paused) { userPaused = false; tryPlay(); } else { userPaused = true; reel.pause(); } };
        reel.addEventListener('click', toggle);
        playBtn.addEventListener('click', toggle);
        soundBtn.addEventListener('click', () => {
            const on = reel.muted;
            reel.muted = !on;
            if (on) { reel.currentTime = 0; userPaused = false; tryPlay(); }
            soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            soundBtn.querySelector('i').className = on ? 'mdi mdi-volume-high' : 'mdi mdi-volume-off';
            soundBtn.querySelector('span').textContent = on ? '音声をOFFにする' : '音声をONにする';
        });
    }
});
