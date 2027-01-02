
        // ================================================================
        // FIREBASE — نفس الإعدادات ومسار site_v28 (لم يتغير شيء)
        // ================================================================
        const firebaseConfig = {
            apiKey: "AIzaSyC0hGvWzpb0UxA_RrYn-0PQKyaATXavEGY",
            authDomain: "mydecor-b29bd.firebaseapp.com",
            databaseURL: "https://mydecor-b29bd-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "mydecor-b29bd",
            storageBucket: "mydecor-b29bd.firebasestorage.app",
            messagingSenderId: "302609299720",
            appId: "1:302609299720:web:e086b600c3ee824acd54bd"
        };
        firebase.initializeApp(firebaseConfig);
        const db = firebase.database();
        const DB_PATH = 'site_v28';

        let currentData = {};
        let currentPage = 'home';

        // ================================================================
        // تخصيص التصميم (CSS مخصص من لوحة التحكم) — يُطبّق فوق styles.css
        // ================================================================
        const CUSTOM_CSS_CACHE_KEY = 'bsm_custom_css_cache';
        const CUSTOM_CSS_PREVIEW_KEY = 'bsm_custom_css_preview';
        const IS_CSS_PREVIEW = /[?&]css_preview=1/.test(location.search);
        function setCustomCssText(css) {
            let el = document.getElementById('bsm-custom-css');
            if (!el) { el = document.createElement('style'); el.id = 'bsm-custom-css'; document.head.appendChild(el); }
            if (el.textContent !== css) el.textContent = css;
        }
        function applyCustomCss(data) {
            try {
                if (IS_CSS_PREVIEW) { setCustomCssText(localStorage.getItem(CUSTOM_CSS_PREVIEW_KEY) || ''); return; }
                const c = data && data.custom_css;
                const css = (c && c.enabled !== false && typeof c.css === 'string') ? c.css : '';
                setCustomCssText(css);
                try { localStorage.setItem(CUSTOM_CSS_CACHE_KEY, css); } catch (e) {}
            } catch (e) { console.warn('custom css', e); }
        }
        // تطبيق فوري من الذاكرة قبل وصول البيانات (يمنع ظهور الشكل القديم لحظة)
        try { setCustomCssText(IS_CSS_PREVIEW ? (localStorage.getItem(CUSTOM_CSS_PREVIEW_KEY) || '') : (localStorage.getItem(CUSTOM_CSS_CACHE_KEY) || '')); } catch (e) {}
        if (IS_CSS_PREVIEW) setTimeout(() => { try { const b = document.createElement('div'); b.textContent = '👁️ وضع المعاينة — هذا الشكل يظهر لك فقط ولم يُنشر للزوار'; b.style.cssText = 'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#111;color:#fff;padding:8px 16px;border-radius:999px;font:600 13px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);pointer-events:none'; document.body.appendChild(b); } catch (e) {} }, 1500);
        let currentImageList = [];
        let currentIndex = 0;
        let currentWhatsappNum = '966500000000';
        let currentAlbumId = null;
        let isBlocked = false;
        let blockReason = "";
        let heroImgs = [];
        let heroIdx = 0;
        let heroTimer = null;
        let heroPaused = false;

        const PLACEHOLDER_SVG =
            'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"%3E%3Crect width="400" height="400" fill="%23efe8da"/%3E%3Ctext x="50%25" y="50%25" font-size="20" font-family="Cairo" fill="%239a9080" text-anchor="middle" dy=".3em"%3Eصورة غير متوفرة%3C/text%3E%3C/svg%3E';

        function t(k, d) {
            const v = currentData ? currentData[k] : undefined;
            return (v === undefined || v === null || v === '') ? d : v;
        }
        function escapeHtml(text) { if (!text) return ''; const dv = document.createElement('div'); dv.textContent = text; return dv.innerHTML; }
        function waLink() { return 'https://wa.me/' + currentWhatsappNum; }

        if(typeof IntersectionObserver==='undefined'){window.IntersectionObserver=function(){this.observe=function(){};this.unobserve=function(){};this.disconnect=function(){}};}
        const revealObserver = new IntersectionObserver(es => {
            es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); } });
        }, { threshold: .06 });
        function observeReveal() { document.querySelectorAll('.rv:not(.in)').forEach(el => revealObserver.observe(el)); }

        // ================================================================
        // IMAGE LOADER — خفيف: بدون cache-buster (كاش المتصفح يعمل)،
        // إعادة محاولة عند الفشل + placeholder فقط عند اليأس
        // ================================================================
        function loadImageWithRetry(imgElement, src, maxAttempts = 2) {
            if (!imgElement) return;
            if (!src || src.trim() === '') { imgElement.src = PLACEHOLDER_SVG; return; }
            if (imgElement.dataset.loadedSrc === src) return;
            if (!imgElement.getAttribute('referrerpolicy')) imgElement.setAttribute('referrerpolicy', 'no-referrer');
            imgElement.decoding = 'async';
            imgElement.dataset.loadedSrc = src;
            imgElement.onerror = function () {
                const n = (parseInt(imgElement.dataset.tries || '0', 10)) + 1;
                if (n <= maxAttempts) {
                    imgElement.dataset.tries = n;
                    delete imgElement.dataset.loadedSrc;
                    setTimeout(function () { imgElement.src = src; }, 700 * n);
                } else {
                    imgElement.onerror = null;
                    imgElement.src = PLACEHOLDER_SVG;
                }
            };
            imgElement.src = src;
        }

        // ================================================================
        // SPLASH / STORIES — تحميل تدريجي (الحالي + التالي فقط)
        // ================================================================
        let currentStoryItems = [];
        let currentStoryIdx = 0;
        let storyTimer = null;
        let storyPlaying = true;
        let splashAutoCloseTimer = null;

        function isVideoUrl(url) { return /\.(mp4|webm|mov|ogg|mkv)$/i.test(url); }

        function showStorySplash(items, durationSec = 5) {
            const splashDiv = document.getElementById('splash');
            if (!splashDiv) return;
            if (!items || items.length === 0) { splashDiv.style.display = 'none'; return; }
            if (storyTimer) clearInterval(storyTimer);
            if (splashAutoCloseTimer) clearTimeout(splashAutoCloseTimer);
            currentStoryItems = items;
            currentStoryIdx = 0;
            storyPlaying = true;
            const showSkip = currentData.splash_show_skip !== false;
            splashDiv.innerHTML = `
                <div class="stories-container" id="storiesContainer">
                    <div class="story-progress-bar" id="storyProgressBar"></div>
                    <div class="story-counter" id="storyCounter">1 / ${items.length}</div>
                    <div class="story-nav prev" id="storyPrev"></div>
                    <div class="story-nav next" id="storyNext"></div>
                    <button class="splash-skip" id="splashSkipBtn" style="display:${showSkip ? 'inline-flex' : 'none'}">تخطي ←</button>
                    <div class="splash-brand"><i class="fas fa-crown"></i> ${escapeHtml(t('site_name', 'بصمه غير'))}</div>
                    <div id="storyMediaWrapper" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;"></div>
                </div>`;
            const wrapper = document.getElementById('storyMediaWrapper');
            items.forEach((item, idx) => {
                const mediaWrapper = document.createElement('div');
                mediaWrapper.className = 'story-media-wrapper';
                if (idx === 0) mediaWrapper.classList.add('active');
                let mediaElement;
                if (item.type === 'video' || isVideoUrl(item.url)) {
                    mediaElement = document.createElement('video');
                    mediaElement.dataset.src = item.url;
                    mediaElement.muted = true;
                    mediaElement.playsInline = true;
                    mediaElement.preload = 'none';
                    mediaElement.className = 'story-media';
                    mediaElement.onloadeddata = () => { mediaElement.play().catch(() => { }); };
                } else {
                    mediaElement = document.createElement('img');
                    mediaElement.className = 'story-media';
                    mediaElement.alt = 'صورة';
                    mediaElement.dataset.src = item.url;
                }
                mediaWrapper.appendChild(mediaElement);
                wrapper.appendChild(mediaWrapper);
            });
            preloadStory(currentStoryIdx);
            preloadStory(currentStoryIdx + 1);
            const progressBar = document.getElementById('storyProgressBar');
            for (let i = 0; i < items.length; i++) {
                const seg = document.createElement('div');
                seg.className = 'progress-segment';
                seg.innerHTML = `<div class="progress-fill" id="progressFill_${i}"></div>`;
                progressBar.appendChild(seg);
            }
            document.getElementById('storyPrev').addEventListener('click', () => navigateStory(-1));
            document.getElementById('storyNext').addEventListener('click', () => navigateStory(1));
            document.getElementById('splashSkipBtn').addEventListener('click', closeSplash);
            let touchStartX = 0;
            const container = document.getElementById('storiesContainer');
            container.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; });
            container.addEventListener('touchend', (e) => {
                const diff = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(diff) > 50) { if (diff > 0) navigateStory(-1); else navigateStory(1); }
            });
            splashDiv.style.display = 'flex';
            splashDiv.style.opacity = '1';
            startCurrentStoryItem(durationSec * 1000);
            splashAutoCloseTimer = setTimeout(() => { if (storyPlaying) closeSplash(); }, items.length * durationSec * 1000 + 2000);
        }

        function preloadStory(idx) {
            const wraps = document.querySelectorAll('.story-media-wrapper');
            const el = wraps[idx];
            if (!el) return;
            const img = el.querySelector('img[data-src]');
            if (img) { const s = img.dataset.src; img.removeAttribute('data-src'); loadImageWithRetry(img, s); }
            const vid = el.querySelector('video[data-src]');
            if (vid) { vid.src = vid.dataset.src; vid.removeAttribute('data-src'); vid.preload = 'auto'; try { vid.load(); } catch (e) { } }
        }

        function startCurrentStoryItem(durationMs) {
            if (storyTimer) clearInterval(storyTimer);
            const counterSpan = document.getElementById('storyCounter');
            if (counterSpan) counterSpan.innerText = `${currentStoryIdx + 1} / ${currentStoryItems.length}`;
            preloadStory(currentStoryIdx);
            preloadStory(currentStoryIdx + 1);
            document.querySelectorAll('.story-media-wrapper').forEach((el, idx) => {
                if (idx === currentStoryIdx) {
                    el.classList.add('active');
                    const video = el.querySelector('video');
                    if (video) { video.currentTime = 0; video.play().catch(() => { }); }
                } else {
                    el.classList.remove('active');
                    const video = el.querySelector('video');
                    if (video) video.pause();
                }
            });
            for (let i = 0; i < currentStoryItems.length; i++) {
                const fill = document.getElementById(`progressFill_${i}`);
                if (fill) fill.style.width = i < currentStoryIdx ? '100%' : '0%';
            }
            const currentFill = document.getElementById(`progressFill_${currentStoryIdx}`);
            const startTime = Date.now();
            storyTimer = setInterval(() => {
                if (!storyPlaying) { clearInterval(storyTimer); return; }
                const elapsed = Date.now() - startTime;
                if (currentFill) currentFill.style.width = Math.min(100, (elapsed / durationMs) * 100) + '%';
                if (elapsed >= durationMs) {
                    clearInterval(storyTimer);
                    if (currentStoryIdx + 1 < currentStoryItems.length) navigateStory(1);
                    else closeSplash();
                }
            }, 50);
        }
        function navigateStory(direction) {
            if (!storyPlaying) return;
            const newIdx = currentStoryIdx + direction;
            if (newIdx < 0 || newIdx >= currentStoryItems.length) { if (newIdx >= currentStoryItems.length) closeSplash(); return; }
            currentStoryIdx = newIdx;
            startCurrentStoryItem((currentData.splash_duration || 5) * 1000);
        }
        function closeSplash() {
            if (!storyPlaying) return;
            storyPlaying = false;
            if (storyTimer) clearInterval(storyTimer);
            if (splashAutoCloseTimer) clearTimeout(splashAutoCloseTimer);
            document.querySelectorAll('.story-media-wrapper video').forEach(v => v.pause());
            const splashDiv = document.getElementById('splash');
            splashDiv.style.opacity = '0';
            setTimeout(() => { splashDiv.style.display = 'none'; splashDiv.innerHTML = ''; }, 500);
        }

        // ================================================================
        // CHAT — نفس المسارات: chat_tickets / chat_messages /
        // chat_admin_status / blocked_list
        // ================================================================
        let currentTicketId = null, currentVisitorName = null, isAdminOnline = false, messageListener = null, isNameRequested = false;
        // [حماية] المحادثات في مسار خاص: كل زائر يقرأ محادثته فقط (هوية مجهولة من Firebase)
        const CHAT_ROOT = 'chat_v1';
        let chatAuthPromise = null;
        function ensureChatAuth() {
            if (!chatAuthPromise) {
                chatAuthPromise = new Promise((resolve, reject) => {
                    try {
                        const a = firebase.auth();
                        if (a.currentUser) return resolve(a.currentUser.uid);
                        const off = a.onAuthStateChanged(u => { if (u) { off(); resolve(u.uid); } });
                        a.signInAnonymously().catch(e => { off(); chatAuthPromise = null; reject(e); });
                    } catch (e) { chatAuthPromise = null; reject(e); }
                });
            }
            return chatAuthPromise;
        }

        function formatTime(ts) { if (!ts) return ''; const d = new Date(ts); return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`; }

        function showChatToast(message) {
            let el = document.getElementById('chatToast');
            if (!el) {
                el = document.createElement('div');
                el.id = 'chatToast';
                el.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#13100b;color:#fff;padding:8px 20px;border-radius:50px;font-size:0.75rem;z-index:10006;display:none;font-family:var(--font);';
                document.body.appendChild(el);
            }
            el.innerText = message;
            el.style.display = 'block';
            setTimeout(() => { el.style.display = 'none'; }, 3000);
        }
        function getOrCreateVisitorId() {
            let id = localStorage.getItem('chat_visitor_id');
            if (!id) { id = 'visitor_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8); localStorage.setItem('chat_visitor_id', id); }
            return id;
        }
        async function checkIfBlocked() {
            const visitorId = getOrCreateVisitorId();
            const visitorName = localStorage.getItem('chat_visitor_name') || '';
            try {
                const snap = await db.ref(`${DB_PATH}/blocked_list/list`).once('value');
                const list = snap.val() || [];
                const info = list.find(b => b.visitor_id === visitorId || b.name === visitorName);
                if (info) { isBlocked = true; blockReason = info.reason || "إزعاج"; return true; }
            } catch (e) { console.error('خطأ في التحقق من الحظر:', e); }
            return false;
        }
        function showBlockedScreen(reason) {
            const w = document.getElementById('chatWindow'), h = document.getElementById('chatHeader'),
                m = document.getElementById('chatMessages'), i = document.getElementById('chatInputArea'),
                b = document.getElementById('offlineBanner'), ty = document.getElementById('typingIndicator');
            if (h) h.classList.add('blocked');
            if (m) m.style.display = 'none';
            if (b) b.style.display = 'none';
            if (ty) ty.style.display = 'none';
            const inp = document.getElementById('chatInput'), s = document.getElementById('chatSendBtn');
            if (inp) { inp.disabled = true; inp.placeholder = "تم حظرك من الدردشة"; }
            if (s) s.disabled = true;
            if (i) { i.style.opacity = '0.5'; i.style.pointerEvents = 'none'; }
            const div = document.createElement('div');
            div.className = 'blocked-message';
            div.innerHTML = `<i class="fas fa-ban"></i><h3>🚫 تم حظرك من الدردشة</h3><p style="color:#777;font-size:.85rem">لا يمكنك إرسال رسائل.</p><div style="background:#fdecec;padding:10px;border-radius:12px;margin-top:12px;color:#7f1d1d;font-size:0.85rem;"><i class="fas fa-info-circle"></i> سبب الحظر: ${escapeHtml(reason)}</div><p style="margin-top:16px;font-size:.8rem">📞 للتواصل، يرجى الاتصال على: ${escapeHtml(t('phone_display', '0541780995'))}</p>`;
            if (!w.querySelector('.blocked-message')) w.appendChild(div);
            return true;
        }
        function requestUserName() {
            return new Promise((resolve) => {
                const w = document.getElementById('chatWindow');
                const ov = document.createElement('div');
                ov.className = 'name-request-overlay';
                ov.innerHTML = `<i class="fas fa-user-circle" style="font-size:48px;color:var(--brass);"></i><h3 style="margin-top:12px;">مرحباً بك!</h3><p style="text-align:center;margin:6px 16px 0;font-size:0.9rem;color:#7c7362;">الرجاء إدخال اسمك لبدء المحادثة</p><input type="text" id="nameInput" class="name-request-input" placeholder="اكتب اسمك هنا..."><button id="nameSubmitBtn" class="name-request-btn">بدء المحادثة</button>`;
                w.appendChild(ov);
                const inp = document.getElementById('nameInput'), btn = document.getElementById('nameSubmitBtn');
                const submit = () => {
                    const name = inp.value.trim();
                    if (name) { localStorage.setItem('chat_visitor_name', name); ov.remove(); resolve(name); }
                    else showChatToast('❌ الرجاء إدخال اسمك');
                };
                btn.onclick = submit;
                inp.onkeypress = (e) => { if (e.key === 'Enter') submit(); };
                inp.focus();
            });
        }
        async function getOrCreateTicket() {
            const visitorId = getOrCreateVisitorId();
            let visitorName = localStorage.getItem('chat_visitor_name');
            if (!visitorName && !isNameRequested) { isNameRequested = true; visitorName = await requestUserName(); }
            else if (!visitorName) visitorName = 'زائر';
            currentVisitorName = visitorName;
            const uid = await ensureChatAuth();
            const ref = db.ref(`${CHAT_ROOT}/tickets`);
            const snap = await ref.orderByChild('visitorUid').equalTo(uid).once('value');
            let existing = null;
            snap.forEach(child => { const tix = child.val(); if (tix && tix.status === 'open') existing = { id: child.key, ...tix }; });
            if (existing) { currentTicketId = existing.id; return currentTicketId; }
            const newTicket = { ticketId: null, visitorId, visitorUid: uid, visitorName, status: 'open', createdAt: Date.now(), lastMessageAt: Date.now() };
            const newRef = ref.push();
            newTicket.ticketId = newRef.key;
            await newRef.set(newTicket);
            currentTicketId = newRef.key;
            return currentTicketId;
        }
        async function sendChatMessage(message) {
            if (isBlocked) { showChatToast('🚫 تم حظرك من الدردشة'); return false; }
            if (!message.trim()) { showChatToast('❌ الرجاء كتابة رسالة'); return false; }
            if (!currentTicketId) await getOrCreateTicket();
            const data = { id: Date.now().toString(), sender: 'visitor', senderName: currentVisitorName, message: message.trim(), timestamp: Date.now(), read: false };
            try {
                await db.ref(`${CHAT_ROOT}/messages/${currentTicketId}`).push(data);
                await db.ref(`${CHAT_ROOT}/tickets/${currentTicketId}`).update({ lastMessageAt: Date.now(), status: 'open' });
                displayChatMessage(data, true);
                document.getElementById('chatInput').value = '';
                if (!isAdminOnline) showChatToast('📨 تم إرسال رسالتك. سيتم الرد عند عودة المشرف');
                return true;
            } catch (e) { console.error('Send error:', e); showChatToast('❌ فشل إرسال الرسالة'); return false; }
        }
        function displayChatMessage(data, isOwn, msgId = null) {
            const c = document.getElementById('chatMessages');
            if (!c) return;
            const oldWelcome = c.querySelector('.welcome-bubble');
            if (oldWelcome) oldWelcome.remove();
            const div = document.createElement('div');
            div.className = `chat-message ${isOwn ? 'user' : 'admin'}`;
            const name = isOwn ? 'أنت' : (data.senderName || 'الدعم');
            const time = formatTime(data.timestamp);
            const status = isOwn ? (data.read ? '✓✓' : '✓') : '';
            div.innerHTML = `<div class="message-bubble"><div style="font-size:0.65rem;margin-bottom:3px;opacity:0.6;">${escapeHtml(name)}</div><div>${escapeHtml(data.message)}</div></div><div class="message-time">${time}${status ? `<span style="margin-right:4px;">${status}</span>` : ''}</div>`;
            c.appendChild(div);
            c.scrollTop = c.scrollHeight;
            if (!isOwn && msgId && currentTicketId) db.ref(`${CHAT_ROOT}/messages/${currentTicketId}/${msgId}`).update({ read: true });
        }
        async function loadPreviousMessages() {
            if (!currentTicketId) return;
            const c = document.getElementById('chatMessages');
            if (c) c.innerHTML = '';
            const snap = await db.ref(`${CHAT_ROOT}/messages/${currentTicketId}`).orderByChild('timestamp').limitToLast(50).once('value');
            const msgs = [];
            snap.forEach(child => { if (child.val()) msgs.push({ key: child.key, ...child.val() }); });
            msgs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
            msgs.forEach(msg => {
                const own = (msg.sender === 'visitor');
                displayChatMessage(msg, own, msg.key);
                if (!own && !msg.read && currentTicketId) db.ref(`${CHAT_ROOT}/messages/${currentTicketId}/${msg.key}`).update({ read: true });
            });
            if (msgs.length === 0) showWelcomeBubble();
        }
        function showWelcomeBubble() {
            const welcome = t('chat_welcome_msg', 'مرحباً! كيف يمكنني مساعدتك؟');
            if (!welcome) return;
            const c = document.getElementById('chatMessages');
            if (!c || c.querySelector('.chat-message')) return;
            const div = document.createElement('div');
            div.className = 'chat-message admin welcome-bubble';
            div.innerHTML = `<div class="message-bubble"><div style="font-size:0.65rem;margin-bottom:3px;opacity:0.6;">${escapeHtml(t('chat_widget_title', 'خدمة العملاء'))}</div><div>${escapeHtml(welcome)}</div></div>`;
            c.appendChild(div);
        }
        function startListeningToMessages() {
            if (messageListener) messageListener.off();
            if (!currentTicketId) return;
            const ref = db.ref(`${CHAT_ROOT}/messages/${currentTicketId}`).orderByChild('timestamp').limitToLast(1);
            messageListener = ref.on('child_added', (snap) => {
                const msg = snap.val();
                if (msg && msg.sender === 'admin') {
                    displayChatMessage(msg, false, snap.key);
                    try { new Audio('https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3').play().catch(() => { }); } catch (e) { }
                }
            });
        }
        function startListeningToAdminStatus() {
            db.ref(`${DB_PATH}/chat_admin_status`).on('value', (snap) => {
                const s = snap.val();
                isAdminOnline = s ? s.isOnline : false;
                const badge = document.getElementById('adminStatusBadge');
                const banner = document.getElementById('offlineBanner');
                if (badge) { badge.className = `admin-status-badge ${isAdminOnline ? 'online' : 'offline'}`; badge.innerText = isAdminOnline ? '🟢 متصل' : '⚪ غير متصل'; }
                if (banner) banner.style.display = isAdminOnline ? 'none' : 'block';
            });
        }
        function applyChatSettings() {
            const tog = document.getElementById('chatToggleBtn');
            const enabled = !currentData || currentData.chat_enabled !== false;
            if (tog) tog.style.display = enabled ? 'flex' : 'none';
            const title = document.getElementById('chatHeaderTitle');
            if (title) title.innerText = '🎧 ' + t('chat_widget_title', 'خدمة العملاء');
            const banner = document.getElementById('offlineBanner');
            if (banner) banner.innerText = '⚠️ ' + t('chat_offline_msg', 'المشرف غير متصل حالياً. سيتم الرد عند العودة.');
            const cin = document.getElementById('chatInput');
            if (cin) cin.placeholder = t('chat_input_ph', 'اكتب رسالتك...');
        }
        async function initChatSystem() {
            applyChatSettings();
            const w = document.getElementById('chatWindow'), tog = document.getElementById('chatToggleBtn'),
                close = document.getElementById('chatCloseBtn'), send = document.getElementById('chatSendBtn'),
                inp = document.getElementById('chatInput');
            const handleSend = () => {
                const msg = inp.value.trim();
                if (msg && !isBlocked) sendChatMessage(msg);
                else if (isBlocked) showChatToast('🚫 تم حظرك من الدردشة');
            };
            if (send) send.onclick = handleSend;
            if (inp) inp.onkeypress = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };
            if (tog) tog.onclick = async () => {
                if (await checkIfBlocked()) { w.style.display = 'flex'; showBlockedScreen(blockReason); return; }
                if (w.style.display === 'none' || w.style.display === '') {
                    w.style.display = 'flex';
                    try {
                        await getOrCreateTicket();
                        await loadPreviousMessages();
                        startListeningToMessages();
                    } catch (e) { console.error('Chat init error:', e); showChatToast('❌ تعذّر فتح الدردشة، حاول مرة أخرى'); }
                    startListeningToAdminStatus();
                } else { w.style.display = 'none'; if (messageListener) messageListener.off(); }
            };
            if (close) close.onclick = () => { w.style.display = 'none'; if (messageListener) messageListener.off(); };
            startListeningToAdminStatus();
        }
        // ================================================================
        // LIGHTBOX — تكبير بإصبعين/عجلة، سحب، أسهم، swipe
        // ================================================================
        const imgElement = document.getElementById('lightboxImg');
        const lightbox = document.getElementById('lightbox');
        const counterSpan = document.getElementById('lightboxCounter');
        const waBtn = document.getElementById('lightboxWhatsappBtn');
        const ratingContainer = document.getElementById('ratingContainer');
        const ratingStars = document.getElementById('ratingStars');
        const ratingStarsSummary = document.getElementById('ratingStarsSummary');
        const ratingCountText = document.getElementById('ratingCountText');
        const ratingViewsText = document.getElementById('ratingViewsText');
        const ratingToast = document.getElementById('ratingToast');

        let scale = 1, translateX = 0, translateY = 0, startX = 0, startY = 0, isPanning = false;
        let initialPinchDist = 0, startScale = 1, pinchCenterX = 0, pinchCenterY = 0, touchStartXPan = 0;
        let ratingToastTimeout = null;

        function setTransform() { imgElement.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`; }
        function resetTransform() { scale = 1; translateX = 0; translateY = 0; setTransform(); }
        function clampMovement() {
            const containerRect = imgElement.parentElement.getBoundingClientRect();
            const imgRect = imgElement.getBoundingClientRect();
            const maxX = Math.max(0, (imgRect.width * scale - containerRect.width) / 2);
            const maxY = Math.max(0, (imgRect.height * scale - containerRect.height) / 2);
            translateX = Math.min(Math.max(translateX, -maxX), maxX);
            translateY = Math.min(Math.max(translateY, -maxY), maxY);
            setTransform();
        }
        function onMouseDown(e) { if (scale <= 1) return; e.preventDefault(); isPanning = true; startX = e.clientX - translateX; startY = e.clientY - translateY; imgElement.style.cursor = 'grabbing'; }
        function onMouseMove(e) { if (!isPanning) return; translateX = e.clientX - startX; translateY = e.clientY - startY; clampMovement(); }
        function onMouseUp() { isPanning = false; imgElement.style.cursor = 'grab'; }
        function getDistance(touches) { return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY); }
        function onTouchStart(e) {
            if (e.touches.length === 2) {
                e.preventDefault();
                initialPinchDist = getDistance(e.touches);
                startScale = scale;
                pinchCenterX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                pinchCenterY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                document.getElementById('zoomHint').style.opacity = '1';
                setTimeout(() => document.getElementById('zoomHint').style.opacity = '0', 2000);
            } else if (e.touches.length === 1) {
                touchStartXPan = e.touches[0].clientX;
                if (scale > 1) { isPanning = true; startX = e.touches[0].clientX - translateX; startY = e.touches[0].clientY - translateY; }
            }
        }
        function onTouchMove(e) {
            if (e.touches.length === 2 && initialPinchDist > 0) {
                e.preventDefault();
                const newDist = getDistance(e.touches);
                let newScale = Math.min(4, Math.max(1, startScale * (newDist / initialPinchDist)));
                if (newScale !== scale) {
                    const rect = imgElement.getBoundingClientRect();
                    const offsetX = pinchCenterX - rect.left;
                    const offsetY = pinchCenterY - rect.top;
                    const ratio = newScale / scale;
                    translateX = pinchCenterX - rect.left - (offsetX - translateX) * ratio;
                    translateY = pinchCenterY - rect.top - (offsetY - translateY) * ratio;
                    scale = newScale;
                    clampMovement();
                }
            } else if (e.touches.length === 1 && isPanning && scale > 1) {
                e.preventDefault();
                translateX = e.touches[0].clientX - startX;
                translateY = e.touches[0].clientY - startY;
                clampMovement();
            }
        }
        function onTouchEnd(e) {
            if (e.touches.length < 2) initialPinchDist = 0;
            if (e.touches.length === 0) {
                if (touchStartXPan && e.changedTouches[0] && scale <= 1) {
                    const diff = e.changedTouches[0].clientX - touchStartXPan;
                    if (Math.abs(diff) > 50) { if (diff > 0) prevImage(); else nextImage(); }
                }
                touchStartXPan = 0;
                isPanning = false;
            }
        }
        function onWheel(e) {
            e.preventDefault();
            let delta = e.deltaY > 0 ? -0.1 : 0.1;
            let newScale = Math.min(4, Math.max(1, scale + delta));
            if (newScale === scale) return;
            const rect = imgElement.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            const ratio = newScale / scale;
            translateX = e.clientX - rect.left - (mouseX - translateX) * ratio;
            translateY = e.clientY - rect.top - (mouseY - translateY) * ratio;
            scale = newScale;
            clampMovement();
            document.getElementById('zoomHint').style.opacity = '1';
            setTimeout(() => document.getElementById('zoomHint').style.opacity = '0', 2000);
        }
        function bindLightboxEvents() {
            imgElement.addEventListener('mousedown', onMouseDown);
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
            imgElement.addEventListener('touchstart', onTouchStart, { passive: false });
            imgElement.addEventListener('touchmove', onTouchMove, { passive: false });
            imgElement.addEventListener('touchend', onTouchEnd);
            imgElement.addEventListener('wheel', onWheel, { passive: false });
        }
        function unbindLightboxEvents() {
            imgElement.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            imgElement.removeEventListener('touchstart', onTouchStart);
            imgElement.removeEventListener('touchmove', onTouchMove);
            imgElement.removeEventListener('touchend', onTouchEnd);
            imgElement.removeEventListener('wheel', onWheel);
        }
        function updateCounter() { counterSpan.innerText = `${currentIndex + 1} / ${currentImageList.length}`; }
        async function incrementAlbumViews(albumId) {
            if (!albumId) return;
            const key = `viewed_${albumId}`;
            if (sessionStorage.getItem(key)) return;
            // [حماية] الزائر يزيد رقم المشاهدات فقط (بدل إعادة كتابة الألبوم كامل)
            await db.ref(`${DB_PATH}/albums/${albumId}/views`).transaction(v => (v || 0) + 1);
            sessionStorage.setItem(key, '1');
            if (currentData.albums && currentData.albums[albumId]) currentData.albums[albumId].views = (currentData.albums[albumId].views || 0) + 1;
        }

        // ================================================================
        // RATING — نفس المسارات rating_sum / rating_count
        // ================================================================
        function showRatingToast(message, type = 'success') {
            if (ratingToastTimeout) clearTimeout(ratingToastTimeout);
            ratingToast.textContent = message;
            ratingToast.style.display = 'block';
            ratingToastTimeout = setTimeout(() => { ratingToast.style.display = 'none'; }, 3000);
        }
        async function updateRatingUI(albumId) {
            if (!albumId || !ratingContainer) { if (ratingContainer) ratingContainer.classList.remove('visible'); return; }
            const album = currentData.albums && currentData.albums[albumId];
            if (!album) { ratingContainer.classList.remove('visible'); return; }
            ratingContainer.classList.add('visible');
            const avg = (album.rating_sum && album.rating_count) ? (album.rating_sum / album.rating_count) : 0;
            ratingStarsSummary.textContent = `⭐ ${avg.toFixed(1)}`;
            ratingCountText.textContent = `(${album.rating_count || 0})`;
            ratingViewsText.textContent = `👁️ ${album.views || 0}`;
            const stars = ratingStars.querySelectorAll('i');
            const roundedAvg = Math.round(avg);
            stars.forEach((star, idx) => {
                if ((idx + 1) <= roundedAvg) star.classList.add('active'); else star.classList.remove('active');
                star.classList.remove('hover');
                star.removeEventListener('click', handleStarClickNew);
                star.removeEventListener('mouseenter', handleStarHoverNew);
                star.removeEventListener('mouseleave', handleStarLeaveNew);
                star.addEventListener('click', handleStarClickNew);
                star.addEventListener('mouseenter', handleStarHoverNew);
                star.addEventListener('mouseleave', handleStarLeaveNew);
            });
        }
        function handleStarHoverNew(e) {
            const val = parseInt(e.currentTarget.getAttribute('data-value'));
            ratingStars.querySelectorAll('i').forEach((star, idx) => { if (idx < val) star.classList.add('hover'); else star.classList.remove('hover'); });
        }
        function handleStarLeaveNew() { ratingStars.querySelectorAll('i').forEach(star => star.classList.remove('hover')); }
        async function handleStarClickNew(e) { e.stopPropagation(); const val = parseInt(e.currentTarget.getAttribute('data-value')); await submitRatingNew(currentAlbumId, val); }
        async function submitRatingNew(albumId, rating) {
            if (!albumId) return;
            const key = `rated_${albumId}`;
            if (localStorage.getItem(key)) { showRatingToast('لقد قمت بتقييم هذا الألبوم مسبقاً', 'info'); return; }
            const ref = db.ref(`${DB_PATH}/albums/${albumId}`);
            // [حماية] الزائر يحدّث رقمي التقييم فقط (بدل إعادة كتابة الألبوم كامل)
            await ref.child('rating_sum').transaction(v => (v || 0) + rating);
            await ref.child('rating_count').transaction(v => (v || 0) + 1);
            localStorage.setItem(key, '1');
            const snap = await ref.once('value');
            const updated = snap.val();
            if (updated && currentData.albums) {
                currentData.albums[albumId] = updated;
                await updateRatingUI(albumId);
                showRatingToast(`شكراً لتقييمك (${rating} نجوم) 🌟`, 'success');
            }
        }
        async function openLightbox(images, index, albumId = null) {
            if (!images || !images.length) return;
            currentImageList = images;
            currentIndex = index;
            loadImageWithRetry(imgElement, images[index]);
            resetTransform();
            updateCounter();
            lightbox.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            bindLightboxEvents();
            heroPaused = true;
            currentAlbumId = albumId;
            if (albumId) { await incrementAlbumViews(albumId); await updateRatingUI(albumId); }
            else ratingContainer.classList.remove('visible');
        }
        function closeLightbox() {
            lightbox.style.display = 'none';
            document.body.style.overflow = '';
            unbindLightboxEvents();
            resetTransform();
            currentAlbumId = null;
            ratingContainer.classList.remove('visible');
            heroPaused = false;
        }
        function nextImage() { if (!currentImageList.length) return; currentIndex = (currentIndex + 1) % currentImageList.length; loadImageWithRetry(imgElement, currentImageList[currentIndex]); resetTransform(); updateCounter(); }
        function prevImage() { if (!currentImageList.length) return; currentIndex = (currentIndex - 1 + currentImageList.length) % currentImageList.length; loadImageWithRetry(imgElement, currentImageList[currentIndex]); resetTransform(); updateCounter(); }
        function sendWhatsapp() {
            if (!currentImageList.length) return;
            const url = currentImageList[currentIndex];
            window.open(`https://wa.me/${currentWhatsappNum}?text=${encodeURIComponent('السلام عليكم، أود الاستفسار عن هذا المنتج/التصميم:\n' + url)}`, '_blank');
        }
        document.getElementById('lightboxPrev').onclick = prevImage;
        document.getElementById('lightboxNext').onclick = nextImage;
        document.getElementById('lightboxClose').onclick = closeLightbox;
        waBtn.onclick = sendWhatsapp;
        lightbox.addEventListener('click', (e) => { if (e.target === lightbox || e.target.classList.contains('lightbox-container')) closeLightbox(); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const m = document.getElementById('storeModal');
                const cm = document.getElementById('catalogModal');
                if (m && m.classList.contains('open')) closeStoreModal();
                else if (cm && cm.style.display === 'flex') closeCatalogModal();
                else if (lightbox.style.display === 'flex') closeLightbox();
                else if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
            }
        });

        // ================================================================
        // ALBUMS HELPERS
        // ================================================================
        function getAlbumsList() {
            if (!currentData.albums) return [];
            return Object.keys(currentData.albums).map(id => ({ id, ...currentData.albums[id] }));
        }
        function albumCover(alb) { return (alb.imgs && Object.keys(alb.imgs).length) ? Object.values(alb.imgs)[0].url : ''; }
        function openAlbum(id) {
            const alb = currentData.albums && currentData.albums[id];
            if (!alb || !alb.imgs) { showToast('لا توجد صور'); return; }
            const urls = Object.values(alb.imgs).map(i => i.url).filter(u => u);
            if (urls.length) openLightbox(urls, 0, id);
            else showToast('لا توجد صور صالحة');
        }

        // ================================================================
        // HERO ROTATOR — خلفية سينمائية، تحميل تدريجي
        // ================================================================
        function collectHeroImgs() {
            const sd = currentData.home_slider;
            if (sd && sd.enabled && sd.images && sd.images.length) {
                return sd.images.map(x => x.url).filter(u => u);
            }
            return getAlbumsList().map(albumCover).filter(u => u);
        }
        function initHeroRotator() {
            heroImgs = collectHeroImgs();
            heroIdx = 0;
            const bg = document.getElementById('heroBg');
            const dots = document.getElementById('heroDots');
            if (!bg) return;
            if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
            if (!heroImgs.length) { bg.innerHTML = ''; if (dots) dots.innerHTML = ''; startAboutCycle(); return; }
            bg.innerHTML = heroImgs.map((u, i) => `<div class="vh-slide${i === 0 ? ' on' : ''}"><img ${i === 0 ? `src="${u}"` : `data-src="${u}"`} alt=""></div>`).join('');
            loadImageWithRetry(bg.querySelector('img'), heroImgs[0]);
            if (dots) dots.innerHTML = heroImgs.map((u, i) => `<button class="${i === 0 ? 'on' : ''}" onclick="setHero(${i})" aria-label="صورة ${i + 1}"></button>`).join('');
            ensureHeroLoaded(1);
            startAboutCycle();
            heroTimer = setInterval(() => { if (!heroPaused) window.setHero((heroIdx + 1) % heroImgs.length); }, 6000);
        }
        function ensureHeroLoaded(i) {
            const imgs = document.querySelectorAll('#heroBg .vh-slide img');
            if (!imgs.length) return;
            const el = imgs[i % imgs.length];
            if (el && el.dataset.src) { const s = el.dataset.src; el.removeAttribute('data-src'); loadImageWithRetry(el, s); }
        }
        window.setHero = function (i) {
            if (!heroImgs.length) return;
            heroIdx = i;
            ensureHeroLoaded(i);
            ensureHeroLoaded(i + 1);
            document.querySelectorAll('.vh-slide').forEach((el, idx) => el.classList.toggle('on', idx === i));
            document.querySelectorAll('#heroDots button').forEach((el, idx) => el.classList.toggle('on', idx === i));
        };
        window.heroOpenCurrent = function () { if (heroImgs.length) openLightbox(heroImgs, heroIdx); };

        // ================================================================
        // صورة كرت "من نحن" المتنقلة — عشوائية بتلاشٍ
        // ================================================================
        function setAboutCover(url) {
            const box = document.getElementById('aboutMedia');
            if (!box) return;
            let img = box.querySelector('img');
            if (!url) { box.querySelectorAll('img').forEach(i => i.remove()); return; }
            if (!img) { img = document.createElement('img'); img.alt = ''; img.style.transition = 'opacity 1s ease'; box.insertBefore(img, box.firstChild); }
            img.style.opacity = '1';
            loadImageWithRetry(img, url);
        }
        let aboutPool = [], aboutBag = [], aboutTimer = null, aboutLast = null;
        function stopAboutCycle() { if (aboutTimer) { clearInterval(aboutTimer); aboutTimer = null; } }
        function buildAboutPool() {
            const pool = [];
            const add = u => { if (u && pool.indexOf(u) === -1) pool.push(u); };
            collectHeroImgs().forEach(add);
            getAlbumsList().forEach(a => { Object.values(a.imgs || {}).slice(0, 2).forEach(im => add(im && im.url)); });
            if (pool.length < 14) getAllStoreProductsRich().slice(0, 14).forEach(p => add(p.url));
            aboutPool = pool;
        }
        function aboutShuffle() { aboutBag = [...aboutPool].sort(() => Math.random() - .5); }
        function aboutNext() {
            const box = document.getElementById('aboutMedia');
            if (!box) { stopAboutCycle(); return; }
            if (!aboutBag.length) aboutShuffle();
            let url = aboutBag.pop();
            if (url === aboutLast && aboutPool.length > 1) {
                const alt = aboutBag.pop();
                if (alt) { aboutBag.push(url); url = alt; }
            }
            aboutLast = url;
            const oldImg = box.querySelector('img');
            const img = document.createElement('img');
            img.alt = '';
            img.style.transition = 'opacity 1s ease';
            img.style.opacity = '0';
            box.insertBefore(img, box.firstChild);
            loadImageWithRetry(img, url);
            setTimeout(() => { img.style.opacity = '1'; }, 80);
            if (oldImg) setTimeout(() => { try { oldImg.remove(); } catch (e) { } }, 1150);
            if (aboutTimer) clearInterval(aboutTimer);
            aboutTimer = setInterval(aboutNext, 3500 + Math.random() * 2500);
        }
        function startAboutCycle() {
            stopAboutCycle();
            buildAboutPool();
            if (aboutPool.length > 1) { aboutShuffle(); aboutNext(); }
            else if (aboutPool.length === 1) setAboutCover(aboutPool[0]);
            else setAboutCover('');
        }
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopAboutCycle();
            else if (aboutPool.length > 1 && document.getElementById('aboutMedia')) aboutNext();
        });
        // ================================================================
        // STORE — نفس مسارات store_categories / store_products
        // ================================================================
        let storeFilterState = { cat: 'all', q: '', sort: 'new' };
        let storeProductsCache = [];
        const ASP = ['1/1', '4/5', '3/4', '1/1', '5/6', '4/5'];

        function pickVal(obj, keys, fallback = '') {
            if (!obj) return fallback;
            for (const k of keys) {
                if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k];
            }
            return fallback;
        }
        function parseStorePrice(v) {
            if (v === undefined || v === null || v === '') return null;
            if (typeof v === 'number') return v > 0 ? v : null;
            const s = String(v).trim();
            if (!s) return null;
            const num = parseFloat(s.replace(/[^0-9.]/g, ''));
            return (!isNaN(num) && num > 0) ? num : null;
        }
        function formatStorePrice(v) {
            const n = parseStorePrice(v);
            if (n === null) return null;
            if (typeof v === 'string' && /ر\.س|ريال|SAR/i.test(v)) return v;
            return n.toLocaleString('en-US') + ' ر.س';
        }
        function getStoreCategoriesList() {
            const out = [];
            if (currentData.store_categories) {
                Object.keys(currentData.store_categories).forEach(cid => {
                    const c = currentData.store_categories[cid] || {};
                    const count = c.imgs ? Object.keys(c.imgs).length : (c.products ? Object.keys(c.products).length : 0);
                    const cover = (c.imgs && Object.keys(c.imgs).length) ? (Object.values(c.imgs)[0].url || '') : '';
                    out.push({ id: cid, name: c.name || 'قسم', count, cover });
                });
            }
            return out;
        }
        function normalizeStoreImg(img, cid, catName, idx) {
            const url = typeof img === 'string' ? img : (img.url || img.src || img.image || '');
            if (!url) return null;
            const name = typeof img === 'string' ? '' : pickVal(img, ['name', 'title', 'label'], '');
            const desc = typeof img === 'string' ? '' : pickVal(img, ['desc', 'description', 'details', 'caption'], '');
            const priceRaw = typeof img === 'string' ? null : pickVal(img, ['price', 'cost', 'amount'], null);
            const oldRaw = typeof img === 'string' ? null : pickVal(img, ['oldPrice', 'old_price', 'beforePrice', 'was'], null);
            const badge = typeof img === 'string' ? '' : pickVal(img, ['badge', 'tag'], '');
            const id = (typeof img === 'object' && img.id) ? img.id : (cid + '_' + idx);
            return {
                id, catId: cid, catName: catName || 'عام', url,
                name: name || ('تصميم رقم ' + (idx + 1)),
                desc: desc || '',
                price: parseStorePrice(priceRaw),
                priceText: (typeof priceRaw === 'string' && /ر\.س|ريال|SAR|تواصل|اتصل|مجان/i.test(priceRaw)) ? priceRaw : null,
                oldPrice: parseStorePrice(oldRaw),
                badge: badge || '',
                order: (img && img.order !== undefined) ? img.order : idx
            };
        }
        function getAllStoreProductsRich() {
            const list = [];
            if (currentData.store_categories) {
                Object.keys(currentData.store_categories).forEach(cid => {
                    const cat = currentData.store_categories[cid] || {};
                    const catName = cat.name || 'قسم';
                    let i = 0;
                    if (cat.imgs) Object.values(cat.imgs).forEach(img => {
                        const p = normalizeStoreImg(img, cid, catName, i++);
                        if (p) list.push(p);
                    });
                    if (cat.products) Object.values(cat.products).forEach(img => {
                        const p = normalizeStoreImg(img, cid, catName, i++);
                        if (p) list.push(p);
                    });
                });
            }
            if (currentData.store_products) {
                Object.keys(currentData.store_products).forEach(pid => {
                    const it = currentData.store_products[pid] || {};
                    const cid = it.catId || it.category || it.cat || 'general';
                    let catName = 'عام';
                    if (currentData.store_categories && currentData.store_categories[cid]) {
                        catName = currentData.store_categories[cid].name || catName;
                    } else if (it.catName || it.categoryName) {
                        catName = it.catName || it.categoryName;
                    }
                    const url = it.url || it.img || it.image || it.src || '';
                    if (!url) return;
                    if (list.some(p => p.url === url && p.catId === cid)) return;
                    const p = normalizeStoreImg({ ...it, url, id: pid }, cid, catName, list.length);
                    if (p) list.push(p);
                });
            }
            return list;
        }
        function getAllStoreProducts() { return getAllStoreProductsRich().map(p => p.url); }

        function buildStoreWhatsappLink(p) {
            const brand = t('site_name', 'بصمه غير');
            const priceTxt = p.priceText || formatStorePrice(p.price) || 'السعر عند الطلب (تواصل واتساب)';
            const lines = [
                'السلام عليكم، أود طلب هذا المنتج من ' + brand + ':',
                '',
                '📌 المنتج: ' + (p.name || 'منتج'),
                '📂 القسم: ' + (p.catName || 'عام'),
                '💰 السعر: ' + priceTxt,
            ];
            if (p.desc) lines.push('📝 الوصف: ' + p.desc);
            lines.push('');
            lines.push('🖼️ رابط الصورة:');
            lines.push(p.url);
            return 'https://wa.me/' + currentWhatsappNum + '?text=' + encodeURIComponent(lines.join('\n'));
        }
        function orderStoreProductById(pid) {
            const p = storeProductsCache.find(x => String(x.id) === String(pid));
            if (!p) { showToast('المنتج غير متاح'); return; }
            window.open(buildStoreWhatsappLink(p), '_blank');
        }
        function openStoreQuickView(pid) {
            const p = storeProductsCache.find(x => String(x.id) === String(pid)) || getAllStoreProductsRich().find(x => String(x.id) === String(pid));
            if (!p) return;
            document.getElementById('storeModalCat').innerHTML = '<i class="fas fa-tag"></i> ' + escapeHtml(p.catName || 'عام');
            document.getElementById('storeModalName').innerText = p.name || 'منتج';
            const img = document.getElementById('storeModalImg');
            loadImageWithRetry(img, p.url);
            const priceBox = document.getElementById('storeModalPrice');
            const fp = p.priceText || formatStorePrice(p.price);
            if (fp) {
                let h = '<b>' + escapeHtml(fp) + '</b>';
                if (p.oldPrice && p.price && p.oldPrice > p.price) {
                    const off = Math.round((1 - p.price / p.oldPrice) * 100);
                    h += '<s>' + p.oldPrice.toLocaleString('en-US') + ' ر.س</s>';
                    h += '<span class="store-off">خصم ' + off + '%</span>';
                }
                priceBox.innerHTML = h;
            } else {
                priceBox.innerHTML = '<span class="store-price-ask">💬 السعر عند الطلب — تواصل واتساب</span>';
            }
            const descBox = document.getElementById('storeModalDesc');
            descBox.innerText = p.desc || 'تصميم خشبي فاخر بتشطيب راقٍ — تواصل معنا واتساب للمقاسات والتفاصيل والتنفيذ حسب الطلب.';
            document.getElementById('storeModalWa').onclick = (e) => { e.stopPropagation(); orderStoreProductById(p.id); };
            document.getElementById('storeModal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }
        function closeStoreModal() {
            document.getElementById('storeModal').classList.remove('open');
            document.body.style.overflow = '';
        }
        function zoomStoreModalImage() {
            const img = document.getElementById('storeModalImg');
            if (img && img.src) openLightbox([img.src], 0);
        }
        function setStoreCat(cid) {
            storeFilterState.cat = cid;
            renderStoreProducts();
            document.querySelectorAll('[data-cat]').forEach(el => {
                el.classList.toggle('active', el.getAttribute('data-cat') === String(cid));
            });
        }
        function onStoreSearch(v) { storeFilterState.q = (v || '').trim(); renderStoreProducts(); }
        function onStoreSort(v) { storeFilterState.sort = v || 'new'; renderStoreProducts(); }
        function getFilteredStoreProducts() {
            let arr = [...storeProductsCache];
            if (storeFilterState.cat && storeFilterState.cat !== 'all') {
                arr = arr.filter(p => String(p.catId) === String(storeFilterState.cat));
            }
            if (storeFilterState.q) {
                const q = storeFilterState.q;
                arr = arr.filter(p => ((p.name || '') + ' ' + (p.desc || '') + ' ' + (p.catName || '')).includes(q));
            }
            if (storeFilterState.sort === 'price_asc') {
                arr.sort((a, b) => (a.price ?? 999999999) - (b.price ?? 999999999));
            } else if (storeFilterState.sort === 'price_desc') {
                arr.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
            } else if (storeFilterState.sort === 'name') {
                arr.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
            }
            return arr;
        }
        function goStoreSearch(q) { storeFilterState.q = (q || '').trim(); changePage('store'); }
        function resetStoreFilters() { storeFilterState.q = ''; storeFilterState.cat = 'all'; buildAllProductsGrid(); }
        function homeOpenCat(cid) { storeFilterState.cat = String(cid); changePage('store'); }

        function isStoreClosed() {
            if (!currentData) return false;
            const v = currentData.store_closed;
            return v === true || v === 'true' || v === 1 || v === '1';
        }

        function buildAllProductsGrid() {
            const cont = document.getElementById('allProductsGrid');
            if (!cont) return;
            if (isStoreClosed()) {
                const closedMsg = currentData.store_closed_message || '🛍️ قريباً — نجهز لكم تشكيلة جديدة';
                cont.innerHTML = `<div class="empty-state" style="padding:70px 20px">
                    <div class="big">🛍️</div>
                    <div style="font-family:var(--display);font-size:1.2rem;font-weight:900;margin-bottom:8px">${escapeHtml(t('store_closed_title', 'المتجر مغلق حالياً'))}</div>
                    <div style="max-width:480px;margin:0 auto;white-space:pre-line">${escapeHtml(closedMsg)}</div>
                    <br><a class="btn btn-wa" href="${waLink()}" target="_blank" style="display:inline-flex"><i class="fab fa-whatsapp"></i> ${escapeHtml(t('store_closed_wa_btn', 'تواصل واتساب'))}</a>
                </div>`;
                storeProductsCache = [];
                const rail = document.getElementById('storeRail');
                if (rail) rail.innerHTML = '';
                return;
            }
            storeProductsCache = getAllStoreProductsRich();
            const cats = getStoreCategoriesList();
            if (!cats.some(c => String(c.id) === String(storeFilterState.cat)) && storeFilterState.cat !== 'all') {
                storeFilterState.cat = 'all';
            }
            const rail = document.getElementById('storeRail');
            if (rail) {
                let rh = `<div class="rail-title">الأقسام</div>
                    <div class="rail-item ${storeFilterState.cat === 'all' ? 'active' : ''}" data-cat="all" onclick="setStoreCat('all')">
                        <span class="ri-all"><i class="fas fa-border-all"></i></span><span class="rail-name">كل المنتجات</span><span class="rail-count">${storeProductsCache.length}</span></div>`;
                cats.forEach(c => {
                    rh += `<div class="rail-item ${String(storeFilterState.cat) === String(c.id) ? 'active' : ''}" data-cat="${c.id}" onclick="setStoreCat('${c.id}')">
                        ${c.cover ? `<img src="${c.cover}" alt="">` : `<span class="ri-all"><i class="fas fa-tag"></i></span>`}
                        <span class="rail-name">${escapeHtml(c.name)}</span><span class="rail-count">${c.count}</span></div>`;
                });
                rail.innerHTML = rh;
                rail.querySelectorAll('.rail-item img').forEach(img => {
                    const src = img.getAttribute('src');
                    if (src) loadImageWithRetry(img, src);
                });
            }
            let chips = `<button class="store-chip ${storeFilterState.cat === 'all' ? 'active' : ''}" data-cat="all" onclick="setStoreCat('all')"><i class="fas fa-border-all"></i> الكل <small>${storeProductsCache.length}</small></button>`;
            cats.forEach(c => {
                chips += `<button class="store-chip ${String(storeFilterState.cat) === String(c.id) ? 'active' : ''}" data-cat="${c.id}" onclick="setStoreCat('${c.id}')">${escapeHtml(c.name)} <small>${c.count}</small></button>`;
            });
            cont.innerHTML =
                `<div class="store-toolbar">
                    <div class="store-search-row">
                        <div class="store-search"><i class="fas fa-search"></i><input id="storeSearchInput" placeholder="${escapeHtml(t('search_store_ph', 'ابحث عن منتج... (مثال: رف، كاونتر، مكتبة)'))}" oninput="onStoreSearch(this.value)"></div>
                        <select class="store-sort" onchange="onStoreSort(this.value)">
                            <option value="new" ${storeFilterState.sort === 'new' ? 'selected' : ''}>الأحدث</option>
                            <option value="price_asc" ${storeFilterState.sort === 'price_asc' ? 'selected' : ''}>السعر: من الأقل</option>
                            <option value="price_desc" ${storeFilterState.sort === 'price_desc' ? 'selected' : ''}>السعر: من الأعلى</option>
                            <option value="name" ${storeFilterState.sort === 'name' ? 'selected' : ''}>الاسم أبجدي</option>
                        </select>
                        <span class="store-count" id="storeCount"></span>
                    </div>
                    <div class="store-cats">${chips}</div>
                </div>
                <div id="storeGridInner"><div class="masonry">` + storeProductsCache.slice(0, 9).map(() =>
                    `<div class="store-skel"><div class="sk-img"></div><div class="sk-line"></div><div class="sk-line" style="width:55%"></div></div>`
                ).join('') + `</div></div>`;
            const prevQ = storeFilterState.q;
            const si = document.getElementById('storeSearchInput');
            if (si && prevQ) si.value = prevQ;
            setTimeout(renderStoreProducts, 60);
        }

        function renderStoreProducts() {
            if (isStoreClosed()) { buildAllProductsGrid(); return; }
            const wrap = document.getElementById('storeGridInner');
            if (!wrap) return;
            const arr = getFilteredStoreProducts();
            const countEl = document.getElementById('storeCount');
            if (countEl) countEl.innerText = '📦 ' + arr.length + ' منتج';
            if (arr.length === 0) {
                wrap.innerHTML = '<div class="empty-state"><div class="big">🔍</div>لا توجد منتجات مطابقة<br><small>جرّب كلمة بحث مختلفة أو اختر قسماً آخر</small><br><br><button class="btn btn-outline" onclick="resetStoreFilters()">عرض كل المنتجات</button></div>';
                return;
            }
            let html = '<div class="masonry">';
            arr.forEach((p, idx) => {
                const fp = p.priceText || formatStorePrice(p.price);
                let priceHtml = '';
                if (fp) {
                    priceHtml = `<b class="store-price">${escapeHtml(fp)}</b>`;
                    if (p.oldPrice && p.price && p.oldPrice > p.price) {
                        const off = Math.round((1 - p.price / p.oldPrice) * 100);
                        priceHtml += `<s class="store-old">${p.oldPrice.toLocaleString('en-US')} ر.س</s><span class="store-off">-${off}%</span>`;
                    }
                } else {
                    priceHtml = `<span class="store-price-ask">💬 السعر عند الطلب</span>`;
                }
                let badgeHtml = '';
                if (p.oldPrice && p.price && p.oldPrice > p.price) {
                    const off = Math.round((1 - p.price / p.oldPrice) * 100);
                    badgeHtml = `<span class="store-badge">خصم ${off}%</span>`;
                } else if (p.badge) {
                    const isNew = /جديد|حصري|مميز/i.test(p.badge);
                    badgeHtml = `<span class="store-badge ${isNew ? 'new' : ''}">${escapeHtml(p.badge)}</span>`;
                } else if (!fp) {
                    badgeHtml = `<span class="store-badge ask">تواصل للسعر</span>`;
                }
                const descTxt = p.desc || 'تصميم خشبي فاخر بتشطيب راقٍ — تواصل واتساب للتفاصيل والمقاسات.';
                const safeId = String(p.id).replace(/"/g, '&quot;');
                html +=
                    `<div class="pc">
                        <div class="store-img-wrap" style="aspect-ratio:${ASP[idx % ASP.length]}" onclick="openStoreQuickView('${safeId}')">
                            <img src="${p.url}" alt="${escapeHtml(p.name || 'منتج بصمه غير')}" loading="lazy">
                            ${badgeHtml}
                            <span class="store-cat-tag">${escapeHtml(p.catName || 'عام')}</span>
                            <span class="store-zoom-hint"><i class="fas fa-expand"></i> عرض سريع</span>
                        </div>
                        <div class="store-body">
                            <div class="store-name">${escapeHtml(p.name || 'منتج')}</div>
                            <div class="store-desc">${escapeHtml(descTxt)}</div>
                            <div class="store-price-row">${priceHtml}</div>
                            <div class="store-actions">
                                <button class="store-wa" onclick="event.stopPropagation();orderStoreProductById('${safeId}')"><i class="fab fa-whatsapp"></i> طلب واتساب</button>
                                <button class="store-view" onclick="event.stopPropagation();openStoreQuickView('${safeId}')"><i class="fas fa-eye"></i> <span>عرض</span></button>
                            </div>
                        </div>
                    </div>`;
            });
            html += '</div>';
            wrap.innerHTML = html;
            wrap.querySelectorAll('.store-img-wrap img').forEach(img => {
                const src = img.getAttribute('src');
                if (src) loadImageWithRetry(img, src);
            });
        }
        // ================================================================
        // CATALOGS — قائمة مكدسة + نافذة عرض
        // ================================================================
        function buildCatalogsPageGrid() {
            const cont = document.getElementById('catalogsPageGrid');
            if (!cont) return;
            const ids = currentData.catalogs ? Object.keys(currentData.catalogs) : [];
            if (!ids.length) { cont.innerHTML = '<div class="empty-state"><div class="big">📚</div>لا توجد كتالوجات</div>'; return; }
            cont.innerHTML = '<div class="stack">' + ids.map((id, i) => {
                const cat = currentData.catalogs[id];
                return `<div class="stack-card rv" onclick="openCatalog('${id}')">
                    <span class="stack-ix">${String(i + 1).padStart(2, '0')}</span>
                    <div style="flex:1"><div class="stack-name">${escapeHtml(cat.name || 'كتالوج')}</div><div class="stack-sub">كتالوج تفاعلي — اضغط للعرض في نافذة كاملة</div></div>
                    <span class="stack-go"><i class="fas fa-arrow-left"></i></span>
                </div>`;
            }).join('') + '</div>';
            observeReveal();
        }
        function openCatalogModal(code) {
            const modal = document.getElementById('catalogModal'), iframe = document.getElementById('catalogIframe');
            iframe.srcdoc = code;
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
        function closeCatalogModal() {
            document.getElementById('catalogModal').style.display = 'none';
            document.getElementById('catalogIframe').srcdoc = '';
            document.body.style.overflow = '';
        }
        document.getElementById('catalogModalClose').onclick = closeCatalogModal;
        function openCatalog(id) {
            const cat = currentData.catalogs && currentData.catalogs[id];
            if (cat && cat.code) openCatalogModal(cat.code);
            else showToast('الكتالوج غير متاح');
        }

        // ================================================================
        // HOME BUILDERS — الفصول + رف الأقسام + وصل حديثاً + بولارويد
        // ================================================================
        function chapterHead(num, title, sub, moreHtml) {
            return `<header class="ch-head rv"><div class="ch-num">${num}</div>
                <div><h2 class="ch-title">${escapeHtml(title)}</h2>${sub ? `<p class="ch-sub">${escapeHtml(sub)}</p>` : ''}</div>
                ${moreHtml || '<span></span>'}</header>`;
        }
        function renderHomeShelf() {
            const el = document.getElementById('homeShelf');
            if (!el) return;
            if (isStoreClosed()) {
                const closedMsg = currentData.store_closed_message || 'قريباً — نجهز لكم تشكيلة جديدة';
                el.innerHTML = `<div class="shelf-empty" style="flex:1;text-align:center;padding:30px">
                    <div><div style="font-size:2.4rem;margin-bottom:8px">🛍️</div>
                    <b style="font-family:var(--display);font-size:1.1rem">${escapeHtml(t('store_closed_title', 'المتجر مغلق حالياً'))}</b>
                    <p style="max-width:420px;margin:8px auto 16px;font-size:.82rem;white-space:pre-line">${escapeHtml(closedMsg)}</p>
                    <a class="btn btn-wa" href="${waLink()}" target="_blank"><i class="fab fa-whatsapp"></i> ${escapeHtml(t('store_closed_wa_btn', 'استفسر واتساب'))}</a></div></div>`;
                return;
            }
            const cats = getStoreCategoriesList().filter(c => c.count > 0);
            if (!cats.length) { el.innerHTML = '<div class="shelf-empty" style="flex:1">لا توجد أقسام بعد — أضفها من لوحة التحكم</div>'; return; }
            el.innerHTML = cats.map((c, i) => `
                <div class="shelf-panel" onclick="homeOpenCat('${c.id}')">
                    ${c.cover ? `<img src="${c.cover}" alt="${escapeHtml(c.name)}">` : ''}
                    <div class="shelf-veil"></div>
                    <div class="shelf-body">
                        <div class="shelf-idx">${String(i + 1).padStart(2, '0')}</div>
                        <div class="shelf-name">${escapeHtml(c.name)}</div>
                        <div class="shelf-meta">
                            <span class="shelf-count">${c.count} منتج</span>
                            <span class="shelf-go">تصفح القسم <i class="fas fa-arrow-left"></i></span>
                        </div>
                    </div>
                </div>`).join('');
            el.querySelectorAll('img').forEach(img => {
                const src = img.getAttribute('src');
                if (src) loadImageWithRetry(img, src);
            });
        }
        function renderHomeArrivals() {
            const el = document.getElementById('homeArrivals');
            if (!el) return;
            if (isStoreClosed()) { el.innerHTML = '<div class="shelf-empty" style="min-height:180px">المتجر مغلق حالياً</div>'; return; }
            storeProductsCache = getAllStoreProductsRich();
            const latest = [...storeProductsCache].reverse().slice(0, 12);
            if (!latest.length) { el.innerHTML = '<div class="shelf-empty" style="min-height:180px">لا توجد منتجات بعد</div>'; return; }
            el.innerHTML = '<div class="rail-x">' + latest.map((p) => {
                const fp = p.priceText || formatStorePrice(p.price);
                let badge = '';
                if (p.oldPrice && p.price && p.oldPrice > p.price) badge = '<span class="ar-badge off">خصم</span>';
                else if (p.badge) badge = `<span class="ar-badge">${escapeHtml(p.badge)}</span>`;
                const safeId = String(p.id).replace(/"/g, '&quot;');
                return `<div class="ar-card" onclick="openStoreQuickView('${safeId}')">
                    <div class="ar-img"><img src="${p.url}" alt="${escapeHtml(p.name)}" loading="lazy">${badge}</div>
                    <div class="ar-body">
                        <div class="ar-name">${escapeHtml(p.name || 'منتج')}</div>
                        <div class="ar-price">${fp ? escapeHtml(fp) : '💬 عند الطلب'}${(p.oldPrice && p.price && p.oldPrice > p.price) ? `<s>${p.oldPrice.toLocaleString('en-US')}</s>` : ''}</div>
                        <span class="ar-wa" onclick="event.stopPropagation();orderStoreProductById('${safeId}')"><i class="fab fa-whatsapp"></i> اطلب الآن</span>
                    </div>
                </div>`;
            }).join('') + '</div>';
            el.querySelectorAll('img').forEach(img => {
                const src = img.getAttribute('src');
                if (src) loadImageWithRetry(img, src);
            });
        }
        function polaHtml(alb, i) {
            const cover = albumCover(alb);
            const avg = (alb.rating_sum && alb.rating_count) ? (alb.rating_sum / alb.rating_count).toFixed(1) : '—';
            const rots = [-2.2, 1.6, -1.1, 2.4, -1.7, 1.2];
            return `<figure class="pola rv" style="--rot:${rots[i % rots.length]}deg;--i:${i}" onclick="openAlbum('${alb.id}')">
                <span class="pola-tape"></span>
                ${cover ? `<img src="${cover}" alt="${escapeHtml(alb.name || 'ألبوم')}" loading="lazy">` : '<div style="aspect-ratio:1/1;background:var(--paper2)"></div>'}
                <figcaption><div class="pola-name">${escapeHtml(alb.name || 'ألبوم')}</div>
                <div class="pola-meta">⭐ ${avg} • 👁 ${alb.views || 0} • 🖼 ${alb.imgs ? Object.keys(alb.imgs).length : 0}</div></figcaption>
            </figure>`;
        }
        function bindLazyImgs(root) {
            (root || document).querySelectorAll('img[loading="lazy"]').forEach(img => {
                const src = img.getAttribute('src');
                if (src && !img.dataset.done) { img.dataset.done = '1'; loadImageWithRetry(img, src); }
            });
        }
        function renderHomeCollage() {
            const el = document.getElementById('homeCollage');
            if (!el) return;
            const albums = getAlbumsList().slice(0, 8);
            if (!albums.length) { el.innerHTML = '<div class="shelf-empty" style="width:100%;min-height:220px">لا توجد ألبومات بعد — أضفها من لوحة التحكم</div>'; return; }
            el.innerHTML = albums.map((alb, i) => polaHtml(alb, i)).join('');
            bindLazyImgs(el);
            observeReveal();
        }
        function secHead(eyebrow, title, sub) {
            return `<div class="rv in" style="text-align:center;max-width:680px;margin:0 auto 40px"><span class="eyebrow" style="display:inline-flex;align-items:center;gap:8px;background:var(--brass-soft);border:1px solid var(--line2);color:var(--brass-ink);padding:6px 15px;border-radius:var(--r-pill);font-size:.7rem;font-weight:800;margin-bottom:14px"><i class="fas fa-crown"></i> ${escapeHtml(eyebrow)}</span><h2 class="ch-title" style="font-size:clamp(1.5rem,3.6vw,2.3rem)">${escapeHtml(title)}</h2><p class="ch-sub" style="margin:8px auto 0">${escapeHtml(sub)}</p></div>`;
        }
        function buildWorksGrid() {
            const cont = document.getElementById('worksGrid');
            if (!cont) return;
            const albums = getAlbumsList();
            if (!albums.length) { cont.innerHTML = '<div class="empty-state"><div class="big">🎨</div>لا توجد أعمال بعد</div>'; return; }
            cont.innerHTML = '<div class="wall">' + albums.map((alb, i) => polaHtml(alb, i)).join('') + '</div>';
            bindLazyImgs(cont);
            observeReveal();
        }
        function buildContactPage() {
            const cont = document.getElementById('contactInner');
            if (!cont) return;
            const d = currentData;
            const phone = t('phone_display', '0541780995');
            let socials = '';
            if (d.insta_url) socials += `<a href="${d.insta_url}" target="_blank" class="contact-card rv"><i class="fab fa-instagram fa-2x" style="color:#E1306C"></i><b>انستقرام</b><small>تابع أعمالنا</small></a>`;
            if (d.tiktok_url) socials += `<a href="${d.tiktok_url}" target="_blank" class="contact-card rv"><i class="fab fa-tiktok fa-2x" style="color:#111"></i><b>تيك توك</b><small>فيديوهات قصيرة</small></a>`;
            if (d.snap_url) socials += `<a href="${d.snap_url}" target="_blank" class="contact-card rv"><i class="fab fa-snapchat fa-2x" style="color:#F7C948"></i><b>سناب شات</b><small>يوميات التنفيذ</small></a>`;
            (d.social_links || []).forEach(l => {
                if (l && l.url) socials += `<a href="${l.url}" target="_blank" class="contact-card rv"><i class="fas fa-link fa-2x" style="color:var(--brass-ink)"></i><b>${escapeHtml(l.platform || 'رابط')}</b><small>فتح الرابط</small></a>`;
            });
            cont.innerHTML = `
                <div class="split">
                    <a class="big-card wa rv" href="${waLink()}" target="_blank">
                        <span class="bc-ico"><i class="fab fa-whatsapp"></i></span>
                        <h3>واتساب فوري</h3>
                        <p>أرسل لنا تفاصيل مشروعك ومقاساتك — نرد عليك خلال دقائق بعرض سعر مبدئي.</p>
                        <span class="btn"><i class="fab fa-whatsapp"></i> ${currentWhatsappNum}</span>
                    </a>
                    <div class="stack-cards">
                        <a href="tel:${escapeHtml(phone)}" class="tile-card rv"><i class="ti fas fa-phone-alt"></i><div><b>اتصل بنا</b><small>${escapeHtml(phone)}</small></div><i class="fas fa-chevron-left go"></i></a>
                        ${d.location_url ? `<a href="${d.location_url}" target="_blank" class="tile-card rv"><i class="ti fas fa-map-location-dot" style="color:var(--red)"></i><div><b>زرنا في جدة</b><small>${escapeHtml(t('topbar_location_text', 'المملكة العربية السعودية'))} — افتح في الخرائط</small></div><i class="fas fa-chevron-left go"></i></a>` : ''}
                        <div class="tile-card rv" style="cursor:default"><i class="ti fas fa-clock" style="color:var(--brass)"></i><div><b>أوقات العمل</b><small>حسب الجدول المعتمد في لوحة التحكم</small></div></div>
                        <div class="contact-grid">${socials}</div>
                    </div>
                </div>
                <div class="contact-hours" style="margin-top:22px;max-width:760px">${getGroupedScheduleHtml(d)}</div>`;
            observeReveal();
        }

        // ================================================================
        // LOAD PAGE
        // ================================================================
        function loadPage() {
            const main = document.getElementById('mainContent');
            if (!main) return;
            if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
            if (currentPage === 'home') {
                const badge = t('hero_badge', 'متاحون الآن • رد فوري على واتساب');
                const hTitle1 = t('hero_title1', 'نصنع'), hHighlight = t('hero_title_highlight', 'بصمة'), hTitle2 = t('hero_title2', 'لا تُنسى'), hSuffix = t('hero_title_suffix', 'لمساحتك التجارية');
                const hDesc = t('hero_desc', 'ديكورات خشب فاخرة، دواليب عرض، أرفف، كاونترات استقبال ومكتبات تلفزيون — تصميم وتنفيذ بإتقان يليق بعلامتك.');
                const btn1T = t('hero_btn1_text', 'تسوق الآن'), btn1P = t('hero_btn1_page', 'store');
                const btn2T = t('hero_btn2_text', 'شاهد أعمالنا'), btn2P = t('hero_btn2_page', 'works');
                const btn3T = t('hero_btn3_text', 'الكتالوجات'), btn3P = t('hero_btn3_page', 'catalogs');
                const s1V = t('hero_stat1_value', '+500'), s1L = t('hero_stat1_label', 'مشروع منجز'), s1I = t('hero_stat1_icon', 'fas fa-award');
                const s2V = (currentData.google_rating ? parseFloat(currentData.google_rating).toFixed(1) : t('hero_stat2_value', '4.9')) + (currentData.google_rating ? '' : '/5');
                const s2L = currentData.google_rating ? ('تقييم قوقل (' + t('google_count', '--') + ')') : t('hero_stat2_label', 'رضا العملاء');
                const s2I = t('hero_stat2_icon', 'fas fa-star');
                const s2Link = currentData.google_url || '';
                const s3V = t('hero_stat3_value', '24h'), s3L = t('hero_stat3_label', 'رد سريع'), s3I = t('hero_stat3_icon', 'fas fa-clock');
                const marquee = t('marquee_text', 'بصمة غير ✦ ديكور معارض ✦ محلات تجارية ✦ خشب فاخر ✦ تنفيذ احترافي ✦ جدة');
                const mqUnit = `<span class="band-item">${marquee.split(/✦\s*/).filter(x => x.trim()).map(x => escapeHtml(x.trim())).join('<i>✦</i>')}</span>`;
                const quote = t('quote_text') || t('about_text', 'نؤمن أن المساحة التجارية هوية — نصنعها بالخشب والإتقان.');
                const f1T = t('feature1_title', 'تصميم 3D مجاني'), f1D = t('feature1_desc', 'معاينة واقعية قبل التنفيذ'), f1I = t('feature1_icon', 'fas fa-pencil-ruler');
                const f2T = t('feature2_title', 'تنفيذ متقن'), f2D = t('feature2_desc', 'نجارون محترفون بدقة مليمترية'), f2I = t('feature2_icon', 'fas fa-hammer');
                const f3T = t('feature3_title', 'نخدمكم في جميع مناطق المملكة'), f3D = t('feature3_desc', 'توصيل وتركيب احترافي'), f3I = t('feature3_icon', 'fas fa-truck');
                const f4T = t('feature4_title', 'ضمان سنة'), f4D = t('feature4_desc', 'صيانة ومتابعة ما بعد التسليم'), f4I = t('feature4_icon', 'fas fa-shield-alt');
                main.innerHTML = `
                    <section class="vh intro">
                        <picture>
                            <source media="(max-width:768px)" srcset="images/hero-mobile.webp" width="1080" height="900">
                            <img class="intro-img" src="images/hero-wide.webp" width="1920" height="1152" fetchpriority="high" alt="محل من تنفيذ بصمه غير: خشب وأرفف وإضاءة وكاونتر زجاجي">
                        </picture>
                        <div class="vh-in"><div class="container">
                            <h1>ديكور المعارض والمحلات التجارية</h1>
                            <p class="vh-p">تصميم وتنفيذ وإشراف: كاونترات، ودواليب عرض، وأرفف، ومكتبات تلفزيون. من جدة، والتوصيل لكل مناطق المملكة.</p>
                            <a class="btn btn-brass" href="#works" data-page="works">شاهد أعمالنا <i class="fas fa-arrow-left"></i></a>
                        </div></div>
                    </section>
                    <section class="vh" id="heroSection" style="min-height:560px;background:radial-gradient(1100px 620px at 50% 28%, #1e1508 0%, #0a0602 38%, #000 74%);display:grid;place-items:center;padding:14px 12px;position:relative;overflow:hidden;border-bottom:1px solid #2a1e0f"><div class="hero-map-wrap" id="heroMapWrap" style="position:relative;width:100%;max-width:920px;margin:0 auto;display:grid;place-items:center;background:transparent;padding:0;border:none;box-shadow:none"><div id="heroMapCanvas" style="width:100%;max-width:820px;display:grid;place-items:center"><svg viewBox="0 0 1000 800" class="map-svg-real zoomed-out" id="mapSvgReal"><path d="M 764.2 375.3 L 767.6 380.8 L 769.8 383.2 L 772.1 384.2 L 774.9 384.5 L 777.5 384.5 L 780.0 383.7 L 783.1 381.3 L 783.2 381.7 L 785.6 381.4 L 786.0 381.6 L 786.4 382.2 L 786.8 382.4 L 787.3 382.0 L 787.4 382.4 L 787.3 382.9 L 787.1 383.2 L 786.8 383.4 L 786.6 383.6 L 786.7 384.2 L 786.9 384.6 L 787.0 384.7 L 786.9 386.4 L 787.1 386.6 L 788.0 386.4 L 788.6 385.9 L 789.9 383.7 L 790.5 383.1 L 791.1 382.7 L 791.5 382.2 L 791.4 381.0 L 792.1 381.4 L 793.0 381.4 L 793.7 381.6 L 794.0 382.2 L 794.2 382.9 L 794.8 382.9 L 795.5 383.0 L 796.2 383.4 L 796.2 383.7 L 795.5 384.1 L 794.5 384.4 L 793.7 384.8 L 793.3 385.6 L 793.2 385.6 L 792.1 386.7 L 791.9 387.1 L 791.6 387.8 L 791.4 388.1 L 788.7 390.1 L 788.3 390.6 L 788.1 390.9 L 787.6 391.7 L 787.3 392.1 L 787.2 392.6 L 787.1 393.7 L 787.0 394.2 L 787.0 394.5 L 787.0 394.8 L 787.0 395.1 L 786.8 395.2 L 786.3 395.2 L 786.1 395.2 L 786.0 395.4 L 786.0 396.4 L 786.0 397.0 L 786.2 397.2 L 789.1 397.5 L 790.2 397.2 L 790.7 396.9 L 791.1 396.5 L 791.6 396.3 L 792.3 396.2 L 795.3 396.8 L 796.2 397.4 L 797.5 398.9 L 799.5 399.5 L 799.8 401.4 L 799.8 402.7 L 799.7 405.8 L 799.9 407.1 L 800.6 408.3 L 803.3 411.6 L 805.7 414.7 L 808.1 417.7 L 810.5 420.8 L 812.9 423.8 L 815.3 426.9 L 817.8 429.9 L 820.2 433.0 L 822.6 436.0 L 825.0 439.1 L 827.4 442.2 L 829.8 445.2 L 832.3 448.3 L 834.7 451.3 L 837.1 454.4 L 839.5 457.4 L 841.9 460.5 L 844.4 463.6 L 845.3 464.4 L 846.5 464.8 L 853.9 465.8 L 860.4 466.6 L 866.8 467.4 L 873.2 468.3 L 879.7 469.1 L 886.1 470.0 L 892.6 470.8 L 899.0 471.7 L 905.5 472.5 L 911.9 473.3 L 918.3 474.2 L 924.8 475.0 L 931.2 475.9 L 937.7 476.7 L 944.1 477.6 L 950.6 478.4 L 957.0 479.2 L 963.3 480.1 L 964.0 479.9 L 967.1 476.0 L 970.1 480.8 L 973.8 487.0 L 977.6 493.1 L 981.3 499.3 L 985.0 505.4 L 987.5 509.5 L 988.0 510.6 L 988.0 511.7 L 986.3 517.3 L 986.0 518.0 L 985.7 519.0 L 984.9 521.7 L 983.5 526.0 L 981.8 531.5 L 979.8 538.1 L 977.5 545.4 L 975.0 553.3 L 974.4 555.2 L 972.5 561.3 L 970.0 569.4 L 967.5 577.2 L 965.2 584.6 L 963.2 591.1 L 961.4 596.7 L 960.1 600.9 L 959.3 603.7 L 958.9 604.7 L 957.5 609.4 L 950.5 611.9 L 942.6 614.7 L 934.6 617.5 L 926.7 620.3 L 918.8 623.1 L 910.8 625.9 L 902.9 628.8 L 895.0 631.6 L 887.1 634.4 L 879.1 637.2 L 871.2 640.0 L 863.3 642.8 L 855.3 645.6 L 847.4 648.4 L 839.5 651.2 L 831.6 654.1 L 823.6 656.9 L 818.5 658.7 L 811.2 659.7 L 803.7 660.8 L 796.3 661.9 L 788.9 662.9 L 781.5 664.0 L 774.0 665.0 L 766.6 666.1 L 759.2 667.2 L 751.8 668.2 L 744.4 669.3 L 736.9 670.4 L 729.5 671.4 L 722.1 672.5 L 714.7 673.5 L 707.3 674.6 L 699.8 675.7 L 692.4 676.7 L 686.4 677.6 L 682.1 679.2 L 680.1 680.3 L 673.4 683.7 L 665.4 687.8 L 656.6 692.4 L 648.6 696.6 L 642.7 699.7 L 641.6 700.4 L 638.0 705.0 L 633.8 710.3 L 626.5 719.7 L 619.6 728.4 L 615.1 734.2 L 614.3 735.7 L 612.1 741.9 L 609.0 750.6 L 607.7 752.4 L 607.6 752.5 L 602.3 755.6 L 596.6 759.0 L 595.3 759.6 L 593.8 759.8 L 587.7 759.5 L 587.0 759.5 L 586.4 759.1 L 582.5 753.6 L 579.1 748.7 L 576.1 744.5 L 574.4 743.4 L 564.1 744.9 L 556.4 746.0 L 545.2 744.8 L 536.4 743.9 L 524.9 742.7 L 515.1 741.6 L 513.0 740.9 L 505.4 736.4 L 502.8 735.9 L 495.0 735.8 L 493.9 735.8 L 488.1 735.8 L 478.7 735.7 L 477.7 736.0 L 474.8 737.1 L 473.5 737.2 L 470.3 736.5 L 467.5 736.4 L 463.0 736.9 L 459.5 737.7 L 458.6 737.8 L 456.6 737.2 L 455.7 737.1 L 455.0 737.6 L 454.3 738.8 L 453.6 739.7 L 452.7 740.1 L 451.5 739.9 L 449.8 739.0 L 449.0 738.9 L 448.0 739.4 L 447.3 740.3 L 446.7 741.2 L 446.0 742.0 L 444.9 742.1 L 444.3 742.0 L 444.0 741.9 L 443.9 741.6 L 443.7 741.2 L 443.8 740.3 L 443.8 739.7 L 443.5 739.6 L 442.5 739.9 L 441.6 740.0 L 439.8 739.8 L 438.1 740.0 L 437.2 740.0 L 436.3 739.6 L 434.4 738.1 L 431.2 734.4 L 429.2 733.2 L 425.8 731.7 L 425.0 731.5 L 423.5 731.4 L 422.6 731.2 L 421.6 731.4 L 420.6 731.8 L 416.5 734.4 L 412.5 737.9 L 410.2 740.7 L 410.1 741.0 L 412.8 741.8 L 413.7 742.6 L 414.1 743.6 L 414.0 744.6 L 412.9 745.1 L 411.9 745.4 L 410.7 745.9 L 409.7 746.7 L 409.4 747.6 L 409.5 748.8 L 409.2 749.8 L 408.2 751.7 L 407.9 752.8 L 408.1 753.6 L 408.5 754.4 L 408.8 755.5 L 408.8 756.5 L 408.6 757.5 L 407.8 759.4 L 407.5 760.6 L 407.7 761.4 L 408.7 763.4 L 409.2 765.2 L 409.8 765.6 L 411.5 766.1 L 411.9 766.5 L 412.3 767.0 L 412.3 767.7 L 412.1 768.2 L 411.8 768.4 L 411.4 768.6 L 410.9 768.9 L 410.3 770.0 L 410.4 770.6 L 410.8 771.4 L 411.1 772.5 L 411.1 772.6 L 410.8 773.5 L 410.0 773.7 L 408.1 773.1 L 407.0 772.9 L 406.4 773.1 L 406.2 773.8 L 406.1 774.9 L 405.9 775.8 L 404.7 779.0 L 404.1 779.9 L 403.1 780.6 L 401.1 781.8 L 400.4 782.1 L 398.6 782.4 L 398.1 782.7 L 398.0 783.3 L 398.1 784.1 L 398.1 784.8 L 397.7 785.6 L 396.6 786.5 L 394.9 787.2 L 392.7 788.0 L 392.6 787.9 L 392.7 786.1 L 392.3 785.6 L 393.0 784.0 L 392.7 783.0 L 390.4 780.4 L 389.9 779.3 L 389.7 778.4 L 389.8 776.2 L 390.3 774.1 L 390.3 773.2 L 389.5 773.0 L 389.8 772.6 L 389.2 772.1 L 388.7 771.3 L 388.6 770.6 L 389.1 770.3 L 388.9 769.8 L 387.6 768.6 L 387.3 768.2 L 386.7 767.4 L 385.6 766.1 L 385.3 765.9 L 383.8 765.0 L 383.3 765.0 L 382.8 765.3 L 381.2 763.0 L 381.9 760.8 L 381.5 760.1 L 381.5 757.6 L 381.3 756.8 L 380.9 756.5 L 380.4 756.3 L 380.3 755.6 L 379.9 755.2 L 379.0 755.1 L 378.1 755.2 L 377.4 755.1 L 376.9 754.6 L 376.4 753.8 L 375.8 752.4 L 375.6 751.7 L 375.4 750.0 L 375.2 749.3 L 374.7 749.0 L 372.7 748.0 L 372.8 748.9 L 373.1 749.7 L 373.9 751.0 L 373.0 751.7 L 373.5 754.9 L 372.9 755.8 L 372.7 754.8 L 372.7 751.4 L 372.5 750.4 L 371.8 748.5 L 371.0 741.8 L 370.7 740.6 L 370.5 739.7 L 370.8 737.3 L 370.7 736.2 L 370.4 735.1 L 370.1 734.7 L 369.6 734.5 L 369.2 734.4 L 368.8 734.3 L 368.6 734.1 L 368.5 733.7 L 368.2 733.1 L 363.2 728.7 L 362.8 728.6 L 362.7 728.9 L 362.3 728.4 L 361.8 727.4 L 360.9 726.1 L 360.7 725.3 L 360.5 724.9 L 360.1 724.7 L 359.1 724.9 L 358.6 724.8 L 358.4 724.2 L 358.2 723.8 L 356.2 721.7 L 356.1 721.8 L 355.8 721.9 L 355.4 722.0 L 355.2 722.0 L 354.7 721.5 L 353.3 719.5 L 352.8 719.2 L 350.1 716.6 L 349.1 717.0 L 347.3 715.8 L 346.3 715.9 L 345.9 714.6 L 345.0 713.8 L 344.0 713.1 L 343.1 712.2 L 341.2 709.7 L 340.9 708.8 L 340.9 708.2 L 341.1 707.7 L 341.0 707.3 L 340.4 707.1 L 340.1 707.0 L 340.0 706.6 L 340.0 706.2 L 340.0 705.8 L 338.0 704.0 L 337.3 703.0 L 337.7 702.1 L 336.9 701.1 L 336.6 700.5 L 336.4 699.9 L 336.2 699.6 L 335.8 699.5 L 335.6 699.2 L 335.8 698.4 L 334.8 698.3 L 333.9 698.0 L 334.1 697.8 L 334.2 697.7 L 334.3 697.5 L 334.5 697.4 L 334.2 696.8 L 333.8 696.5 L 333.3 696.5 L 332.7 696.7 L 333.0 696.2 L 333.2 695.8 L 333.2 695.3 L 333.0 695.0 L 333.3 694.3 L 333.0 694.0 L 332.4 693.9 L 331.7 694.0 L 331.8 693.3 L 331.7 692.4 L 331.3 691.4 L 330.9 690.8 L 330.7 690.2 L 330.4 688.3 L 330.3 687.9 L 330.2 687.5 L 330.1 684.9 L 330.0 684.6 L 329.9 684.4 L 329.6 684.2 L 329.3 684.2 L 329.1 684.0 L 329.0 683.6 L 328.9 683.1 L 328.9 682.8 L 327.2 681.7 L 326.9 681.3 L 326.9 680.8 L 326.6 680.2 L 326.3 679.7 L 325.6 679.4 L 325.3 679.1 L 325.1 678.9 L 325.0 678.8 L 324.7 678.9 L 324.2 679.4 L 324.1 679.5 L 323.6 679.3 L 323.0 679.0 L 322.6 678.6 L 322.2 678.1 L 320.9 675.3 L 320.4 674.6 L 319.8 673.9 L 319.5 673.4 L 319.5 672.7 L 319.6 671.7 L 320.7 668.5 L 320.9 667.5 L 321.0 667.1 L 321.3 666.9 L 321.3 666.6 L 320.9 665.9 L 320.7 665.9 L 319.7 665.3 L 319.6 665.3 L 317.7 664.8 L 317.2 663.3 L 317.2 663.0 L 316.3 661.8 L 316.1 661.6 L 316.1 661.1 L 316.2 660.6 L 316.4 659.6 L 316.7 659.0 L 316.9 658.7 L 317.1 658.3 L 317.2 657.4 L 317.4 656.4 L 318.0 655.2 L 317.6 654.4 L 316.7 653.9 L 315.8 653.5 L 313.8 652.9 L 313.0 652.3 L 312.5 650.9 L 311.8 649.9 L 311.7 649.4 L 311.7 648.9 L 312.0 647.7 L 312.0 647.3 L 311.7 646.4 L 311.7 645.9 L 311.5 645.4 L 310.6 645.0 L 310.4 644.5 L 310.2 643.5 L 309.7 643.0 L 309.0 642.6 L 307.8 641.6 L 307.8 641.4 L 307.9 640.8 L 307.8 640.3 L 307.3 639.5 L 307.2 639.1 L 307.2 638.6 L 306.9 637.8 L 306.9 637.3 L 307.2 636.8 L 307.7 636.4 L 307.9 636.0 L 307.6 635.6 L 307.7 635.1 L 307.6 634.6 L 307.3 634.1 L 307.2 633.6 L 303.3 632.1 L 302.2 631.5 L 299.8 629.1 L 298.7 628.5 L 298.7 628.2 L 299.2 628.2 L 300.3 628.8 L 300.6 626.8 L 300.4 624.4 L 300.1 623.3 L 298.0 620.2 L 297.1 619.6 L 294.7 619.3 L 293.8 619.3 L 293.3 619.8 L 293.9 621.1 L 293.2 620.5 L 292.6 619.4 L 292.2 618.5 L 292.2 618.0 L 291.5 617.6 L 289.6 614.8 L 288.2 613.9 L 287.9 613.6 L 287.9 613.3 L 288.5 612.0 L 288.2 611.1 L 287.7 610.6 L 286.3 609.9 L 284.5 608.9 L 284.1 608.7 L 283.7 608.1 L 283.3 607.9 L 282.9 607.7 L 281.7 606.0 L 281.3 605.8 L 280.2 605.6 L 279.8 605.5 L 278.9 605.3 L 278.0 604.7 L 275.9 603.0 L 274.2 601.1 L 274.5 600.4 L 273.7 599.9 L 272.5 599.5 L 271.1 599.3 L 270.8 599.1 L 270.4 598.5 L 269.7 597.8 L 269.3 597.3 L 269.3 597.1 L 268.8 596.8 L 267.3 595.4 L 266.6 595.1 L 265.6 595.1 L 264.4 595.3 L 263.5 595.6 L 263.1 596.1 L 262.0 595.6 L 260.0 594.5 L 259.0 594.0 L 259.0 594.6 L 259.3 595.0 L 259.7 595.2 L 260.1 595.6 L 260.3 595.7 L 260.7 596.0 L 261.0 596.3 L 260.7 596.4 L 259.9 596.2 L 255.4 593.4 L 254.7 592.9 L 254.1 592.6 L 253.2 592.3 L 252.3 591.9 L 251.6 590.4 L 250.8 589.6 L 248.3 587.7 L 247.1 586.5 L 244.3 582.0 L 243.4 581.2 L 243.4 580.9 L 243.9 580.9 L 244.2 580.8 L 244.5 580.6 L 244.7 580.2 L 244.0 580.1 L 243.4 579.7 L 242.3 578.7 L 242.0 578.1 L 241.7 576.7 L 241.5 576.2 L 240.0 574.4 L 239.8 573.6 L 240.6 572.4 L 239.0 571.9 L 238.3 571.8 L 238.4 572.2 L 238.7 572.4 L 238.9 572.6 L 239.3 572.8 L 238.4 572.5 L 237.3 571.9 L 236.7 571.2 L 237.1 570.4 L 236.6 570.2 L 236.4 569.9 L 236.5 569.5 L 236.7 569.1 L 236.9 569.5 L 237.3 569.7 L 237.8 569.9 L 238.3 570.1 L 238.1 569.5 L 238.0 569.2 L 238.0 568.9 L 237.9 568.4 L 237.7 568.4 L 237.4 568.5 L 237.1 568.4 L 236.4 567.5 L 236.2 567.5 L 236.1 568.4 L 235.1 567.8 L 233.8 566.7 L 232.8 565.5 L 232.9 564.4 L 233.1 564.6 L 233.5 564.9 L 233.8 565.0 L 233.9 564.7 L 233.7 564.1 L 233.5 563.9 L 233.1 563.8 L 232.8 563.5 L 232.3 563.3 L 231.8 563.4 L 231.3 563.6 L 230.9 563.7 L 230.9 563.5 L 229.6 561.5 L 229.3 560.8 L 229.2 559.9 L 229.1 558.8 L 229.0 558.3 L 228.3 557.9 L 228.2 557.4 L 228.1 556.8 L 228.0 556.6 L 227.7 556.5 L 225.7 555.1 L 225.2 554.6 L 224.9 553.2 L 224.5 552.3 L 224.4 551.7 L 224.5 551.4 L 224.9 550.8 L 225.0 550.5 L 224.7 549.8 L 223.0 547.1 L 222.3 546.7 L 220.9 544.4 L 224.5 541.2 L 225.1 540.0 L 225.1 538.5 L 224.8 537.0 L 224.1 536.3 L 224.1 536.0 L 224.6 535.6 L 224.5 534.9 L 223.7 533.3 L 223.2 534.3 L 222.7 534.5 L 222.2 533.9 L 221.8 532.9 L 222.2 532.6 L 221.4 531.5 L 221.2 530.1 L 221.3 528.5 L 221.2 527.2 L 220.7 525.9 L 220.8 525.1 L 221.7 524.8 L 221.9 524.5 L 222.2 523.9 L 222.2 523.1 L 221.8 522.5 L 221.5 523.5 L 221.2 523.9 L 220.9 524.2 L 220.2 524.2 L 220.1 524.0 L 220.1 523.6 L 219.9 523.2 L 219.6 522.9 L 219.4 522.7 L 219.2 522.6 L 219.0 522.2 L 218.9 521.7 L 218.8 520.9 L 218.7 520.5 L 218.6 520.4 L 218.0 520.1 L 217.9 520.0 L 217.8 519.6 L 217.7 519.4 L 216.1 517.5 L 214.8 514.5 L 213.9 510.4 L 214.0 509.4 L 215.2 509.0 L 216.5 510.6 L 217.4 510.6 L 217.6 509.5 L 217.6 508.5 L 217.7 508.0 L 217.9 507.8 L 218.5 507.4 L 218.7 507.1 L 218.7 506.2 L 219.2 504.2 L 219.3 503.2 L 219.0 503.2 L 218.3 504.9 L 218.0 504.2 L 218.2 503.6 L 218.5 503.1 L 218.7 502.4 L 218.7 500.4 L 219.0 499.0 L 220.5 497.3 L 221.0 495.2 L 221.3 494.7 L 221.7 494.3 L 222.2 493.8 L 222.8 492.4 L 223.6 491.6 L 223.7 491.4 L 223.7 490.8 L 223.5 490.2 L 223.0 489.9 L 222.5 490.0 L 222.1 490.5 L 221.8 491.9 L 221.5 492.4 L 220.4 492.6 L 220.3 491.2 L 220.9 489.2 L 220.6 486.5 L 220.9 483.7 L 220.6 482.4 L 220.2 481.7 L 218.9 480.0 L 217.7 477.2 L 216.8 475.8 L 216.5 475.0 L 216.6 474.4 L 217.8 473.3 L 217.7 472.9 L 215.5 470.4 L 214.6 469.7 L 214.2 470.0 L 214.4 470.2 L 215.2 471.1 L 215.5 471.5 L 215.6 472.0 L 215.7 472.5 L 215.8 473.0 L 216.1 473.5 L 215.8 473.9 L 215.2 472.5 L 213.9 470.5 L 212.6 469.1 L 210.2 464.9 L 210.2 464.2 L 211.6 464.9 L 213.1 468.2 L 213.9 468.5 L 214.4 468.8 L 214.9 468.7 L 215.2 468.3 L 215.5 467.8 L 215.0 467.2 L 214.2 465.7 L 213.7 465.4 L 213.4 465.3 L 213.0 464.9 L 212.7 464.4 L 212.6 463.9 L 212.2 463.1 L 211.3 462.7 L 210.2 462.5 L 209.5 462.1 L 208.5 462.2 L 207.8 461.5 L 206.9 459.4 L 207.4 458.9 L 207.8 458.2 L 208.1 457.5 L 208.2 456.8 L 208.0 455.4 L 207.8 454.6 L 207.8 454.0 L 207.2 453.8 L 206.8 454.5 L 206.2 453.5 L 205.4 452.4 L 204.6 450.7 L 203.8 449.8 L 203.4 448.7 L 202.8 447.9 L 202.7 447.3 L 202.3 446.4 L 202.3 445.7 L 202.0 444.2 L 201.3 443.1 L 200.8 441.7 L 200.5 439.7 L 200.3 438.3 L 200.0 437.3 L 199.9 436.4 L 199.2 435.6 L 198.8 435.0 L 198.7 434.2 L 198.6 433.4 L 197.6 434.0 L 197.1 433.7 L 196.7 433.7 L 196.8 434.5 L 197.2 434.9 L 198.4 435.4 L 198.4 435.7 L 196.8 435.6 L 195.8 434.6 L 195.8 432.2 L 193.7 429.6 L 192.6 426.3 L 192.3 425.1 L 192.1 423.9 L 191.8 422.8 L 191.0 421.9 L 190.6 421.7 L 190.1 421.5 L 189.3 421.3 L 188.9 420.8 L 188.7 420.1 L 188.3 419.2 L 187.7 418.5 L 187.0 418.3 L 186.2 418.1 L 185.6 417.7 L 185.1 417.4 L 184.7 416.6 L 183.9 415.7 L 183.6 415.4 L 182.8 414.8 L 181.8 414.6 L 181.1 414.5 L 180.0 413.7 L 179.4 413.3 L 178.5 412.5 L 177.6 411.4 L 176.6 410.7 L 175.9 410.0 L 174.5 408.7 L 174.1 408.5 L 173.7 408.4 L 173.3 408.6 L 172.9 408.8 L 171.9 408.1 L 171.1 407.5 L 169.2 406.4 L 167.8 405.3 L 168.1 404.7 L 168.9 404.1 L 170.0 404.0 L 169.6 403.5 L 168.9 403.7 L 168.0 404.2 L 167.7 403.5 L 168.2 402.7 L 168.4 401.9 L 167.9 401.7 L 167.6 402.1 L 167.0 402.2 L 166.7 402.7 L 167.0 403.0 L 167.2 403.4 L 167.2 404.0 L 167.3 404.5 L 167.0 404.8 L 166.0 404.4 L 164.6 404.7 L 162.5 403.2 L 161.8 402.6 L 160.0 401.2 L 159.6 400.2 L 159.0 399.8 L 158.2 399.4 L 157.4 399.0 L 156.7 398.4 L 155.8 397.8 L 154.7 397.8 L 154.2 397.8 L 153.5 398.3 L 153.3 398.9 L 153.6 399.9 L 151.6 400.0 L 151.1 399.2 L 149.7 398.6 L 148.7 398.9 L 147.7 397.9 L 147.0 396.8 L 146.0 395.4 L 144.4 394.0 L 143.8 392.4 L 144.3 391.4 L 144.6 391.5 L 145.5 392.1 L 145.9 391.3 L 145.6 390.4 L 139.3 381.4 L 136.4 377.5 L 135.0 375.8 L 135.0 374.4 L 135.1 374.1 L 135.2 373.6 L 135.1 373.1 L 135.0 372.7 L 134.6 372.6 L 134.0 373.2 L 133.6 373.2 L 132.7 372.7 L 132.1 371.9 L 131.3 370.2 L 132.5 370.2 L 133.6 370.4 L 134.6 370.4 L 135.8 370.0 L 136.4 369.2 L 136.4 366.7 L 137.4 364.6 L 137.3 363.5 L 136.4 361.5 L 136.1 360.3 L 136.4 357.4 L 136.3 356.3 L 136.1 355.2 L 135.7 354.2 L 135.1 353.3 L 134.3 352.3 L 133.7 351.8 L 133.2 351.5 L 132.8 351.1 L 132.4 350.2 L 132.0 349.8 L 131.1 349.1 L 130.1 348.1 L 129.3 347.0 L 128.8 345.9 L 128.7 345.4 L 128.6 344.3 L 128.5 343.9 L 128.2 343.4 L 127.5 342.7 L 127.2 342.2 L 128.0 341.6 L 127.4 340.5 L 125.3 338.5 L 125.0 337.9 L 124.2 335.8 L 124.0 335.4 L 123.3 335.0 L 123.1 334.8 L 123.0 334.5 L 123.1 333.9 L 122.9 333.6 L 122.5 333.0 L 121.9 331.6 L 121.5 331.0 L 120.9 330.6 L 119.6 330.1 L 119.0 329.7 L 117.2 326.9 L 116.0 325.5 L 115.0 325.4 L 114.9 326.0 L 115.2 326.6 L 115.4 327.1 L 114.8 327.4 L 114.2 327.2 L 112.8 326.2 L 112.1 326.0 L 111.7 325.7 L 110.7 324.4 L 110.4 324.0 L 110.3 323.7 L 110.4 322.6 L 110.3 322.3 L 109.7 322.2 L 109.4 321.9 L 108.9 320.7 L 108.8 319.5 L 109.2 318.4 L 110.2 317.4 L 110.8 316.4 L 111.0 315.0 L 110.8 313.6 L 110.4 312.5 L 109.3 311.4 L 107.8 310.6 L 106.2 310.2 L 104.7 310.1 L 103.0 309.5 L 101.9 308.1 L 98.9 301.4 L 97.9 299.7 L 95.9 297.1 L 92.4 289.0 L 88.8 282.8 L 86.6 280.1 L 83.9 277.8 L 82.7 276.4 L 81.9 274.3 L 80.5 272.0 L 79.6 268.9 L 78.8 269.1 L 78.1 268.6 L 77.1 266.9 L 74.0 264.3 L 70.3 259.8 L 69.0 257.3 L 68.9 256.9 L 68.8 256.4 L 68.9 256.0 L 69.4 255.3 L 69.5 254.9 L 69.2 254.3 L 68.1 252.7 L 64.2 248.3 L 62.0 246.9 L 61.5 246.4 L 60.4 245.1 L 59.1 243.2 L 57.7 241.9 L 56.0 238.8 L 55.4 237.5 L 55.3 236.5 L 55.2 234.7 L 55.0 233.8 L 54.6 233.2 L 53.1 231.6 L 52.2 230.3 L 51.0 227.3 L 50.1 226.0 L 49.6 225.8 L 48.7 225.4 L 48.3 225.2 L 48.1 224.8 L 47.9 224.2 L 47.4 223.2 L 47.2 221.8 L 46.7 221.1 L 44.4 218.6 L 43.6 217.4 L 43.2 216.9 L 42.5 216.6 L 40.2 214.9 L 40.2 215.2 L 39.9 215.2 L 39.4 214.6 L 40.0 214.1 L 41.0 213.7 L 41.8 213.2 L 42.3 213.4 L 42.3 213.1 L 41.8 212.4 L 41.5 212.3 L 40.3 212.0 L 39.9 211.9 L 39.6 211.9 L 39.6 212.2 L 39.3 212.2 L 39.1 211.9 L 38.8 211.6 L 38.5 211.3 L 38.2 211.2 L 37.3 211.2 L 36.9 211.2 L 36.4 210.6 L 34.2 209.2 L 33.7 209.5 L 33.2 209.5 L 32.7 209.5 L 32.8 209.7 L 33.0 210.0 L 33.2 210.2 L 32.8 209.9 L 32.2 209.6 L 31.7 209.4 L 31.1 209.7 L 30.7 210.0 L 29.3 210.4 L 28.9 210.6 L 28.6 210.8 L 28.4 211.2 L 28.1 211.2 L 28.1 210.8 L 27.8 210.8 L 27.2 211.0 L 26.3 210.8 L 25.3 210.8 L 24.7 211.5 L 24.6 211.3 L 24.5 211.3 L 24.3 211.2 L 24.3 210.8 L 24.7 210.8 L 24.7 210.5 L 24.5 210.1 L 24.7 209.9 L 25.2 209.6 L 25.6 209.5 L 25.2 209.3 L 24.7 209.3 L 24.2 209.3 L 23.7 209.5 L 23.7 209.8 L 24.0 209.8 L 24.0 210.2 L 23.5 210.3 L 23.2 210.7 L 22.8 211.5 L 22.6 211.3 L 22.5 211.3 L 22.3 211.2 L 22.1 211.2 L 22.3 210.9 L 22.6 210.6 L 23.0 210.4 L 23.4 210.2 L 23.4 210.0 L 23.4 209.8 L 23.4 209.5 L 22.8 209.5 L 22.2 209.6 L 21.9 209.9 L 21.8 210.5 L 21.6 210.3 L 21.5 210.3 L 21.4 210.4 L 21.2 210.5 L 21.2 210.3 L 21.2 210.0 L 21.2 209.8 L 20.9 209.8 L 20.9 210.2 L 20.5 210.2 L 20.3 209.8 L 20.1 209.5 L 19.9 209.6 L 19.6 209.8 L 19.2 209.5 L 19.1 209.4 L 18.8 209.0 L 18.6 208.8 L 18.3 208.2 L 18.2 208.3 L 18.0 208.4 L 17.8 208.6 L 17.7 208.8 L 17.1 208.4 L 16.9 208.6 L 16.9 209.1 L 16.7 209.5 L 16.4 209.7 L 15.7 209.9 L 15.4 210.2 L 15.4 210.5 L 16.4 211.2 L 16.4 211.5 L 16.1 211.6 L 16.0 211.6 L 15.9 211.8 L 15.8 211.9 L 15.4 211.5 L 15.2 212.4 L 15.2 213.0 L 14.9 213.4 L 13.9 213.6 L 13.9 213.3 L 14.0 213.3 L 14.1 213.3 L 14.2 213.2 L 13.9 212.9 L 13.7 212.2 L 13.6 211.5 L 13.5 210.3 L 13.2 210.0 L 12.1 210.4 L 12.3 209.8 L 12.0 209.5 L 12.7 208.6 L 13.1 208.2 L 13.5 208.0 L 13.5 207.8 L 13.8 207.6 L 14.2 207.3 L 14.5 207.1 L 14.2 206.8 L 14.3 206.5 L 14.5 206.3 L 14.8 206.2 L 15.1 206.1 L 15.1 206.4 L 15.0 206.4 L 14.9 206.4 L 14.8 206.4 L 15.3 206.7 L 15.7 206.8 L 15.9 206.6 L 16.1 206.1 L 15.8 206.1 L 15.8 205.8 L 15.5 205.5 L 15.6 205.2 L 15.9 204.9 L 16.4 204.8 L 16.4 204.4 L 16.3 204.0 L 16.7 201.7 L 16.9 201.8 L 17.2 202.0 L 17.4 202.1 L 17.4 201.9 L 17.4 201.4 L 17.1 201.6 L 17.0 201.7 L 16.7 201.4 L 17.6 200.5 L 18.6 198.9 L 19.3 197.1 L 19.8 194.8 L 20.7 193.5 L 21.0 192.1 L 21.4 191.2 L 22.7 189.1 L 22.4 186.9 L 22.2 184.5 L 21.5 182.3 L 22.4 179.3 L 23.0 177.7 L 23.7 176.4 L 23.7 176.1 L 23.4 176.1 L 24.2 174.8 L 24.3 174.2 L 24.0 173.7 L 24.0 173.4 L 24.6 171.9 L 24.5 171.2 L 23.7 171.0 L 23.7 170.7 L 24.4 169.6 L 25.1 167.6 L 25.5 165.5 L 25.0 164.2 L 25.0 163.6 L 25.5 162.6 L 25.9 161.6 L 26.9 157.2 L 27.1 156.5 L 27.6 155.4 L 27.5 155.1 L 27.6 154.4 L 28.0 154.0 L 29.1 153.4 L 28.8 152.6 L 28.7 151.5 L 28.8 150.8 L 29.4 151.1 L 29.4 150.9 L 29.5 150.8 L 29.5 150.7 L 29.7 150.8 L 29.4 150.0 L 29.3 149.2 L 29.5 148.5 L 34.6 149.3 L 40.1 150.2 L 47.3 151.3 L 53.7 152.4 L 60.6 153.5 L 66.1 154.4 L 68.7 154.8 L 74.1 155.7 L 78.9 156.4 L 80.2 156.4 L 81.3 155.9 L 86.4 152.1 L 91.3 148.3 L 96.7 144.2 L 100.2 141.4 L 103.2 136.7 L 106.1 132.2 L 108.2 128.9 L 110.8 124.8 L 111.9 123.7 L 113.2 123.1 L 117.2 122.4 L 121.3 121.6 L 128.0 120.3 L 134.6 119.0 L 140.8 117.8 L 146.2 116.8 L 147.2 116.0 L 149.3 111.3 L 150.8 107.9 L 152.5 104.2 L 153.9 101.1 L 154.5 100.2 L 155.5 99.4 L 160.6 96.8 L 166.2 93.9 L 169.6 92.2 L 169.9 92.0 L 169.9 92.0 L 169.9 91.9 L 169.9 91.9 L 167.6 89.4 L 162.5 84.0 L 157.5 78.5 L 152.4 73.0 L 147.3 67.5 L 147.1 67.4 L 147.0 67.2 L 146.8 67.0 L 146.7 66.9 L 140.7 60.9 L 134.7 55.1 L 134.6 55.0 L 128.6 49.0 L 122.6 43.1 L 124.4 42.6 L 134.1 39.9 L 145.5 36.8 L 157.0 33.7 L 159.7 33.0 L 168.5 30.6 L 170.2 30.1 L 178.9 27.8 L 189.3 25.1 L 199.7 22.4 L 210.2 19.6 L 215.4 18.3 L 215.4 18.3 L 215.4 18.3 L 217.0 17.6 L 222.5 12.9 L 223.4 12.3 L 223.9 12.2 L 224.0 12.1 L 224.2 12.1 L 224.3 12.0 L 224.4 12.0 L 233.6 13.4 L 242.8 14.8 L 251.9 16.3 L 261.1 17.7 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 280.6 21.0 L 283.1 21.9 L 285.7 23.3 L 290.5 25.8 L 294.5 28.0 L 298.6 30.2 L 302.7 32.4 L 306.7 34.6 L 310.8 36.9 L 314.8 39.1 L 318.9 41.3 L 323.0 43.5 L 327.0 45.7 L 331.1 47.9 L 335.2 50.1 L 339.2 52.3 L 343.3 54.5 L 347.4 56.7 L 351.4 58.9 L 355.5 61.1 L 359.6 63.3 L 362.7 65.7 L 366.6 68.9 L 370.5 72.0 L 374.4 75.1 L 378.4 78.2 L 382.7 81.7 L 387.1 85.1 L 391.5 88.6 L 392.4 89.4 L 395.9 92.1 L 395.9 92.1 L 395.9 92.1 L 395.9 92.2 L 400.8 95.8 L 404.9 98.9 L 409.0 101.9 L 413.1 105.0 L 417.2 108.1 L 422.5 112.1 L 427.8 116.0 L 433.1 120.0 L 438.4 124.0 L 440.6 125.7 L 443.7 128.0 L 449.0 132.0 L 454.3 135.9 L 459.6 139.9 L 464.0 143.2 L 468.5 146.5 L 472.9 149.9 L 477.3 153.2 L 480.8 155.8 L 481.1 155.9 L 481.4 156.1 L 481.7 156.2 L 482.0 156.3 L 486.3 156.6 L 490.0 156.9 L 493.7 157.2 L 497.3 157.6 L 501.0 157.9 L 505.8 158.3 L 510.5 158.7 L 515.3 159.1 L 520.0 159.5 L 524.8 159.9 L 529.5 160.3 L 534.3 160.7 L 539.0 161.1 L 542.6 161.4 L 546.1 161.7 L 549.6 162.0 L 553.1 162.3 L 558.0 162.7 L 560.0 162.3 L 561.3 162.0 L 562.1 161.9 L 564.1 161.5 L 566.1 161.1 L 571.3 161.7 L 576.5 162.3 L 581.6 162.9 L 586.8 163.5 L 591.4 164.0 L 596.1 164.6 L 600.7 165.2 L 605.3 165.7 L 607.9 166.0 L 607.9 166.0 L 607.9 166.0 L 607.9 166.1 L 608.5 167.0 L 610.7 170.5 L 613.3 177.1 L 613.5 178.3 L 613.7 181.0 L 614.1 182.5 L 614.7 183.9 L 615.4 185.1 L 616.4 185.9 L 617.5 186.6 L 618.4 187.5 L 618.8 188.8 L 621.2 188.7 L 629.5 188.7 L 637.7 188.6 L 646.0 188.5 L 654.2 188.4 L 655.3 189.5 L 655.8 189.9 L 657.0 190.4 L 657.2 190.8 L 657.6 192.9 L 657.7 194.6 L 657.2 195.7 L 656.2 195.3 L 656.0 195.6 L 655.9 195.8 L 655.8 196.0 L 656.8 196.0 L 657.5 195.9 L 658.1 195.4 L 658.4 194.6 L 658.9 195.0 L 658.9 195.4 L 658.4 196.3 L 658.1 197.6 L 658.1 198.2 L 658.3 199.3 L 658.9 200.3 L 662.8 204.3 L 663.0 204.9 L 662.4 205.9 L 662.0 206.8 L 662.0 207.8 L 662.2 208.8 L 662.7 209.6 L 664.2 211.5 L 664.5 212.0 L 664.4 212.6 L 664.3 212.8 L 665.1 213.2 L 666.7 213.9 L 667.2 213.9 L 668.7 213.9 L 669.1 214.0 L 670.1 214.5 L 670.6 214.6 L 670.8 214.7 L 670.8 215.0 L 670.6 215.4 L 670.5 215.6 L 670.2 215.7 L 669.9 215.7 L 669.5 215.6 L 668.7 216.0 L 668.5 216.3 L 668.6 217.0 L 669.0 217.6 L 670.0 218.5 L 671.0 219.3 L 671.9 219.7 L 671.9 219.9 L 672.9 221.3 L 674.8 223.1 L 675.0 223.6 L 674.6 224.6 L 674.6 225.2 L 674.6 225.8 L 674.7 226.0 L 674.6 226.4 L 674.2 227.2 L 673.6 228.0 L 673.0 228.4 L 673.3 227.8 L 673.4 227.4 L 673.3 226.2 L 673.4 225.5 L 673.7 225.1 L 673.9 224.7 L 673.6 224.0 L 673.0 224.7 L 672.2 226.5 L 671.4 227.1 L 672.3 224.9 L 672.4 224.4 L 672.1 223.4 L 671.8 223.5 L 671.4 224.2 L 670.5 227.6 L 670.5 228.4 L 670.4 228.5 L 670.2 228.9 L 670.3 229.1 L 670.8 229.1 L 671.0 228.9 L 671.4 228.0 L 671.7 227.7 L 671.7 229.9 L 671.9 230.4 L 672.3 230.4 L 672.8 230.0 L 673.0 229.4 L 673.3 230.0 L 673.4 230.6 L 673.3 231.5 L 673.9 231.7 L 674.3 231.4 L 674.7 230.9 L 674.9 230.4 L 674.9 231.3 L 674.8 231.6 L 674.6 231.8 L 674.8 232.3 L 674.8 232.6 L 674.5 232.7 L 674.0 232.8 L 674.4 233.8 L 674.6 234.1 L 673.5 233.6 L 673.0 233.6 L 672.7 234.1 L 673.6 234.5 L 674.5 234.5 L 675.1 234.0 L 675.5 233.1 L 675.9 233.1 L 676.2 233.8 L 675.6 234.4 L 675.4 235.3 L 675.7 236.1 L 676.5 236.2 L 676.8 235.8 L 676.6 235.5 L 676.3 235.1 L 676.2 234.8 L 676.5 234.3 L 677.0 234.1 L 678.1 233.8 L 679.0 233.8 L 679.6 234.0 L 681.3 235.5 L 683.0 236.3 L 683.4 236.9 L 682.5 237.5 L 683.2 237.8 L 683.8 237.7 L 684.1 237.4 L 683.8 236.8 L 684.6 237.2 L 685.4 237.4 L 687.1 237.5 L 687.5 237.4 L 688.4 236.9 L 688.7 236.8 L 689.2 236.9 L 690.1 237.1 L 690.6 237.2 L 691.6 237.5 L 692.3 238.1 L 693.3 239.5 L 693.7 239.8 L 694.0 240.0 L 694.3 240.2 L 694.6 240.6 L 694.7 240.9 L 694.8 241.8 L 695.0 242.2 L 694.4 242.2 L 694.0 242.0 L 693.9 241.5 L 694.0 240.9 L 693.7 240.9 L 692.7 242.0 L 690.1 241.8 L 689.2 242.6 L 688.9 242.6 L 688.6 241.7 L 687.8 241.7 L 686.0 242.6 L 686.4 242.8 L 687.4 243.1 L 687.9 243.3 L 688.3 243.6 L 688.6 243.8 L 688.9 244.1 L 689.5 244.3 L 689.8 244.7 L 690.1 244.9 L 690.3 244.8 L 691.1 244.0 L 691.1 243.9 L 691.4 243.7 L 691.5 243.4 L 691.6 243.3 L 691.9 243.4 L 692.3 243.7 L 692.7 243.9 L 692.4 244.6 L 691.9 245.0 L 691.5 245.2 L 691.1 245.6 L 691.0 246.2 L 690.9 247.4 L 690.8 248.0 L 691.3 247.9 L 691.8 247.6 L 692.4 247.2 L 692.9 246.8 L 693.4 246.6 L 694.0 246.8 L 695.0 247.3 L 694.6 248.3 L 694.7 249.2 L 695.1 250.2 L 695.2 251.2 L 695.2 253.3 L 695.4 254.2 L 696.2 254.1 L 696.1 255.0 L 696.5 255.3 L 697.0 255.2 L 697.5 254.8 L 697.2 254.0 L 697.6 253.5 L 698.4 253.5 L 699.0 254.1 L 699.3 253.7 L 699.6 254.3 L 699.4 254.8 L 699.2 255.3 L 699.0 255.9 L 698.9 256.3 L 698.5 256.5 L 698.0 256.5 L 697.5 256.4 L 697.8 257.0 L 699.0 257.2 L 699.3 257.8 L 699.8 257.5 L 700.1 257.1 L 700.6 256.1 L 700.7 256.3 L 700.7 256.4 L 700.8 256.3 L 700.9 256.4 L 700.5 257.3 L 700.9 257.4 L 702.0 257.1 L 702.8 257.2 L 704.0 257.7 L 704.8 257.8 L 703.5 256.5 L 703.1 255.7 L 703.8 255.1 L 704.4 255.0 L 704.8 255.3 L 705.2 255.6 L 705.7 255.8 L 706.1 255.6 L 707.0 254.8 L 706.8 255.5 L 706.4 256.7 L 706.3 257.4 L 706.6 258.6 L 706.9 259.2 L 707.1 259.5 L 708.0 259.9 L 708.8 260.8 L 711.5 264.8 L 712.9 266.4 L 713.3 266.7 L 714.6 267.2 L 715.0 267.6 L 715.7 268.2 L 716.2 268.6 L 719.1 269.8 L 720.9 271.1 L 721.9 271.2 L 723.0 271.1 L 724.1 271.3 L 725.5 272.1 L 726.9 273.3 L 729.2 276.3 L 730.0 277.7 L 733.4 280.0 L 734.1 280.8 L 734.3 282.1 L 732.2 280.3 L 731.1 279.6 L 728.5 279.3 L 727.9 279.1 L 727.4 278.6 L 727.1 276.8 L 726.7 277.1 L 726.3 277.9 L 726.0 278.7 L 726.0 279.3 L 726.0 279.9 L 726.2 280.4 L 726.5 280.9 L 727.0 281.4 L 727.1 281.6 L 726.9 284.7 L 727.0 285.5 L 728.2 289.2 L 728.7 290.0 L 729.5 290.7 L 730.3 291.2 L 734.3 292.5 L 735.7 293.7 L 736.5 295.4 L 736.8 297.6 L 736.8 303.0 L 736.6 304.2 L 736.2 305.1 L 735.2 305.7 L 735.2 304.9 L 734.9 304.7 L 734.4 304.9 L 734.0 305.4 L 734.3 306.6 L 734.1 308.5 L 733.8 310.5 L 733.3 311.8 L 732.6 311.3 L 732.4 310.6 L 732.4 309.8 L 732.4 309.1 L 732.0 308.5 L 731.6 308.1 L 731.2 307.8 L 730.8 307.4 L 730.6 307.2 L 730.3 307.2 L 730.2 307.1 L 730.1 305.7 L 730.0 305.4 L 729.8 305.0 L 729.5 304.5 L 728.9 304.0 L 728.3 303.7 L 727.8 303.9 L 726.6 306.1 L 726.2 306.4 L 725.7 306.7 L 725.9 307.4 L 726.4 308.0 L 726.7 308.3 L 726.8 308.6 L 727.2 309.3 L 727.3 309.8 L 727.1 309.9 L 726.8 310.0 L 726.5 310.2 L 726.3 310.6 L 726.4 311.3 L 726.6 312.0 L 726.7 312.7 L 726.3 313.5 L 727.1 313.8 L 727.8 313.4 L 728.1 312.6 L 727.9 311.8 L 728.4 311.9 L 728.7 312.2 L 729.2 312.8 L 729.5 312.9 L 729.7 312.9 L 729.8 312.9 L 729.8 313.3 L 729.8 313.6 L 729.9 313.8 L 730.0 313.8 L 730.3 313.8 L 731.5 314.1 L 732.0 314.8 L 732.2 315.6 L 732.7 316.5 L 732.7 316.9 L 731.8 317.8 L 732.3 320.1 L 733.4 322.7 L 734.3 324.3 L 737.1 327.5 L 738.2 329.4 L 738.7 331.7 L 738.4 331.7 L 737.6 329.4 L 737.3 329.0 L 736.7 328.9 L 736.1 328.6 L 735.5 328.2 L 734.9 327.4 L 734.2 326.8 L 733.5 326.7 L 733.3 327.7 L 733.7 328.4 L 734.9 329.2 L 735.2 329.7 L 735.5 329.2 L 735.6 329.0 L 735.9 329.0 L 737.6 332.5 L 742.9 339.1 L 744.1 340.1 L 744.0 339.5 L 743.7 338.7 L 743.6 338.1 L 744.0 337.8 L 744.5 337.6 L 744.7 337.7 L 744.9 338.8 L 745.1 339.0 L 745.3 339.2 L 745.4 339.3 L 745.8 340.0 L 746.7 340.4 L 748.2 340.8 L 748.6 341.3 L 749.5 343.5 L 749.2 343.9 L 749.8 344.6 L 750.4 345.9 L 750.9 347.4 L 751.1 348.4 L 751.1 349.1 L 750.8 350.1 L 750.8 350.8 L 750.9 351.4 L 751.1 351.9 L 751.3 352.2 L 751.6 353.1 L 752.2 354.2 L 752.4 355.0 L 752.1 357.0 L 752.4 359.0 L 752.8 360.2 L 753.3 360.7 L 753.7 359.8 L 754.9 360.8 L 756.1 362.3 L 756.7 363.1 L 757.4 363.8 L 758.4 367.1 L 759.5 367.8 L 760.5 368.7 L 760.9 370.6 L 761.0 373.6 L 761.1 374.2 L 761.5 375.0 L 762.0 375.8 L 762.5 376.3 L 763.2 376.3 L 764.2 375.3 Z M 364.8 771.5 L 364.8 772.2 L 364.6 773.1 L 364.3 774.2 L 364.4 775.0 L 364.8 776.5 L 364.4 777.4 L 364.4 777.5 L 363.3 777.5 L 362.1 775.9 L 361.0 775.5 L 360.0 775.4 L 359.5 775.0 L 360.8 774.4 L 361.6 773.8 L 361.3 772.8 L 360.1 772.1 L 358.9 772.3 L 357.6 772.4 L 356.6 772.6 L 355.7 773.1 L 355.0 773.6 L 354.1 773.3 L 353.0 772.2 L 352.3 771.5 L 351.2 771.3 L 350.0 770.4 L 348.9 769.5 L 348.3 768.5 L 348.0 766.9 L 347.2 766.4 L 346.4 766.4 L 345.8 766.2 L 346.0 765.9 L 345.9 764.8 L 345.2 764.0 L 344.8 763.0 L 344.9 762.1 L 345.6 762.3 L 345.8 762.7 L 346.4 763.1 L 348.2 764.0 L 349.2 765.1 L 349.6 765.8 L 349.8 767.0 L 349.8 767.6 L 350.6 768.5 L 351.4 769.3 L 351.7 769.4 L 353.4 769.3 L 354.0 770.2 L 354.9 770.2 L 355.8 769.9 L 356.6 769.9 L 357.2 770.4 L 357.2 771.0 L 357.7 771.0 L 359.1 770.4 L 357.8 770.1 L 357.1 769.0 L 357.7 768.2 L 358.0 766.7 L 358.3 766.3 L 359.0 766.2 L 359.3 766.3 L 359.7 766.4 L 360.9 767.2 L 361.0 768.1 L 361.6 769.1 L 361.5 769.6 L 362.7 769.8 L 363.0 770.7 L 364.8 771.5 Z M 352.4 767.3 L 351.7 766.7 L 351.0 765.8 L 349.8 764.3 L 348.9 762.9 L 348.5 762.3 L 348.5 762.3 L 349.0 761.9 L 350.1 761.8 L 350.9 761.6 L 351.5 761.0 L 352.0 760.2 L 352.5 760.2 L 352.6 760.2 L 352.8 759.2 L 352.5 758.0 L 351.8 757.8 L 351.2 757.5 L 350.6 757.4 L 349.6 757.2 L 349.0 757.1 L 348.9 756.9 L 349.2 756.5 L 349.7 756.3 L 349.8 756.8 L 351.3 756.9 L 352.5 757.4 L 353.3 758.3 L 353.3 758.5 L 353.6 759.9 L 353.6 760.8 L 353.3 761.9 L 353.5 762.7 L 355.0 763.1 L 355.4 764.2 L 353.5 764.2 L 353.0 765.0 L 353.3 765.8 L 354.4 766.2 L 355.0 766.6 L 355.9 767.0 L 356.2 768.2 L 356.2 768.8 L 354.9 768.0 L 353.2 767.4 L 352.4 767.3 Z M 706.7 247.0 L 707.6 247.4 L 710.0 248.0 L 712.4 248.7 L 711.5 249.0 L 710.8 248.8 L 710.1 248.5 L 709.4 248.3 L 708.6 248.4 L 707.9 248.7 L 707.2 249.1 L 706.7 249.6 L 706.3 249.3 L 706.2 249.3 L 706.0 249.3 L 705.6 249.1 L 705.4 249.0 L 705.4 249.0 L 705.4 248.7 L 706.0 248.4 L 706.1 248.1 L 705.9 247.8 L 705.7 247.7 L 705.6 247.5 L 705.1 247.3 L 704.6 247.3 L 704.1 247.5 L 703.6 247.6 L 703.1 247.9 L 702.5 248.4 L 702.0 249.2 L 701.6 250.0 L 701.5 248.7 L 702.3 247.5 L 703.7 246.6 L 705.1 246.3 L 705.6 246.4 L 706.0 246.6 L 706.7 247.0 Z M 125.7 342.2 L 126.2 342.6 L 126.4 342.8 L 126.3 342.8 L 126.1 342.7 L 125.8 342.7 L 125.7 342.9 L 125.9 343.2 L 125.5 343.2 L 124.6 342.6 L 124.4 342.0 L 124.5 341.7 L 124.0 341.7 L 123.5 341.8 L 123.1 341.4 L 122.9 340.7 L 122.5 340.7 L 122.0 341.1 L 121.9 340.7 L 122.2 339.8 L 122.7 339.3 L 123.2 339.3 L 123.9 339.4 L 124.4 339.7 L 124.9 340.7 L 125.2 340.7 L 125.3 340.3 L 125.5 340.6 L 125.7 342.2 Z M 121.8 342.2 L 122.5 342.2 L 122.7 342.4 L 121.8 342.9 L 121.5 343.2 L 121.0 343.7 L 120.5 344.6 L 119.8 345.1 L 118.8 344.4 L 118.0 343.5 L 117.1 342.9 L 115.3 340.9 L 115.1 340.8 L 115.0 340.5 L 115.0 340.3 L 115.1 340.4 L 115.2 340.3 L 115.1 340.0 L 114.6 339.5 L 114.1 338.8 L 114.1 338.4 L 114.6 338.5 L 115.1 338.9 L 115.9 339.9 L 116.3 340.2 L 117.1 340.7 L 118.8 341.3 L 119.5 341.5 L 120.1 341.6 L 120.6 341.8 L 120.8 342.2 L 119.8 342.2 L 119.7 342.9 L 120.0 343.4 L 120.6 343.3 L 121.1 342.7 L 121.8 342.2 Z M 117.5 336.6 L 117.0 336.5 L 116.4 335.9 L 116.5 335.2 L 117.1 334.8 L 117.8 334.9 L 118.3 335.4 L 118.3 336.0 L 117.8 336.4 L 117.5 336.6 Z M 114.7 338.3 L 114.3 338.0 L 114.1 338.0 L 113.9 337.9 L 113.6 337.5 L 113.6 337.0 L 113.2 336.9 L 112.5 336.8 L 112.4 336.6 L 112.6 336.7 L 112.6 336.5 L 112.2 335.9 L 111.5 335.5 L 110.6 335.5 L 110.2 335.8 L 110.0 335.9 L 109.7 336.1 L 109.7 335.6 L 110.2 334.9 L 110.9 334.7 L 111.7 335.0 L 114.0 336.5 L 114.3 336.9 L 114.5 337.4 L 115.2 337.8 L 116.0 338.1 L 117.0 338.7 L 118.6 340.0 L 119.1 340.5 L 119.0 340.7 L 118.8 340.8 L 118.9 341.0 L 118.6 340.9 L 117.9 340.4 L 117.3 340.0 L 116.8 339.9 L 116.6 339.6 L 116.4 339.0 L 115.9 338.8 L 115.6 338.9 L 115.2 338.8 L 114.7 338.3 Z M 119.9 335.8 L 119.8 334.4 L 119.7 334.1 L 119.7 333.5 L 120.0 333.1 L 120.5 333.0 L 120.9 333.2 L 121.1 333.6 L 121.1 334.1 L 121.0 334.5 L 120.8 334.5 L 120.5 334.3 L 120.5 334.3 L 120.6 334.7 L 120.6 334.9 L 120.5 334.8 L 120.8 335.5 L 121.1 336.8 L 120.9 337.3 L 120.4 336.5 L 120.1 336.3 L 119.9 335.8 Z M 109.8 334.7 L 109.7 335.0 L 109.5 335.5 L 109.1 335.8 L 108.8 335.6 L 108.1 335.2 L 104.4 333.4 L 103.4 333.1 L 103.1 333.8 L 102.7 333.6 L 101.8 332.8 L 101.2 332.1 L 100.9 331.1 L 101.3 330.2 L 102.4 329.1 L 102.9 328.5 L 103.3 328.2 L 103.4 328.5 L 103.1 329.1 L 102.3 330.2 L 102.4 330.7 L 102.7 331.1 L 103.1 331.3 L 103.3 331.3 L 103.6 331.4 L 103.8 331.8 L 104.2 332.0 L 104.6 332.1 L 105.8 333.3 L 106.4 333.7 L 107.0 333.8 L 107.4 333.7 L 107.5 333.8 L 107.5 334.1 L 107.7 334.5 L 108.1 334.7 L 108.5 334.7 L 108.6 334.6 L 108.4 334.6 L 108.5 334.4 L 108.7 334.2 L 109.1 334.2 L 109.8 334.7 Z M 103.3 326.8 L 103.3 326.4 L 103.2 325.4 L 103.3 323.3 L 104.0 321.7 L 105.2 320.6 L 105.5 320.5 L 104.9 321.1 L 104.4 321.8 L 104.0 322.7 L 103.9 323.6 L 104.3 324.5 L 105.2 325.3 L 105.5 325.4 L 105.8 325.5 L 105.8 325.8 L 105.4 326.5 L 105.3 327.1 L 105.3 327.4 L 105.4 327.7 L 105.7 327.9 L 106.3 327.8 L 106.4 327.9 L 106.2 328.3 L 105.7 328.5 L 105.1 328.4 L 104.2 327.7 L 103.7 327.4 L 103.3 326.8 Z" class="map-outline"/><path d="M 764.2 375.3 L 767.6 380.8 L 769.8 383.2 L 772.1 384.2 L 774.9 384.5 L 777.5 384.5 L 780.0 383.7 L 783.1 381.3 L 783.2 381.7 L 785.6 381.4 L 786.0 381.6 L 786.4 382.2 L 786.8 382.4 L 787.3 382.0 L 787.4 382.4 L 787.3 382.9 L 787.1 383.2 L 786.8 383.4 L 786.6 383.6 L 786.7 384.2 L 786.9 384.6 L 787.0 384.7 L 786.9 386.4 L 787.1 386.6 L 788.0 386.4 L 788.6 385.9 L 789.9 383.7 L 790.5 383.1 L 791.1 382.7 L 791.5 382.2 L 791.4 381.0 L 792.1 381.4 L 793.0 381.4 L 793.7 381.6 L 794.0 382.2 L 794.2 382.9 L 794.8 382.9 L 795.5 383.0 L 796.2 383.4 L 796.2 383.7 L 795.5 384.1 L 794.5 384.4 L 793.7 384.8 L 793.3 385.6 L 793.2 385.6 L 792.1 386.7 L 791.9 387.1 L 791.6 387.8 L 791.4 388.1 L 788.7 390.1 L 788.3 390.6 L 788.1 390.9 L 787.6 391.7 L 787.3 392.1 L 787.2 392.6 L 787.1 393.7 L 787.0 394.2 L 787.0 394.5 L 787.0 394.8 L 787.0 395.1 L 786.8 395.2 L 786.3 395.2 L 786.1 395.2 L 786.0 395.4 L 786.0 396.4 L 786.0 397.0 L 786.2 397.2 L 789.1 397.5 L 790.2 397.2 L 790.7 396.9 L 791.1 396.5 L 791.6 396.3 L 792.3 396.2 L 795.3 396.8 L 796.2 397.4 L 797.5 398.9 L 799.5 399.5 L 799.8 401.4 L 799.8 402.7 L 799.7 405.8 L 799.9 407.1 L 800.6 408.3 L 803.3 411.6 L 805.7 414.7 L 808.1 417.7 L 810.5 420.8 L 812.9 423.8 L 815.3 426.9 L 817.8 429.9 L 820.2 433.0 L 822.6 436.0 L 825.0 439.1 L 827.4 442.2 L 829.8 445.2 L 832.3 448.3 L 834.7 451.3 L 837.1 454.4 L 839.5 457.4 L 841.9 460.5 L 844.4 463.6 L 845.3 464.4 L 846.5 464.8 L 853.9 465.8 L 860.4 466.6 L 866.8 467.4 L 873.2 468.3 L 879.7 469.1 L 886.1 470.0 L 892.6 470.8 L 899.0 471.7 L 905.5 472.5 L 911.9 473.3 L 918.3 474.2 L 924.8 475.0 L 931.2 475.9 L 937.7 476.7 L 944.1 477.6 L 950.6 478.4 L 957.0 479.2 L 963.3 480.1 L 964.0 479.9 L 967.1 476.0 L 970.1 480.8 L 973.8 487.0 L 977.6 493.1 L 981.3 499.3 L 985.0 505.4 L 987.5 509.5 L 988.0 510.6 L 988.0 511.7 L 986.3 517.3 L 986.0 518.0 L 985.7 519.0 L 984.9 521.7 L 983.5 526.0 L 981.8 531.5 L 979.8 538.1 L 977.5 545.4 L 975.0 553.3 L 974.4 555.2 L 972.5 561.3 L 970.0 569.4 L 967.5 577.2 L 965.2 584.6 L 963.2 591.1 L 961.4 596.7 L 960.1 600.9 L 959.3 603.7 L 958.9 604.7 L 957.5 609.4 L 950.5 611.9 L 942.6 614.7 L 934.6 617.5 L 926.7 620.3 L 918.8 623.1 L 910.8 625.9 L 902.9 628.8 L 895.0 631.6 L 887.1 634.4 L 879.1 637.2 L 871.2 640.0 L 863.3 642.8 L 855.3 645.6 L 847.4 648.4 L 839.5 651.2 L 831.6 654.1 L 823.6 656.9 L 818.5 658.7 L 811.2 659.7 L 803.7 660.8 L 796.3 661.9 L 788.9 662.9 L 781.5 664.0 L 774.0 665.0 L 766.6 666.1 L 759.2 667.2 L 751.8 668.2 L 744.4 669.3 L 736.9 670.4 L 729.5 671.4 L 722.1 672.5 L 714.7 673.5 L 707.3 674.6 L 699.8 675.7 L 692.4 676.7 L 686.4 677.6 L 682.1 679.2 L 680.1 680.3 L 673.4 683.7 L 665.4 687.8 L 656.6 692.4 L 648.6 696.6 L 642.7 699.7 L 641.6 700.4 L 638.0 705.0 L 633.8 710.3 L 626.5 719.7 L 619.6 728.4 L 615.1 734.2 L 614.3 735.7 L 612.1 741.9 L 609.0 750.6 L 607.7 752.4 L 607.7 752.4 L 622.3 632.3 L 634.8 535.3 L 648.0 429.1 L 648.2 418.1 L 647.5 412.1 L 646.4 408.6 L 644.5 404.3 L 642.5 401.2 L 640.7 398.8 L 629.0 387.4 L 612.6 375.9 L 611.7 375.0 L 611.1 374.0 L 610.8 373.2 L 610.4 371.1 L 609.3 305.0 L 609.1 303.4 L 608.8 302.5 L 608.3 301.6 L 607.7 300.7 L 607.0 300.1 L 606.5 299.7 L 591.6 294.0 L 590.7 293.4 L 589.8 292.5 L 588.6 290.7 L 580.9 283.5 L 579.9 282.9 L 578.9 282.6 L 577.7 282.5 L 570.8 283.7 L 569.8 283.7 L 568.7 283.5 L 567.6 283.2 L 566.5 282.7 L 555.1 274.9 L 552.1 273.3 L 550.1 272.6 L 548.1 272.2 L 540.4 272.0 L 538.4 271.6 L 537.4 271.1 L 535.4 269.8 L 531.0 265.8 L 528.1 262.5 L 527.2 261.7 L 526.2 261.2 L 525.1 261.0 L 521.8 260.7 L 519.6 260.1 L 506.5 252.9 L 505.4 252.0 L 504.3 250.6 L 503.7 249.3 L 502.5 245.0 L 501.8 243.9 L 501.0 242.8 L 499.1 241.1 L 495.1 238.3 L 494.7 238.1 L 494.1 237.4 L 492.9 235.8 L 492.5 234.8 L 492.3 233.8 L 492.3 232.9 L 492.4 232.1 L 492.8 230.7 L 493.9 227.9 L 494.9 226.2 L 502.7 217.4 L 505.0 214.2 L 521.3 185.4 L 524.1 181.5 L 527.7 177.7 L 532.2 173.8 L 538.7 170.4 L 560.7 162.7 L 561.3 162.0 L 562.1 161.9 L 564.1 161.5 L 566.1 161.1 L 571.3 161.7 L 576.5 162.3 L 581.6 162.9 L 586.8 163.5 L 591.4 164.0 L 596.1 164.6 L 600.7 165.2 L 605.3 165.7 L 607.9 166.0 L 607.9 166.0 L 607.9 166.0 L 607.9 166.1 L 608.5 167.0 L 610.7 170.5 L 613.3 177.1 L 613.5 178.3 L 613.7 181.0 L 614.1 182.5 L 614.7 183.9 L 615.4 185.1 L 616.4 185.9 L 617.5 186.6 L 618.4 187.5 L 618.8 188.8 L 621.2 188.7 L 629.5 188.7 L 637.7 188.6 L 646.0 188.5 L 654.2 188.4 L 655.3 189.5 L 655.8 189.9 L 657.0 190.4 L 657.2 190.8 L 657.6 192.9 L 657.7 194.6 L 657.2 195.7 L 656.2 195.3 L 656.0 195.6 L 655.9 195.8 L 655.8 196.0 L 656.8 196.0 L 657.5 195.9 L 658.1 195.4 L 658.4 194.6 L 658.9 195.0 L 658.9 195.4 L 658.4 196.3 L 658.1 197.6 L 658.1 198.2 L 658.3 199.3 L 658.9 200.3 L 662.8 204.3 L 663.0 204.9 L 662.4 205.9 L 662.0 206.8 L 662.0 207.8 L 662.2 208.8 L 662.7 209.6 L 664.2 211.5 L 664.5 212.0 L 664.4 212.6 L 664.3 212.8 L 665.1 213.2 L 666.7 213.9 L 667.2 213.9 L 668.7 213.9 L 669.1 214.0 L 670.1 214.5 L 670.6 214.6 L 670.8 214.7 L 670.8 215.0 L 670.6 215.4 L 670.5 215.6 L 670.2 215.7 L 669.9 215.7 L 669.5 215.6 L 668.7 216.0 L 668.5 216.3 L 668.6 217.0 L 669.0 217.6 L 670.0 218.5 L 671.0 219.3 L 671.9 219.7 L 671.9 219.9 L 672.9 221.3 L 674.8 223.1 L 675.0 223.6 L 674.6 224.6 L 674.6 225.2 L 674.6 225.8 L 674.7 226.0 L 674.6 226.4 L 674.2 227.2 L 673.6 228.0 L 673.0 228.4 L 673.3 227.8 L 673.4 227.4 L 673.3 226.2 L 673.4 225.5 L 673.7 225.1 L 673.9 224.7 L 673.6 224.0 L 673.0 224.7 L 672.2 226.5 L 671.4 227.1 L 672.3 224.9 L 672.4 224.4 L 672.1 223.4 L 671.8 223.5 L 671.4 224.2 L 670.5 227.6 L 670.5 228.4 L 670.4 228.5 L 670.2 228.9 L 670.3 229.1 L 670.8 229.1 L 671.0 228.9 L 671.4 228.0 L 671.7 227.7 L 671.7 229.9 L 671.9 230.4 L 672.3 230.4 L 672.8 230.0 L 673.0 229.4 L 673.3 230.0 L 673.4 230.6 L 673.3 231.5 L 673.9 231.7 L 674.3 231.4 L 674.7 230.9 L 674.9 230.4 L 674.9 231.3 L 674.8 231.6 L 674.6 231.8 L 674.8 232.3 L 674.8 232.6 L 674.5 232.7 L 674.0 232.8 L 674.4 233.8 L 674.6 234.1 L 673.5 233.6 L 673.0 233.6 L 672.7 234.1 L 673.6 234.5 L 674.5 234.5 L 675.1 234.0 L 675.5 233.1 L 675.9 233.1 L 676.2 233.8 L 675.6 234.4 L 675.4 235.3 L 675.7 236.1 L 676.5 236.2 L 676.8 235.8 L 676.6 235.5 L 676.3 235.1 L 676.2 234.8 L 676.5 234.3 L 677.0 234.1 L 678.1 233.8 L 679.0 233.8 L 679.6 234.0 L 681.3 235.5 L 683.0 236.3 L 683.4 236.9 L 682.5 237.5 L 683.2 237.8 L 683.8 237.7 L 684.1 237.4 L 683.8 236.8 L 684.6 237.2 L 685.4 237.4 L 687.1 237.5 L 687.5 237.4 L 688.4 236.9 L 688.7 236.8 L 689.2 236.9 L 690.1 237.1 L 690.6 237.2 L 691.6 237.5 L 692.3 238.1 L 693.3 239.5 L 693.7 239.8 L 694.0 240.0 L 694.3 240.2 L 694.6 240.6 L 694.7 240.9 L 694.8 241.8 L 695.0 242.2 L 694.4 242.2 L 694.0 242.0 L 693.9 241.5 L 694.0 240.9 L 693.7 240.9 L 692.7 242.0 L 690.1 241.8 L 689.2 242.6 L 688.9 242.6 L 688.6 241.7 L 687.8 241.7 L 686.0 242.6 L 686.4 242.8 L 687.4 243.1 L 687.9 243.3 L 688.3 243.6 L 688.6 243.8 L 688.9 244.1 L 689.5 244.3 L 689.8 244.7 L 690.1 244.9 L 690.3 244.8 L 691.1 244.0 L 691.1 243.9 L 691.4 243.7 L 691.5 243.4 L 691.6 243.3 L 691.9 243.4 L 692.3 243.7 L 692.7 243.9 L 692.4 244.6 L 691.9 245.0 L 691.5 245.2 L 691.1 245.6 L 691.0 246.2 L 690.9 247.4 L 690.8 248.0 L 691.3 247.9 L 691.8 247.6 L 692.4 247.2 L 692.9 246.8 L 693.4 246.6 L 694.0 246.8 L 695.0 247.3 L 694.6 248.3 L 694.7 249.2 L 695.1 250.2 L 695.2 251.2 L 695.2 253.3 L 695.4 254.2 L 696.2 254.1 L 696.1 255.0 L 696.5 255.3 L 697.0 255.2 L 697.5 254.8 L 697.2 254.0 L 697.6 253.5 L 698.4 253.5 L 699.0 254.1 L 699.3 253.7 L 699.6 254.3 L 699.4 254.8 L 699.2 255.3 L 699.0 255.9 L 698.9 256.3 L 698.5 256.5 L 698.0 256.5 L 697.5 256.4 L 697.8 257.0 L 699.0 257.2 L 699.3 257.8 L 699.8 257.5 L 700.1 257.1 L 700.6 256.1 L 700.7 256.3 L 700.7 256.4 L 700.8 256.3 L 700.9 256.4 L 700.5 257.3 L 700.9 257.4 L 702.0 257.1 L 702.8 257.2 L 704.0 257.7 L 704.8 257.8 L 703.5 256.5 L 703.1 255.7 L 703.8 255.1 L 704.4 255.0 L 704.8 255.3 L 705.2 255.6 L 705.7 255.8 L 706.1 255.6 L 707.0 254.8 L 706.8 255.5 L 706.4 256.7 L 706.3 257.4 L 706.6 258.6 L 706.9 259.2 L 707.1 259.5 L 708.0 259.9 L 708.8 260.8 L 711.5 264.8 L 712.9 266.4 L 713.3 266.7 L 714.6 267.2 L 715.0 267.6 L 715.7 268.2 L 716.2 268.6 L 719.1 269.8 L 720.9 271.1 L 721.9 271.2 L 723.0 271.1 L 724.1 271.3 L 725.5 272.1 L 726.9 273.3 L 729.2 276.3 L 730.0 277.7 L 733.4 280.0 L 734.1 280.8 L 734.3 282.1 L 732.2 280.3 L 731.1 279.6 L 728.5 279.3 L 727.9 279.1 L 727.4 278.6 L 727.1 276.8 L 726.7 277.1 L 726.3 277.9 L 726.0 278.7 L 726.0 279.3 L 726.0 279.9 L 726.2 280.4 L 726.5 280.9 L 727.0 281.4 L 727.1 281.6 L 726.9 284.7 L 727.0 285.5 L 728.2 289.2 L 728.7 290.0 L 729.5 290.7 L 730.3 291.2 L 734.3 292.5 L 735.7 293.7 L 736.5 295.4 L 736.8 297.6 L 736.8 303.0 L 736.6 304.2 L 736.2 305.1 L 735.2 305.7 L 735.2 304.9 L 734.9 304.7 L 734.4 304.9 L 734.0 305.4 L 734.3 306.6 L 734.1 308.5 L 733.8 310.5 L 733.3 311.8 L 732.6 311.3 L 732.4 310.6 L 732.4 309.8 L 732.4 309.1 L 732.0 308.5 L 731.6 308.1 L 731.2 307.8 L 730.8 307.4 L 730.6 307.2 L 730.3 307.2 L 730.2 307.1 L 730.1 305.7 L 730.0 305.4 L 729.8 305.0 L 729.5 304.5 L 728.9 304.0 L 728.3 303.7 L 727.8 303.9 L 726.6 306.1 L 726.2 306.4 L 725.7 306.7 L 725.9 307.4 L 726.4 308.0 L 726.7 308.3 L 726.8 308.6 L 727.2 309.3 L 727.3 309.8 L 727.1 309.9 L 726.8 310.0 L 726.5 310.2 L 726.3 310.6 L 726.4 311.3 L 726.6 312.0 L 726.7 312.7 L 726.3 313.5 L 727.1 313.8 L 727.8 313.4 L 728.1 312.6 L 727.9 311.8 L 728.4 311.9 L 728.7 312.2 L 729.2 312.8 L 729.5 312.9 L 729.7 312.9 L 729.8 312.9 L 729.8 313.3 L 729.8 313.6 L 729.9 313.8 L 730.0 313.8 L 730.3 313.8 L 731.5 314.1 L 732.0 314.8 L 732.2 315.6 L 732.7 316.5 L 732.7 316.9 L 731.8 317.8 L 732.3 320.1 L 733.4 322.7 L 734.3 324.3 L 737.1 327.5 L 738.2 329.4 L 738.7 331.7 L 738.4 331.7 L 737.6 329.4 L 737.3 329.0 L 736.7 328.9 L 736.1 328.6 L 735.5 328.2 L 734.9 327.4 L 734.2 326.8 L 733.5 326.7 L 733.3 327.7 L 733.7 328.4 L 734.9 329.2 L 735.2 329.7 L 735.5 329.2 L 735.6 329.0 L 735.9 329.0 L 737.6 332.5 L 742.9 339.1 L 744.1 340.1 L 744.0 339.5 L 743.7 338.7 L 743.6 338.1 L 744.0 337.8 L 744.5 337.6 L 744.7 337.7 L 744.9 338.8 L 745.1 339.0 L 745.3 339.2 L 745.4 339.3 L 745.8 340.0 L 746.7 340.4 L 748.2 340.8 L 748.6 341.3 L 749.5 343.5 L 749.2 343.9 L 749.8 344.6 L 750.4 345.9 L 750.9 347.4 L 751.1 348.4 L 751.1 349.1 L 750.8 350.1 L 750.8 350.8 L 750.9 351.4 L 751.1 351.9 L 751.3 352.2 L 751.6 353.1 L 752.2 354.2 L 752.4 355.0 L 752.1 357.0 L 752.4 359.0 L 752.8 360.2 L 753.3 360.7 L 753.7 359.8 L 754.9 360.8 L 756.1 362.3 L 756.7 363.1 L 757.4 363.8 L 758.4 367.1 L 759.5 367.8 L 760.5 368.7 L 760.9 370.6 L 761.0 373.6 L 761.1 374.2 L 761.5 375.0 L 762.0 375.8 L 762.5 376.3 L 763.2 376.3 L 764.2 375.3 Z M 706.7 247.0 L 707.6 247.4 L 710.0 248.0 L 712.4 248.7 L 711.5 249.0 L 710.8 248.8 L 710.1 248.5 L 709.4 248.3 L 708.6 248.4 L 707.9 248.7 L 707.2 249.1 L 706.7 249.6 L 706.3 249.3 L 706.2 249.3 L 706.0 249.3 L 705.6 249.1 L 705.4 249.0 L 705.4 249.0 L 705.4 248.7 L 706.0 248.4 L 706.1 248.1 L 705.9 247.8 L 705.7 247.7 L 705.6 247.5 L 705.1 247.3 L 704.6 247.3 L 704.1 247.5 L 703.6 247.6 L 703.1 247.9 L 702.5 248.4 L 702.0 249.2 L 701.6 250.0 L 701.5 248.7 L 702.3 247.5 L 703.7 246.6 L 705.1 246.3 L 705.6 246.4 L 706.0 246.6 L 706.7 247.0 Z M 224.4 12.0 L 233.6 13.4 L 242.8 14.8 L 251.9 16.3 L 261.1 17.7 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 280.6 21.0 L 283.1 21.9 L 285.7 23.3 L 290.5 25.8 L 294.5 28.0 L 298.6 30.2 L 302.7 32.4 L 306.7 34.6 L 310.8 36.9 L 314.8 39.1 L 318.9 41.3 L 323.0 43.5 L 327.0 45.7 L 331.1 47.9 L 335.2 50.1 L 339.2 52.3 L 343.3 54.5 L 347.4 56.7 L 351.4 58.9 L 355.5 61.1 L 359.6 63.3 L 362.7 65.7 L 366.6 68.9 L 370.5 72.0 L 374.4 75.1 L 378.4 78.2 L 382.7 81.7 L 387.1 85.1 L 391.5 88.6 L 392.4 89.4 L 395.9 92.1 L 395.9 92.1 L 395.9 92.1 L 395.9 92.2 L 400.8 95.8 L 404.9 98.9 L 409.0 101.9 L 413.1 105.0 L 417.2 108.1 L 422.5 112.1 L 427.8 116.0 L 433.1 120.0 L 438.4 124.0 L 440.6 125.7 L 443.7 128.0 L 449.0 132.0 L 454.3 135.9 L 459.6 139.9 L 464.0 143.2 L 468.5 146.5 L 472.9 149.9 L 477.3 153.2 L 480.8 155.8 L 481.1 155.9 L 481.4 156.1 L 481.7 156.2 L 482.0 156.3 L 486.3 156.6 L 490.0 156.9 L 493.7 157.2 L 497.3 157.6 L 501.0 157.9 L 505.8 158.3 L 510.5 158.7 L 515.3 159.1 L 520.0 159.5 L 524.8 159.9 L 529.5 160.3 L 534.3 160.7 L 539.0 161.1 L 542.6 161.4 L 546.1 161.7 L 549.6 162.0 L 553.1 162.3 L 558.0 162.7 L 560.0 162.3 L 561.3 162.0 L 560.7 162.7 L 538.7 170.4 L 532.2 173.8 L 527.7 177.7 L 524.1 181.5 L 521.3 185.4 L 505.0 214.2 L 502.7 217.4 L 494.9 226.2 L 493.9 227.9 L 492.8 230.7 L 492.4 232.1 L 492.3 232.9 L 492.3 233.8 L 492.5 234.8 L 492.9 235.8 L 494.1 237.4 L 494.7 238.1 L 492.7 240.7 L 491.8 241.2 L 490.6 241.7 L 489.5 241.6 L 488.5 241.2 L 487.7 240.6 L 487.0 239.8 L 486.9 239.7 L 486.7 239.4 L 485.8 238.7 L 485.2 237.3 L 484.0 235.9 L 476.3 229.4 L 475.2 228.7 L 473.1 227.6 L 471.5 227.0 L 457.2 224.9 L 456.0 224.5 L 454.4 223.8 L 453.1 222.9 L 452.0 221.9 L 450.4 219.8 L 446.5 210.1 L 438.7 196.8 L 437.9 195.8 L 436.8 195.0 L 435.6 194.6 L 434.0 194.7 L 432.7 195.2 L 427.3 198.5 L 425.4 199.4 L 424.4 199.5 L 423.2 199.4 L 421.4 198.8 L 416.5 196.4 L 415.2 196.0 L 413.6 195.9 L 409.0 196.3 L 407.8 196.2 L 406.5 195.9 L 404.9 194.9 L 403.9 193.8 L 403.1 192.3 L 402.8 191.2 L 402.7 190.6 L 402.5 186.9 L 402.4 186.5 L 402.0 186.0 L 401.0 185.6 L 399.4 185.5 L 398.0 185.8 L 396.7 186.4 L 393.0 188.3 L 391.7 188.8 L 390.3 189.1 L 388.8 189.2 L 387.1 188.9 L 384.8 188.1 L 383.2 187.2 L 381.8 186.1 L 376.2 179.8 L 375.2 179.0 L 374.1 178.4 L 372.0 177.6 L 356.2 174.1 L 355.0 174.0 L 350.0 174.3 L 344.4 175.7 L 343.2 175.9 L 341.9 175.8 L 340.3 175.6 L 329.1 172.2 L 327.6 171.9 L 325.7 171.9 L 322.3 172.3 L 297.7 177.6 L 296.7 177.6 L 293.9 176.9 L 288.6 174.8 L 295.2 168.8 L 296.0 167.7 L 296.4 166.8 L 296.6 166.1 L 296.7 165.8 L 297.8 149.4 L 298.0 148.3 L 298.4 147.3 L 299.0 146.2 L 299.9 145.2 L 301.1 144.2 L 306.1 140.6 L 344.8 118.3 L 348.6 115.4 L 350.7 113.5 L 351.5 112.4 L 351.7 111.5 L 351.4 110.5 L 350.5 109.6 L 343.6 104.7 L 341.4 102.6 L 340.5 101.6 L 339.2 99.4 L 337.1 94.9 L 336.5 94.1 L 335.4 92.8 L 334.4 91.9 L 332.7 90.8 L 331.3 90.4 L 325.8 89.7 L 322.1 89.7 L 319.6 89.4 L 318.0 88.9 L 316.8 88.3 L 307.5 81.5 L 306.0 80.9 L 304.2 80.4 L 299.7 80.5 L 296.9 80.8 L 271.6 80.2 L 267.2 79.4 L 265.7 78.8 L 264.5 78.2 L 261.1 75.4 L 260.0 74.7 L 258.9 74.1 L 257.3 73.7 L 226.0 69.3 L 219.9 69.2 L 205.6 71.1 L 185.0 73.0 L 182.7 72.9 L 180.7 72.4 L 179.6 72.0 L 178.6 71.5 L 177.6 70.7 L 176.8 69.8 L 175.2 67.2 L 174.4 65.5 L 173.1 63.4 L 171.6 61.4 L 170.1 60.2 L 166.2 57.5 L 165.4 56.7 L 165.1 55.9 L 164.9 55.2 L 164.9 54.9 L 164.6 53.6 L 164.4 50.6 L 164.6 48.9 L 170.2 30.1 L 178.9 27.8 L 189.3 25.1 L 199.7 22.4 L 210.2 19.6 L 215.4 18.3 L 215.4 18.3 L 215.4 18.3 L 217.0 17.6 L 222.5 12.9 L 223.4 12.3 L 223.9 12.2 L 224.0 12.1 L 224.2 12.1 L 224.3 12.0 L 224.4 12.0 Z M 78.9 156.4 L 80.2 156.4 L 81.3 155.9 L 86.4 152.1 L 91.3 148.3 L 96.7 144.2 L 100.2 141.4 L 103.2 136.7 L 106.1 132.2 L 108.2 128.9 L 110.8 124.8 L 111.9 123.7 L 113.2 123.1 L 117.2 122.4 L 121.3 121.6 L 128.0 120.3 L 134.6 119.0 L 140.8 117.8 L 146.2 116.8 L 147.2 116.0 L 149.3 111.3 L 150.8 107.9 L 152.5 104.2 L 153.9 101.1 L 154.5 100.2 L 155.5 99.4 L 160.6 96.8 L 166.2 93.9 L 169.6 92.2 L 169.9 92.0 L 169.9 92.0 L 169.9 91.9 L 169.9 91.9 L 167.6 89.4 L 162.5 84.0 L 157.5 78.5 L 152.4 73.0 L 147.3 67.5 L 147.1 67.4 L 147.0 67.2 L 146.8 67.0 L 146.7 66.9 L 140.7 60.9 L 134.7 55.1 L 134.6 55.0 L 128.6 49.0 L 122.6 43.1 L 124.4 42.6 L 134.1 39.9 L 145.5 36.8 L 157.0 33.7 L 159.7 33.0 L 168.5 30.6 L 170.2 30.1 L 164.6 48.9 L 164.4 50.6 L 164.6 53.6 L 164.9 54.9 L 164.9 55.2 L 165.1 55.9 L 165.4 56.7 L 166.2 57.5 L 170.1 60.2 L 171.6 61.4 L 173.1 63.4 L 174.4 65.5 L 175.2 67.2 L 176.8 69.8 L 177.6 70.7 L 178.6 71.5 L 179.6 72.0 L 180.7 72.4 L 182.7 72.9 L 185.0 73.0 L 205.6 71.1 L 219.9 69.2 L 226.0 69.3 L 257.3 73.7 L 258.9 74.1 L 260.0 74.7 L 261.1 75.4 L 264.5 78.2 L 265.7 78.8 L 267.2 79.4 L 271.6 80.2 L 296.9 80.8 L 299.7 80.5 L 304.2 80.4 L 306.0 80.9 L 307.5 81.5 L 316.8 88.3 L 318.0 88.9 L 319.6 89.4 L 322.1 89.7 L 325.8 89.7 L 331.3 90.4 L 332.7 90.8 L 334.4 91.9 L 335.4 92.8 L 336.5 94.1 L 337.1 94.9 L 339.2 99.4 L 340.5 101.6 L 341.4 102.6 L 343.6 104.7 L 350.5 109.6 L 351.4 110.5 L 351.7 111.5 L 351.5 112.4 L 350.7 113.5 L 348.6 115.4 L 344.8 118.3 L 306.1 140.6 L 301.1 144.2 L 299.9 145.2 L 299.0 146.2 L 298.4 147.3 L 298.0 148.3 L 297.8 149.4 L 296.7 165.8 L 296.6 166.1 L 296.4 166.8 L 296.0 167.7 L 295.2 168.8 L 288.6 174.8 L 285.7 174.2 L 284.7 174.3 L 267.2 181.0 L 250.0 190.2 L 241.9 192.3 L 224.4 200.1 L 223.2 200.8 L 222.2 201.6 L 217.1 206.8 L 215.3 205.4 L 214.7 205.1 L 213.8 204.9 L 212.7 204.8 L 211.1 205.0 L 209.7 205.4 L 204.9 207.7 L 203.7 208.1 L 202.6 208.3 L 201.5 208.2 L 200.4 207.5 L 199.7 206.8 L 198.4 203.8 L 196.4 203.9 L 195.5 203.8 L 194.5 203.4 L 193.0 202.6 L 191.9 202.3 L 190.4 202.7 L 189.2 203.3 L 187.7 203.8 L 186.0 203.8 L 176.7 202.9 L 173.9 202.4 L 168.8 200.7 L 166.6 199.6 L 163.6 197.2 L 162.7 196.2 L 162.0 195.2 L 161.5 194.2 L 160.8 192.5 L 160.3 190.4 L 159.9 187.5 L 159.8 183.2 L 160.2 175.3 L 160.0 174.2 L 159.5 173.2 L 158.7 172.5 L 157.7 172.3 L 156.6 172.7 L 153.8 175.2 L 150.7 177.1 L 149.7 177.9 L 149.0 178.9 L 148.5 179.9 L 146.6 184.4 L 146.0 185.4 L 145.3 186.2 L 144.2 186.8 L 142.9 187.0 L 134.9 186.6 L 131.1 185.9 L 124.0 183.7 L 121.4 183.3 L 117.7 183.3 L 106.6 185.6 L 101.5 187.4 L 100.8 187.4 L 99.7 187.3 L 97.7 186.8 L 97.4 186.6 L 97.1 186.3 L 85.2 171.7 L 83.7 170.5 L 81.6 169.1 L 80.5 168.6 L 71.4 166.6 L 68.4 166.6 L 64.8 167.2 L 58.6 167.6 L 49.1 169.3 L 47.1 169.8 L 45.5 170.6 L 43.9 172.0 L 43.1 172.4 L 42.0 172.6 L 35.4 172.0 L 31.6 171.2 L 30.0 171.1 L 28.4 171.4 L 24.5 171.5 L 24.5 171.5 L 24.5 171.2 L 23.7 171.0 L 23.7 170.7 L 24.4 169.6 L 25.1 167.6 L 25.5 165.5 L 25.0 164.2 L 25.0 163.6 L 25.5 162.6 L 25.9 161.6 L 26.9 157.2 L 27.1 156.5 L 27.6 155.4 L 27.5 155.1 L 27.6 154.4 L 28.0 154.0 L 29.1 153.4 L 28.8 152.6 L 28.7 151.5 L 28.8 150.8 L 29.4 151.1 L 29.4 150.9 L 29.5 150.8 L 29.5 150.7 L 29.7 150.8 L 29.4 150.0 L 29.3 149.2 L 29.5 148.5 L 34.6 149.3 L 40.1 150.2 L 47.3 151.3 L 53.7 152.4 L 60.6 153.5 L 66.1 154.4 L 68.7 154.8 L 74.1 155.7 L 78.9 156.4 Z M 607.7 752.4 L 607.6 752.5 L 602.3 755.6 L 596.6 759.0 L 595.3 759.6 L 593.8 759.8 L 587.7 759.5 L 587.0 759.5 L 586.4 759.1 L 582.5 753.6 L 579.1 748.7 L 576.1 744.5 L 574.4 743.4 L 564.1 744.9 L 556.4 746.0 L 545.2 744.8 L 536.4 743.9 L 524.9 742.7 L 515.1 741.6 L 513.0 740.9 L 505.4 736.4 L 502.8 735.9 L 495.0 735.8 L 493.9 735.8 L 488.1 735.8 L 478.7 735.7 L 477.7 736.0 L 474.8 737.1 L 473.5 737.2 L 470.3 736.5 L 467.5 736.4 L 463.0 736.9 L 459.5 737.7 L 458.6 737.8 L 456.6 737.2 L 455.7 737.1 L 455.0 737.6 L 454.3 738.8 L 453.6 739.7 L 452.7 740.1 L 451.5 739.9 L 449.8 739.0 L 449.0 738.9 L 448.0 739.4 L 447.3 740.3 L 446.7 741.2 L 446.0 742.0 L 444.9 742.1 L 444.3 742.0 L 444.0 741.9 L 443.9 741.6 L 443.7 741.2 L 443.8 740.3 L 443.8 739.7 L 443.5 739.6 L 442.5 739.9 L 441.6 740.0 L 439.8 739.8 L 438.1 740.0 L 437.2 740.0 L 436.3 739.6 L 434.4 738.1 L 432.0 735.4 L 432.1 733.9 L 433.3 728.9 L 433.2 726.3 L 432.3 723.3 L 432.1 722.1 L 432.2 720.7 L 432.6 718.8 L 433.8 707.8 L 433.7 705.8 L 433.2 703.8 L 432.5 701.6 L 432.0 699.4 L 432.1 698.2 L 432.5 696.8 L 433.4 695.0 L 434.6 693.4 L 442.1 685.4 L 447.3 680.9 L 448.8 679.4 L 449.3 678.5 L 449.9 677.5 L 451.0 674.9 L 451.6 673.7 L 452.6 672.6 L 453.7 671.8 L 454.8 671.4 L 458.0 670.7 L 460.0 670.0 L 462.2 668.9 L 464.2 667.5 L 465.1 666.6 L 465.8 665.7 L 466.4 664.7 L 466.8 663.5 L 467.1 662.2 L 467.3 660.3 L 467.3 658.6 L 467.1 656.4 L 465.5 650.2 L 465.4 649.0 L 465.7 647.7 L 466.9 645.9 L 468.0 645.0 L 471.0 643.3 L 471.8 642.7 L 472.2 642.1 L 472.6 641.0 L 472.7 639.4 L 472.7 633.2 L 485.6 641.3 L 488.9 643.0 L 491.4 643.9 L 495.8 645.0 L 507.8 645.8 L 616.3 634.0 L 622.3 632.3 L 607.7 752.4 L 607.7 752.4 Z M 432.0 735.4 L 431.2 734.4 L 429.2 733.2 L 425.8 731.7 L 425.0 731.5 L 423.5 731.4 L 422.6 731.2 L 421.6 731.4 L 420.6 731.8 L 418.3 733.2 L 414.5 727.3 L 413.7 726.3 L 412.7 725.5 L 409.2 724.2 L 408.3 723.5 L 407.6 722.6 L 406.1 719.4 L 405.5 718.4 L 404.3 717.2 L 400.7 714.3 L 400.0 713.0 L 399.7 711.8 L 399.8 709.8 L 399.6 708.8 L 399.0 708.1 L 397.2 707.7 L 396.8 707.8 L 394.7 709.1 L 392.7 710.5 L 391.9 711.4 L 391.3 712.3 L 390.2 714.3 L 388.1 722.4 L 387.7 723.4 L 387.1 724.1 L 386.2 724.5 L 385.3 724.5 L 384.2 724.0 L 383.1 723.3 L 378.8 718.7 L 378.0 717.5 L 377.4 716.4 L 377.1 715.4 L 376.5 714.3 L 375.6 713.4 L 374.3 712.7 L 373.2 712.4 L 365.9 712.3 L 364.8 712.0 L 363.9 711.5 L 362.9 710.3 L 362.4 709.3 L 361.8 707.5 L 361.5 707.0 L 360.8 706.2 L 359.6 705.5 L 358.5 705.2 L 357.5 705.1 L 354.4 705.5 L 353.5 705.3 L 352.7 704.6 L 352.3 703.2 L 352.2 702.1 L 352.3 700.9 L 353.3 695.0 L 353.2 694.0 L 353.0 693.1 L 352.5 692.4 L 350.7 691.9 L 345.5 692.3 L 347.2 686.0 L 347.3 684.6 L 347.3 683.3 L 347.0 681.9 L 343.8 672.1 L 343.3 671.2 L 342.5 670.4 L 341.6 669.8 L 340.7 669.5 L 338.7 669.1 L 336.7 668.9 L 331.6 669.0 L 330.7 668.8 L 329.8 668.3 L 329.0 667.4 L 328.5 666.5 L 328.1 665.5 L 327.8 664.4 L 327.6 662.4 L 327.9 650.9 L 328.0 650.0 L 328.4 649.5 L 329.2 649.9 L 330.0 650.5 L 330.9 651.0 L 331.8 651.0 L 332.7 650.6 L 335.0 648.8 L 337.0 647.6 L 338.1 647.3 L 339.1 647.1 L 340.1 647.0 L 345.3 647.6 L 345.9 647.6 L 346.6 647.4 L 347.5 647.0 L 348.3 646.4 L 349.0 645.5 L 349.4 644.6 L 351.0 639.6 L 351.0 638.4 L 350.7 637.2 L 348.7 633.8 L 348.5 632.9 L 348.4 631.5 L 348.4 630.4 L 349.8 624.0 L 349.9 623.0 L 349.9 622.0 L 349.6 620.9 L 349.0 619.9 L 348.3 619.1 L 347.8 618.7 L 347.1 618.4 L 346.2 618.3 L 344.2 618.4 L 342.2 619.2 L 346.8 609.0 L 347.5 606.6 L 347.8 603.1 L 348.1 601.7 L 348.9 600.4 L 349.9 599.5 L 355.4 595.6 L 356.3 594.7 L 357.4 593.2 L 357.7 592.0 L 357.5 590.8 L 357.0 589.9 L 355.8 588.8 L 355.5 587.3 L 355.4 586.0 L 357.6 578.4 L 358.5 579.8 L 363.2 589.6 L 364.0 590.5 L 364.9 591.3 L 365.8 591.9 L 366.8 592.2 L 368.2 592.1 L 369.7 591.6 L 372.2 590.2 L 373.8 589.1 L 385.5 578.5 L 394.7 573.5 L 396.0 572.4 L 397.8 570.6 L 398.9 569.8 L 400.2 569.3 L 401.9 568.9 L 404.8 568.9 L 405.5 568.8 L 406.4 568.5 L 409.2 567.3 L 410.7 566.8 L 412.7 566.6 L 414.1 566.7 L 415.3 566.9 L 418.2 567.9 L 419.6 567.8 L 421.2 567.3 L 428.5 563.0 L 433.4 561.1 L 440.2 567.2 L 442.7 570.1 L 444.2 572.5 L 446.9 576.2 L 450.8 580.4 L 451.4 581.6 L 451.7 582.6 L 451.8 583.5 L 451.7 584.5 L 451.7 584.7 L 451.4 585.7 L 451.0 586.6 L 448.2 590.8 L 447.3 592.7 L 445.5 601.2 L 445.5 602.4 L 445.9 603.9 L 446.6 605.1 L 449.3 608.3 L 453.7 615.8 L 471.9 632.6 L 472.7 633.2 L 472.7 639.4 L 472.6 641.0 L 472.2 642.1 L 471.8 642.7 L 471.0 643.3 L 468.0 645.0 L 466.9 645.9 L 465.7 647.7 L 465.4 649.0 L 465.5 650.2 L 467.1 656.4 L 467.3 658.6 L 467.3 660.3 L 467.1 662.2 L 466.8 663.5 L 466.4 664.7 L 465.8 665.7 L 465.1 666.6 L 464.2 667.5 L 462.2 668.9 L 460.0 670.0 L 458.0 670.7 L 454.8 671.4 L 453.7 671.8 L 452.6 672.6 L 451.6 673.7 L 451.0 674.9 L 449.9 677.5 L 449.3 678.5 L 448.8 679.4 L 447.3 680.9 L 442.1 685.4 L 434.6 693.4 L 433.4 695.0 L 432.5 696.8 L 432.1 698.2 L 432.0 699.4 L 432.5 701.6 L 433.2 703.8 L 433.7 705.8 L 433.8 707.8 L 432.6 718.8 L 432.2 720.7 L 432.1 722.1 L 432.3 723.3 L 433.2 726.3 L 433.3 728.9 L 432.1 733.9 L 432.0 735.4 Z M 411.1 772.5 L 411.1 772.6 L 410.8 773.5 L 410.0 773.7 L 408.1 773.1 L 407.0 772.9 L 406.4 773.1 L 406.2 773.8 L 406.1 774.9 L 405.9 775.8 L 404.7 779.0 L 404.1 779.9 L 403.1 780.6 L 401.1 781.8 L 400.4 782.1 L 398.6 782.4 L 398.1 782.7 L 398.0 783.3 L 398.1 784.1 L 398.1 784.8 L 397.7 785.6 L 396.6 786.5 L 394.9 787.2 L 392.7 788.0 L 392.6 787.9 L 392.7 786.1 L 392.3 785.6 L 393.0 784.0 L 392.7 783.0 L 390.4 780.4 L 389.9 779.3 L 389.7 778.4 L 389.8 776.2 L 390.3 774.1 L 390.3 773.2 L 389.5 773.0 L 389.8 772.6 L 389.2 772.1 L 388.7 771.3 L 388.6 770.6 L 389.1 770.3 L 388.9 769.8 L 387.6 768.6 L 387.3 768.2 L 386.7 767.4 L 385.6 766.1 L 385.3 765.9 L 383.8 765.0 L 383.3 765.0 L 382.8 765.3 L 381.2 763.0 L 381.9 760.8 L 381.5 760.1 L 381.5 757.6 L 381.3 756.8 L 380.9 756.5 L 380.4 756.3 L 380.3 755.6 L 379.9 755.2 L 379.0 755.1 L 378.1 755.2 L 377.4 755.1 L 376.9 754.6 L 376.4 753.8 L 375.8 752.4 L 375.6 751.7 L 375.4 750.0 L 375.2 749.3 L 374.7 749.0 L 372.7 748.0 L 372.8 748.9 L 373.1 749.7 L 373.9 751.0 L 373.0 751.7 L 373.5 754.9 L 372.9 755.8 L 372.7 754.8 L 372.7 751.4 L 372.5 750.4 L 371.8 748.5 L 371.0 741.8 L 370.7 740.6 L 370.5 739.7 L 370.8 737.3 L 370.7 736.2 L 370.4 735.1 L 370.1 734.7 L 369.6 734.5 L 369.2 734.4 L 368.8 734.3 L 368.6 734.1 L 368.5 733.7 L 368.2 733.1 L 363.2 728.7 L 362.8 728.6 L 362.7 728.9 L 362.3 728.4 L 361.8 727.4 L 360.9 726.1 L 360.7 725.3 L 360.5 724.9 L 360.1 724.7 L 359.1 724.9 L 358.6 724.8 L 358.4 724.2 L 358.2 723.8 L 356.2 721.7 L 356.1 721.8 L 355.8 721.9 L 355.4 722.0 L 355.2 722.0 L 354.7 721.5 L 353.3 719.5 L 352.8 719.2 L 350.1 716.6 L 349.1 717.0 L 347.3 715.8 L 346.3 715.9 L 345.9 714.6 L 345.0 713.8 L 344.0 713.1 L 343.1 712.2 L 341.2 709.7 L 340.9 708.8 L 340.9 708.2 L 341.1 707.7 L 341.0 707.3 L 340.4 707.1 L 340.1 707.0 L 340.0 706.6 L 340.0 706.2 L 340.0 705.8 L 338.0 704.0 L 337.3 703.0 L 337.7 702.1 L 337.5 701.8 L 337.5 701.8 L 337.5 701.8 L 338.3 699.7 L 338.8 698.9 L 339.5 698.0 L 340.4 697.4 L 343.3 695.8 L 344.1 694.9 L 344.7 694.2 L 345.5 692.3 L 350.7 691.9 L 352.5 692.4 L 353.0 693.1 L 353.2 694.0 L 353.3 695.0 L 352.3 700.9 L 352.2 702.1 L 352.3 703.2 L 352.7 704.6 L 353.5 705.3 L 354.4 705.5 L 357.5 705.1 L 358.5 705.2 L 359.6 705.5 L 360.8 706.2 L 361.5 707.0 L 361.8 707.5 L 362.4 709.3 L 362.9 710.3 L 363.9 711.5 L 364.8 712.0 L 365.9 712.3 L 373.2 712.4 L 374.3 712.7 L 375.6 713.4 L 376.5 714.3 L 377.1 715.4 L 377.4 716.4 L 378.0 717.5 L 378.8 718.7 L 383.1 723.3 L 384.2 724.0 L 385.3 724.5 L 386.2 724.5 L 387.1 724.1 L 387.7 723.4 L 388.1 722.4 L 390.2 714.3 L 391.3 712.3 L 391.9 711.4 L 392.7 710.5 L 394.7 709.1 L 396.8 707.8 L 397.2 707.7 L 399.0 708.1 L 399.6 708.8 L 399.8 709.8 L 399.7 711.8 L 400.0 713.0 L 400.7 714.3 L 404.3 717.2 L 405.5 718.4 L 406.1 719.4 L 407.6 722.6 L 408.3 723.5 L 409.2 724.2 L 412.7 725.5 L 413.7 726.3 L 414.5 727.3 L 418.3 733.2 L 416.5 734.4 L 412.5 737.9 L 410.2 740.7 L 410.1 741.0 L 412.8 741.8 L 413.7 742.6 L 414.1 743.6 L 414.0 744.6 L 412.9 745.1 L 411.9 745.4 L 410.7 745.9 L 409.7 746.7 L 409.4 747.6 L 409.5 748.8 L 409.2 749.8 L 408.2 751.7 L 407.9 752.8 L 408.1 753.6 L 408.5 754.4 L 408.8 755.5 L 408.8 756.5 L 408.6 757.5 L 407.8 759.4 L 407.5 760.6 L 407.7 761.4 L 408.7 763.4 L 409.2 765.2 L 409.8 765.6 L 411.5 766.1 L 411.9 766.5 L 412.3 767.0 L 412.3 767.7 L 412.1 768.2 L 411.8 768.4 L 411.4 768.6 L 410.9 768.9 L 410.3 770.0 L 410.4 770.6 L 410.8 771.4 L 411.1 772.5 Z M 364.8 771.5 L 364.8 772.2 L 364.6 773.1 L 364.3 774.2 L 364.4 775.0 L 364.8 776.5 L 364.4 777.4 L 364.4 777.5 L 363.3 777.5 L 362.1 775.9 L 361.0 775.5 L 360.0 775.4 L 359.5 775.0 L 360.8 774.4 L 361.6 773.8 L 361.3 772.8 L 360.1 772.1 L 358.9 772.3 L 357.6 772.4 L 356.6 772.6 L 355.7 773.1 L 355.0 773.6 L 354.1 773.3 L 353.0 772.2 L 352.3 771.5 L 351.2 771.3 L 350.0 770.4 L 348.9 769.5 L 348.3 768.5 L 348.0 766.9 L 347.2 766.4 L 346.4 766.4 L 345.8 766.2 L 346.0 765.9 L 345.9 764.8 L 345.2 764.0 L 344.8 763.0 L 344.9 762.1 L 345.6 762.3 L 345.8 762.7 L 346.4 763.1 L 348.2 764.0 L 349.2 765.1 L 349.6 765.8 L 349.8 767.0 L 349.8 767.6 L 350.6 768.5 L 351.4 769.3 L 351.7 769.4 L 353.4 769.3 L 354.0 770.2 L 354.9 770.2 L 355.8 769.9 L 356.6 769.9 L 357.2 770.4 L 357.2 771.0 L 357.7 771.0 L 359.1 770.4 L 357.8 770.1 L 357.1 769.0 L 357.7 768.2 L 358.0 766.7 L 358.3 766.3 L 359.0 766.2 L 359.3 766.3 L 359.7 766.4 L 360.9 767.2 L 361.0 768.1 L 361.6 769.1 L 361.5 769.6 L 362.7 769.8 L 363.0 770.7 L 364.8 771.5 Z M 352.4 767.3 L 351.7 766.7 L 351.0 765.8 L 349.8 764.3 L 348.9 762.9 L 348.5 762.3 L 348.5 762.3 L 349.0 761.9 L 350.1 761.8 L 350.9 761.6 L 351.5 761.0 L 352.0 760.2 L 352.5 760.2 L 352.6 760.2 L 352.8 759.2 L 352.5 758.0 L 351.8 757.8 L 351.2 757.5 L 350.6 757.4 L 349.6 757.2 L 349.0 757.1 L 348.9 756.9 L 349.2 756.5 L 349.7 756.3 L 349.8 756.8 L 351.3 756.9 L 352.5 757.4 L 353.3 758.3 L 353.3 758.5 L 353.6 759.9 L 353.6 760.8 L 353.3 761.9 L 353.5 762.7 L 355.0 763.1 L 355.4 764.2 L 353.5 764.2 L 353.0 765.0 L 353.3 765.8 L 354.4 766.2 L 355.0 766.6 L 355.9 767.0 L 356.2 768.2 L 356.2 768.8 L 354.9 768.0 L 353.2 767.4 L 352.4 767.3 Z M 142.2 385.5 L 139.3 381.4 L 136.4 377.5 L 135.0 375.8 L 135.0 374.4 L 135.1 374.1 L 135.2 373.6 L 135.1 373.1 L 135.0 372.7 L 134.6 372.6 L 134.0 373.2 L 133.6 373.2 L 132.7 372.7 L 132.1 371.9 L 131.3 370.2 L 132.5 370.2 L 133.6 370.4 L 134.6 370.4 L 135.8 370.0 L 136.4 369.2 L 136.4 366.7 L 137.4 364.6 L 137.3 363.5 L 136.4 361.5 L 136.1 360.3 L 136.4 357.4 L 136.3 356.3 L 136.1 355.2 L 135.7 354.2 L 135.1 353.3 L 134.3 352.3 L 133.7 351.8 L 133.2 351.5 L 132.8 351.1 L 132.4 350.2 L 132.0 349.8 L 131.1 349.1 L 130.1 348.1 L 129.3 347.0 L 128.8 345.9 L 128.7 345.4 L 128.6 344.3 L 128.5 343.9 L 128.2 343.4 L 127.5 342.7 L 127.2 342.2 L 128.0 341.6 L 127.4 340.5 L 125.3 338.5 L 125.0 337.9 L 124.2 335.8 L 124.0 335.4 L 123.3 335.0 L 123.1 334.8 L 123.0 334.5 L 123.1 333.9 L 122.9 333.6 L 122.5 333.0 L 121.9 331.6 L 121.5 331.0 L 120.9 330.6 L 119.6 330.1 L 119.0 329.7 L 117.2 326.9 L 116.0 325.5 L 115.0 325.4 L 114.9 326.0 L 115.2 326.6 L 115.4 327.1 L 114.8 327.4 L 114.2 327.2 L 112.8 326.2 L 112.1 326.0 L 111.7 325.7 L 110.7 324.4 L 110.4 324.0 L 110.3 323.7 L 110.4 322.6 L 110.3 322.3 L 109.7 322.2 L 109.4 321.9 L 108.9 320.7 L 108.8 319.5 L 109.2 318.4 L 110.2 317.4 L 110.8 316.4 L 111.0 315.0 L 110.8 313.6 L 110.4 312.5 L 109.3 311.4 L 107.8 310.6 L 106.2 310.2 L 104.7 310.1 L 103.0 309.5 L 101.9 308.1 L 98.9 301.4 L 97.9 299.7 L 95.9 297.1 L 92.4 289.0 L 88.8 282.8 L 86.6 280.1 L 83.9 277.8 L 82.7 276.4 L 81.9 274.3 L 80.5 272.0 L 79.6 268.9 L 78.8 269.1 L 78.1 268.6 L 77.1 266.9 L 74.0 264.3 L 70.3 259.8 L 69.0 257.3 L 68.9 256.9 L 68.8 256.4 L 68.9 256.0 L 69.4 255.3 L 69.5 254.9 L 69.2 254.3 L 68.1 252.7 L 64.2 248.3 L 62.0 246.9 L 61.5 246.4 L 60.4 245.1 L 59.1 243.2 L 57.7 241.9 L 56.0 238.8 L 55.4 237.5 L 55.3 236.5 L 55.2 234.7 L 55.0 233.8 L 54.6 233.2 L 53.1 231.6 L 52.2 230.3 L 51.0 227.3 L 50.1 226.0 L 49.6 225.8 L 48.7 225.4 L 48.3 225.2 L 48.1 224.8 L 47.9 224.2 L 47.4 223.2 L 47.2 221.8 L 46.7 221.1 L 44.4 218.6 L 43.6 217.4 L 43.2 216.9 L 42.5 216.6 L 40.2 214.9 L 40.2 215.2 L 39.9 215.2 L 39.4 214.6 L 40.0 214.1 L 41.0 213.7 L 41.8 213.2 L 42.3 213.4 L 42.3 213.1 L 41.8 212.4 L 41.5 212.3 L 40.3 212.0 L 39.9 211.9 L 39.6 211.9 L 39.6 212.2 L 39.3 212.2 L 39.1 211.9 L 38.8 211.6 L 38.5 211.3 L 38.2 211.2 L 37.3 211.2 L 36.9 211.2 L 36.4 210.6 L 34.2 209.2 L 33.7 209.5 L 33.2 209.5 L 32.7 209.5 L 32.8 209.7 L 33.0 210.0 L 33.2 210.2 L 32.8 209.9 L 32.2 209.6 L 31.7 209.4 L 31.1 209.7 L 30.7 210.0 L 29.3 210.4 L 28.9 210.6 L 28.6 210.8 L 28.4 211.2 L 28.1 211.2 L 28.1 210.8 L 27.8 210.8 L 27.2 211.0 L 26.3 210.8 L 25.3 210.8 L 24.7 211.5 L 24.6 211.3 L 24.5 211.3 L 24.3 211.2 L 24.3 210.8 L 24.7 210.8 L 24.7 210.5 L 24.5 210.1 L 24.7 209.9 L 25.2 209.6 L 25.6 209.5 L 25.2 209.3 L 24.7 209.3 L 24.2 209.3 L 23.7 209.5 L 23.7 209.8 L 24.0 209.8 L 24.0 210.2 L 23.5 210.3 L 23.2 210.7 L 22.8 211.5 L 22.6 211.3 L 22.5 211.3 L 22.3 211.2 L 22.1 211.2 L 22.3 210.9 L 22.6 210.6 L 23.0 210.4 L 23.4 210.2 L 23.4 210.0 L 23.4 209.8 L 23.4 209.5 L 22.8 209.5 L 22.2 209.6 L 21.9 209.9 L 21.8 210.5 L 21.6 210.3 L 21.5 210.3 L 21.4 210.4 L 21.2 210.5 L 21.2 210.3 L 21.2 210.0 L 21.2 209.8 L 20.9 209.8 L 20.9 210.2 L 20.5 210.2 L 20.3 209.8 L 20.1 209.5 L 19.9 209.6 L 19.6 209.8 L 19.2 209.5 L 19.1 209.4 L 18.8 209.0 L 18.6 208.8 L 18.3 208.2 L 18.2 208.3 L 18.0 208.4 L 17.8 208.6 L 17.7 208.8 L 17.1 208.4 L 16.9 208.6 L 16.9 209.1 L 16.7 209.5 L 16.4 209.7 L 15.7 209.9 L 15.4 210.2 L 15.4 210.5 L 16.4 211.2 L 16.4 211.5 L 16.1 211.6 L 16.0 211.6 L 15.9 211.8 L 15.8 211.9 L 15.4 211.5 L 15.2 212.4 L 15.2 213.0 L 14.9 213.4 L 13.9 213.6 L 13.9 213.3 L 14.0 213.3 L 14.1 213.3 L 14.2 213.2 L 13.9 212.9 L 13.7 212.2 L 13.6 211.5 L 13.5 210.3 L 13.2 210.0 L 12.1 210.4 L 12.3 209.8 L 12.0 209.5 L 12.7 208.6 L 13.1 208.2 L 13.5 208.0 L 13.5 207.8 L 13.8 207.6 L 14.2 207.3 L 14.5 207.1 L 14.2 206.8 L 14.3 206.5 L 14.5 206.3 L 14.8 206.2 L 15.1 206.1 L 15.1 206.4 L 15.0 206.4 L 14.9 206.4 L 14.8 206.4 L 15.3 206.7 L 15.7 206.8 L 15.9 206.6 L 16.1 206.1 L 15.8 206.1 L 15.8 205.8 L 15.5 205.5 L 15.6 205.2 L 15.9 204.9 L 16.4 204.8 L 16.4 204.4 L 16.3 204.0 L 16.7 201.7 L 16.9 201.8 L 17.2 202.0 L 17.4 202.1 L 17.4 201.9 L 17.4 201.4 L 17.1 201.6 L 17.0 201.7 L 16.7 201.4 L 17.6 200.5 L 18.6 198.9 L 19.3 197.1 L 19.8 194.8 L 20.7 193.5 L 21.0 192.1 L 21.4 191.2 L 22.7 189.1 L 22.4 186.9 L 22.2 184.5 L 21.5 182.3 L 22.4 179.3 L 23.0 177.7 L 23.7 176.4 L 23.7 176.1 L 23.4 176.1 L 24.2 174.8 L 24.3 174.2 L 24.0 173.7 L 24.0 173.4 L 24.6 171.9 L 24.5 171.5 L 24.5 171.5 L 28.4 171.4 L 30.0 171.1 L 31.6 171.2 L 35.4 172.0 L 42.0 172.6 L 43.1 172.4 L 43.9 172.0 L 45.5 170.6 L 47.1 169.8 L 49.1 169.3 L 58.6 167.6 L 64.8 167.2 L 68.4 166.6 L 71.4 166.6 L 80.5 168.6 L 81.6 169.1 L 83.7 170.5 L 85.2 171.7 L 97.1 186.3 L 97.4 186.6 L 97.7 186.8 L 99.7 187.3 L 100.8 187.4 L 101.5 187.4 L 106.6 185.6 L 117.7 183.3 L 121.4 183.3 L 124.0 183.7 L 131.1 185.9 L 134.9 186.6 L 142.9 187.0 L 144.2 186.8 L 145.3 186.2 L 146.0 185.4 L 146.6 184.4 L 148.5 179.9 L 149.0 178.9 L 149.7 177.9 L 150.7 177.1 L 153.8 175.2 L 156.6 172.7 L 157.7 172.3 L 158.7 172.5 L 159.5 173.2 L 160.0 174.2 L 160.2 175.3 L 159.8 183.2 L 159.9 187.5 L 160.3 190.4 L 160.8 192.5 L 161.5 194.2 L 162.0 195.2 L 162.7 196.2 L 163.6 197.2 L 166.6 199.6 L 168.8 200.7 L 173.9 202.4 L 176.7 202.9 L 186.0 203.8 L 187.7 203.8 L 189.2 203.3 L 190.4 202.7 L 191.9 202.3 L 193.0 202.6 L 194.5 203.4 L 195.5 203.8 L 196.4 203.9 L 198.4 203.8 L 199.7 206.8 L 200.4 207.5 L 201.5 208.2 L 202.6 208.3 L 203.7 208.1 L 204.9 207.7 L 209.7 205.4 L 211.1 205.0 L 212.7 204.8 L 213.8 204.9 L 214.7 205.1 L 215.3 205.4 L 217.1 206.8 L 217.9 207.8 L 218.7 208.3 L 219.8 208.7 L 234.7 212.0 L 237.3 212.9 L 239.0 213.8 L 240.0 214.9 L 240.2 215.2 L 241.2 216.1 L 242.6 217.1 L 245.4 218.3 L 250.9 222.6 L 253.6 225.1 L 254.2 226.2 L 254.7 227.2 L 259.7 246.5 L 260.2 247.5 L 261.0 248.4 L 261.7 249.1 L 263.5 250.2 L 269.1 253.1 L 270.1 253.9 L 271.1 255.1 L 271.3 256.1 L 271.2 257.1 L 270.8 258.1 L 270.0 259.1 L 269.2 260.1 L 263.5 264.8 L 261.4 267.5 L 260.0 270.2 L 257.3 278.1 L 256.4 279.7 L 255.6 280.7 L 254.9 281.2 L 253.4 279.0 L 252.6 278.4 L 251.5 277.8 L 250.5 277.6 L 231.2 280.5 L 226.6 280.5 L 224.3 280.2 L 222.5 279.7 L 216.9 275.6 L 211.0 273.5 L 209.4 272.7 L 208.3 271.8 L 207.6 269.8 L 207.1 268.8 L 206.0 268.0 L 205.1 267.9 L 204.6 268.4 L 204.5 269.3 L 204.7 270.3 L 204.8 271.2 L 204.6 272.0 L 203.5 272.5 L 202.4 272.4 L 201.3 272.1 L 197.8 270.5 L 196.3 270.1 L 195.2 270.0 L 194.2 270.2 L 193.5 270.5 L 189.4 273.7 L 188.2 274.4 L 186.7 274.7 L 185.8 274.5 L 185.3 273.7 L 185.3 272.8 L 185.5 271.7 L 185.5 270.7 L 185.1 269.8 L 184.3 269.0 L 181.5 267.3 L 180.8 266.5 L 180.4 265.6 L 180.3 264.8 L 180.3 264.5 L 180.4 264.3 L 180.4 264.0 L 180.3 263.4 L 179.9 262.7 L 179.1 262.2 L 178.1 261.8 L 177.1 261.7 L 172.4 261.5 L 170.4 261.1 L 169.1 260.5 L 168.0 259.6 L 165.5 255.9 L 164.5 254.2 L 163.6 252.2 L 162.3 247.6 L 161.9 246.8 L 161.3 246.0 L 160.1 245.1 L 159.2 244.9 L 158.4 244.9 L 149.7 249.4 L 148.7 249.7 L 147.6 249.9 L 146.6 249.9 L 144.6 249.5 L 143.3 249.0 L 139.3 246.6 L 137.3 245.8 L 135.8 245.5 L 134.6 245.6 L 133.5 245.9 L 121.6 251.2 L 116.3 252.5 L 115.3 252.9 L 114.5 253.7 L 114.2 254.5 L 114.4 255.3 L 115.2 255.8 L 116.2 255.9 L 119.2 255.4 L 120.1 255.3 L 120.6 255.4 L 121.5 255.7 L 122.3 256.2 L 123.0 257.0 L 123.4 257.5 L 123.8 258.4 L 124.5 261.4 L 124.6 262.7 L 124.5 265.4 L 123.5 272.1 L 123.6 274.2 L 123.8 275.4 L 124.1 276.4 L 124.6 277.5 L 125.2 278.5 L 126.0 279.5 L 127.0 280.4 L 128.0 281.0 L 129.1 281.5 L 134.4 283.0 L 135.4 283.5 L 136.2 284.4 L 136.7 285.6 L 136.8 286.8 L 136.5 287.8 L 136.2 288.6 L 133.3 293.0 L 132.5 295.0 L 132.3 296.0 L 132.2 297.1 L 132.3 298.1 L 132.6 299.1 L 135.3 304.3 L 136.0 306.3 L 136.4 308.3 L 136.7 309.2 L 137.1 309.8 L 137.8 309.6 L 139.5 308.3 L 140.5 307.9 L 141.5 308.1 L 149.8 312.6 L 150.5 313.2 L 150.8 313.4 L 150.9 313.6 L 151.6 316.3 L 152.1 317.4 L 152.6 318.4 L 153.4 319.3 L 159.4 324.1 L 160.3 325.1 L 160.9 326.1 L 161.7 327.4 L 163.1 331.2 L 164.7 337.2 L 165.1 338.1 L 165.3 338.3 L 165.6 338.4 L 166.3 338.6 L 169.2 338.7 L 170.2 338.9 L 170.8 339.3 L 171.4 339.9 L 171.8 340.7 L 171.9 341.7 L 170.2 352.9 L 170.8 369.1 L 170.6 369.8 L 170.2 370.8 L 169.3 372.0 L 168.2 372.9 L 167.1 373.4 L 165.9 373.6 L 163.7 373.5 L 161.6 373.1 L 160.5 373.1 L 159.5 373.2 L 158.5 373.8 L 157.5 374.8 L 156.3 376.4 L 155.2 377.4 L 154.0 378.2 L 152.9 378.6 L 151.9 378.8 L 150.1 379.1 L 146.3 379.1 L 145.4 379.3 L 144.4 379.8 L 143.7 380.5 L 143.2 381.4 L 142.9 382.3 L 142.3 385.2 L 142.2 385.5 Z M 125.7 342.2 L 126.2 342.6 L 126.4 342.8 L 126.3 342.8 L 126.1 342.7 L 125.8 342.7 L 125.7 342.9 L 125.9 343.2 L 125.5 343.2 L 124.6 342.6 L 124.4 342.0 L 124.5 341.7 L 124.0 341.7 L 123.5 341.8 L 123.1 341.4 L 122.9 340.7 L 122.5 340.7 L 122.0 341.1 L 121.9 340.7 L 122.2 339.8 L 122.7 339.3 L 123.2 339.3 L 123.9 339.4 L 124.4 339.7 L 124.9 340.7 L 125.2 340.7 L 125.3 340.3 L 125.5 340.6 L 125.7 342.2 Z M 121.8 342.2 L 122.5 342.2 L 122.7 342.4 L 121.8 342.9 L 121.5 343.2 L 121.0 343.7 L 120.5 344.6 L 119.8 345.1 L 118.8 344.4 L 118.0 343.5 L 117.1 342.9 L 115.3 340.9 L 115.1 340.8 L 115.0 340.5 L 115.0 340.3 L 115.1 340.4 L 115.2 340.3 L 115.1 340.0 L 114.6 339.5 L 114.1 338.8 L 114.1 338.4 L 114.6 338.5 L 115.1 338.9 L 115.9 339.9 L 116.3 340.2 L 117.1 340.7 L 118.8 341.3 L 119.5 341.5 L 120.1 341.6 L 120.6 341.8 L 120.8 342.2 L 119.8 342.2 L 119.7 342.9 L 120.0 343.4 L 120.6 343.3 L 121.1 342.7 L 121.8 342.2 Z M 117.5 336.6 L 117.0 336.5 L 116.4 335.9 L 116.5 335.2 L 117.1 334.8 L 117.8 334.9 L 118.3 335.4 L 118.3 336.0 L 117.8 336.4 L 117.5 336.6 Z M 114.7 338.3 L 114.3 338.0 L 114.1 338.0 L 113.9 337.9 L 113.6 337.5 L 113.6 337.0 L 113.2 336.9 L 112.5 336.8 L 112.4 336.6 L 112.6 336.7 L 112.6 336.5 L 112.2 335.9 L 111.5 335.5 L 110.6 335.5 L 110.2 335.8 L 110.0 335.9 L 109.7 336.1 L 109.7 335.6 L 110.2 334.9 L 110.9 334.7 L 111.7 335.0 L 114.0 336.5 L 114.3 336.9 L 114.5 337.4 L 115.2 337.8 L 116.0 338.1 L 117.0 338.7 L 118.6 340.0 L 119.1 340.5 L 119.0 340.7 L 118.8 340.8 L 118.9 341.0 L 118.6 340.9 L 117.9 340.4 L 117.3 340.0 L 116.8 339.9 L 116.6 339.6 L 116.4 339.0 L 115.9 338.8 L 115.6 338.9 L 115.2 338.8 L 114.7 338.3 Z M 119.9 335.8 L 119.8 334.4 L 119.7 334.1 L 119.7 333.5 L 120.0 333.1 L 120.5 333.0 L 120.9 333.2 L 121.1 333.6 L 121.1 334.1 L 121.0 334.5 L 120.8 334.5 L 120.5 334.3 L 120.5 334.3 L 120.6 334.7 L 120.6 334.9 L 120.5 334.8 L 120.8 335.5 L 121.1 336.8 L 120.9 337.3 L 120.4 336.5 L 120.1 336.3 L 119.9 335.8 Z M 109.8 334.7 L 109.7 335.0 L 109.5 335.5 L 109.1 335.8 L 108.8 335.6 L 108.1 335.2 L 104.4 333.4 L 103.4 333.1 L 103.1 333.8 L 102.7 333.6 L 101.8 332.8 L 101.2 332.1 L 100.9 331.1 L 101.3 330.2 L 102.4 329.1 L 102.9 328.5 L 103.3 328.2 L 103.4 328.5 L 103.1 329.1 L 102.3 330.2 L 102.4 330.7 L 102.7 331.1 L 103.1 331.3 L 103.3 331.3 L 103.6 331.4 L 103.8 331.8 L 104.2 332.0 L 104.6 332.1 L 105.8 333.3 L 106.4 333.7 L 107.0 333.8 L 107.4 333.7 L 107.5 333.8 L 107.5 334.1 L 107.7 334.5 L 108.1 334.7 L 108.5 334.7 L 108.6 334.6 L 108.4 334.6 L 108.5 334.4 L 108.7 334.2 L 109.1 334.2 L 109.8 334.7 Z M 103.3 326.8 L 103.3 326.4 L 103.2 325.4 L 103.3 323.3 L 104.0 321.7 L 105.2 320.6 L 105.5 320.5 L 104.9 321.1 L 104.4 321.8 L 104.0 322.7 L 103.9 323.6 L 104.3 324.5 L 105.2 325.3 L 105.5 325.4 L 105.8 325.5 L 105.8 325.8 L 105.4 326.5 L 105.3 327.1 L 105.3 327.4 L 105.4 327.7 L 105.7 327.9 L 106.3 327.8 L 106.4 327.9 L 106.2 328.3 L 105.7 328.5 L 105.1 328.4 L 104.2 327.7 L 103.7 327.4 L 103.3 326.8 Z M 200.6 440.7 L 200.5 439.7 L 200.3 438.3 L 200.0 437.3 L 199.9 436.4 L 199.2 435.6 L 198.8 435.0 L 198.7 434.2 L 198.6 433.4 L 197.6 434.0 L 197.1 433.7 L 196.7 433.7 L 196.8 434.5 L 197.2 434.9 L 198.4 435.4 L 198.4 435.7 L 196.8 435.6 L 195.8 434.6 L 195.8 432.2 L 193.7 429.6 L 192.6 426.3 L 192.3 425.1 L 192.1 423.9 L 191.8 422.8 L 191.0 421.9 L 190.6 421.7 L 190.1 421.5 L 189.3 421.3 L 188.9 420.8 L 188.7 420.1 L 188.3 419.2 L 187.7 418.5 L 187.0 418.3 L 186.2 418.1 L 185.6 417.7 L 185.1 417.4 L 184.7 416.6 L 183.9 415.7 L 183.6 415.4 L 182.8 414.8 L 181.8 414.6 L 181.1 414.5 L 180.0 413.7 L 179.4 413.3 L 178.5 412.5 L 177.6 411.4 L 176.6 410.7 L 175.9 410.0 L 174.5 408.7 L 174.1 408.5 L 173.7 408.4 L 173.3 408.6 L 172.9 408.8 L 171.9 408.1 L 171.1 407.5 L 169.2 406.4 L 167.8 405.3 L 168.1 404.7 L 168.9 404.1 L 170.0 404.0 L 169.6 403.5 L 168.9 403.7 L 168.0 404.2 L 167.7 403.5 L 168.2 402.7 L 168.4 401.9 L 167.9 401.7 L 167.6 402.1 L 167.0 402.2 L 166.7 402.7 L 167.0 403.0 L 167.2 403.4 L 167.2 404.0 L 167.3 404.5 L 167.0 404.8 L 166.0 404.4 L 164.6 404.7 L 162.5 403.2 L 161.8 402.6 L 160.0 401.2 L 159.6 400.2 L 159.0 399.8 L 158.2 399.4 L 157.4 399.0 L 156.7 398.4 L 155.8 397.8 L 154.7 397.8 L 154.2 397.8 L 153.5 398.3 L 153.3 398.9 L 153.6 399.9 L 151.6 400.0 L 151.1 399.2 L 149.7 398.6 L 148.7 398.9 L 147.7 397.9 L 147.0 396.8 L 146.0 395.4 L 144.4 394.0 L 143.8 392.4 L 144.3 391.4 L 144.6 391.5 L 145.5 392.1 L 145.9 391.3 L 145.6 390.4 L 142.2 385.5 L 142.3 385.2 L 142.9 382.3 L 143.2 381.4 L 143.7 380.5 L 144.4 379.8 L 145.4 379.3 L 146.3 379.1 L 150.1 379.1 L 151.9 378.8 L 152.9 378.6 L 154.0 378.2 L 155.2 377.4 L 156.3 376.4 L 157.5 374.8 L 158.5 373.8 L 159.5 373.2 L 160.5 373.1 L 161.6 373.1 L 163.7 373.5 L 165.9 373.6 L 167.1 373.4 L 168.2 372.9 L 169.3 372.0 L 170.2 370.8 L 170.6 369.8 L 170.8 369.1 L 170.2 352.9 L 171.9 341.7 L 171.8 340.7 L 171.4 339.9 L 170.8 339.3 L 170.2 338.9 L 169.2 338.7 L 166.3 338.6 L 165.6 338.4 L 165.3 338.3 L 165.1 338.1 L 164.7 337.2 L 163.1 331.2 L 161.7 327.4 L 160.9 326.1 L 160.3 325.1 L 159.4 324.1 L 153.4 319.3 L 152.6 318.4 L 152.1 317.4 L 151.6 316.3 L 150.9 313.6 L 150.8 313.4 L 150.5 313.2 L 149.8 312.6 L 141.5 308.1 L 140.5 307.9 L 139.5 308.3 L 137.8 309.6 L 137.1 309.8 L 136.7 309.2 L 136.4 308.3 L 136.0 306.3 L 135.3 304.3 L 132.6 299.1 L 132.3 298.1 L 132.2 297.1 L 132.3 296.0 L 132.5 295.0 L 133.3 293.0 L 136.2 288.6 L 136.5 287.8 L 136.8 286.8 L 136.7 285.6 L 136.2 284.4 L 135.4 283.5 L 134.4 283.0 L 129.1 281.5 L 128.0 281.0 L 127.0 280.4 L 126.0 279.5 L 125.2 278.5 L 124.6 277.5 L 124.1 276.4 L 123.8 275.4 L 123.6 274.2 L 123.5 272.1 L 124.5 265.4 L 124.6 262.7 L 124.5 261.4 L 123.8 258.4 L 123.4 257.5 L 123.0 257.0 L 122.3 256.2 L 121.5 255.7 L 120.6 255.4 L 120.1 255.3 L 119.2 255.4 L 116.2 255.9 L 115.2 255.8 L 114.4 255.3 L 114.2 254.5 L 114.5 253.7 L 115.3 252.9 L 116.3 252.5 L 121.6 251.2 L 133.5 245.9 L 134.6 245.6 L 135.8 245.5 L 137.3 245.8 L 139.3 246.6 L 143.3 249.0 L 144.6 249.5 L 146.6 249.9 L 147.6 249.9 L 148.7 249.7 L 149.7 249.4 L 158.4 244.9 L 159.2 244.9 L 160.1 245.1 L 161.3 246.0 L 161.9 246.8 L 162.3 247.6 L 163.6 252.2 L 164.5 254.2 L 165.5 255.9 L 168.0 259.6 L 169.1 260.5 L 170.4 261.1 L 172.4 261.5 L 177.1 261.7 L 178.1 261.8 L 179.1 262.2 L 179.9 262.7 L 180.3 263.4 L 180.4 264.0 L 180.4 264.3 L 180.3 264.5 L 180.3 264.8 L 180.4 265.6 L 180.8 266.5 L 181.5 267.3 L 184.3 269.0 L 185.1 269.8 L 185.5 270.7 L 185.5 271.7 L 185.3 272.8 L 185.3 273.7 L 185.8 274.5 L 186.7 274.7 L 188.2 274.4 L 189.4 273.7 L 193.5 270.5 L 194.2 270.2 L 195.2 270.0 L 196.3 270.1 L 197.8 270.5 L 201.3 272.1 L 202.4 272.4 L 203.5 272.5 L 204.6 272.0 L 204.8 271.2 L 204.7 270.3 L 204.5 269.3 L 204.6 268.4 L 205.1 267.9 L 206.0 268.0 L 207.1 268.8 L 207.6 269.8 L 208.3 271.8 L 209.4 272.7 L 211.0 273.5 L 216.9 275.6 L 222.5 279.7 L 224.3 280.2 L 226.6 280.5 L 231.2 280.5 L 250.5 277.6 L 251.5 277.8 L 252.6 278.4 L 253.4 279.0 L 254.9 281.2 L 255.8 283.3 L 256.0 284.3 L 256.1 285.5 L 256.1 286.6 L 255.7 288.4 L 255.5 289.0 L 253.8 291.9 L 253.2 293.4 L 253.3 294.6 L 253.8 295.7 L 254.6 296.4 L 255.6 296.8 L 256.7 296.9 L 258.9 296.5 L 260.0 296.5 L 261.0 297.3 L 261.4 298.3 L 261.6 299.4 L 259.0 315.9 L 259.0 317.4 L 259.2 318.6 L 260.6 324.0 L 261.4 329.0 L 261.0 342.1 L 261.3 343.4 L 261.8 344.6 L 262.4 345.5 L 263.2 346.2 L 263.7 346.6 L 264.5 347.0 L 265.5 347.3 L 266.6 347.5 L 267.6 347.4 L 268.7 347.3 L 280.2 343.4 L 282.6 343.0 L 288.1 343.1 L 290.1 342.9 L 291.0 342.7 L 291.9 342.5 L 292.6 342.2 L 293.4 341.8 L 294.3 341.1 L 295.2 340.3 L 298.6 336.2 L 299.7 335.3 L 300.9 334.6 L 302.5 334.0 L 303.8 333.7 L 311.8 333.4 L 324.8 335.3 L 328.8 336.4 L 329.9 336.8 L 336.0 338.2 L 338.1 338.9 L 339.0 339.5 L 339.7 340.5 L 340.1 341.7 L 340.2 342.8 L 339.3 355.6 L 339.5 356.7 L 339.9 357.8 L 340.8 359.2 L 341.8 360.0 L 342.9 360.6 L 348.9 362.1 L 349.7 362.5 L 350.2 362.8 L 350.3 362.9 L 351.1 364.3 L 351.8 366.2 L 354.3 375.5 L 355.2 377.5 L 355.8 378.4 L 356.5 379.1 L 360.6 382.0 L 360.6 383.7 L 360.0 385.9 L 359.4 387.3 L 359.3 387.5 L 357.2 390.2 L 356.5 391.4 L 356.2 392.2 L 356.1 392.9 L 356.2 393.3 L 356.9 394.9 L 356.9 396.0 L 356.7 397.9 L 355.9 401.7 L 355.4 410.1 L 355.5 414.6 L 349.4 413.7 L 346.5 413.9 L 345.5 414.4 L 344.5 415.0 L 343.9 415.9 L 343.7 416.9 L 343.8 417.9 L 345.0 421.2 L 345.2 422.2 L 345.3 423.2 L 345.2 425.4 L 344.9 426.6 L 344.3 427.9 L 343.0 429.8 L 341.9 430.9 L 340.8 431.7 L 332.5 435.2 L 326.5 438.6 L 324.5 440.1 L 323.0 441.6 L 322.6 442.8 L 322.8 443.8 L 323.7 444.6 L 324.7 445.4 L 329.7 448.1 L 330.5 448.9 L 330.8 450.0 L 330.3 451.3 L 329.4 452.3 L 328.3 452.9 L 323.0 454.8 L 321.7 455.6 L 320.3 456.8 L 313.8 463.1 L 300.6 473.4 L 298.8 475.4 L 295.5 480.5 L 294.3 481.8 L 293.2 482.3 L 292.0 482.3 L 284.9 480.2 L 283.8 480.0 L 282.4 480.3 L 280.5 481.5 L 275.8 485.4 L 274.8 486.0 L 274.6 486.1 L 273.4 486.4 L 272.4 486.5 L 271.3 486.5 L 268.3 486.0 L 268.1 486.0 L 267.2 485.4 L 266.6 484.6 L 266.4 483.6 L 266.6 482.6 L 267.0 480.7 L 267.3 478.5 L 267.3 477.5 L 267.0 476.4 L 266.6 475.4 L 265.9 474.5 L 265.0 473.6 L 264.1 473.0 L 262.7 472.3 L 259.7 471.4 L 258.8 471.0 L 258.1 470.2 L 258.0 469.2 L 258.2 468.2 L 260.8 462.3 L 261.0 461.4 L 261.3 459.1 L 261.3 457.6 L 261.1 456.7 L 260.8 455.7 L 260.3 454.9 L 259.4 454.2 L 258.4 453.9 L 257.4 453.8 L 253.1 454.4 L 243.2 457.4 L 239.7 458.0 L 238.6 457.6 L 238.1 456.8 L 238.0 454.7 L 237.7 453.8 L 237.2 453.0 L 236.4 452.5 L 235.0 452.4 L 230.0 453.3 L 228.2 453.5 L 226.7 453.2 L 225.6 452.5 L 224.5 451.6 L 220.9 447.4 L 217.2 444.2 L 216.6 443.5 L 214.6 440.5 L 213.7 439.6 L 212.5 439.3 L 211.1 439.4 L 207.8 440.1 L 202.0 440.6 L 200.6 440.7 Z M 337.5 701.8 L 336.9 701.1 L 336.6 700.5 L 336.4 699.9 L 336.2 699.6 L 335.8 699.5 L 335.6 699.2 L 335.8 698.4 L 334.8 698.3 L 333.9 698.0 L 334.1 697.8 L 334.2 697.7 L 334.3 697.5 L 334.5 697.4 L 334.2 696.8 L 333.8 696.5 L 333.3 696.5 L 332.7 696.7 L 333.0 696.2 L 333.2 695.8 L 333.2 695.3 L 333.0 695.0 L 333.3 694.3 L 333.0 694.0 L 332.4 693.9 L 331.7 694.0 L 331.8 693.3 L 331.7 692.4 L 331.3 691.4 L 330.9 690.8 L 330.7 690.2 L 330.4 688.3 L 330.3 687.9 L 330.2 687.5 L 330.1 684.9 L 330.0 684.6 L 329.9 684.4 L 329.6 684.2 L 329.3 684.2 L 329.1 684.0 L 329.0 683.6 L 328.9 683.1 L 328.9 682.8 L 327.2 681.7 L 326.9 681.3 L 326.9 680.8 L 326.6 680.2 L 326.3 679.7 L 325.6 679.4 L 325.3 679.1 L 325.1 678.9 L 325.0 678.8 L 324.7 678.9 L 324.2 679.4 L 324.1 679.5 L 323.6 679.3 L 323.0 679.0 L 322.6 678.6 L 322.2 678.1 L 320.9 675.3 L 320.4 674.6 L 319.8 673.9 L 319.5 673.4 L 319.5 672.7 L 319.6 671.7 L 320.7 668.5 L 320.9 667.5 L 321.0 667.1 L 321.3 666.9 L 321.3 666.6 L 320.9 665.9 L 320.7 665.9 L 319.7 665.3 L 319.6 665.3 L 317.7 664.8 L 317.2 663.3 L 317.2 663.0 L 316.3 661.8 L 316.1 661.6 L 316.1 661.1 L 316.2 660.6 L 316.4 659.6 L 316.7 659.0 L 316.9 658.7 L 317.1 658.3 L 317.2 657.4 L 317.4 656.4 L 318.0 655.2 L 317.6 654.4 L 316.7 653.9 L 315.8 653.5 L 313.8 652.9 L 313.0 652.3 L 312.5 650.9 L 311.8 649.9 L 311.7 649.4 L 311.7 648.9 L 312.0 647.7 L 312.0 647.3 L 311.7 646.4 L 311.7 645.9 L 311.5 645.4 L 310.6 645.0 L 310.4 644.5 L 310.2 643.5 L 309.7 643.0 L 309.0 642.6 L 307.8 641.6 L 307.8 641.4 L 307.9 640.8 L 307.8 640.3 L 307.3 639.5 L 307.2 639.1 L 307.2 638.6 L 306.9 637.8 L 306.9 637.3 L 307.2 636.8 L 307.7 636.4 L 307.9 636.0 L 307.6 635.6 L 307.7 635.1 L 307.6 634.6 L 307.3 634.1 L 307.2 633.6 L 303.3 632.1 L 302.2 631.5 L 299.8 629.1 L 298.7 628.5 L 298.7 628.2 L 299.2 628.2 L 300.3 628.8 L 300.6 626.8 L 300.4 624.4 L 300.1 623.3 L 298.0 620.2 L 297.1 619.6 L 294.7 619.3 L 293.8 619.3 L 293.3 619.8 L 293.9 621.1 L 293.2 620.5 L 292.6 619.4 L 292.2 618.5 L 292.2 618.0 L 291.5 617.6 L 289.6 614.8 L 288.2 613.9 L 287.9 613.6 L 287.9 613.3 L 288.5 612.0 L 288.2 611.1 L 287.7 610.6 L 286.3 609.9 L 284.5 608.9 L 284.1 608.7 L 283.7 608.1 L 283.3 607.9 L 282.9 607.7 L 281.7 606.0 L 281.3 605.8 L 280.2 605.6 L 279.8 605.5 L 278.9 605.3 L 278.0 604.7 L 275.9 603.0 L 274.2 601.1 L 274.5 600.4 L 273.7 599.9 L 272.5 599.5 L 271.1 599.3 L 270.8 599.1 L 270.4 598.5 L 269.7 597.8 L 269.3 597.3 L 269.3 597.1 L 268.8 596.8 L 267.3 595.4 L 266.6 595.1 L 265.6 595.1 L 264.4 595.3 L 263.5 595.6 L 263.1 596.1 L 262.0 595.6 L 260.0 594.5 L 259.0 594.0 L 259.0 594.6 L 259.3 595.0 L 259.7 595.2 L 260.1 595.6 L 260.3 595.7 L 260.7 596.0 L 261.0 596.3 L 260.7 596.4 L 259.9 596.2 L 255.4 593.4 L 254.7 592.9 L 254.1 592.6 L 253.2 592.3 L 252.3 591.9 L 251.6 590.4 L 250.8 589.6 L 248.3 587.7 L 247.1 586.5 L 244.3 582.0 L 243.4 581.2 L 243.4 580.9 L 243.9 580.9 L 244.2 580.8 L 244.5 580.6 L 244.7 580.2 L 244.0 580.1 L 243.4 579.7 L 242.3 578.7 L 242.0 578.1 L 241.7 576.7 L 241.5 576.2 L 240.0 574.4 L 239.8 573.6 L 240.6 572.4 L 239.0 571.9 L 238.3 571.8 L 238.4 572.2 L 238.7 572.4 L 238.9 572.6 L 239.3 572.8 L 238.4 572.5 L 237.3 571.9 L 236.7 571.2 L 237.1 570.4 L 236.6 570.2 L 236.4 569.9 L 236.5 569.5 L 236.7 569.1 L 236.9 569.5 L 237.3 569.7 L 237.8 569.9 L 238.3 570.1 L 238.1 569.5 L 238.0 569.2 L 238.0 568.9 L 237.9 568.4 L 237.7 568.4 L 237.4 568.5 L 237.1 568.4 L 236.4 567.5 L 236.2 567.5 L 236.1 568.4 L 235.1 567.8 L 233.8 566.7 L 232.8 565.5 L 232.9 564.4 L 233.1 564.6 L 233.5 564.9 L 233.8 565.0 L 233.9 564.7 L 233.7 564.1 L 233.5 563.9 L 233.1 563.8 L 232.8 563.5 L 232.3 563.3 L 231.8 563.4 L 231.3 563.6 L 230.9 563.7 L 230.9 563.5 L 229.6 561.5 L 229.3 560.8 L 229.2 559.9 L 229.1 558.8 L 229.0 558.3 L 228.3 557.9 L 228.2 557.4 L 228.1 556.8 L 228.0 556.6 L 227.7 556.5 L 225.7 555.1 L 225.2 554.6 L 224.9 553.2 L 224.5 552.3 L 224.4 551.7 L 224.5 551.4 L 224.9 550.8 L 225.0 550.5 L 224.7 549.8 L 223.0 547.1 L 222.3 546.7 L 220.9 544.4 L 224.5 541.2 L 225.1 540.0 L 225.1 538.5 L 224.8 537.0 L 224.1 536.3 L 224.1 536.0 L 224.6 535.6 L 224.5 534.9 L 223.7 533.3 L 223.2 534.3 L 222.7 534.5 L 222.2 533.9 L 221.8 532.9 L 222.2 532.6 L 221.4 531.5 L 221.2 530.1 L 221.3 528.5 L 221.2 527.2 L 220.7 525.9 L 220.8 525.1 L 221.7 524.8 L 221.9 524.5 L 222.2 523.9 L 222.2 523.1 L 221.8 522.5 L 221.5 523.5 L 221.2 523.9 L 220.9 524.2 L 220.2 524.2 L 220.1 524.0 L 220.1 523.6 L 219.9 523.2 L 219.6 522.9 L 219.4 522.7 L 219.2 522.6 L 219.0 522.2 L 218.9 521.7 L 218.8 520.9 L 218.7 520.5 L 218.6 520.4 L 218.0 520.1 L 217.9 520.0 L 217.8 519.6 L 217.7 519.4 L 216.1 517.5 L 214.8 514.5 L 213.9 510.4 L 214.0 509.4 L 215.2 509.0 L 216.5 510.6 L 217.4 510.6 L 217.6 509.5 L 217.6 508.5 L 217.7 508.0 L 217.9 507.8 L 218.5 507.4 L 218.7 507.1 L 218.7 506.2 L 219.2 504.2 L 219.3 503.2 L 219.0 503.2 L 218.3 504.9 L 218.0 504.2 L 218.2 503.6 L 218.5 503.1 L 218.7 502.4 L 218.7 500.4 L 219.0 499.0 L 220.5 497.3 L 221.0 495.2 L 221.3 494.7 L 221.7 494.3 L 222.2 493.8 L 222.8 492.4 L 223.6 491.6 L 223.7 491.4 L 223.7 490.8 L 223.5 490.2 L 223.0 489.9 L 222.5 490.0 L 222.1 490.5 L 221.8 491.9 L 221.5 492.4 L 220.4 492.6 L 220.3 491.2 L 220.9 489.2 L 220.6 486.5 L 220.9 483.7 L 220.6 482.4 L 220.2 481.7 L 218.9 480.0 L 217.7 477.2 L 216.8 475.8 L 216.5 475.0 L 216.6 474.4 L 217.8 473.3 L 217.7 472.9 L 215.5 470.4 L 214.6 469.7 L 214.2 470.0 L 214.4 470.2 L 215.2 471.1 L 215.5 471.5 L 215.6 472.0 L 215.7 472.5 L 215.8 473.0 L 216.1 473.5 L 215.8 473.9 L 215.2 472.5 L 213.9 470.5 L 212.6 469.1 L 210.2 464.9 L 210.2 464.2 L 211.6 464.9 L 213.1 468.2 L 213.9 468.5 L 214.4 468.8 L 214.9 468.7 L 215.2 468.3 L 215.5 467.8 L 215.0 467.2 L 214.2 465.7 L 213.7 465.4 L 213.4 465.3 L 213.0 464.9 L 212.7 464.4 L 212.6 463.9 L 212.2 463.1 L 211.3 462.7 L 210.2 462.5 L 209.5 462.1 L 208.5 462.2 L 207.8 461.5 L 206.9 459.4 L 207.4 458.9 L 207.8 458.2 L 208.1 457.5 L 208.2 456.8 L 208.0 455.4 L 207.8 454.6 L 207.8 454.0 L 207.2 453.8 L 206.8 454.5 L 206.2 453.5 L 205.4 452.4 L 204.6 450.7 L 203.8 449.8 L 203.4 448.7 L 202.8 447.9 L 202.7 447.3 L 202.3 446.4 L 202.3 445.7 L 202.0 444.2 L 201.3 443.1 L 200.8 441.7 L 200.6 440.7 L 202.0 440.6 L 207.8 440.1 L 211.1 439.4 L 212.5 439.3 L 213.7 439.6 L 214.6 440.5 L 216.6 443.5 L 217.2 444.2 L 220.9 447.4 L 224.5 451.6 L 225.6 452.5 L 226.7 453.2 L 228.2 453.5 L 230.0 453.3 L 235.0 452.4 L 236.4 452.5 L 237.2 453.0 L 237.7 453.8 L 238.0 454.7 L 238.1 456.8 L 238.6 457.6 L 239.7 458.0 L 243.2 457.4 L 253.1 454.4 L 257.4 453.8 L 258.4 453.9 L 259.4 454.2 L 260.3 454.9 L 260.8 455.7 L 261.1 456.7 L 261.3 457.6 L 261.3 459.1 L 261.0 461.4 L 260.8 462.3 L 258.2 468.2 L 258.0 469.2 L 258.1 470.2 L 258.8 471.0 L 259.7 471.4 L 262.7 472.3 L 264.1 473.0 L 265.0 473.6 L 265.9 474.5 L 266.6 475.4 L 267.0 476.4 L 267.3 477.5 L 267.3 478.5 L 267.0 480.7 L 266.6 482.6 L 266.4 483.6 L 266.6 484.6 L 267.2 485.4 L 268.1 486.0 L 268.3 486.0 L 271.3 486.5 L 272.4 486.5 L 273.4 486.4 L 274.6 486.1 L 274.8 486.0 L 275.8 485.4 L 280.5 481.5 L 282.4 480.3 L 283.8 480.0 L 284.9 480.2 L 292.0 482.3 L 293.2 482.3 L 294.3 481.8 L 295.5 480.5 L 298.8 475.4 L 300.6 473.4 L 313.8 463.1 L 320.3 456.8 L 321.7 455.6 L 323.0 454.8 L 328.3 452.9 L 329.4 452.3 L 330.3 451.3 L 330.8 450.0 L 330.5 448.9 L 329.7 448.1 L 324.7 445.4 L 323.7 444.6 L 322.8 443.8 L 322.6 442.8 L 323.0 441.6 L 324.5 440.1 L 326.5 438.6 L 332.5 435.2 L 340.8 431.7 L 341.9 430.9 L 343.0 429.8 L 344.3 427.9 L 344.9 426.6 L 345.2 425.4 L 345.3 423.2 L 345.2 422.2 L 345.0 421.2 L 343.8 417.9 L 343.7 416.9 L 343.9 415.9 L 344.5 415.0 L 345.5 414.4 L 346.5 413.9 L 349.4 413.7 L 355.5 414.6 L 355.0 419.3 L 355.2 422.4 L 355.5 423.4 L 356.1 424.1 L 356.6 424.5 L 358.3 425.5 L 359.3 426.3 L 360.2 427.2 L 361.1 428.7 L 363.5 436.6 L 364.7 439.1 L 365.2 440.4 L 366.5 447.4 L 372.5 461.4 L 372.9 462.0 L 373.6 462.8 L 374.5 463.5 L 375.5 464.1 L 376.5 464.6 L 377.5 464.9 L 379.2 465.2 L 386.4 465.1 L 396.5 465.9 L 398.6 466.3 L 399.7 466.7 L 400.8 467.3 L 402.1 468.3 L 402.7 469.4 L 402.9 470.4 L 402.8 471.3 L 402.1 473.4 L 401.8 478.4 L 401.8 479.6 L 402.2 480.9 L 403.2 482.7 L 404.2 483.6 L 405.2 484.3 L 407.2 484.9 L 408.3 485.0 L 409.3 484.9 L 414.8 483.5 L 415.8 483.3 L 416.9 483.4 L 422.4 484.4 L 423.4 484.7 L 424.3 485.2 L 424.9 485.9 L 425.0 486.1 L 423.7 493.4 L 423.7 495.4 L 426.0 511.9 L 426.0 512.8 L 425.8 513.9 L 425.5 514.9 L 425.1 515.9 L 424.5 516.9 L 423.1 518.7 L 422.6 519.6 L 422.2 520.6 L 422.1 521.6 L 422.7 529.8 L 422.3 531.9 L 420.5 539.1 L 420.4 540.1 L 420.5 541.1 L 420.8 542.1 L 421.3 543.1 L 433.4 561.1 L 428.5 563.0 L 421.2 567.3 L 419.6 567.8 L 418.2 567.9 L 415.3 566.9 L 414.1 566.7 L 412.7 566.6 L 410.7 566.8 L 409.2 567.3 L 406.4 568.5 L 405.5 568.8 L 404.8 568.9 L 401.9 568.9 L 400.2 569.3 L 398.9 569.8 L 397.8 570.6 L 396.0 572.4 L 394.7 573.5 L 385.5 578.5 L 373.8 589.1 L 372.2 590.2 L 369.7 591.6 L 368.2 592.1 L 366.8 592.2 L 365.8 591.9 L 364.9 591.3 L 364.0 590.5 L 363.2 589.6 L 358.5 579.8 L 357.6 578.4 L 355.0 576.2 L 354.1 575.8 L 353.0 575.7 L 351.9 575.9 L 347.6 578.3 L 346.6 578.8 L 345.6 579.1 L 340.7 579.1 L 339.2 579.3 L 337.9 579.7 L 335.6 580.6 L 334.3 581.0 L 333.3 581.0 L 332.7 580.8 L 332.0 580.2 L 331.4 579.3 L 330.8 578.3 L 329.4 574.3 L 328.7 573.3 L 327.7 572.4 L 326.3 571.8 L 325.1 571.6 L 324.0 571.7 L 323.0 572.2 L 322.1 572.9 L 321.4 573.7 L 320.9 574.4 L 320.6 575.0 L 320.4 575.8 L 320.3 576.7 L 320.4 577.8 L 320.8 579.9 L 321.6 582.8 L 321.7 584.3 L 321.7 584.8 L 321.4 586.1 L 318.1 591.9 L 316.8 595.2 L 316.2 596.1 L 315.1 597.1 L 314.0 597.6 L 312.9 597.9 L 308.4 598.7 L 307.0 599.1 L 305.8 599.7 L 304.8 600.5 L 301.3 604.1 L 300.6 605.1 L 300.5 606.0 L 300.8 606.9 L 301.5 607.7 L 302.4 608.2 L 305.9 609.2 L 306.1 609.3 L 306.5 609.7 L 307.1 610.5 L 307.5 611.5 L 307.8 612.5 L 307.9 613.6 L 307.3 618.6 L 307.4 619.7 L 308.2 622.9 L 308.4 623.9 L 308.1 628.0 L 308.1 628.9 L 308.4 629.9 L 308.9 630.9 L 309.6 631.6 L 310.1 632.0 L 313.7 634.0 L 314.8 635.0 L 317.7 638.9 L 318.7 639.7 L 319.8 640.2 L 321.0 640.5 L 322.1 640.5 L 323.2 640.3 L 324.2 640.0 L 325.1 639.6 L 325.9 638.8 L 326.5 637.9 L 326.9 637.0 L 328.0 631.7 L 330.9 623.8 L 332.2 621.7 L 332.7 621.0 L 333.2 620.6 L 334.0 620.2 L 334.9 620.0 L 339.3 620.0 L 340.9 619.8 L 342.2 619.2 L 344.2 618.4 L 346.2 618.3 L 347.1 618.4 L 347.8 618.7 L 348.3 619.1 L 349.0 619.9 L 349.6 620.9 L 349.9 622.0 L 349.9 623.0 L 349.8 624.0 L 348.4 630.4 L 348.4 631.5 L 348.5 632.9 L 348.7 633.8 L 350.7 637.2 L 351.0 638.4 L 351.0 639.6 L 349.4 644.6 L 349.0 645.5 L 348.3 646.4 L 347.5 647.0 L 346.6 647.4 L 345.9 647.6 L 345.3 647.6 L 340.1 647.0 L 339.1 647.1 L 338.1 647.3 L 337.0 647.6 L 335.0 648.8 L 332.7 650.6 L 331.8 651.0 L 330.9 651.0 L 330.0 650.5 L 329.2 649.9 L 328.4 649.5 L 328.0 650.0 L 327.9 650.9 L 327.6 662.4 L 327.8 664.4 L 328.1 665.5 L 328.5 666.5 L 329.0 667.4 L 329.8 668.3 L 330.7 668.8 L 331.6 669.0 L 336.7 668.9 L 338.7 669.1 L 340.7 669.5 L 341.6 669.8 L 342.5 670.4 L 343.3 671.2 L 343.8 672.1 L 347.0 681.9 L 347.3 683.3 L 347.3 684.6 L 347.2 686.0 L 345.5 692.3 L 344.7 694.2 L 344.1 694.9 L 343.3 695.8 L 340.4 697.4 L 339.5 698.0 L 338.8 698.9 L 338.3 699.7 L 337.5 701.8 L 337.5 701.8 L 337.5 701.8 Z M 480.0 334.8 L 480.9 334.7 L 481.8 334.4 L 482.3 333.6 L 482.6 332.7 L 482.9 331.7 L 483.0 330.2 L 482.9 328.5 L 482.5 325.6 L 482.0 323.8 L 481.4 322.4 L 480.1 320.2 L 479.7 319.0 L 479.9 317.6 L 480.5 315.3 L 480.2 313.8 L 480.1 313.5 L 476.6 309.0 L 472.5 302.4 L 471.4 301.1 L 467.7 297.6 L 466.9 296.6 L 466.4 295.6 L 466.2 294.6 L 466.2 293.6 L 467.2 287.2 L 467.2 285.0 L 466.8 282.8 L 466.9 281.7 L 467.8 280.5 L 468.8 280.0 L 469.9 279.6 L 471.8 279.3 L 472.3 279.0 L 473.1 278.3 L 476.5 273.6 L 478.2 271.7 L 480.3 269.9 L 481.4 269.2 L 482.6 268.6 L 484.8 267.8 L 485.9 267.3 L 486.8 266.6 L 487.4 265.8 L 487.8 265.0 L 487.9 264.4 L 488.0 264.2 L 488.0 263.5 L 487.9 262.6 L 487.6 261.6 L 487.2 260.5 L 486.6 259.5 L 485.8 258.5 L 484.9 257.5 L 482.9 256.0 L 480.9 254.6 L 477.9 253.4 L 477.6 252.7 L 477.1 251.0 L 477.0 250.0 L 477.1 248.9 L 477.2 248.0 L 477.7 246.4 L 478.5 244.9 L 479.7 242.9 L 480.9 241.5 L 482.4 240.1 L 483.0 239.7 L 483.1 239.6 L 485.8 238.7 L 486.7 239.4 L 486.9 239.7 L 487.0 239.8 L 487.7 240.6 L 488.5 241.2 L 489.5 241.6 L 490.6 241.7 L 491.8 241.2 L 492.7 240.7 L 494.7 238.1 L 495.1 238.3 L 499.1 241.1 L 501.0 242.8 L 501.8 243.9 L 502.5 245.0 L 503.7 249.3 L 504.3 250.6 L 505.4 252.0 L 506.5 252.9 L 519.6 260.1 L 521.8 260.7 L 525.1 261.0 L 526.2 261.2 L 527.2 261.7 L 528.1 262.5 L 531.0 265.8 L 535.4 269.8 L 537.4 271.1 L 538.4 271.6 L 540.4 272.0 L 548.1 272.2 L 550.1 272.6 L 552.1 273.3 L 555.1 274.9 L 566.5 282.7 L 567.6 283.2 L 568.7 283.5 L 569.8 283.7 L 570.8 283.7 L 577.7 282.5 L 578.9 282.6 L 579.9 282.9 L 580.9 283.5 L 588.6 290.7 L 589.8 292.5 L 590.7 293.4 L 591.6 294.0 L 606.5 299.7 L 607.0 300.1 L 607.7 300.7 L 608.3 301.6 L 608.8 302.5 L 609.1 303.4 L 609.3 305.0 L 610.4 371.1 L 610.8 373.2 L 611.1 374.0 L 611.7 375.0 L 612.6 375.9 L 629.0 387.4 L 640.7 398.8 L 642.5 401.2 L 644.5 404.3 L 646.4 408.6 L 647.5 412.1 L 648.2 418.1 L 648.0 429.1 L 634.8 535.3 L 622.3 632.3 L 616.3 634.0 L 507.8 645.8 L 495.8 645.0 L 491.4 643.9 L 488.9 643.0 L 485.6 641.3 L 472.7 633.2 L 471.9 632.6 L 453.7 615.8 L 449.3 608.3 L 446.6 605.1 L 445.9 603.9 L 445.5 602.4 L 445.5 601.2 L 447.3 592.7 L 448.2 590.8 L 451.0 586.6 L 451.4 585.7 L 451.7 584.7 L 451.7 584.5 L 451.8 583.5 L 451.7 582.6 L 451.4 581.6 L 450.8 580.4 L 446.9 576.2 L 444.2 572.5 L 442.7 570.1 L 440.2 567.2 L 433.4 561.1 L 421.3 543.1 L 420.8 542.1 L 420.5 541.1 L 420.4 540.1 L 420.5 539.1 L 422.3 531.9 L 422.7 529.8 L 422.1 521.6 L 422.2 520.6 L 422.6 519.6 L 423.1 518.7 L 424.5 516.9 L 425.1 515.9 L 425.5 514.9 L 425.8 513.9 L 426.0 512.8 L 426.0 511.9 L 423.7 495.4 L 423.7 493.4 L 425.0 486.1 L 424.9 485.9 L 424.3 485.2 L 423.4 484.7 L 422.4 484.4 L 416.9 483.4 L 415.8 483.3 L 414.8 483.5 L 409.3 484.9 L 408.3 485.0 L 407.2 484.9 L 405.2 484.3 L 404.2 483.6 L 403.2 482.7 L 402.2 480.9 L 401.8 479.6 L 401.8 478.4 L 402.1 473.4 L 402.8 471.3 L 402.9 470.4 L 402.7 469.4 L 402.1 468.3 L 400.8 467.3 L 399.7 466.7 L 398.6 466.3 L 396.5 465.9 L 386.4 465.1 L 379.2 465.2 L 377.5 464.9 L 376.5 464.6 L 375.5 464.1 L 374.5 463.5 L 373.6 462.8 L 372.9 462.0 L 372.5 461.4 L 366.5 447.4 L 365.2 440.4 L 364.7 439.1 L 363.5 436.6 L 361.1 428.7 L 360.2 427.2 L 359.3 426.3 L 358.3 425.5 L 356.6 424.5 L 356.1 424.1 L 355.5 423.4 L 355.2 422.4 L 355.0 419.3 L 355.5 414.6 L 355.4 410.1 L 355.9 401.7 L 356.7 397.9 L 356.9 396.0 L 356.9 394.9 L 356.2 393.3 L 356.1 392.9 L 356.2 392.2 L 356.5 391.4 L 357.2 390.2 L 359.3 387.5 L 359.4 387.3 L 360.0 385.9 L 360.6 383.7 L 360.6 382.0 L 361.5 380.1 L 364.5 375.6 L 365.2 375.0 L 366.4 374.1 L 367.5 373.6 L 368.6 373.4 L 369.6 373.6 L 374.5 376.0 L 376.5 376.8 L 379.8 377.5 L 388.2 378.4 L 390.5 378.4 L 397.1 377.4 L 399.3 377.5 L 402.9 378.5 L 403.8 378.5 L 404.8 378.3 L 405.9 377.8 L 407.0 376.8 L 407.9 375.6 L 408.7 373.8 L 408.7 372.5 L 408.4 371.3 L 407.2 369.3 L 406.7 368.3 L 406.5 367.3 L 406.8 366.1 L 407.4 364.7 L 411.9 359.0 L 416.2 354.7 L 417.4 353.9 L 418.5 353.4 L 434.0 349.9 L 435.8 349.0 L 437.0 348.2 L 439.5 346.0 L 442.7 343.9 L 443.7 342.9 L 444.6 341.6 L 446.3 338.2 L 447.6 336.6 L 448.3 335.9 L 448.9 335.4 L 449.7 334.9 L 450.6 334.5 L 451.6 334.2 L 452.7 334.0 L 454.8 333.9 L 464.7 335.2 L 475.7 334.4 L 480.0 334.8 Z M 477.9 253.4 L 480.9 254.6 L 482.9 256.0 L 484.9 257.5 L 485.8 258.5 L 486.6 259.5 L 487.2 260.5 L 487.6 261.6 L 487.9 262.6 L 488.0 263.5 L 488.0 264.2 L 487.9 264.4 L 487.8 265.0 L 487.4 265.8 L 486.8 266.6 L 485.9 267.3 L 484.8 267.8 L 482.6 268.6 L 481.4 269.2 L 480.3 269.9 L 478.2 271.7 L 476.5 273.6 L 473.1 278.3 L 472.3 279.0 L 471.8 279.3 L 469.9 279.6 L 468.8 280.0 L 467.8 280.5 L 466.9 281.7 L 466.8 282.8 L 467.2 285.0 L 467.2 287.2 L 466.2 293.6 L 466.2 294.6 L 466.4 295.6 L 466.9 296.6 L 467.7 297.6 L 471.4 301.1 L 472.5 302.4 L 476.6 309.0 L 480.1 313.5 L 480.2 313.8 L 480.5 315.3 L 479.9 317.6 L 479.7 319.0 L 480.1 320.2 L 481.4 322.4 L 482.0 323.8 L 482.5 325.6 L 482.9 328.5 L 483.0 330.2 L 482.9 331.7 L 482.6 332.7 L 482.3 333.6 L 481.8 334.4 L 480.9 334.7 L 480.0 334.8 L 475.7 334.4 L 464.7 335.2 L 454.8 333.9 L 452.7 334.0 L 451.6 334.2 L 450.6 334.5 L 449.7 334.9 L 448.9 335.4 L 448.3 335.9 L 447.6 336.6 L 446.3 338.2 L 444.6 341.6 L 443.7 342.9 L 442.7 343.9 L 439.5 346.0 L 437.0 348.2 L 435.8 349.0 L 434.0 349.9 L 418.5 353.4 L 417.4 353.9 L 416.2 354.7 L 411.9 359.0 L 407.4 364.7 L 406.8 366.1 L 406.5 367.3 L 406.7 368.3 L 407.2 369.3 L 408.4 371.3 L 408.7 372.5 L 408.7 373.8 L 407.9 375.6 L 407.0 376.8 L 405.9 377.8 L 404.8 378.3 L 403.8 378.5 L 402.9 378.5 L 399.3 377.5 L 397.1 377.4 L 390.5 378.4 L 388.2 378.4 L 379.8 377.5 L 376.5 376.8 L 374.5 376.0 L 369.6 373.6 L 368.6 373.4 L 367.5 373.6 L 366.4 374.1 L 365.2 375.0 L 364.5 375.6 L 361.5 380.1 L 360.6 382.0 L 356.5 379.1 L 355.8 378.4 L 355.2 377.5 L 354.3 375.5 L 351.8 366.2 L 351.1 364.3 L 350.3 362.9 L 350.2 362.8 L 349.7 362.5 L 348.9 362.1 L 342.9 360.6 L 341.8 360.0 L 340.8 359.2 L 339.9 357.8 L 339.5 356.7 L 339.3 355.6 L 340.2 342.8 L 340.1 341.7 L 339.7 340.5 L 339.0 339.5 L 338.1 338.9 L 336.0 338.2 L 329.9 336.8 L 328.8 336.4 L 330.6 334.8 L 332.4 334.2 L 335.2 333.9 L 336.8 333.5 L 344.2 329.6 L 346.0 328.9 L 347.4 328.5 L 351.9 328.1 L 353.0 327.8 L 353.8 327.1 L 354.1 326.3 L 353.9 325.5 L 353.6 324.9 L 351.5 321.0 L 351.2 320.0 L 351.1 318.9 L 351.3 317.7 L 351.9 316.6 L 353.1 315.4 L 354.2 314.9 L 355.2 314.8 L 356.0 315.0 L 359.6 316.4 L 360.7 316.6 L 361.8 316.7 L 362.7 316.4 L 363.2 315.7 L 363.4 314.8 L 363.4 314.0 L 363.3 313.6 L 362.5 309.6 L 362.4 308.6 L 362.5 307.6 L 362.7 306.6 L 363.5 304.5 L 364.5 302.5 L 365.2 301.7 L 366.1 301.2 L 367.1 301.2 L 368.2 301.3 L 369.3 301.2 L 371.5 300.7 L 372.4 300.2 L 373.1 299.4 L 373.4 298.3 L 374.2 296.6 L 375.5 294.4 L 380.9 288.4 L 393.1 279.0 L 398.7 275.6 L 409.3 271.3 L 410.9 270.2 L 411.9 269.1 L 412.5 268.0 L 414.5 264.1 L 416.1 262.1 L 418.3 260.0 L 421.8 257.9 L 439.4 249.3 L 441.7 248.5 L 442.7 248.2 L 443.8 248.2 L 444.9 248.3 L 445.9 248.7 L 447.0 249.2 L 448.7 250.6 L 452.0 254.0 L 457.9 258.5 L 459.9 259.7 L 461.1 260.0 L 465.9 260.2 L 469.0 260.9 L 470.0 260.9 L 471.0 260.7 L 471.8 260.2 L 472.4 259.7 L 476.0 255.1 L 477.9 253.4 Z M 470.0 260.9 L 469.0 260.9 L 465.9 260.2 L 461.1 260.0 L 459.9 259.7 L 457.9 258.5 L 452.0 254.0 L 448.7 250.6 L 447.0 249.2 L 445.9 248.7 L 444.9 248.3 L 443.8 248.2 L 442.7 248.2 L 441.7 248.5 L 439.4 249.3 L 421.8 257.9 L 418.3 260.0 L 416.1 262.1 L 414.5 264.1 L 412.5 268.0 L 411.9 269.1 L 410.9 270.2 L 409.3 271.3 L 398.7 275.6 L 393.1 279.0 L 380.9 288.4 L 375.5 294.4 L 374.2 296.6 L 373.4 298.3 L 373.1 299.4 L 372.4 300.2 L 371.5 300.7 L 369.3 301.2 L 368.2 301.3 L 367.1 301.2 L 366.1 301.2 L 365.2 301.7 L 364.5 302.5 L 363.5 304.5 L 362.7 306.6 L 362.5 307.6 L 362.4 308.6 L 362.5 309.6 L 363.3 313.6 L 363.4 314.0 L 363.4 314.8 L 363.2 315.7 L 362.7 316.4 L 361.8 316.7 L 360.7 316.6 L 359.6 316.4 L 356.0 315.0 L 355.2 314.8 L 354.2 314.9 L 353.1 315.4 L 351.9 316.6 L 351.3 317.7 L 351.1 318.9 L 351.2 320.0 L 351.5 321.0 L 353.6 324.9 L 353.9 325.5 L 354.1 326.3 L 353.8 327.1 L 353.0 327.8 L 351.9 328.1 L 347.4 328.5 L 346.0 328.9 L 344.2 329.6 L 336.8 333.5 L 335.2 333.9 L 332.4 334.2 L 330.6 334.8 L 328.8 336.4 L 324.8 335.3 L 311.8 333.4 L 303.8 333.7 L 302.5 334.0 L 300.9 334.6 L 299.7 335.3 L 298.6 336.2 L 295.2 340.3 L 294.3 341.1 L 293.4 341.8 L 292.6 342.2 L 291.9 342.5 L 291.0 342.7 L 290.1 342.9 L 288.1 343.1 L 282.6 343.0 L 280.2 343.4 L 268.7 347.3 L 267.6 347.4 L 266.6 347.5 L 265.5 347.3 L 264.5 347.0 L 263.7 346.6 L 263.2 346.2 L 262.4 345.5 L 261.8 344.6 L 261.3 343.4 L 261.0 342.1 L 261.4 329.0 L 260.6 324.0 L 259.2 318.6 L 259.0 317.4 L 259.0 315.9 L 261.6 299.4 L 261.4 298.3 L 261.0 297.3 L 260.0 296.5 L 258.9 296.5 L 256.7 296.9 L 255.6 296.8 L 254.6 296.4 L 253.8 295.7 L 253.3 294.6 L 253.2 293.4 L 253.8 291.9 L 255.5 289.0 L 255.7 288.4 L 256.1 286.6 L 256.1 285.5 L 256.0 284.3 L 255.8 283.3 L 254.9 281.2 L 255.6 280.7 L 256.4 279.7 L 257.3 278.1 L 260.0 270.2 L 261.4 267.5 L 263.5 264.8 L 269.2 260.1 L 270.0 259.1 L 270.8 258.1 L 271.2 257.1 L 271.3 256.1 L 271.1 255.1 L 270.1 253.9 L 269.1 253.1 L 263.5 250.2 L 261.7 249.1 L 261.0 248.4 L 260.2 247.5 L 259.7 246.5 L 254.7 227.2 L 254.2 226.2 L 253.6 225.1 L 250.9 222.6 L 245.4 218.3 L 242.6 217.1 L 241.2 216.1 L 240.2 215.2 L 240.0 214.9 L 239.0 213.8 L 237.3 212.9 L 234.7 212.0 L 219.8 208.7 L 218.7 208.3 L 217.9 207.8 L 217.1 206.8 L 222.2 201.6 L 223.2 200.8 L 224.4 200.1 L 241.9 192.3 L 250.0 190.2 L 267.2 181.0 L 284.7 174.3 L 285.7 174.2 L 288.6 174.8 L 293.9 176.9 L 296.7 177.6 L 297.7 177.6 L 322.3 172.3 L 325.7 171.9 L 327.6 171.9 L 329.1 172.2 L 340.3 175.6 L 341.9 175.8 L 343.2 175.9 L 344.4 175.7 L 350.0 174.3 L 355.0 174.0 L 356.2 174.1 L 372.0 177.6 L 374.1 178.4 L 375.2 179.0 L 376.2 179.8 L 381.8 186.1 L 383.2 187.2 L 384.8 188.1 L 387.1 188.9 L 388.8 189.2 L 390.3 189.1 L 391.7 188.8 L 393.0 188.3 L 396.7 186.4 L 398.0 185.8 L 399.4 185.5 L 401.0 185.6 L 402.0 186.0 L 402.4 186.5 L 402.5 186.9 L 402.7 190.6 L 402.8 191.2 L 403.1 192.3 L 403.9 193.8 L 404.9 194.9 L 406.5 195.9 L 407.8 196.2 L 409.0 196.3 L 413.6 195.9 L 415.2 196.0 L 416.5 196.4 L 421.4 198.8 L 423.2 199.4 L 424.4 199.5 L 425.4 199.4 L 427.3 198.5 L 432.7 195.2 L 434.0 194.7 L 435.6 194.6 L 436.8 195.0 L 437.9 195.8 L 438.7 196.8 L 446.5 210.1 L 450.4 219.8 L 452.0 221.9 L 453.1 222.9 L 454.4 223.8 L 456.0 224.5 L 457.2 224.9 L 471.5 227.0 L 473.1 227.6 L 475.2 228.7 L 476.3 229.4 L 484.0 235.9 L 485.2 237.3 L 485.8 238.7 L 483.1 239.6 L 483.0 239.7 L 482.4 240.1 L 480.9 241.5 L 479.7 242.9 L 478.5 244.9 L 477.7 246.4 L 477.2 248.0 L 477.1 248.9 L 477.0 250.0 L 477.1 251.0 L 477.6 252.7 L 477.9 253.4 L 476.0 255.1 L 472.4 259.7 L 471.8 260.2 L 471.0 260.7 L 470.0 260.9 Z M 357.6 578.4 L 355.4 586.0 L 355.5 587.3 L 355.8 588.8 L 357.0 589.9 L 357.5 590.8 L 357.7 592.0 L 357.4 593.2 L 356.3 594.7 L 355.4 595.6 L 349.9 599.5 L 348.9 600.4 L 348.1 601.7 L 347.8 603.1 L 347.5 606.6 L 346.8 609.0 L 342.2 619.2 L 340.9 619.8 L 339.3 620.0 L 334.9 620.0 L 334.0 620.2 L 333.2 620.6 L 332.7 621.0 L 332.2 621.7 L 330.9 623.8 L 328.0 631.7 L 326.9 637.0 L 326.5 637.9 L 325.9 638.8 L 325.1 639.6 L 324.2 640.0 L 323.2 640.3 L 322.1 640.5 L 321.0 640.5 L 319.8 640.2 L 318.7 639.7 L 317.7 638.9 L 314.8 635.0 L 313.7 634.0 L 310.1 632.0 L 309.6 631.6 L 308.9 630.9 L 308.4 629.9 L 308.1 628.9 L 308.1 628.0 L 308.4 623.9 L 308.2 622.9 L 307.4 619.7 L 307.3 618.6 L 307.9 613.6 L 307.8 612.5 L 307.5 611.5 L 307.1 610.5 L 306.5 609.7 L 306.1 609.3 L 305.9 609.2 L 302.4 608.2 L 301.5 607.7 L 300.8 606.9 L 300.5 606.0 L 300.6 605.1 L 301.3 604.1 L 304.8 600.5 L 305.8 599.7 L 307.0 599.1 L 308.4 598.7 L 312.9 597.9 L 314.0 597.6 L 315.1 597.1 L 316.2 596.1 L 316.8 595.2 L 318.1 591.9 L 321.4 586.1 L 321.7 584.8 L 321.7 584.3 L 321.6 582.8 L 320.8 579.9 L 320.4 577.8 L 320.3 576.7 L 320.4 575.8 L 320.6 575.0 L 320.9 574.4 L 321.4 573.7 L 322.1 572.9 L 323.0 572.2 L 324.0 571.7 L 325.1 571.6 L 326.3 571.8 L 327.7 572.4 L 328.7 573.3 L 329.4 574.3 L 330.8 578.3 L 331.4 579.3 L 332.0 580.2 L 332.7 580.8 L 333.3 581.0 L 334.3 581.0 L 335.6 580.6 L 337.9 579.7 L 339.2 579.3 L 340.7 579.1 L 345.6 579.1 L 346.6 578.8 L 347.6 578.3 L 351.9 575.9 L 353.0 575.7 L 354.1 575.8 L 355.0 576.2 L 357.6 578.4 Z" class="map-regions" style="fill:none;stroke:rgba(192,138,62,.92);stroke-width:0.85;stroke-dasharray:5 6;pointer-events:none"/><g class="city-pin" data-city="riyadh" id="pin-riyadh" onclick="openRegion('riyadh')"><circle class="main" cx="569.6" cy="377.9" r="9.5"/><text x="569.6" y="399.9" class="lbl">الرياض</text></g><g class="city-pin" data-city="kharj" id="pin-kharj" onclick="openRegion('kharj')"><circle class="main" cx="598.4" cy="405.1" r="9.5"/><text x="598.4" y="427.1" class="lbl">الخرج</text></g><g class="city-pin" data-city="dawadmi" id="pin-dawadmi" onclick="openRegion('dawadmi')"><circle class="main" cx="465.8" cy="388.2" r="9.5"/><text x="465.8" y="410.2" class="lbl">الدوادمي</text></g><g class="city-pin" data-city="majmah" id="pin-majmah" onclick="openRegion('majmah')"><circle class="main" cx="509.2" cy="320.9" r="9.5"/><text x="509.2" y="342.9" class="lbl">المجمعة</text></g><g class="city-pin" data-city="zulfi" id="pin-zulfi" onclick="openRegion('zulfi')"><circle class="main" cx="484.0" cy="301.9" r="9.5"/><text x="484.0" y="323.9" class="lbl">الزلفي</text></g><g class="city-pin" data-city="wadi_dawasir" id="pin-wadi_dawasir" onclick="openRegion('wadi_dawasir')"><circle class="main" cx="488.6" cy="580.4" r="9.5"/><text x="488.6" y="602.4" class="lbl">وادي الدواسر</text></g><g class="city-pin" data-city="jeddah" id="pin-jeddah" onclick="openRegion('jeddah')"><circle class="main" cx="227.2" cy="530.3" r="9.5"/><text x="227.2" y="552.3" class="lbl">جدة</text></g><g class="city-pin" data-city="makkah" id="pin-makkah" onclick="openRegion('makkah')"><circle class="main" cx="258.5" cy="537.7" r="9.5"/><text x="258.5" y="559.7" class="lbl">مكة المكرمة</text></g><g class="city-pin" data-city="taif" id="pin-taif" onclick="openRegion('taif')"><circle class="main" cx="284.0" cy="543.4" r="9.5"/><text x="284.0" y="565.4" class="lbl">الطائف</text></g><g class="city-pin" data-city="rabigh" id="pin-rabigh" onclick="openRegion('rabigh')"><circle class="main" cx="221.2" cy="469.9" r="9.5"/><text x="221.2" y="491.9" class="lbl">رابغ</text></g><g class="city-pin" data-city="qunfudhah" id="pin-qunfudhah" onclick="openRegion('qunfudhah')"><circle class="main" cx="313.8" cy="647.7" r="9.5"/><text x="313.8" y="669.7" class="lbl">القنفذة</text></g><g class="city-pin" data-city="madinah" id="pin-madinah" onclick="openRegion('madinah')"><circle class="main" cx="247.2" cy="389.8" r="9.5"/><text x="247.2" y="411.8" class="lbl">المدينة المنورة</text></g><g class="city-pin" data-city="yanbu" id="pin-yanbu" onclick="openRegion('yanbu')"><circle class="main" cx="176.6" cy="407.9" r="9.5"/><text x="176.6" y="429.9" class="lbl">ينبع</text></g><g class="city-pin" data-city="ula" id="pin-ula" onclick="openRegion('ula')"><circle class="main" cx="170.5" cy="287.3" r="9.5"/><text x="170.5" y="309.3" class="lbl">العلا</text></g><g class="city-pin" data-city="buraidah" id="pin-buraidah" onclick="openRegion('buraidah')"><circle class="main" cx="446.4" cy="300.4" r="9.5"/><text x="446.4" y="322.4" class="lbl">بريدة</text></g><g class="city-pin" data-city="unaizah" id="pin-unaizah" onclick="openRegion('unaizah')"><circle class="main" cx="446.6" cy="312.3" r="9.5"/><text x="446.6" y="334.3" class="lbl">عنيزة</text></g><g class="city-pin" data-city="rass" id="pin-rass" onclick="openRegion('rass')"><circle class="main" cx="424.7" cy="322.4" r="9.5"/><text x="424.7" y="344.4" class="lbl">الرس</text></g><g class="city-pin" data-city="dammam" id="pin-dammam" onclick="openRegion('dammam')"><circle class="main" cx="726.1" cy="295.9" r="9.5"/><text x="726.1" y="317.9" class="lbl">الدمام</text></g><g class="city-pin" data-city="khobar" id="pin-khobar" onclick="openRegion('khobar')"><circle class="main" cx="730.4" cy="305.7" r="9.5"/><text x="730.4" y="327.7" class="lbl">الخبر</text></g><g class="city-pin" data-city="dhahran" id="pin-dhahran" onclick="openRegion('dhahran')"><circle class="main" cx="728.2" cy="301.7" r="9.5"/><text x="728.2" y="323.7" class="lbl">الظهران</text></g><g class="city-pin" data-city="jubail" id="pin-jubail" onclick="openRegion('jubail')"><circle class="main" cx="705.9" cy="268.0" r="9.5"/><text x="705.9" y="290.0" class="lbl">الجبيل</text></g><g class="city-pin" data-city="ahsa" id="pin-ahsa" onclick="openRegion('ahsa')"><circle class="main" cx="702.7" cy="345.9" r="9.5"/><text x="702.7" y="367.9" class="lbl">الأحساء</text></g><g class="city-pin" data-city="hafar" id="pin-hafar" onclick="openRegion('hafar')"><circle class="main" cx="537.4" cy="201.4" r="9.5"/><text x="537.4" y="223.4" class="lbl">حفر الباطن</text></g><g class="city-pin" data-city="qatif" id="pin-qatif" onclick="openRegion('qatif')"><circle class="main" cx="722.3" cy="289.2" r="9.5"/><text x="722.3" y="311.2" class="lbl">القطيف</text></g><g class="city-pin" data-city="abha" id="pin-abha" onclick="openRegion('abha')"><circle class="main" cx="379.3" cy="690.2" r="9.5"/><text x="379.3" y="712.2" class="lbl">أبها</text></g><g class="city-pin" data-city="khamis" id="pin-khamis" onclick="openRegion('khamis')"><circle class="main" cx="389.6" cy="686.2" r="9.5"/><text x="389.6" y="708.2" class="lbl">خميس مشيط</text></g><g class="city-pin" data-city="bisha" id="pin-bisha" onclick="openRegion('bisha')"><circle class="main" cx="383.2" cy="605.4" r="9.5"/><text x="383.2" y="627.4" class="lbl">بيشة</text></g><g class="city-pin" data-city="mohayil" id="pin-mohayil" onclick="openRegion('mohayil')"><circle class="main" cx="358.1" cy="674.6" r="9.5"/><text x="358.1" y="696.6" class="lbl">محايل عسير</text></g><g class="city-pin" data-city="tabuk" id="pin-tabuk" onclick="openRegion('tabuk')"><circle class="main" cx="108.3" cy="201.6" r="9.5"/><text x="108.3" y="223.6" class="lbl">تبوك</text></g><g class="city-pin" data-city="duba" id="pin-duba" onclick="openRegion('duba')"><circle class="main" cx="68.7" cy="251.2" r="9.5"/><text x="68.7" y="273.2" class="lbl">ضباء</text></g><g class="city-pin" data-city="wajh" id="pin-wajh" onclick="openRegion('wajh')"><circle class="main" cx="104.3" cy="305.1" r="9.5"/><text x="104.3" y="327.1" class="lbl">الوجه</text></g><g class="city-pin" data-city="hail" id="pin-hail" onclick="openRegion('hail')"><circle class="main" cx="343.5" cy="243.5" r="9.5"/><text x="343.5" y="265.5" class="lbl">حائل</text></g><g class="city-pin" data-city="bقع" id="pin-bقع" onclick="openRegion('bقع')"><circle class="main" cx="356.3" cy="224.8" r="9.5"/><text x="356.3" y="246.8" class="lbl">بقعاء</text></g><g class="city-pin" data-city="jazan" id="pin-jazan" onclick="openRegion('jazan')"><circle class="main" cx="381.9" cy="754.0" r="9.5"/><text x="381.9" y="776.0" class="lbl">جازان</text></g><g class="city-pin" data-city="sabia" id="pin-sabia" onclick="openRegion('sabia')"><circle class="main" cx="384.6" cy="741.4" r="9.5"/><text x="384.6" y="763.4" class="lbl">صبيا</text></g><g class="city-pin" data-city="abuarish" id="pin-abuarish" onclick="openRegion('abuarish')"><circle class="main" cx="394.1" cy="750.1" r="9.5"/><text x="394.1" y="772.1" class="lbl">أبو عريش</text></g><g class="city-pin" data-city="najran" id="pin-najran" onclick="openRegion('najran')"><circle class="main" cx="453.6" cy="725.0" r="9.5"/><text x="453.6" y="747.0" class="lbl">نجران</text></g><g class="city-pin" data-city="sharurah" id="pin-sharurah" onclick="openRegion('sharurah')"><circle class="main" cx="589.0" cy="724.6" r="9.5"/><text x="589.0" y="746.6" class="lbl">شرورة</text></g><g class="city-pin" data-city="baha" id="pin-baha" onclick="openRegion('baha')"><circle class="main" cx="332.0" cy="603.9" r="9.5"/><text x="332.0" y="625.9" class="lbl">الباحة</text></g><g class="city-pin" data-city="baljurashi" id="pin-baljurashi" onclick="openRegion('baljurashi')"><circle class="main" cx="335.7" cy="611.7" r="9.5"/><text x="335.7" y="633.7" class="lbl">بلجرشي</text></g><g class="city-pin" data-city="sakaka" id="pin-sakaka" onclick="openRegion('sakaka')"><circle class="main" cx="274.4" cy="125.3" r="9.5"/><text x="274.4" y="147.3" class="lbl">سكاكا</text></g><g class="city-pin" data-city="qurayyat" id="pin-qurayyat" onclick="openRegion('qurayyat')"><circle class="main" cx="143.6" cy="59.9" r="9.5"/><text x="143.6" y="81.9" class="lbl">القريات</text></g><g class="city-pin" data-city="dumat" id="pin-dumat" onclick="openRegion('dumat')"><circle class="main" cx="259.0" cy="133.0" r="9.5"/><text x="259.0" y="155.0" class="lbl">دومة الجندل</text></g><g class="city-pin" data-city="arar" id="pin-arar" onclick="openRegion('arar')"><circle class="main" cx="312.4" cy="77.0" r="9.5"/><text x="312.4" y="99.0" class="lbl">عرعر</text></g><g class="city-pin" data-city="rafha" id="pin-rafha" onclick="openRegion('rafha')"><circle class="main" cx="425.1" cy="141.3" r="9.5"/><text x="425.1" y="163.3" class="lbl">رفحاء</text></g><g class="city-pin" data-city="turaif" id="pin-turaif" onclick="openRegion('turaif')"><circle class="main" cx="203.8" cy="43.6" r="9.5"/><text x="203.8" y="65.6" class="lbl">طريف</text></g><g class="city-pin" data-city="khafji" id="pin-khafji" onclick="openRegion('khafji')"><circle class="main" cx="652.9" cy="199.8" r="9.5"/><text x="652.9" y="221.8" class="lbl">الخفجي</text></g><g class="city-pin" data-city="nuayriyah" id="pin-nuayriyah" onclick="openRegion('nuayriyah')"><circle class="main" cx="652.0" cy="245.5" r="9.5"/><text x="652.0" y="267.5" class="lbl">النعيرية</text></g><g class="city-pin" data-city="buqayq" id="pin-buqayq" onclick="openRegion('buqayq')"><circle class="main" cx="705.9" cy="319.5" r="9.5"/><text x="705.9" y="341.5" class="lbl">بقيق</text></g><g class="city-pin" data-city="zulm" id="pin-zulm" onclick="openRegion('zulm')"><circle class="main" cx="364.0" cy="474.7" r="9.5"/><text x="364.0" y="496.7" class="lbl">ظلم</text></g><g class="city-pin" data-city="laith" id="pin-laith" onclick="openRegion('laith')"><circle class="main" cx="277.3" cy="597.7" r="9.5"/><text x="277.3" y="619.7" class="lbl">الليث</text></g></svg></div></div><div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.55);color:rgba(255,255,255,.75);padding:6px 14px;border-radius:999px;font-size:.68rem;border:1px solid rgba(255,255,255,.1);pointer-events:none;z-index:2"><i class="fas fa-hand-pointer"></i> عجلة للتكبير • اسحب للتحريك</div></section>
                    <div class="band"><div class="band-track">${mqUnit}${mqUnit}</div></div>
                    <section class="aboutsec"><div class="container">
                        <div class="about-card rv">
                            <div class="about-media" id="aboutMedia"><span class="about-seal"><i class="fas fa-crown"></i></span></div>
                            <div class="about-body">
                                <span class="about-label">${escapeHtml(t('quote_label', 'نبذتنا'))}</span>
                                <h2>${escapeHtml(t('home_about_title', 'من نحن'))}</h2>
                                ${t('home_about_sub') ? `<p class="about-sub">${escapeHtml(t('home_about_sub'))}</p>` : ''}
                                <p class="about-text">${escapeHtml(quote)}</p>
                                <div class="about-sign"><span class="q-dia"></span>${escapeHtml(t('site_name', 'بصمه غير'))}<span class="q-dia"></span><span style="color:var(--muted);font-weight:600">— ${escapeHtml(t('topbar_location_text', 'جدة'))}</span></div>
                            </div>
                        </div>
                    </div></section>
                    <section class="chapter"><div class="container">
                        ${chapterHead('01', t('home_ch1_title', 'تسوّق حسب القسم'), t('home_ch1_sub', 'اختر قسمك — رفرف الصور تستكشف لك التشكيلة'), `<a class="ch-more" href="#store" data-page="store">${escapeHtml(t('home_ch1_more', 'كل المنتجات'))} <i class="fas fa-arrow-left"></i></a>`)}
                        <div class="shelf rv" id="homeShelf"></div>
                    </div></section>
                    <section class="chapter" style="padding-top:50px"><div class="container">
                        ${chapterHead('02', t('home_ch2_title', 'وصل حديثاً'), t('home_ch2_sub', 'أحدث ما أضفناه للمعرض — اسحب يميناً للتنقل'), `<a class="ch-more" href="#store" data-page="store">${escapeHtml(t('home_ch2_more', 'عرض المتجر'))} <i class="fas fa-arrow-left"></i></a>`)}
                        <div class="rv" id="homeArrivals"></div>
                    </div></section>
                    <section class="chapter"><div class="container">
                        ${chapterHead('03', t('home_ch3_title', 'من معرض أعمالنا'), t('home_ch3_sub', 'لقطات من مشاريع منفذة — كل بطاقة تفتح ألبوم كاملاً بتقييمات حقيقية'), `<a class="ch-more" href="#works" data-page="works">${escapeHtml(t('home_ch3_more', 'كل الألبومات'))} <i class="fas fa-arrow-left"></i></a>`)}
                        <div class="collage rv" id="homeCollage"></div>
                    </div></section>
                    <section class="chapter" style="padding-top:44px"><div class="container">
                        ${chapterHead('04', t('home_ch4_title', 'لماذا بصمة غير؟'), t('home_ch4_sub', 'أربع التزامات نوقعها معك قبل أن نبدأ'))}
                        <div class="feat-list rv">
                            <div class="feat-row"><span class="feat-ix">01</span><span class="feat-ic"><i class="${f1I}"></i></span><div><div class="feat-t">${escapeHtml(f1T)}</div><div class="feat-d">${escapeHtml(f1D)}</div></div><span class="feat-ic-none"></span></div>
                            <div class="feat-row"><span class="feat-ix">02</span><span class="feat-ic"><i class="${f2I}"></i></span><div><div class="feat-t">${escapeHtml(f2T)}</div><div class="feat-d">${escapeHtml(f2D)}</div></div><span class="feat-ic-none"></span></div>
                            <div class="feat-row"><span class="feat-ix">03</span><span class="feat-ic"><i class="${f3I}"></i></span><div><div class="feat-t">${escapeHtml(f3T)}</div><div class="feat-d">${escapeHtml(f3D)}</div></div><span class="feat-ic-none"></span></div>
                            <div class="feat-row"><span class="feat-ix">04</span><span class="feat-ic"><i class="${f4I}"></i></span><div><div class="feat-t">${escapeHtml(f4T)}</div><div class="feat-d">${escapeHtml(f4D)}</div></div><span class="feat-ic-none"></span></div>
                        </div>
                    </div></section>
                    <div class="ctaband"><div class="container"><div class="ctaband-in rv">
                        <div><h3>${escapeHtml(t('home_cta_title', 'جاهز نبدأ مشروعك؟'))}</h3><p>${escapeHtml(t('home_cta_sub', 'استشارة مجانية، وخصم 50% من قيمة التصميم عند اعتماد التنفيذ لدينا، وعرض سعر يوصلك خلال 24 ساعة — بدون أي التزام.'))}</p></div>
                        <a class="btn btn-wa" href="${waLink()}" target="_blank"><i class="fab fa-whatsapp"></i> ${escapeHtml(t('home_cta_btn', 'ابدأ عبر واتساب'))}</a>
                    </div></div></div>`;
                initHeroRotator();
                try{ renderHeroMap(); }catch(e){}
                renderHomeShelf();
                renderHomeArrivals();
                renderHomeCollage();
            } else if (currentPage === 'store') {
                main.innerHTML = `<div class="container section" style="padding-top:40px">${secHead(t('store_eyebrow', 'المتجر'), t('store_title', 'جميع المنتجات'), t('store_sub', 'اختر قسماً من اليمين أو ابحث مباشرة — الطلب عبر واتساب يصلنا بتفاصيل المنتج كاملة'))}<div class="store-wrap"><aside class="rail" id="storeRail"></aside><div id="allProductsGrid"></div></div></div>`;
                buildAllProductsGrid();
            } else if (currentPage === 'works') {
                main.innerHTML = `<div class="container section" style="padding-top:40px">${secHead(t('works_eyebrow', 'معرض الأعمال'), t('works_title', 'أعمالنا'), t('works_sub', 'جدار بولارويد لألبوماتنا — اضغط أي صورة لاستعراض الألبوم كاملاً وتقييمه'))}<div id="worksGrid"></div></div>`;
                buildWorksGrid();
            } else if (currentPage === 'catalogs') {
                main.innerHTML = `<div class="container section" style="padding-top:40px">${secHead(t('catalogs_eyebrow', 'كتالوجات'), t('catalogs_title', 'الكتالوجات'), t('catalogs_sub', 'كتالوجات تفاعلية بملء الشاشة — أفكار، مقاسات، وخامات لإلهام مشروعك'))}<div id="catalogsPageGrid"></div></div>`;
                buildCatalogsPageGrid();
            } else if (currentPage === 'map') {
                main.innerHTML = buildMapPage();
                setTimeout(()=>{ initMapPage(); observeReveal(); }, 80);
            } else if (currentPage === 'contact') {
                main.innerHTML = `<div class="container section" style="padding-top:40px">${secHead(t('contact_eyebrow', 'تواصل'), t('contact_title', 'اتصل بنا'), t('contact_sub', 'نرد خلال دقائق — اختر وسيلتك المفضلة أو زرنا في جدة'))}<div id="contactInner"></div></div>`;
                buildContactPage();
            }
            updateFooterData();
            renderNavLinks();
            bindPageLinks();
            updatePageTitle();
            updateChromeTexts();
            updateStoreClosedOverlay();
            updateMaintenanceMode();
            observeReveal();
        }

        function updateStoreClosedOverlay() {
            const ov = document.getElementById('storeClosedOverlay');
            if (!ov) return;
            let show = false;
            try { show = (currentPage === 'store' && isStoreClosed()); } catch (e) { show = false; }
            if (!show) { ov.classList.remove('visible'); ov.innerHTML = ''; return; }
            const msg = currentData.store_closed_message || 'قريباً — نجهز لكم تشكيلة جديدة';
            ov.innerHTML = `<div class="store-closed-card"><div class="store-closed-icon">🛍️</div><div class="store-closed-title">${escapeHtml(t('store_closed_title', 'المتجر مغلق حالياً'))}</div><div class="store-closed-msg">${escapeHtml(msg)}</div><br><a class="store-closed-wa" href="${waLink()}" target="_blank"><i class="fab fa-whatsapp"></i> ${escapeHtml(t('store_closed_wa_btn', 'تواصل واتساب'))}</a></div>`;
            ov.classList.add('visible');
        }
        // ================================================================
        // FOOTER / CHROME — كل النصوص من لوحة التحكم
        // ================================================================
        function formatTime12(tt) {
            if (!tt) return '';
            let [h, m] = tt.split(':');
            h = parseInt(h);
            return `${h % 12 || 12}:${m} ${h >= 12 ? 'م' : 'ص'}`;
        }
        function getGroupedScheduleHtml(d) {
            if (!d.work_schedule) return '<p style="font-size:.82rem;color:var(--muted)">لم تحدد المواعيد</p>';
            const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
            const order = [6, 0, 1, 2, 3, 4, 5];
            let groups = [], off = [];
            order.forEach(jsDay => {
                const s = d.work_schedule[jsDay];
                if (s && s.active) {
                    const key = `${s.s1_s}-${s.s1_e}-${s.s2_a}`;
                    let g = groups.find(gg => gg.key === key);
                    if (g) g.days.push(days[jsDay]);
                    else groups.push({ key, days: [days[jsDay]], data: s });
                } else off.push(days[jsDay]);
            });
            let html = '';
            groups.forEach(g => {
                const dTxt = g.days.length === 1 ? g.days[0] : `من ${g.days[0]} إلى ${g.days[g.days.length - 1]}`;
                html += `<div class="schedule-item"><strong>${dTxt}</strong><br>${formatTime12(g.data.s1_s)} - ${formatTime12(g.data.s1_e)}`;
                if (g.data.s2_a) html += `<br>${formatTime12(g.data.s2_s)} - ${formatTime12(g.data.s2_e)}`;
                html += `</div>`;
            });
            if (off.length) html += `<div class="schedule-item"><strong>عطلة:</strong> ${off.join('، ')}</div>`;
            return html;
        }

        function updateFooterData() {
            const d = currentData;
            currentWhatsappNum = d.whatsapp_num || '966500000000';
            const phone = t('phone_display', '0541780995');
            const siteName = t('site_name', 'بصمه غير');

            document.getElementById('siteTitle').innerText = siteName;
            document.getElementById('footerBrandTitle').innerText = siteName;
            const fw = document.getElementById('footerWordmark');
            if (fw) fw.innerText = siteName;

            const logoMark = document.getElementById('logoMark');
            if (logoMark) {
                if (d.site_logo_url && String(d.site_logo_url).trim() !== '') {
                    logoMark.innerHTML = `<img src="${d.site_logo_url}" alt="${escapeHtml(siteName)}" onerror="this.parentElement.innerHTML='ب'">`;
                } else logoMark.innerHTML = 'ب';
            }

            const topPhone = document.getElementById('topbarPhone');
            if (topPhone) topPhone.href = 'tel:' + phone;
            const topPhoneText = document.getElementById('topbarPhoneText');
            if (topPhoneText) topPhoneText.innerText = phone;
            const topWa = document.getElementById('topbarWhatsapp');
            if (topWa) topWa.href = waLink();
            const topLoc = document.getElementById('topbarLocation');
            if (topLoc) {
                if (d.location_url) topLoc.href = d.location_url;
                const tl = document.getElementById('topbarLocationText');
                if (tl) tl.innerText = t('topbar_location_text', 'جدة - المملكة العربية السعودية');
            }
            const badgeEl = document.getElementById('topbarBadge');
            if (badgeEl) badgeEl.innerText = '✦ ' + t('topbar_badge_text', 'ديكور خشب - تنفيذ فاخر');
            const subEl = document.getElementById('siteSubtitle');
            if (subEl) subEl.innerText = t('site_subtitle', 'ATELIER LUXE • JEDDAH');

            const fc = document.getElementById('footerCtaTitle');
            if (fc) fc.innerText = t('footer_cta_title', 'هل لديك فكرة لمشروعك القادم؟');
            const fs = document.getElementById('footerCtaSub');
            if (fs) fs.innerText = t('footer_cta_sub', 'نحوّل أفكارك إلى واقع فاخر — استشارة مجانية + عرض سعر خلال 24 ساعة');
            const fb = document.getElementById('footerCtaBtn');
            if (fb) { fb.href = waLink(); fb.innerHTML = '<i class="fab fa-whatsapp"></i> ' + escapeHtml(t('footer_cta_btn', 'تواصل واتساب')); }
            const fa = document.getElementById('footerAbout');
            if (fa) fa.innerText = t('about_text', 'استوديو تصميم وتنفيذ ديكورات معارض ومحلات تجارية بجدة — خشب، دواليب، أرفف، كاونترات، مكتبات تلفزيون بتشطيب فاخر.');
            const fh4 = document.getElementById('footerHoursTitle');
            if (fh4) fh4.innerText = t('footer_hours_title', 'أوقات العمل');
            const fct = document.getElementById('footerContactTitle');
            if (fct) fct.innerText = t('footer_contact_title', 'تواصل معنا');
            const fw4 = document.getElementById('footerWhyTitle');
            if (fw4) fw4.innerText = t('footer_why_title', 'لماذا نحن؟');
            const fwl = document.getElementById('footerWhyList');
            if (fwl) {
                const items = t('footer_why_items', 'تنفيذ بدقة مليمترية\nخامات خشب فاخرة\nتسليم في الوقت\nضمان ما بعد التسليم');
                fwl.innerHTML = String(items).split(/\r?\n/).filter(x => x.trim()).map(x => `<li>${escapeHtml(x.trim())}</li>`).join('');
            }
            document.getElementById('footerPhone').innerHTML = `<a href="tel:${escapeHtml(phone)}" style="color:inherit;">${escapeHtml(phone)}</a>`;
            document.getElementById('footerWhatsapp').innerHTML = `<a href="${waLink()}" target="_blank" style="color:#4ade80;">${currentWhatsappNum}</a>`;
            document.getElementById('footerLocation').innerHTML = d.location_url ? `<a href="${d.location_url}" target="_blank">${escapeHtml(t('topbar_location_text', 'جدة'))}</a>` : escapeHtml(t('topbar_location_text', 'جدة'));
            const soc = document.getElementById('socialIcons');
            if (soc) {
                let s = '';
                if (d.insta_url) s += `<a href="${d.insta_url}" target="_blank"><i class="fab fa-instagram"></i></a>`;
                if (d.tiktok_url) s += `<a href="${d.tiktok_url}" target="_blank"><i class="fab fa-tiktok"></i></a>`;
                if (d.snap_url) s += `<a href="${d.snap_url}" target="_blank"><i class="fab fa-snapchat"></i></a>`;
                (d.social_links || []).forEach(l => {
                    if (l && l.url) s += `<a href="${l.url}" target="_blank" title="${escapeHtml(l.platform || '')}"><i class="fas fa-link"></i></a>`;
                });
                soc.innerHTML = s;
            }
            const hoursDiv = document.getElementById('footerHours');
            if (hoursDiv) hoursDiv.innerHTML = getGroupedScheduleHtml(d);
            document.getElementById('footerCopyright').innerText = t('footer_text', '© 2025 بصمه غير - جميع الحقوق محفوظة');
            const pl = document.getElementById('partnersLabel');
            if (pl) pl.innerText = t('partners_title', 'شركاء النجاح');
            applyChatSettings();
        }

        // نصوص ثابتة إضافية — كلها قابلة للتحكم من اللوحة
        function updateChromeTexts() {
            const hs = document.getElementById('headerSearch');
            if (hs) hs.placeholder = t('search_head_ph', 'ابحث عن منتج أو تصميم...');
            const lp = document.getElementById('lightboxPrev');
            if (lp) lp.innerHTML = '<i class="fas fa-chevron-right"></i> ' + escapeHtml(t('lbl_prev', 'السابق'));
            const ln = document.getElementById('lightboxNext');
            if (ln) ln.innerHTML = escapeHtml(t('lbl_next', 'التالي')) + ' <i class="fas fa-chevron-left"></i>';
            const la = document.getElementById('lightboxWhatsappBtn');
            if (la) la.innerHTML = '<i class="fab fa-whatsapp"></i> ' + escapeHtml(t('lbl_ask', 'استفسار'));
            const sn = document.getElementById('storeModalNote');
            if (sn) sn.innerText = t('store_note_text', '💬 عند الضغط على طلب واتساب سيتم إرسال تفاصيل المنتج + رابط صورته مباشرة إلى رقمنا');
        }

        // ================================================================
        // PARTNERS MARQUEE — DOM API (يتحمل الأسماء العربية والروابط)
        // ================================================================
        function renderPartnersMarquee() {
            const cont = document.getElementById('partnersMarquee'), track = document.getElementById('marqueeTrack');
            if (!cont || !track) return;
            const list = currentData.partners ? Object.values(currentData.partners).filter(p => p && p.url) : [];
            if (!list.length) { cont.style.display = 'none'; track.innerHTML = ''; return; }
            cont.style.display = 'block';
            track.innerHTML = '';
            const buildSet = () => list.map(p => {
                const item = document.createElement('div');
                item.className = 'partner-item';
                item.title = p.name || 'شريك';
                if (p.link) item.addEventListener('click', () => window.open(p.link, '_blank'));
                const img = document.createElement('img');
                img.className = 'partner-logo';
                img.alt = p.name || 'شريك بصمه غير';
                img.loading = 'lazy';
                img.decoding = 'async';
                img.referrerPolicy = 'no-referrer';
                img.onerror = () => {
                    const fb = document.createElement('span');
                    fb.className = 'partner-fallback';
                    fb.textContent = String(p.name || 'شريك').slice(0, 18);
                    try { img.replaceWith(fb); } catch (e) { }
                };
                loadImageWithRetry(img, encodeURI(String(p.url).trim()));
                item.appendChild(img);
                return item;
            });
            buildSet().forEach(n => track.appendChild(n));
            buildSet().forEach(n => track.appendChild(n));
        }

        // ================================================================
        // NAVIGATION / ROUTING + DOCK
        // ================================================================
        const VALID_PAGES = ['home', 'store', 'works', 'catalogs', 'contact', 'map'];
        function getHashParts() {
            const raw = location.hash.replace('#', '');
            const parts = raw.split('/');
            const page = VALID_PAGES.includes(parts[0]) ? parts[0] : 'home';
            const albumId = parts[1] || null;
            return { page, albumId };
        }
        function updatePageTitle() {
            const titles = { home: 'الرئيسية', store: t('store_title', 'المتجر'), works: t('works_title', 'أعمالنا'), catalogs: t('catalogs_title', 'الكتالوجات'), map: t('map_title', 'خريطة الأعمال'), contact: t('contact_title', 'اتصل بنا') };
            document.title = `${titles[currentPage] || ''} | ${t('site_name', 'بصمه غير')}`;
        }
        function tryOpenAlbumFromHash(albumId, attemptsLeft = 10) {
            if (currentData.albums && currentData.albums[albumId]) openAlbum(albumId);
            else if (attemptsLeft > 0) setTimeout(() => tryOpenAlbumFromHash(albumId, attemptsLeft - 1), 300);
        }
        function handleHashChange() {
            const { page, albumId } = getHashParts();
            if (page !== currentPage) {
                currentPage = page;
                loadPage();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            if (albumId) tryOpenAlbumFromHash(albumId);
        }
        window.addEventListener('hashchange', handleHashChange);
        function navHandler(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            if (page) changePage(page);
        }
        function navNames() {
            return {
                home: t('nav_home', 'الرئيسية'),
                map: t('nav_map', 'خريطة الأعمال'),
                store: t('nav_store', 'المتجر'),
                works: t('nav_works', 'أعمالنا'),
                catalogs: t('nav_catalogs', 'الكتالوجات'),
                contact: t('nav_contact', 'اتصل بنا')
            };
        }
        function renderNavLinks() {
            const container = document.getElementById('navLinks');
            if (!container) return;
            const icons = { home: 'fas fa-house', store: 'fas fa-bag-shopping', works: 'fas fa-camera-retro', catalogs: 'fas fa-book-open', map: 'fas fa-map-location-dot', contact: 'fas fa-phone' };
            const names = navNames();
            container.innerHTML = VALID_PAGES.map(p => `<a href="#${p}" data-page="${p}" class="${currentPage === p ? 'active' : ''}"><i class="${icons[p]}"></i> ${escapeHtml(names[p])}</a>`).join('');
            container.querySelectorAll('[data-page]').forEach(link => {
                link.removeEventListener('click', navHandler);
                link.addEventListener('click', navHandler);
            });
            document.querySelectorAll('.dock a[data-page]').forEach(a => {
                const p = a.getAttribute('data-page');
                a.classList.toggle('active', p === currentPage);
                const sp = a.querySelector('span');
                if (sp && names[p]) sp.innerText = names[p];
            });
        }
        const SAUDI_CITIES = [
            { id:'riyadh', name:'الرياض', region:'الرياض', x:569.6, y:377.9 },
            { id:'kharj', name:'الخرج', region:'الرياض', x:598.4, y:405.1 },
            { id:'dawadmi', name:'الدوادمي', region:'الرياض', x:465.8, y:388.2 },
            { id:'majmah', name:'المجمعة', region:'الرياض', x:509.2, y:320.9 },
            { id:'zulfi', name:'الزلفي', region:'الرياض', x:484.0, y:301.9 },
            { id:'wadi_dawasir', name:'وادي الدواسر', region:'الرياض', x:488.6, y:580.4 },
            { id:'jeddah', name:'جدة', region:'مكة المكرمة', x:227.2, y:530.3 },
            { id:'makkah', name:'مكة المكرمة', region:'مكة المكرمة', x:258.5, y:537.7 },
            { id:'taif', name:'الطائف', region:'مكة المكرمة', x:284.0, y:543.4 },
            { id:'rabigh', name:'رابغ', region:'مكة المكرمة', x:221.2, y:469.9 },
            { id:'qunfudhah', name:'القنفذة', region:'مكة المكرمة', x:313.8, y:647.7 },
            { id:'madinah', name:'المدينة المنورة', region:'المدينة المنورة', x:247.2, y:389.8 },
            { id:'yanbu', name:'ينبع', region:'المدينة المنورة', x:176.6, y:407.9 },
            { id:'ula', name:'العلا', region:'المدينة المنورة', x:170.5, y:287.3 },
            { id:'buraidah', name:'بريدة', region:'القصيم', x:446.4, y:300.4 },
            { id:'unaizah', name:'عنيزة', region:'القصيم', x:446.6, y:312.3 },
            { id:'rass', name:'الرس', region:'القصيم', x:424.7, y:322.4 },
            { id:'dammam', name:'الدمام', region:'الشرقية', x:726.1, y:295.9 },
            { id:'khobar', name:'الخبر', region:'الشرقية', x:730.4, y:305.7 },
            { id:'dhahran', name:'الظهران', region:'الشرقية', x:728.2, y:301.7 },
            { id:'jubail', name:'الجبيل', region:'الشرقية', x:705.9, y:268.0 },
            { id:'ahsa', name:'الأحساء', region:'الشرقية', x:702.7, y:345.9 },
            { id:'hafar', name:'حفر الباطن', region:'الشرقية', x:537.4, y:201.4 },
            { id:'qatif', name:'القطيف', region:'الشرقية', x:722.3, y:289.2 },
            { id:'abha', name:'أبها', region:'عسير', x:379.3, y:690.2 },
            { id:'khamis', name:'خميس مشيط', region:'عسير', x:389.6, y:686.2 },
            { id:'bisha', name:'بيشة', region:'عسير', x:383.2, y:605.4 },
            { id:'mohayil', name:'محايل عسير', region:'عسير', x:358.1, y:674.6 },
            { id:'tabuk', name:'تبوك', region:'تبوك', x:108.3, y:201.6 },
            { id:'duba', name:'ضباء', region:'تبوك', x:68.7, y:251.2 },
            { id:'wajh', name:'الوجه', region:'تبوك', x:104.3, y:305.1 },
            { id:'hail', name:'حائل', region:'حائل', x:343.5, y:243.5 },
            { id:'bقع', name:'بقعاء', region:'حائل', x:356.3, y:224.8 },
            { id:'jazan', name:'جازان', region:'جازان', x:381.9, y:754.0 },
            { id:'sabia', name:'صبيا', region:'جازان', x:384.6, y:741.4 },
            { id:'abuarish', name:'أبو عريش', region:'جازان', x:394.1, y:750.1 },
            { id:'najran', name:'نجران', region:'نجران', x:453.6, y:725.0 },
            { id:'sharurah', name:'شرورة', region:'نجران', x:589.0, y:724.6 },
            { id:'baha', name:'الباحة', region:'الباحة', x:332.0, y:603.9 },
            { id:'baljurashi', name:'بلجرشي', region:'الباحة', x:335.7, y:611.7 },
            { id:'sakaka', name:'سكاكا', region:'الجوف', x:274.4, y:125.3 },
            { id:'qurayyat', name:'القريات', region:'الجوف', x:143.6, y:59.9 },
            { id:'dumat', name:'دومة الجندل', region:'الجوف', x:259.0, y:133.0 },
            { id:'arar', name:'عرعر', region:'الحدود الشمالية', x:312.4, y:77.0 },
            { id:'rafha', name:'رفحاء', region:'الحدود الشمالية', x:425.1, y:141.3 },
            { id:'turaif', name:'طريف', region:'الحدود الشمالية', x:203.8, y:43.6 },
            { id:'khafji', name:'الخفجي', region:'الشرقية', x:652.9, y:199.8 },
            { id:'nuayriyah', name:'النعيرية', region:'الشرقية', x:652.0, y:245.5 },
            { id:'buqayq', name:'بقيق', region:'الشرقية', x:705.9, y:319.5 },
            { id:'zulm', name:'ظلم', region:'مكة المكرمة', x:364.0, y:474.7 },
            { id:'laith', name:'الليث', region:'مكة المكرمة', x:277.3, y:597.7 },
        ];
        const SAUDI_OUTLINE_D = "M 764.2 375.3 L 767.6 380.8 L 769.8 383.2 L 772.1 384.2 L 774.9 384.5 L 777.5 384.5 L 780.0 383.7 L 783.1 381.3 L 783.2 381.7 L 785.6 381.4 L 786.0 381.6 L 786.4 382.2 L 786.8 382.4 L 787.3 382.0 L 787.4 382.4 L 787.3 382.9 L 787.1 383.2 L 786.8 383.4 L 786.6 383.6 L 786.7 384.2 L 786.9 384.6 L 787.0 384.7 L 786.9 386.4 L 787.1 386.6 L 788.0 386.4 L 788.6 385.9 L 789.9 383.7 L 790.5 383.1 L 791.1 382.7 L 791.5 382.2 L 791.4 381.0 L 792.1 381.4 L 793.0 381.4 L 793.7 381.6 L 794.0 382.2 L 794.2 382.9 L 794.8 382.9 L 795.5 383.0 L 796.2 383.4 L 796.2 383.7 L 795.5 384.1 L 794.5 384.4 L 793.7 384.8 L 793.3 385.6 L 793.2 385.6 L 792.1 386.7 L 791.9 387.1 L 791.6 387.8 L 791.4 388.1 L 788.7 390.1 L 788.3 390.6 L 788.1 390.9 L 787.6 391.7 L 787.3 392.1 L 787.2 392.6 L 787.1 393.7 L 787.0 394.2 L 787.0 394.5 L 787.0 394.8 L 787.0 395.1 L 786.8 395.2 L 786.3 395.2 L 786.1 395.2 L 786.0 395.4 L 786.0 396.4 L 786.0 397.0 L 786.2 397.2 L 789.1 397.5 L 790.2 397.2 L 790.7 396.9 L 791.1 396.5 L 791.6 396.3 L 792.3 396.2 L 795.3 396.8 L 796.2 397.4 L 797.5 398.9 L 799.5 399.5 L 799.8 401.4 L 799.8 402.7 L 799.7 405.8 L 799.9 407.1 L 800.6 408.3 L 803.3 411.6 L 805.7 414.7 L 808.1 417.7 L 810.5 420.8 L 812.9 423.8 L 815.3 426.9 L 817.8 429.9 L 820.2 433.0 L 822.6 436.0 L 825.0 439.1 L 827.4 442.2 L 829.8 445.2 L 832.3 448.3 L 834.7 451.3 L 837.1 454.4 L 839.5 457.4 L 841.9 460.5 L 844.4 463.6 L 845.3 464.4 L 846.5 464.8 L 853.9 465.8 L 860.4 466.6 L 866.8 467.4 L 873.2 468.3 L 879.7 469.1 L 886.1 470.0 L 892.6 470.8 L 899.0 471.7 L 905.5 472.5 L 911.9 473.3 L 918.3 474.2 L 924.8 475.0 L 931.2 475.9 L 937.7 476.7 L 944.1 477.6 L 950.6 478.4 L 957.0 479.2 L 963.3 480.1 L 964.0 479.9 L 967.1 476.0 L 970.1 480.8 L 973.8 487.0 L 977.6 493.1 L 981.3 499.3 L 985.0 505.4 L 987.5 509.5 L 988.0 510.6 L 988.0 511.7 L 986.3 517.3 L 986.0 518.0 L 985.7 519.0 L 984.9 521.7 L 983.5 526.0 L 981.8 531.5 L 979.8 538.1 L 977.5 545.4 L 975.0 553.3 L 974.4 555.2 L 972.5 561.3 L 970.0 569.4 L 967.5 577.2 L 965.2 584.6 L 963.2 591.1 L 961.4 596.7 L 960.1 600.9 L 959.3 603.7 L 958.9 604.7 L 957.5 609.4 L 950.5 611.9 L 942.6 614.7 L 934.6 617.5 L 926.7 620.3 L 918.8 623.1 L 910.8 625.9 L 902.9 628.8 L 895.0 631.6 L 887.1 634.4 L 879.1 637.2 L 871.2 640.0 L 863.3 642.8 L 855.3 645.6 L 847.4 648.4 L 839.5 651.2 L 831.6 654.1 L 823.6 656.9 L 818.5 658.7 L 811.2 659.7 L 803.7 660.8 L 796.3 661.9 L 788.9 662.9 L 781.5 664.0 L 774.0 665.0 L 766.6 666.1 L 759.2 667.2 L 751.8 668.2 L 744.4 669.3 L 736.9 670.4 L 729.5 671.4 L 722.1 672.5 L 714.7 673.5 L 707.3 674.6 L 699.8 675.7 L 692.4 676.7 L 686.4 677.6 L 682.1 679.2 L 680.1 680.3 L 673.4 683.7 L 665.4 687.8 L 656.6 692.4 L 648.6 696.6 L 642.7 699.7 L 641.6 700.4 L 638.0 705.0 L 633.8 710.3 L 626.5 719.7 L 619.6 728.4 L 615.1 734.2 L 614.3 735.7 L 612.1 741.9 L 609.0 750.6 L 607.7 752.4 L 607.6 752.5 L 602.3 755.6 L 596.6 759.0 L 595.3 759.6 L 593.8 759.8 L 587.7 759.5 L 587.0 759.5 L 586.4 759.1 L 582.5 753.6 L 579.1 748.7 L 576.1 744.5 L 574.4 743.4 L 564.1 744.9 L 556.4 746.0 L 545.2 744.8 L 536.4 743.9 L 524.9 742.7 L 515.1 741.6 L 513.0 740.9 L 505.4 736.4 L 502.8 735.9 L 495.0 735.8 L 493.9 735.8 L 488.1 735.8 L 478.7 735.7 L 477.7 736.0 L 474.8 737.1 L 473.5 737.2 L 470.3 736.5 L 467.5 736.4 L 463.0 736.9 L 459.5 737.7 L 458.6 737.8 L 456.6 737.2 L 455.7 737.1 L 455.0 737.6 L 454.3 738.8 L 453.6 739.7 L 452.7 740.1 L 451.5 739.9 L 449.8 739.0 L 449.0 738.9 L 448.0 739.4 L 447.3 740.3 L 446.7 741.2 L 446.0 742.0 L 444.9 742.1 L 444.3 742.0 L 444.0 741.9 L 443.9 741.6 L 443.7 741.2 L 443.8 740.3 L 443.8 739.7 L 443.5 739.6 L 442.5 739.9 L 441.6 740.0 L 439.8 739.8 L 438.1 740.0 L 437.2 740.0 L 436.3 739.6 L 434.4 738.1 L 431.2 734.4 L 429.2 733.2 L 425.8 731.7 L 425.0 731.5 L 423.5 731.4 L 422.6 731.2 L 421.6 731.4 L 420.6 731.8 L 416.5 734.4 L 412.5 737.9 L 410.2 740.7 L 410.1 741.0 L 412.8 741.8 L 413.7 742.6 L 414.1 743.6 L 414.0 744.6 L 412.9 745.1 L 411.9 745.4 L 410.7 745.9 L 409.7 746.7 L 409.4 747.6 L 409.5 748.8 L 409.2 749.8 L 408.2 751.7 L 407.9 752.8 L 408.1 753.6 L 408.5 754.4 L 408.8 755.5 L 408.8 756.5 L 408.6 757.5 L 407.8 759.4 L 407.5 760.6 L 407.7 761.4 L 408.7 763.4 L 409.2 765.2 L 409.8 765.6 L 411.5 766.1 L 411.9 766.5 L 412.3 767.0 L 412.3 767.7 L 412.1 768.2 L 411.8 768.4 L 411.4 768.6 L 410.9 768.9 L 410.3 770.0 L 410.4 770.6 L 410.8 771.4 L 411.1 772.5 L 411.1 772.6 L 410.8 773.5 L 410.0 773.7 L 408.1 773.1 L 407.0 772.9 L 406.4 773.1 L 406.2 773.8 L 406.1 774.9 L 405.9 775.8 L 404.7 779.0 L 404.1 779.9 L 403.1 780.6 L 401.1 781.8 L 400.4 782.1 L 398.6 782.4 L 398.1 782.7 L 398.0 783.3 L 398.1 784.1 L 398.1 784.8 L 397.7 785.6 L 396.6 786.5 L 394.9 787.2 L 392.7 788.0 L 392.6 787.9 L 392.7 786.1 L 392.3 785.6 L 393.0 784.0 L 392.7 783.0 L 390.4 780.4 L 389.9 779.3 L 389.7 778.4 L 389.8 776.2 L 390.3 774.1 L 390.3 773.2 L 389.5 773.0 L 389.8 772.6 L 389.2 772.1 L 388.7 771.3 L 388.6 770.6 L 389.1 770.3 L 388.9 769.8 L 387.6 768.6 L 387.3 768.2 L 386.7 767.4 L 385.6 766.1 L 385.3 765.9 L 383.8 765.0 L 383.3 765.0 L 382.8 765.3 L 381.2 763.0 L 381.9 760.8 L 381.5 760.1 L 381.5 757.6 L 381.3 756.8 L 380.9 756.5 L 380.4 756.3 L 380.3 755.6 L 379.9 755.2 L 379.0 755.1 L 378.1 755.2 L 377.4 755.1 L 376.9 754.6 L 376.4 753.8 L 375.8 752.4 L 375.6 751.7 L 375.4 750.0 L 375.2 749.3 L 374.7 749.0 L 372.7 748.0 L 372.8 748.9 L 373.1 749.7 L 373.9 751.0 L 373.0 751.7 L 373.5 754.9 L 372.9 755.8 L 372.7 754.8 L 372.7 751.4 L 372.5 750.4 L 371.8 748.5 L 371.0 741.8 L 370.7 740.6 L 370.5 739.7 L 370.8 737.3 L 370.7 736.2 L 370.4 735.1 L 370.1 734.7 L 369.6 734.5 L 369.2 734.4 L 368.8 734.3 L 368.6 734.1 L 368.5 733.7 L 368.2 733.1 L 363.2 728.7 L 362.8 728.6 L 362.7 728.9 L 362.3 728.4 L 361.8 727.4 L 360.9 726.1 L 360.7 725.3 L 360.5 724.9 L 360.1 724.7 L 359.1 724.9 L 358.6 724.8 L 358.4 724.2 L 358.2 723.8 L 356.2 721.7 L 356.1 721.8 L 355.8 721.9 L 355.4 722.0 L 355.2 722.0 L 354.7 721.5 L 353.3 719.5 L 352.8 719.2 L 350.1 716.6 L 349.1 717.0 L 347.3 715.8 L 346.3 715.9 L 345.9 714.6 L 345.0 713.8 L 344.0 713.1 L 343.1 712.2 L 341.2 709.7 L 340.9 708.8 L 340.9 708.2 L 341.1 707.7 L 341.0 707.3 L 340.4 707.1 L 340.1 707.0 L 340.0 706.6 L 340.0 706.2 L 340.0 705.8 L 338.0 704.0 L 337.3 703.0 L 337.7 702.1 L 336.9 701.1 L 336.6 700.5 L 336.4 699.9 L 336.2 699.6 L 335.8 699.5 L 335.6 699.2 L 335.8 698.4 L 334.8 698.3 L 333.9 698.0 L 334.1 697.8 L 334.2 697.7 L 334.3 697.5 L 334.5 697.4 L 334.2 696.8 L 333.8 696.5 L 333.3 696.5 L 332.7 696.7 L 333.0 696.2 L 333.2 695.8 L 333.2 695.3 L 333.0 695.0 L 333.3 694.3 L 333.0 694.0 L 332.4 693.9 L 331.7 694.0 L 331.8 693.3 L 331.7 692.4 L 331.3 691.4 L 330.9 690.8 L 330.7 690.2 L 330.4 688.3 L 330.3 687.9 L 330.2 687.5 L 330.1 684.9 L 330.0 684.6 L 329.9 684.4 L 329.6 684.2 L 329.3 684.2 L 329.1 684.0 L 329.0 683.6 L 328.9 683.1 L 328.9 682.8 L 327.2 681.7 L 326.9 681.3 L 326.9 680.8 L 326.6 680.2 L 326.3 679.7 L 325.6 679.4 L 325.3 679.1 L 325.1 678.9 L 325.0 678.8 L 324.7 678.9 L 324.2 679.4 L 324.1 679.5 L 323.6 679.3 L 323.0 679.0 L 322.6 678.6 L 322.2 678.1 L 320.9 675.3 L 320.4 674.6 L 319.8 673.9 L 319.5 673.4 L 319.5 672.7 L 319.6 671.7 L 320.7 668.5 L 320.9 667.5 L 321.0 667.1 L 321.3 666.9 L 321.3 666.6 L 320.9 665.9 L 320.7 665.9 L 319.7 665.3 L 319.6 665.3 L 317.7 664.8 L 317.2 663.3 L 317.2 663.0 L 316.3 661.8 L 316.1 661.6 L 316.1 661.1 L 316.2 660.6 L 316.4 659.6 L 316.7 659.0 L 316.9 658.7 L 317.1 658.3 L 317.2 657.4 L 317.4 656.4 L 318.0 655.2 L 317.6 654.4 L 316.7 653.9 L 315.8 653.5 L 313.8 652.9 L 313.0 652.3 L 312.5 650.9 L 311.8 649.9 L 311.7 649.4 L 311.7 648.9 L 312.0 647.7 L 312.0 647.3 L 311.7 646.4 L 311.7 645.9 L 311.5 645.4 L 310.6 645.0 L 310.4 644.5 L 310.2 643.5 L 309.7 643.0 L 309.0 642.6 L 307.8 641.6 L 307.8 641.4 L 307.9 640.8 L 307.8 640.3 L 307.3 639.5 L 307.2 639.1 L 307.2 638.6 L 306.9 637.8 L 306.9 637.3 L 307.2 636.8 L 307.7 636.4 L 307.9 636.0 L 307.6 635.6 L 307.7 635.1 L 307.6 634.6 L 307.3 634.1 L 307.2 633.6 L 303.3 632.1 L 302.2 631.5 L 299.8 629.1 L 298.7 628.5 L 298.7 628.2 L 299.2 628.2 L 300.3 628.8 L 300.6 626.8 L 300.4 624.4 L 300.1 623.3 L 298.0 620.2 L 297.1 619.6 L 294.7 619.3 L 293.8 619.3 L 293.3 619.8 L 293.9 621.1 L 293.2 620.5 L 292.6 619.4 L 292.2 618.5 L 292.2 618.0 L 291.5 617.6 L 289.6 614.8 L 288.2 613.9 L 287.9 613.6 L 287.9 613.3 L 288.5 612.0 L 288.2 611.1 L 287.7 610.6 L 286.3 609.9 L 284.5 608.9 L 284.1 608.7 L 283.7 608.1 L 283.3 607.9 L 282.9 607.7 L 281.7 606.0 L 281.3 605.8 L 280.2 605.6 L 279.8 605.5 L 278.9 605.3 L 278.0 604.7 L 275.9 603.0 L 274.2 601.1 L 274.5 600.4 L 273.7 599.9 L 272.5 599.5 L 271.1 599.3 L 270.8 599.1 L 270.4 598.5 L 269.7 597.8 L 269.3 597.3 L 269.3 597.1 L 268.8 596.8 L 267.3 595.4 L 266.6 595.1 L 265.6 595.1 L 264.4 595.3 L 263.5 595.6 L 263.1 596.1 L 262.0 595.6 L 260.0 594.5 L 259.0 594.0 L 259.0 594.6 L 259.3 595.0 L 259.7 595.2 L 260.1 595.6 L 260.3 595.7 L 260.7 596.0 L 261.0 596.3 L 260.7 596.4 L 259.9 596.2 L 255.4 593.4 L 254.7 592.9 L 254.1 592.6 L 253.2 592.3 L 252.3 591.9 L 251.6 590.4 L 250.8 589.6 L 248.3 587.7 L 247.1 586.5 L 244.3 582.0 L 243.4 581.2 L 243.4 580.9 L 243.9 580.9 L 244.2 580.8 L 244.5 580.6 L 244.7 580.2 L 244.0 580.1 L 243.4 579.7 L 242.3 578.7 L 242.0 578.1 L 241.7 576.7 L 241.5 576.2 L 240.0 574.4 L 239.8 573.6 L 240.6 572.4 L 239.0 571.9 L 238.3 571.8 L 238.4 572.2 L 238.7 572.4 L 238.9 572.6 L 239.3 572.8 L 238.4 572.5 L 237.3 571.9 L 236.7 571.2 L 237.1 570.4 L 236.6 570.2 L 236.4 569.9 L 236.5 569.5 L 236.7 569.1 L 236.9 569.5 L 237.3 569.7 L 237.8 569.9 L 238.3 570.1 L 238.1 569.5 L 238.0 569.2 L 238.0 568.9 L 237.9 568.4 L 237.7 568.4 L 237.4 568.5 L 237.1 568.4 L 236.4 567.5 L 236.2 567.5 L 236.1 568.4 L 235.1 567.8 L 233.8 566.7 L 232.8 565.5 L 232.9 564.4 L 233.1 564.6 L 233.5 564.9 L 233.8 565.0 L 233.9 564.7 L 233.7 564.1 L 233.5 563.9 L 233.1 563.8 L 232.8 563.5 L 232.3 563.3 L 231.8 563.4 L 231.3 563.6 L 230.9 563.7 L 230.9 563.5 L 229.6 561.5 L 229.3 560.8 L 229.2 559.9 L 229.1 558.8 L 229.0 558.3 L 228.3 557.9 L 228.2 557.4 L 228.1 556.8 L 228.0 556.6 L 227.7 556.5 L 225.7 555.1 L 225.2 554.6 L 224.9 553.2 L 224.5 552.3 L 224.4 551.7 L 224.5 551.4 L 224.9 550.8 L 225.0 550.5 L 224.7 549.8 L 223.0 547.1 L 222.3 546.7 L 220.9 544.4 L 224.5 541.2 L 225.1 540.0 L 225.1 538.5 L 224.8 537.0 L 224.1 536.3 L 224.1 536.0 L 224.6 535.6 L 224.5 534.9 L 223.7 533.3 L 223.2 534.3 L 222.7 534.5 L 222.2 533.9 L 221.8 532.9 L 222.2 532.6 L 221.4 531.5 L 221.2 530.1 L 221.3 528.5 L 221.2 527.2 L 220.7 525.9 L 220.8 525.1 L 221.7 524.8 L 221.9 524.5 L 222.2 523.9 L 222.2 523.1 L 221.8 522.5 L 221.5 523.5 L 221.2 523.9 L 220.9 524.2 L 220.2 524.2 L 220.1 524.0 L 220.1 523.6 L 219.9 523.2 L 219.6 522.9 L 219.4 522.7 L 219.2 522.6 L 219.0 522.2 L 218.9 521.7 L 218.8 520.9 L 218.7 520.5 L 218.6 520.4 L 218.0 520.1 L 217.9 520.0 L 217.8 519.6 L 217.7 519.4 L 216.1 517.5 L 214.8 514.5 L 213.9 510.4 L 214.0 509.4 L 215.2 509.0 L 216.5 510.6 L 217.4 510.6 L 217.6 509.5 L 217.6 508.5 L 217.7 508.0 L 217.9 507.8 L 218.5 507.4 L 218.7 507.1 L 218.7 506.2 L 219.2 504.2 L 219.3 503.2 L 219.0 503.2 L 218.3 504.9 L 218.0 504.2 L 218.2 503.6 L 218.5 503.1 L 218.7 502.4 L 218.7 500.4 L 219.0 499.0 L 220.5 497.3 L 221.0 495.2 L 221.3 494.7 L 221.7 494.3 L 222.2 493.8 L 222.8 492.4 L 223.6 491.6 L 223.7 491.4 L 223.7 490.8 L 223.5 490.2 L 223.0 489.9 L 222.5 490.0 L 222.1 490.5 L 221.8 491.9 L 221.5 492.4 L 220.4 492.6 L 220.3 491.2 L 220.9 489.2 L 220.6 486.5 L 220.9 483.7 L 220.6 482.4 L 220.2 481.7 L 218.9 480.0 L 217.7 477.2 L 216.8 475.8 L 216.5 475.0 L 216.6 474.4 L 217.8 473.3 L 217.7 472.9 L 215.5 470.4 L 214.6 469.7 L 214.2 470.0 L 214.4 470.2 L 215.2 471.1 L 215.5 471.5 L 215.6 472.0 L 215.7 472.5 L 215.8 473.0 L 216.1 473.5 L 215.8 473.9 L 215.2 472.5 L 213.9 470.5 L 212.6 469.1 L 210.2 464.9 L 210.2 464.2 L 211.6 464.9 L 213.1 468.2 L 213.9 468.5 L 214.4 468.8 L 214.9 468.7 L 215.2 468.3 L 215.5 467.8 L 215.0 467.2 L 214.2 465.7 L 213.7 465.4 L 213.4 465.3 L 213.0 464.9 L 212.7 464.4 L 212.6 463.9 L 212.2 463.1 L 211.3 462.7 L 210.2 462.5 L 209.5 462.1 L 208.5 462.2 L 207.8 461.5 L 206.9 459.4 L 207.4 458.9 L 207.8 458.2 L 208.1 457.5 L 208.2 456.8 L 208.0 455.4 L 207.8 454.6 L 207.8 454.0 L 207.2 453.8 L 206.8 454.5 L 206.2 453.5 L 205.4 452.4 L 204.6 450.7 L 203.8 449.8 L 203.4 448.7 L 202.8 447.9 L 202.7 447.3 L 202.3 446.4 L 202.3 445.7 L 202.0 444.2 L 201.3 443.1 L 200.8 441.7 L 200.5 439.7 L 200.3 438.3 L 200.0 437.3 L 199.9 436.4 L 199.2 435.6 L 198.8 435.0 L 198.7 434.2 L 198.6 433.4 L 197.6 434.0 L 197.1 433.7 L 196.7 433.7 L 196.8 434.5 L 197.2 434.9 L 198.4 435.4 L 198.4 435.7 L 196.8 435.6 L 195.8 434.6 L 195.8 432.2 L 193.7 429.6 L 192.6 426.3 L 192.3 425.1 L 192.1 423.9 L 191.8 422.8 L 191.0 421.9 L 190.6 421.7 L 190.1 421.5 L 189.3 421.3 L 188.9 420.8 L 188.7 420.1 L 188.3 419.2 L 187.7 418.5 L 187.0 418.3 L 186.2 418.1 L 185.6 417.7 L 185.1 417.4 L 184.7 416.6 L 183.9 415.7 L 183.6 415.4 L 182.8 414.8 L 181.8 414.6 L 181.1 414.5 L 180.0 413.7 L 179.4 413.3 L 178.5 412.5 L 177.6 411.4 L 176.6 410.7 L 175.9 410.0 L 174.5 408.7 L 174.1 408.5 L 173.7 408.4 L 173.3 408.6 L 172.9 408.8 L 171.9 408.1 L 171.1 407.5 L 169.2 406.4 L 167.8 405.3 L 168.1 404.7 L 168.9 404.1 L 170.0 404.0 L 169.6 403.5 L 168.9 403.7 L 168.0 404.2 L 167.7 403.5 L 168.2 402.7 L 168.4 401.9 L 167.9 401.7 L 167.6 402.1 L 167.0 402.2 L 166.7 402.7 L 167.0 403.0 L 167.2 403.4 L 167.2 404.0 L 167.3 404.5 L 167.0 404.8 L 166.0 404.4 L 164.6 404.7 L 162.5 403.2 L 161.8 402.6 L 160.0 401.2 L 159.6 400.2 L 159.0 399.8 L 158.2 399.4 L 157.4 399.0 L 156.7 398.4 L 155.8 397.8 L 154.7 397.8 L 154.2 397.8 L 153.5 398.3 L 153.3 398.9 L 153.6 399.9 L 151.6 400.0 L 151.1 399.2 L 149.7 398.6 L 148.7 398.9 L 147.7 397.9 L 147.0 396.8 L 146.0 395.4 L 144.4 394.0 L 143.8 392.4 L 144.3 391.4 L 144.6 391.5 L 145.5 392.1 L 145.9 391.3 L 145.6 390.4 L 139.3 381.4 L 136.4 377.5 L 135.0 375.8 L 135.0 374.4 L 135.1 374.1 L 135.2 373.6 L 135.1 373.1 L 135.0 372.7 L 134.6 372.6 L 134.0 373.2 L 133.6 373.2 L 132.7 372.7 L 132.1 371.9 L 131.3 370.2 L 132.5 370.2 L 133.6 370.4 L 134.6 370.4 L 135.8 370.0 L 136.4 369.2 L 136.4 366.7 L 137.4 364.6 L 137.3 363.5 L 136.4 361.5 L 136.1 360.3 L 136.4 357.4 L 136.3 356.3 L 136.1 355.2 L 135.7 354.2 L 135.1 353.3 L 134.3 352.3 L 133.7 351.8 L 133.2 351.5 L 132.8 351.1 L 132.4 350.2 L 132.0 349.8 L 131.1 349.1 L 130.1 348.1 L 129.3 347.0 L 128.8 345.9 L 128.7 345.4 L 128.6 344.3 L 128.5 343.9 L 128.2 343.4 L 127.5 342.7 L 127.2 342.2 L 128.0 341.6 L 127.4 340.5 L 125.3 338.5 L 125.0 337.9 L 124.2 335.8 L 124.0 335.4 L 123.3 335.0 L 123.1 334.8 L 123.0 334.5 L 123.1 333.9 L 122.9 333.6 L 122.5 333.0 L 121.9 331.6 L 121.5 331.0 L 120.9 330.6 L 119.6 330.1 L 119.0 329.7 L 117.2 326.9 L 116.0 325.5 L 115.0 325.4 L 114.9 326.0 L 115.2 326.6 L 115.4 327.1 L 114.8 327.4 L 114.2 327.2 L 112.8 326.2 L 112.1 326.0 L 111.7 325.7 L 110.7 324.4 L 110.4 324.0 L 110.3 323.7 L 110.4 322.6 L 110.3 322.3 L 109.7 322.2 L 109.4 321.9 L 108.9 320.7 L 108.8 319.5 L 109.2 318.4 L 110.2 317.4 L 110.8 316.4 L 111.0 315.0 L 110.8 313.6 L 110.4 312.5 L 109.3 311.4 L 107.8 310.6 L 106.2 310.2 L 104.7 310.1 L 103.0 309.5 L 101.9 308.1 L 98.9 301.4 L 97.9 299.7 L 95.9 297.1 L 92.4 289.0 L 88.8 282.8 L 86.6 280.1 L 83.9 277.8 L 82.7 276.4 L 81.9 274.3 L 80.5 272.0 L 79.6 268.9 L 78.8 269.1 L 78.1 268.6 L 77.1 266.9 L 74.0 264.3 L 70.3 259.8 L 69.0 257.3 L 68.9 256.9 L 68.8 256.4 L 68.9 256.0 L 69.4 255.3 L 69.5 254.9 L 69.2 254.3 L 68.1 252.7 L 64.2 248.3 L 62.0 246.9 L 61.5 246.4 L 60.4 245.1 L 59.1 243.2 L 57.7 241.9 L 56.0 238.8 L 55.4 237.5 L 55.3 236.5 L 55.2 234.7 L 55.0 233.8 L 54.6 233.2 L 53.1 231.6 L 52.2 230.3 L 51.0 227.3 L 50.1 226.0 L 49.6 225.8 L 48.7 225.4 L 48.3 225.2 L 48.1 224.8 L 47.9 224.2 L 47.4 223.2 L 47.2 221.8 L 46.7 221.1 L 44.4 218.6 L 43.6 217.4 L 43.2 216.9 L 42.5 216.6 L 40.2 214.9 L 40.2 215.2 L 39.9 215.2 L 39.4 214.6 L 40.0 214.1 L 41.0 213.7 L 41.8 213.2 L 42.3 213.4 L 42.3 213.1 L 41.8 212.4 L 41.5 212.3 L 40.3 212.0 L 39.9 211.9 L 39.6 211.9 L 39.6 212.2 L 39.3 212.2 L 39.1 211.9 L 38.8 211.6 L 38.5 211.3 L 38.2 211.2 L 37.3 211.2 L 36.9 211.2 L 36.4 210.6 L 34.2 209.2 L 33.7 209.5 L 33.2 209.5 L 32.7 209.5 L 32.8 209.7 L 33.0 210.0 L 33.2 210.2 L 32.8 209.9 L 32.2 209.6 L 31.7 209.4 L 31.1 209.7 L 30.7 210.0 L 29.3 210.4 L 28.9 210.6 L 28.6 210.8 L 28.4 211.2 L 28.1 211.2 L 28.1 210.8 L 27.8 210.8 L 27.2 211.0 L 26.3 210.8 L 25.3 210.8 L 24.7 211.5 L 24.6 211.3 L 24.5 211.3 L 24.3 211.2 L 24.3 210.8 L 24.7 210.8 L 24.7 210.5 L 24.5 210.1 L 24.7 209.9 L 25.2 209.6 L 25.6 209.5 L 25.2 209.3 L 24.7 209.3 L 24.2 209.3 L 23.7 209.5 L 23.7 209.8 L 24.0 209.8 L 24.0 210.2 L 23.5 210.3 L 23.2 210.7 L 22.8 211.5 L 22.6 211.3 L 22.5 211.3 L 22.3 211.2 L 22.1 211.2 L 22.3 210.9 L 22.6 210.6 L 23.0 210.4 L 23.4 210.2 L 23.4 210.0 L 23.4 209.8 L 23.4 209.5 L 22.8 209.5 L 22.2 209.6 L 21.9 209.9 L 21.8 210.5 L 21.6 210.3 L 21.5 210.3 L 21.4 210.4 L 21.2 210.5 L 21.2 210.3 L 21.2 210.0 L 21.2 209.8 L 20.9 209.8 L 20.9 210.2 L 20.5 210.2 L 20.3 209.8 L 20.1 209.5 L 19.9 209.6 L 19.6 209.8 L 19.2 209.5 L 19.1 209.4 L 18.8 209.0 L 18.6 208.8 L 18.3 208.2 L 18.2 208.3 L 18.0 208.4 L 17.8 208.6 L 17.7 208.8 L 17.1 208.4 L 16.9 208.6 L 16.9 209.1 L 16.7 209.5 L 16.4 209.7 L 15.7 209.9 L 15.4 210.2 L 15.4 210.5 L 16.4 211.2 L 16.4 211.5 L 16.1 211.6 L 16.0 211.6 L 15.9 211.8 L 15.8 211.9 L 15.4 211.5 L 15.2 212.4 L 15.2 213.0 L 14.9 213.4 L 13.9 213.6 L 13.9 213.3 L 14.0 213.3 L 14.1 213.3 L 14.2 213.2 L 13.9 212.9 L 13.7 212.2 L 13.6 211.5 L 13.5 210.3 L 13.2 210.0 L 12.1 210.4 L 12.3 209.8 L 12.0 209.5 L 12.7 208.6 L 13.1 208.2 L 13.5 208.0 L 13.5 207.8 L 13.8 207.6 L 14.2 207.3 L 14.5 207.1 L 14.2 206.8 L 14.3 206.5 L 14.5 206.3 L 14.8 206.2 L 15.1 206.1 L 15.1 206.4 L 15.0 206.4 L 14.9 206.4 L 14.8 206.4 L 15.3 206.7 L 15.7 206.8 L 15.9 206.6 L 16.1 206.1 L 15.8 206.1 L 15.8 205.8 L 15.5 205.5 L 15.6 205.2 L 15.9 204.9 L 16.4 204.8 L 16.4 204.4 L 16.3 204.0 L 16.7 201.7 L 16.9 201.8 L 17.2 202.0 L 17.4 202.1 L 17.4 201.9 L 17.4 201.4 L 17.1 201.6 L 17.0 201.7 L 16.7 201.4 L 17.6 200.5 L 18.6 198.9 L 19.3 197.1 L 19.8 194.8 L 20.7 193.5 L 21.0 192.1 L 21.4 191.2 L 22.7 189.1 L 22.4 186.9 L 22.2 184.5 L 21.5 182.3 L 22.4 179.3 L 23.0 177.7 L 23.7 176.4 L 23.7 176.1 L 23.4 176.1 L 24.2 174.8 L 24.3 174.2 L 24.0 173.7 L 24.0 173.4 L 24.6 171.9 L 24.5 171.2 L 23.7 171.0 L 23.7 170.7 L 24.4 169.6 L 25.1 167.6 L 25.5 165.5 L 25.0 164.2 L 25.0 163.6 L 25.5 162.6 L 25.9 161.6 L 26.9 157.2 L 27.1 156.5 L 27.6 155.4 L 27.5 155.1 L 27.6 154.4 L 28.0 154.0 L 29.1 153.4 L 28.8 152.6 L 28.7 151.5 L 28.8 150.8 L 29.4 151.1 L 29.4 150.9 L 29.5 150.8 L 29.5 150.7 L 29.7 150.8 L 29.4 150.0 L 29.3 149.2 L 29.5 148.5 L 34.6 149.3 L 40.1 150.2 L 47.3 151.3 L 53.7 152.4 L 60.6 153.5 L 66.1 154.4 L 68.7 154.8 L 74.1 155.7 L 78.9 156.4 L 80.2 156.4 L 81.3 155.9 L 86.4 152.1 L 91.3 148.3 L 96.7 144.2 L 100.2 141.4 L 103.2 136.7 L 106.1 132.2 L 108.2 128.9 L 110.8 124.8 L 111.9 123.7 L 113.2 123.1 L 117.2 122.4 L 121.3 121.6 L 128.0 120.3 L 134.6 119.0 L 140.8 117.8 L 146.2 116.8 L 147.2 116.0 L 149.3 111.3 L 150.8 107.9 L 152.5 104.2 L 153.9 101.1 L 154.5 100.2 L 155.5 99.4 L 160.6 96.8 L 166.2 93.9 L 169.6 92.2 L 169.9 92.0 L 169.9 92.0 L 169.9 91.9 L 169.9 91.9 L 167.6 89.4 L 162.5 84.0 L 157.5 78.5 L 152.4 73.0 L 147.3 67.5 L 147.1 67.4 L 147.0 67.2 L 146.8 67.0 L 146.7 66.9 L 140.7 60.9 L 134.7 55.1 L 134.6 55.0 L 128.6 49.0 L 122.6 43.1 L 124.4 42.6 L 134.1 39.9 L 145.5 36.8 L 157.0 33.7 L 159.7 33.0 L 168.5 30.6 L 170.2 30.1 L 178.9 27.8 L 189.3 25.1 L 199.7 22.4 L 210.2 19.6 L 215.4 18.3 L 215.4 18.3 L 215.4 18.3 L 217.0 17.6 L 222.5 12.9 L 223.4 12.3 L 223.9 12.2 L 224.0 12.1 L 224.2 12.1 L 224.3 12.0 L 224.4 12.0 L 233.6 13.4 L 242.8 14.8 L 251.9 16.3 L 261.1 17.7 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 280.6 21.0 L 283.1 21.9 L 285.7 23.3 L 290.5 25.8 L 294.5 28.0 L 298.6 30.2 L 302.7 32.4 L 306.7 34.6 L 310.8 36.9 L 314.8 39.1 L 318.9 41.3 L 323.0 43.5 L 327.0 45.7 L 331.1 47.9 L 335.2 50.1 L 339.2 52.3 L 343.3 54.5 L 347.4 56.7 L 351.4 58.9 L 355.5 61.1 L 359.6 63.3 L 362.7 65.7 L 366.6 68.9 L 370.5 72.0 L 374.4 75.1 L 378.4 78.2 L 382.7 81.7 L 387.1 85.1 L 391.5 88.6 L 392.4 89.4 L 395.9 92.1 L 395.9 92.1 L 395.9 92.1 L 395.9 92.2 L 400.8 95.8 L 404.9 98.9 L 409.0 101.9 L 413.1 105.0 L 417.2 108.1 L 422.5 112.1 L 427.8 116.0 L 433.1 120.0 L 438.4 124.0 L 440.6 125.7 L 443.7 128.0 L 449.0 132.0 L 454.3 135.9 L 459.6 139.9 L 464.0 143.2 L 468.5 146.5 L 472.9 149.9 L 477.3 153.2 L 480.8 155.8 L 481.1 155.9 L 481.4 156.1 L 481.7 156.2 L 482.0 156.3 L 486.3 156.6 L 490.0 156.9 L 493.7 157.2 L 497.3 157.6 L 501.0 157.9 L 505.8 158.3 L 510.5 158.7 L 515.3 159.1 L 520.0 159.5 L 524.8 159.9 L 529.5 160.3 L 534.3 160.7 L 539.0 161.1 L 542.6 161.4 L 546.1 161.7 L 549.6 162.0 L 553.1 162.3 L 558.0 162.7 L 560.0 162.3 L 561.3 162.0 L 562.1 161.9 L 564.1 161.5 L 566.1 161.1 L 571.3 161.7 L 576.5 162.3 L 581.6 162.9 L 586.8 163.5 L 591.4 164.0 L 596.1 164.6 L 600.7 165.2 L 605.3 165.7 L 607.9 166.0 L 607.9 166.0 L 607.9 166.0 L 607.9 166.1 L 608.5 167.0 L 610.7 170.5 L 613.3 177.1 L 613.5 178.3 L 613.7 181.0 L 614.1 182.5 L 614.7 183.9 L 615.4 185.1 L 616.4 185.9 L 617.5 186.6 L 618.4 187.5 L 618.8 188.8 L 621.2 188.7 L 629.5 188.7 L 637.7 188.6 L 646.0 188.5 L 654.2 188.4 L 655.3 189.5 L 655.8 189.9 L 657.0 190.4 L 657.2 190.8 L 657.6 192.9 L 657.7 194.6 L 657.2 195.7 L 656.2 195.3 L 656.0 195.6 L 655.9 195.8 L 655.8 196.0 L 656.8 196.0 L 657.5 195.9 L 658.1 195.4 L 658.4 194.6 L 658.9 195.0 L 658.9 195.4 L 658.4 196.3 L 658.1 197.6 L 658.1 198.2 L 658.3 199.3 L 658.9 200.3 L 662.8 204.3 L 663.0 204.9 L 662.4 205.9 L 662.0 206.8 L 662.0 207.8 L 662.2 208.8 L 662.7 209.6 L 664.2 211.5 L 664.5 212.0 L 664.4 212.6 L 664.3 212.8 L 665.1 213.2 L 666.7 213.9 L 667.2 213.9 L 668.7 213.9 L 669.1 214.0 L 670.1 214.5 L 670.6 214.6 L 670.8 214.7 L 670.8 215.0 L 670.6 215.4 L 670.5 215.6 L 670.2 215.7 L 669.9 215.7 L 669.5 215.6 L 668.7 216.0 L 668.5 216.3 L 668.6 217.0 L 669.0 217.6 L 670.0 218.5 L 671.0 219.3 L 671.9 219.7 L 671.9 219.9 L 672.9 221.3 L 674.8 223.1 L 675.0 223.6 L 674.6 224.6 L 674.6 225.2 L 674.6 225.8 L 674.7 226.0 L 674.6 226.4 L 674.2 227.2 L 673.6 228.0 L 673.0 228.4 L 673.3 227.8 L 673.4 227.4 L 673.3 226.2 L 673.4 225.5 L 673.7 225.1 L 673.9 224.7 L 673.6 224.0 L 673.0 224.7 L 672.2 226.5 L 671.4 227.1 L 672.3 224.9 L 672.4 224.4 L 672.1 223.4 L 671.8 223.5 L 671.4 224.2 L 670.5 227.6 L 670.5 228.4 L 670.4 228.5 L 670.2 228.9 L 670.3 229.1 L 670.8 229.1 L 671.0 228.9 L 671.4 228.0 L 671.7 227.7 L 671.7 229.9 L 671.9 230.4 L 672.3 230.4 L 672.8 230.0 L 673.0 229.4 L 673.3 230.0 L 673.4 230.6 L 673.3 231.5 L 673.9 231.7 L 674.3 231.4 L 674.7 230.9 L 674.9 230.4 L 674.9 231.3 L 674.8 231.6 L 674.6 231.8 L 674.8 232.3 L 674.8 232.6 L 674.5 232.7 L 674.0 232.8 L 674.4 233.8 L 674.6 234.1 L 673.5 233.6 L 673.0 233.6 L 672.7 234.1 L 673.6 234.5 L 674.5 234.5 L 675.1 234.0 L 675.5 233.1 L 675.9 233.1 L 676.2 233.8 L 675.6 234.4 L 675.4 235.3 L 675.7 236.1 L 676.5 236.2 L 676.8 235.8 L 676.6 235.5 L 676.3 235.1 L 676.2 234.8 L 676.5 234.3 L 677.0 234.1 L 678.1 233.8 L 679.0 233.8 L 679.6 234.0 L 681.3 235.5 L 683.0 236.3 L 683.4 236.9 L 682.5 237.5 L 683.2 237.8 L 683.8 237.7 L 684.1 237.4 L 683.8 236.8 L 684.6 237.2 L 685.4 237.4 L 687.1 237.5 L 687.5 237.4 L 688.4 236.9 L 688.7 236.8 L 689.2 236.9 L 690.1 237.1 L 690.6 237.2 L 691.6 237.5 L 692.3 238.1 L 693.3 239.5 L 693.7 239.8 L 694.0 240.0 L 694.3 240.2 L 694.6 240.6 L 694.7 240.9 L 694.8 241.8 L 695.0 242.2 L 694.4 242.2 L 694.0 242.0 L 693.9 241.5 L 694.0 240.9 L 693.7 240.9 L 692.7 242.0 L 690.1 241.8 L 689.2 242.6 L 688.9 242.6 L 688.6 241.7 L 687.8 241.7 L 686.0 242.6 L 686.4 242.8 L 687.4 243.1 L 687.9 243.3 L 688.3 243.6 L 688.6 243.8 L 688.9 244.1 L 689.5 244.3 L 689.8 244.7 L 690.1 244.9 L 690.3 244.8 L 691.1 244.0 L 691.1 243.9 L 691.4 243.7 L 691.5 243.4 L 691.6 243.3 L 691.9 243.4 L 692.3 243.7 L 692.7 243.9 L 692.4 244.6 L 691.9 245.0 L 691.5 245.2 L 691.1 245.6 L 691.0 246.2 L 690.9 247.4 L 690.8 248.0 L 691.3 247.9 L 691.8 247.6 L 692.4 247.2 L 692.9 246.8 L 693.4 246.6 L 694.0 246.8 L 695.0 247.3 L 694.6 248.3 L 694.7 249.2 L 695.1 250.2 L 695.2 251.2 L 695.2 253.3 L 695.4 254.2 L 696.2 254.1 L 696.1 255.0 L 696.5 255.3 L 697.0 255.2 L 697.5 254.8 L 697.2 254.0 L 697.6 253.5 L 698.4 253.5 L 699.0 254.1 L 699.3 253.7 L 699.6 254.3 L 699.4 254.8 L 699.2 255.3 L 699.0 255.9 L 698.9 256.3 L 698.5 256.5 L 698.0 256.5 L 697.5 256.4 L 697.8 257.0 L 699.0 257.2 L 699.3 257.8 L 699.8 257.5 L 700.1 257.1 L 700.6 256.1 L 700.7 256.3 L 700.7 256.4 L 700.8 256.3 L 700.9 256.4 L 700.5 257.3 L 700.9 257.4 L 702.0 257.1 L 702.8 257.2 L 704.0 257.7 L 704.8 257.8 L 703.5 256.5 L 703.1 255.7 L 703.8 255.1 L 704.4 255.0 L 704.8 255.3 L 705.2 255.6 L 705.7 255.8 L 706.1 255.6 L 707.0 254.8 L 706.8 255.5 L 706.4 256.7 L 706.3 257.4 L 706.6 258.6 L 706.9 259.2 L 707.1 259.5 L 708.0 259.9 L 708.8 260.8 L 711.5 264.8 L 712.9 266.4 L 713.3 266.7 L 714.6 267.2 L 715.0 267.6 L 715.7 268.2 L 716.2 268.6 L 719.1 269.8 L 720.9 271.1 L 721.9 271.2 L 723.0 271.1 L 724.1 271.3 L 725.5 272.1 L 726.9 273.3 L 729.2 276.3 L 730.0 277.7 L 733.4 280.0 L 734.1 280.8 L 734.3 282.1 L 732.2 280.3 L 731.1 279.6 L 728.5 279.3 L 727.9 279.1 L 727.4 278.6 L 727.1 276.8 L 726.7 277.1 L 726.3 277.9 L 726.0 278.7 L 726.0 279.3 L 726.0 279.9 L 726.2 280.4 L 726.5 280.9 L 727.0 281.4 L 727.1 281.6 L 726.9 284.7 L 727.0 285.5 L 728.2 289.2 L 728.7 290.0 L 729.5 290.7 L 730.3 291.2 L 734.3 292.5 L 735.7 293.7 L 736.5 295.4 L 736.8 297.6 L 736.8 303.0 L 736.6 304.2 L 736.2 305.1 L 735.2 305.7 L 735.2 304.9 L 734.9 304.7 L 734.4 304.9 L 734.0 305.4 L 734.3 306.6 L 734.1 308.5 L 733.8 310.5 L 733.3 311.8 L 732.6 311.3 L 732.4 310.6 L 732.4 309.8 L 732.4 309.1 L 732.0 308.5 L 731.6 308.1 L 731.2 307.8 L 730.8 307.4 L 730.6 307.2 L 730.3 307.2 L 730.2 307.1 L 730.1 305.7 L 730.0 305.4 L 729.8 305.0 L 729.5 304.5 L 728.9 304.0 L 728.3 303.7 L 727.8 303.9 L 726.6 306.1 L 726.2 306.4 L 725.7 306.7 L 725.9 307.4 L 726.4 308.0 L 726.7 308.3 L 726.8 308.6 L 727.2 309.3 L 727.3 309.8 L 727.1 309.9 L 726.8 310.0 L 726.5 310.2 L 726.3 310.6 L 726.4 311.3 L 726.6 312.0 L 726.7 312.7 L 726.3 313.5 L 727.1 313.8 L 727.8 313.4 L 728.1 312.6 L 727.9 311.8 L 728.4 311.9 L 728.7 312.2 L 729.2 312.8 L 729.5 312.9 L 729.7 312.9 L 729.8 312.9 L 729.8 313.3 L 729.8 313.6 L 729.9 313.8 L 730.0 313.8 L 730.3 313.8 L 731.5 314.1 L 732.0 314.8 L 732.2 315.6 L 732.7 316.5 L 732.7 316.9 L 731.8 317.8 L 732.3 320.1 L 733.4 322.7 L 734.3 324.3 L 737.1 327.5 L 738.2 329.4 L 738.7 331.7 L 738.4 331.7 L 737.6 329.4 L 737.3 329.0 L 736.7 328.9 L 736.1 328.6 L 735.5 328.2 L 734.9 327.4 L 734.2 326.8 L 733.5 326.7 L 733.3 327.7 L 733.7 328.4 L 734.9 329.2 L 735.2 329.7 L 735.5 329.2 L 735.6 329.0 L 735.9 329.0 L 737.6 332.5 L 742.9 339.1 L 744.1 340.1 L 744.0 339.5 L 743.7 338.7 L 743.6 338.1 L 744.0 337.8 L 744.5 337.6 L 744.7 337.7 L 744.9 338.8 L 745.1 339.0 L 745.3 339.2 L 745.4 339.3 L 745.8 340.0 L 746.7 340.4 L 748.2 340.8 L 748.6 341.3 L 749.5 343.5 L 749.2 343.9 L 749.8 344.6 L 750.4 345.9 L 750.9 347.4 L 751.1 348.4 L 751.1 349.1 L 750.8 350.1 L 750.8 350.8 L 750.9 351.4 L 751.1 351.9 L 751.3 352.2 L 751.6 353.1 L 752.2 354.2 L 752.4 355.0 L 752.1 357.0 L 752.4 359.0 L 752.8 360.2 L 753.3 360.7 L 753.7 359.8 L 754.9 360.8 L 756.1 362.3 L 756.7 363.1 L 757.4 363.8 L 758.4 367.1 L 759.5 367.8 L 760.5 368.7 L 760.9 370.6 L 761.0 373.6 L 761.1 374.2 L 761.5 375.0 L 762.0 375.8 L 762.5 376.3 L 763.2 376.3 L 764.2 375.3 Z M 364.8 771.5 L 364.8 772.2 L 364.6 773.1 L 364.3 774.2 L 364.4 775.0 L 364.8 776.5 L 364.4 777.4 L 364.4 777.5 L 363.3 777.5 L 362.1 775.9 L 361.0 775.5 L 360.0 775.4 L 359.5 775.0 L 360.8 774.4 L 361.6 773.8 L 361.3 772.8 L 360.1 772.1 L 358.9 772.3 L 357.6 772.4 L 356.6 772.6 L 355.7 773.1 L 355.0 773.6 L 354.1 773.3 L 353.0 772.2 L 352.3 771.5 L 351.2 771.3 L 350.0 770.4 L 348.9 769.5 L 348.3 768.5 L 348.0 766.9 L 347.2 766.4 L 346.4 766.4 L 345.8 766.2 L 346.0 765.9 L 345.9 764.8 L 345.2 764.0 L 344.8 763.0 L 344.9 762.1 L 345.6 762.3 L 345.8 762.7 L 346.4 763.1 L 348.2 764.0 L 349.2 765.1 L 349.6 765.8 L 349.8 767.0 L 349.8 767.6 L 350.6 768.5 L 351.4 769.3 L 351.7 769.4 L 353.4 769.3 L 354.0 770.2 L 354.9 770.2 L 355.8 769.9 L 356.6 769.9 L 357.2 770.4 L 357.2 771.0 L 357.7 771.0 L 359.1 770.4 L 357.8 770.1 L 357.1 769.0 L 357.7 768.2 L 358.0 766.7 L 358.3 766.3 L 359.0 766.2 L 359.3 766.3 L 359.7 766.4 L 360.9 767.2 L 361.0 768.1 L 361.6 769.1 L 361.5 769.6 L 362.7 769.8 L 363.0 770.7 L 364.8 771.5 Z M 352.4 767.3 L 351.7 766.7 L 351.0 765.8 L 349.8 764.3 L 348.9 762.9 L 348.5 762.3 L 348.5 762.3 L 349.0 761.9 L 350.1 761.8 L 350.9 761.6 L 351.5 761.0 L 352.0 760.2 L 352.5 760.2 L 352.6 760.2 L 352.8 759.2 L 352.5 758.0 L 351.8 757.8 L 351.2 757.5 L 350.6 757.4 L 349.6 757.2 L 349.0 757.1 L 348.9 756.9 L 349.2 756.5 L 349.7 756.3 L 349.8 756.8 L 351.3 756.9 L 352.5 757.4 L 353.3 758.3 L 353.3 758.5 L 353.6 759.9 L 353.6 760.8 L 353.3 761.9 L 353.5 762.7 L 355.0 763.1 L 355.4 764.2 L 353.5 764.2 L 353.0 765.0 L 353.3 765.8 L 354.4 766.2 L 355.0 766.6 L 355.9 767.0 L 356.2 768.2 L 356.2 768.8 L 354.9 768.0 L 353.2 767.4 L 352.4 767.3 Z M 706.7 247.0 L 707.6 247.4 L 710.0 248.0 L 712.4 248.7 L 711.5 249.0 L 710.8 248.8 L 710.1 248.5 L 709.4 248.3 L 708.6 248.4 L 707.9 248.7 L 707.2 249.1 L 706.7 249.6 L 706.3 249.3 L 706.2 249.3 L 706.0 249.3 L 705.6 249.1 L 705.4 249.0 L 705.4 249.0 L 705.4 248.7 L 706.0 248.4 L 706.1 248.1 L 705.9 247.8 L 705.7 247.7 L 705.6 247.5 L 705.1 247.3 L 704.6 247.3 L 704.1 247.5 L 703.6 247.6 L 703.1 247.9 L 702.5 248.4 L 702.0 249.2 L 701.6 250.0 L 701.5 248.7 L 702.3 247.5 L 703.7 246.6 L 705.1 246.3 L 705.6 246.4 L 706.0 246.6 L 706.7 247.0 Z M 125.7 342.2 L 126.2 342.6 L 126.4 342.8 L 126.3 342.8 L 126.1 342.7 L 125.8 342.7 L 125.7 342.9 L 125.9 343.2 L 125.5 343.2 L 124.6 342.6 L 124.4 342.0 L 124.5 341.7 L 124.0 341.7 L 123.5 341.8 L 123.1 341.4 L 122.9 340.7 L 122.5 340.7 L 122.0 341.1 L 121.9 340.7 L 122.2 339.8 L 122.7 339.3 L 123.2 339.3 L 123.9 339.4 L 124.4 339.7 L 124.9 340.7 L 125.2 340.7 L 125.3 340.3 L 125.5 340.6 L 125.7 342.2 Z M 121.8 342.2 L 122.5 342.2 L 122.7 342.4 L 121.8 342.9 L 121.5 343.2 L 121.0 343.7 L 120.5 344.6 L 119.8 345.1 L 118.8 344.4 L 118.0 343.5 L 117.1 342.9 L 115.3 340.9 L 115.1 340.8 L 115.0 340.5 L 115.0 340.3 L 115.1 340.4 L 115.2 340.3 L 115.1 340.0 L 114.6 339.5 L 114.1 338.8 L 114.1 338.4 L 114.6 338.5 L 115.1 338.9 L 115.9 339.9 L 116.3 340.2 L 117.1 340.7 L 118.8 341.3 L 119.5 341.5 L 120.1 341.6 L 120.6 341.8 L 120.8 342.2 L 119.8 342.2 L 119.7 342.9 L 120.0 343.4 L 120.6 343.3 L 121.1 342.7 L 121.8 342.2 Z M 117.5 336.6 L 117.0 336.5 L 116.4 335.9 L 116.5 335.2 L 117.1 334.8 L 117.8 334.9 L 118.3 335.4 L 118.3 336.0 L 117.8 336.4 L 117.5 336.6 Z M 114.7 338.3 L 114.3 338.0 L 114.1 338.0 L 113.9 337.9 L 113.6 337.5 L 113.6 337.0 L 113.2 336.9 L 112.5 336.8 L 112.4 336.6 L 112.6 336.7 L 112.6 336.5 L 112.2 335.9 L 111.5 335.5 L 110.6 335.5 L 110.2 335.8 L 110.0 335.9 L 109.7 336.1 L 109.7 335.6 L 110.2 334.9 L 110.9 334.7 L 111.7 335.0 L 114.0 336.5 L 114.3 336.9 L 114.5 337.4 L 115.2 337.8 L 116.0 338.1 L 117.0 338.7 L 118.6 340.0 L 119.1 340.5 L 119.0 340.7 L 118.8 340.8 L 118.9 341.0 L 118.6 340.9 L 117.9 340.4 L 117.3 340.0 L 116.8 339.9 L 116.6 339.6 L 116.4 339.0 L 115.9 338.8 L 115.6 338.9 L 115.2 338.8 L 114.7 338.3 Z M 119.9 335.8 L 119.8 334.4 L 119.7 334.1 L 119.7 333.5 L 120.0 333.1 L 120.5 333.0 L 120.9 333.2 L 121.1 333.6 L 121.1 334.1 L 121.0 334.5 L 120.8 334.5 L 120.5 334.3 L 120.5 334.3 L 120.6 334.7 L 120.6 334.9 L 120.5 334.8 L 120.8 335.5 L 121.1 336.8 L 120.9 337.3 L 120.4 336.5 L 120.1 336.3 L 119.9 335.8 Z M 109.8 334.7 L 109.7 335.0 L 109.5 335.5 L 109.1 335.8 L 108.8 335.6 L 108.1 335.2 L 104.4 333.4 L 103.4 333.1 L 103.1 333.8 L 102.7 333.6 L 101.8 332.8 L 101.2 332.1 L 100.9 331.1 L 101.3 330.2 L 102.4 329.1 L 102.9 328.5 L 103.3 328.2 L 103.4 328.5 L 103.1 329.1 L 102.3 330.2 L 102.4 330.7 L 102.7 331.1 L 103.1 331.3 L 103.3 331.3 L 103.6 331.4 L 103.8 331.8 L 104.2 332.0 L 104.6 332.1 L 105.8 333.3 L 106.4 333.7 L 107.0 333.8 L 107.4 333.7 L 107.5 333.8 L 107.5 334.1 L 107.7 334.5 L 108.1 334.7 L 108.5 334.7 L 108.6 334.6 L 108.4 334.6 L 108.5 334.4 L 108.7 334.2 L 109.1 334.2 L 109.8 334.7 Z M 103.3 326.8 L 103.3 326.4 L 103.2 325.4 L 103.3 323.3 L 104.0 321.7 L 105.2 320.6 L 105.5 320.5 L 104.9 321.1 L 104.4 321.8 L 104.0 322.7 L 103.9 323.6 L 104.3 324.5 L 105.2 325.3 L 105.5 325.4 L 105.8 325.5 L 105.8 325.8 L 105.4 326.5 L 105.3 327.1 L 105.3 327.4 L 105.4 327.7 L 105.7 327.9 L 106.3 327.8 L 106.4 327.9 L 106.2 328.3 L 105.7 328.5 L 105.1 328.4 L 104.2 327.7 L 103.7 327.4 L 103.3 326.8 Z";
        const SAUDI_REGIONS_D = "M 764.2 375.3 L 767.6 380.8 L 769.8 383.2 L 772.1 384.2 L 774.9 384.5 L 777.5 384.5 L 780.0 383.7 L 783.1 381.3 L 783.2 381.7 L 785.6 381.4 L 786.0 381.6 L 786.4 382.2 L 786.8 382.4 L 787.3 382.0 L 787.4 382.4 L 787.3 382.9 L 787.1 383.2 L 786.8 383.4 L 786.6 383.6 L 786.7 384.2 L 786.9 384.6 L 787.0 384.7 L 786.9 386.4 L 787.1 386.6 L 788.0 386.4 L 788.6 385.9 L 789.9 383.7 L 790.5 383.1 L 791.1 382.7 L 791.5 382.2 L 791.4 381.0 L 792.1 381.4 L 793.0 381.4 L 793.7 381.6 L 794.0 382.2 L 794.2 382.9 L 794.8 382.9 L 795.5 383.0 L 796.2 383.4 L 796.2 383.7 L 795.5 384.1 L 794.5 384.4 L 793.7 384.8 L 793.3 385.6 L 793.2 385.6 L 792.1 386.7 L 791.9 387.1 L 791.6 387.8 L 791.4 388.1 L 788.7 390.1 L 788.3 390.6 L 788.1 390.9 L 787.6 391.7 L 787.3 392.1 L 787.2 392.6 L 787.1 393.7 L 787.0 394.2 L 787.0 394.5 L 787.0 394.8 L 787.0 395.1 L 786.8 395.2 L 786.3 395.2 L 786.1 395.2 L 786.0 395.4 L 786.0 396.4 L 786.0 397.0 L 786.2 397.2 L 789.1 397.5 L 790.2 397.2 L 790.7 396.9 L 791.1 396.5 L 791.6 396.3 L 792.3 396.2 L 795.3 396.8 L 796.2 397.4 L 797.5 398.9 L 799.5 399.5 L 799.8 401.4 L 799.8 402.7 L 799.7 405.8 L 799.9 407.1 L 800.6 408.3 L 803.3 411.6 L 805.7 414.7 L 808.1 417.7 L 810.5 420.8 L 812.9 423.8 L 815.3 426.9 L 817.8 429.9 L 820.2 433.0 L 822.6 436.0 L 825.0 439.1 L 827.4 442.2 L 829.8 445.2 L 832.3 448.3 L 834.7 451.3 L 837.1 454.4 L 839.5 457.4 L 841.9 460.5 L 844.4 463.6 L 845.3 464.4 L 846.5 464.8 L 853.9 465.8 L 860.4 466.6 L 866.8 467.4 L 873.2 468.3 L 879.7 469.1 L 886.1 470.0 L 892.6 470.8 L 899.0 471.7 L 905.5 472.5 L 911.9 473.3 L 918.3 474.2 L 924.8 475.0 L 931.2 475.9 L 937.7 476.7 L 944.1 477.6 L 950.6 478.4 L 957.0 479.2 L 963.3 480.1 L 964.0 479.9 L 967.1 476.0 L 970.1 480.8 L 973.8 487.0 L 977.6 493.1 L 981.3 499.3 L 985.0 505.4 L 987.5 509.5 L 988.0 510.6 L 988.0 511.7 L 986.3 517.3 L 986.0 518.0 L 985.7 519.0 L 984.9 521.7 L 983.5 526.0 L 981.8 531.5 L 979.8 538.1 L 977.5 545.4 L 975.0 553.3 L 974.4 555.2 L 972.5 561.3 L 970.0 569.4 L 967.5 577.2 L 965.2 584.6 L 963.2 591.1 L 961.4 596.7 L 960.1 600.9 L 959.3 603.7 L 958.9 604.7 L 957.5 609.4 L 950.5 611.9 L 942.6 614.7 L 934.6 617.5 L 926.7 620.3 L 918.8 623.1 L 910.8 625.9 L 902.9 628.8 L 895.0 631.6 L 887.1 634.4 L 879.1 637.2 L 871.2 640.0 L 863.3 642.8 L 855.3 645.6 L 847.4 648.4 L 839.5 651.2 L 831.6 654.1 L 823.6 656.9 L 818.5 658.7 L 811.2 659.7 L 803.7 660.8 L 796.3 661.9 L 788.9 662.9 L 781.5 664.0 L 774.0 665.0 L 766.6 666.1 L 759.2 667.2 L 751.8 668.2 L 744.4 669.3 L 736.9 670.4 L 729.5 671.4 L 722.1 672.5 L 714.7 673.5 L 707.3 674.6 L 699.8 675.7 L 692.4 676.7 L 686.4 677.6 L 682.1 679.2 L 680.1 680.3 L 673.4 683.7 L 665.4 687.8 L 656.6 692.4 L 648.6 696.6 L 642.7 699.7 L 641.6 700.4 L 638.0 705.0 L 633.8 710.3 L 626.5 719.7 L 619.6 728.4 L 615.1 734.2 L 614.3 735.7 L 612.1 741.9 L 609.0 750.6 L 607.7 752.4 L 607.7 752.4 L 622.3 632.3 L 634.8 535.3 L 648.0 429.1 L 648.2 418.1 L 647.5 412.1 L 646.4 408.6 L 644.5 404.3 L 642.5 401.2 L 640.7 398.8 L 629.0 387.4 L 612.6 375.9 L 611.7 375.0 L 611.1 374.0 L 610.8 373.2 L 610.4 371.1 L 609.3 305.0 L 609.1 303.4 L 608.8 302.5 L 608.3 301.6 L 607.7 300.7 L 607.0 300.1 L 606.5 299.7 L 591.6 294.0 L 590.7 293.4 L 589.8 292.5 L 588.6 290.7 L 580.9 283.5 L 579.9 282.9 L 578.9 282.6 L 577.7 282.5 L 570.8 283.7 L 569.8 283.7 L 568.7 283.5 L 567.6 283.2 L 566.5 282.7 L 555.1 274.9 L 552.1 273.3 L 550.1 272.6 L 548.1 272.2 L 540.4 272.0 L 538.4 271.6 L 537.4 271.1 L 535.4 269.8 L 531.0 265.8 L 528.1 262.5 L 527.2 261.7 L 526.2 261.2 L 525.1 261.0 L 521.8 260.7 L 519.6 260.1 L 506.5 252.9 L 505.4 252.0 L 504.3 250.6 L 503.7 249.3 L 502.5 245.0 L 501.8 243.9 L 501.0 242.8 L 499.1 241.1 L 495.1 238.3 L 494.7 238.1 L 494.1 237.4 L 492.9 235.8 L 492.5 234.8 L 492.3 233.8 L 492.3 232.9 L 492.4 232.1 L 492.8 230.7 L 493.9 227.9 L 494.9 226.2 L 502.7 217.4 L 505.0 214.2 L 521.3 185.4 L 524.1 181.5 L 527.7 177.7 L 532.2 173.8 L 538.7 170.4 L 560.7 162.7 L 561.3 162.0 L 562.1 161.9 L 564.1 161.5 L 566.1 161.1 L 571.3 161.7 L 576.5 162.3 L 581.6 162.9 L 586.8 163.5 L 591.4 164.0 L 596.1 164.6 L 600.7 165.2 L 605.3 165.7 L 607.9 166.0 L 607.9 166.0 L 607.9 166.0 L 607.9 166.1 L 608.5 167.0 L 610.7 170.5 L 613.3 177.1 L 613.5 178.3 L 613.7 181.0 L 614.1 182.5 L 614.7 183.9 L 615.4 185.1 L 616.4 185.9 L 617.5 186.6 L 618.4 187.5 L 618.8 188.8 L 621.2 188.7 L 629.5 188.7 L 637.7 188.6 L 646.0 188.5 L 654.2 188.4 L 655.3 189.5 L 655.8 189.9 L 657.0 190.4 L 657.2 190.8 L 657.6 192.9 L 657.7 194.6 L 657.2 195.7 L 656.2 195.3 L 656.0 195.6 L 655.9 195.8 L 655.8 196.0 L 656.8 196.0 L 657.5 195.9 L 658.1 195.4 L 658.4 194.6 L 658.9 195.0 L 658.9 195.4 L 658.4 196.3 L 658.1 197.6 L 658.1 198.2 L 658.3 199.3 L 658.9 200.3 L 662.8 204.3 L 663.0 204.9 L 662.4 205.9 L 662.0 206.8 L 662.0 207.8 L 662.2 208.8 L 662.7 209.6 L 664.2 211.5 L 664.5 212.0 L 664.4 212.6 L 664.3 212.8 L 665.1 213.2 L 666.7 213.9 L 667.2 213.9 L 668.7 213.9 L 669.1 214.0 L 670.1 214.5 L 670.6 214.6 L 670.8 214.7 L 670.8 215.0 L 670.6 215.4 L 670.5 215.6 L 670.2 215.7 L 669.9 215.7 L 669.5 215.6 L 668.7 216.0 L 668.5 216.3 L 668.6 217.0 L 669.0 217.6 L 670.0 218.5 L 671.0 219.3 L 671.9 219.7 L 671.9 219.9 L 672.9 221.3 L 674.8 223.1 L 675.0 223.6 L 674.6 224.6 L 674.6 225.2 L 674.6 225.8 L 674.7 226.0 L 674.6 226.4 L 674.2 227.2 L 673.6 228.0 L 673.0 228.4 L 673.3 227.8 L 673.4 227.4 L 673.3 226.2 L 673.4 225.5 L 673.7 225.1 L 673.9 224.7 L 673.6 224.0 L 673.0 224.7 L 672.2 226.5 L 671.4 227.1 L 672.3 224.9 L 672.4 224.4 L 672.1 223.4 L 671.8 223.5 L 671.4 224.2 L 670.5 227.6 L 670.5 228.4 L 670.4 228.5 L 670.2 228.9 L 670.3 229.1 L 670.8 229.1 L 671.0 228.9 L 671.4 228.0 L 671.7 227.7 L 671.7 229.9 L 671.9 230.4 L 672.3 230.4 L 672.8 230.0 L 673.0 229.4 L 673.3 230.0 L 673.4 230.6 L 673.3 231.5 L 673.9 231.7 L 674.3 231.4 L 674.7 230.9 L 674.9 230.4 L 674.9 231.3 L 674.8 231.6 L 674.6 231.8 L 674.8 232.3 L 674.8 232.6 L 674.5 232.7 L 674.0 232.8 L 674.4 233.8 L 674.6 234.1 L 673.5 233.6 L 673.0 233.6 L 672.7 234.1 L 673.6 234.5 L 674.5 234.5 L 675.1 234.0 L 675.5 233.1 L 675.9 233.1 L 676.2 233.8 L 675.6 234.4 L 675.4 235.3 L 675.7 236.1 L 676.5 236.2 L 676.8 235.8 L 676.6 235.5 L 676.3 235.1 L 676.2 234.8 L 676.5 234.3 L 677.0 234.1 L 678.1 233.8 L 679.0 233.8 L 679.6 234.0 L 681.3 235.5 L 683.0 236.3 L 683.4 236.9 L 682.5 237.5 L 683.2 237.8 L 683.8 237.7 L 684.1 237.4 L 683.8 236.8 L 684.6 237.2 L 685.4 237.4 L 687.1 237.5 L 687.5 237.4 L 688.4 236.9 L 688.7 236.8 L 689.2 236.9 L 690.1 237.1 L 690.6 237.2 L 691.6 237.5 L 692.3 238.1 L 693.3 239.5 L 693.7 239.8 L 694.0 240.0 L 694.3 240.2 L 694.6 240.6 L 694.7 240.9 L 694.8 241.8 L 695.0 242.2 L 694.4 242.2 L 694.0 242.0 L 693.9 241.5 L 694.0 240.9 L 693.7 240.9 L 692.7 242.0 L 690.1 241.8 L 689.2 242.6 L 688.9 242.6 L 688.6 241.7 L 687.8 241.7 L 686.0 242.6 L 686.4 242.8 L 687.4 243.1 L 687.9 243.3 L 688.3 243.6 L 688.6 243.8 L 688.9 244.1 L 689.5 244.3 L 689.8 244.7 L 690.1 244.9 L 690.3 244.8 L 691.1 244.0 L 691.1 243.9 L 691.4 243.7 L 691.5 243.4 L 691.6 243.3 L 691.9 243.4 L 692.3 243.7 L 692.7 243.9 L 692.4 244.6 L 691.9 245.0 L 691.5 245.2 L 691.1 245.6 L 691.0 246.2 L 690.9 247.4 L 690.8 248.0 L 691.3 247.9 L 691.8 247.6 L 692.4 247.2 L 692.9 246.8 L 693.4 246.6 L 694.0 246.8 L 695.0 247.3 L 694.6 248.3 L 694.7 249.2 L 695.1 250.2 L 695.2 251.2 L 695.2 253.3 L 695.4 254.2 L 696.2 254.1 L 696.1 255.0 L 696.5 255.3 L 697.0 255.2 L 697.5 254.8 L 697.2 254.0 L 697.6 253.5 L 698.4 253.5 L 699.0 254.1 L 699.3 253.7 L 699.6 254.3 L 699.4 254.8 L 699.2 255.3 L 699.0 255.9 L 698.9 256.3 L 698.5 256.5 L 698.0 256.5 L 697.5 256.4 L 697.8 257.0 L 699.0 257.2 L 699.3 257.8 L 699.8 257.5 L 700.1 257.1 L 700.6 256.1 L 700.7 256.3 L 700.7 256.4 L 700.8 256.3 L 700.9 256.4 L 700.5 257.3 L 700.9 257.4 L 702.0 257.1 L 702.8 257.2 L 704.0 257.7 L 704.8 257.8 L 703.5 256.5 L 703.1 255.7 L 703.8 255.1 L 704.4 255.0 L 704.8 255.3 L 705.2 255.6 L 705.7 255.8 L 706.1 255.6 L 707.0 254.8 L 706.8 255.5 L 706.4 256.7 L 706.3 257.4 L 706.6 258.6 L 706.9 259.2 L 707.1 259.5 L 708.0 259.9 L 708.8 260.8 L 711.5 264.8 L 712.9 266.4 L 713.3 266.7 L 714.6 267.2 L 715.0 267.6 L 715.7 268.2 L 716.2 268.6 L 719.1 269.8 L 720.9 271.1 L 721.9 271.2 L 723.0 271.1 L 724.1 271.3 L 725.5 272.1 L 726.9 273.3 L 729.2 276.3 L 730.0 277.7 L 733.4 280.0 L 734.1 280.8 L 734.3 282.1 L 732.2 280.3 L 731.1 279.6 L 728.5 279.3 L 727.9 279.1 L 727.4 278.6 L 727.1 276.8 L 726.7 277.1 L 726.3 277.9 L 726.0 278.7 L 726.0 279.3 L 726.0 279.9 L 726.2 280.4 L 726.5 280.9 L 727.0 281.4 L 727.1 281.6 L 726.9 284.7 L 727.0 285.5 L 728.2 289.2 L 728.7 290.0 L 729.5 290.7 L 730.3 291.2 L 734.3 292.5 L 735.7 293.7 L 736.5 295.4 L 736.8 297.6 L 736.8 303.0 L 736.6 304.2 L 736.2 305.1 L 735.2 305.7 L 735.2 304.9 L 734.9 304.7 L 734.4 304.9 L 734.0 305.4 L 734.3 306.6 L 734.1 308.5 L 733.8 310.5 L 733.3 311.8 L 732.6 311.3 L 732.4 310.6 L 732.4 309.8 L 732.4 309.1 L 732.0 308.5 L 731.6 308.1 L 731.2 307.8 L 730.8 307.4 L 730.6 307.2 L 730.3 307.2 L 730.2 307.1 L 730.1 305.7 L 730.0 305.4 L 729.8 305.0 L 729.5 304.5 L 728.9 304.0 L 728.3 303.7 L 727.8 303.9 L 726.6 306.1 L 726.2 306.4 L 725.7 306.7 L 725.9 307.4 L 726.4 308.0 L 726.7 308.3 L 726.8 308.6 L 727.2 309.3 L 727.3 309.8 L 727.1 309.9 L 726.8 310.0 L 726.5 310.2 L 726.3 310.6 L 726.4 311.3 L 726.6 312.0 L 726.7 312.7 L 726.3 313.5 L 727.1 313.8 L 727.8 313.4 L 728.1 312.6 L 727.9 311.8 L 728.4 311.9 L 728.7 312.2 L 729.2 312.8 L 729.5 312.9 L 729.7 312.9 L 729.8 312.9 L 729.8 313.3 L 729.8 313.6 L 729.9 313.8 L 730.0 313.8 L 730.3 313.8 L 731.5 314.1 L 732.0 314.8 L 732.2 315.6 L 732.7 316.5 L 732.7 316.9 L 731.8 317.8 L 732.3 320.1 L 733.4 322.7 L 734.3 324.3 L 737.1 327.5 L 738.2 329.4 L 738.7 331.7 L 738.4 331.7 L 737.6 329.4 L 737.3 329.0 L 736.7 328.9 L 736.1 328.6 L 735.5 328.2 L 734.9 327.4 L 734.2 326.8 L 733.5 326.7 L 733.3 327.7 L 733.7 328.4 L 734.9 329.2 L 735.2 329.7 L 735.5 329.2 L 735.6 329.0 L 735.9 329.0 L 737.6 332.5 L 742.9 339.1 L 744.1 340.1 L 744.0 339.5 L 743.7 338.7 L 743.6 338.1 L 744.0 337.8 L 744.5 337.6 L 744.7 337.7 L 744.9 338.8 L 745.1 339.0 L 745.3 339.2 L 745.4 339.3 L 745.8 340.0 L 746.7 340.4 L 748.2 340.8 L 748.6 341.3 L 749.5 343.5 L 749.2 343.9 L 749.8 344.6 L 750.4 345.9 L 750.9 347.4 L 751.1 348.4 L 751.1 349.1 L 750.8 350.1 L 750.8 350.8 L 750.9 351.4 L 751.1 351.9 L 751.3 352.2 L 751.6 353.1 L 752.2 354.2 L 752.4 355.0 L 752.1 357.0 L 752.4 359.0 L 752.8 360.2 L 753.3 360.7 L 753.7 359.8 L 754.9 360.8 L 756.1 362.3 L 756.7 363.1 L 757.4 363.8 L 758.4 367.1 L 759.5 367.8 L 760.5 368.7 L 760.9 370.6 L 761.0 373.6 L 761.1 374.2 L 761.5 375.0 L 762.0 375.8 L 762.5 376.3 L 763.2 376.3 L 764.2 375.3 Z M 706.7 247.0 L 707.6 247.4 L 710.0 248.0 L 712.4 248.7 L 711.5 249.0 L 710.8 248.8 L 710.1 248.5 L 709.4 248.3 L 708.6 248.4 L 707.9 248.7 L 707.2 249.1 L 706.7 249.6 L 706.3 249.3 L 706.2 249.3 L 706.0 249.3 L 705.6 249.1 L 705.4 249.0 L 705.4 249.0 L 705.4 248.7 L 706.0 248.4 L 706.1 248.1 L 705.9 247.8 L 705.7 247.7 L 705.6 247.5 L 705.1 247.3 L 704.6 247.3 L 704.1 247.5 L 703.6 247.6 L 703.1 247.9 L 702.5 248.4 L 702.0 249.2 L 701.6 250.0 L 701.5 248.7 L 702.3 247.5 L 703.7 246.6 L 705.1 246.3 L 705.6 246.4 L 706.0 246.6 L 706.7 247.0 Z M 224.4 12.0 L 233.6 13.4 L 242.8 14.8 L 251.9 16.3 L 261.1 17.7 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 264.8 18.3 L 280.6 21.0 L 283.1 21.9 L 285.7 23.3 L 290.5 25.8 L 294.5 28.0 L 298.6 30.2 L 302.7 32.4 L 306.7 34.6 L 310.8 36.9 L 314.8 39.1 L 318.9 41.3 L 323.0 43.5 L 327.0 45.7 L 331.1 47.9 L 335.2 50.1 L 339.2 52.3 L 343.3 54.5 L 347.4 56.7 L 351.4 58.9 L 355.5 61.1 L 359.6 63.3 L 362.7 65.7 L 366.6 68.9 L 370.5 72.0 L 374.4 75.1 L 378.4 78.2 L 382.7 81.7 L 387.1 85.1 L 391.5 88.6 L 392.4 89.4 L 395.9 92.1 L 395.9 92.1 L 395.9 92.1 L 395.9 92.2 L 400.8 95.8 L 404.9 98.9 L 409.0 101.9 L 413.1 105.0 L 417.2 108.1 L 422.5 112.1 L 427.8 116.0 L 433.1 120.0 L 438.4 124.0 L 440.6 125.7 L 443.7 128.0 L 449.0 132.0 L 454.3 135.9 L 459.6 139.9 L 464.0 143.2 L 468.5 146.5 L 472.9 149.9 L 477.3 153.2 L 480.8 155.8 L 481.1 155.9 L 481.4 156.1 L 481.7 156.2 L 482.0 156.3 L 486.3 156.6 L 490.0 156.9 L 493.7 157.2 L 497.3 157.6 L 501.0 157.9 L 505.8 158.3 L 510.5 158.7 L 515.3 159.1 L 520.0 159.5 L 524.8 159.9 L 529.5 160.3 L 534.3 160.7 L 539.0 161.1 L 542.6 161.4 L 546.1 161.7 L 549.6 162.0 L 553.1 162.3 L 558.0 162.7 L 560.0 162.3 L 561.3 162.0 L 560.7 162.7 L 538.7 170.4 L 532.2 173.8 L 527.7 177.7 L 524.1 181.5 L 521.3 185.4 L 505.0 214.2 L 502.7 217.4 L 494.9 226.2 L 493.9 227.9 L 492.8 230.7 L 492.4 232.1 L 492.3 232.9 L 492.3 233.8 L 492.5 234.8 L 492.9 235.8 L 494.1 237.4 L 494.7 238.1 L 492.7 240.7 L 491.8 241.2 L 490.6 241.7 L 489.5 241.6 L 488.5 241.2 L 487.7 240.6 L 487.0 239.8 L 486.9 239.7 L 486.7 239.4 L 485.8 238.7 L 485.2 237.3 L 484.0 235.9 L 476.3 229.4 L 475.2 228.7 L 473.1 227.6 L 471.5 227.0 L 457.2 224.9 L 456.0 224.5 L 454.4 223.8 L 453.1 222.9 L 452.0 221.9 L 450.4 219.8 L 446.5 210.1 L 438.7 196.8 L 437.9 195.8 L 436.8 195.0 L 435.6 194.6 L 434.0 194.7 L 432.7 195.2 L 427.3 198.5 L 425.4 199.4 L 424.4 199.5 L 423.2 199.4 L 421.4 198.8 L 416.5 196.4 L 415.2 196.0 L 413.6 195.9 L 409.0 196.3 L 407.8 196.2 L 406.5 195.9 L 404.9 194.9 L 403.9 193.8 L 403.1 192.3 L 402.8 191.2 L 402.7 190.6 L 402.5 186.9 L 402.4 186.5 L 402.0 186.0 L 401.0 185.6 L 399.4 185.5 L 398.0 185.8 L 396.7 186.4 L 393.0 188.3 L 391.7 188.8 L 390.3 189.1 L 388.8 189.2 L 387.1 188.9 L 384.8 188.1 L 383.2 187.2 L 381.8 186.1 L 376.2 179.8 L 375.2 179.0 L 374.1 178.4 L 372.0 177.6 L 356.2 174.1 L 355.0 174.0 L 350.0 174.3 L 344.4 175.7 L 343.2 175.9 L 341.9 175.8 L 340.3 175.6 L 329.1 172.2 L 327.6 171.9 L 325.7 171.9 L 322.3 172.3 L 297.7 177.6 L 296.7 177.6 L 293.9 176.9 L 288.6 174.8 L 295.2 168.8 L 296.0 167.7 L 296.4 166.8 L 296.6 166.1 L 296.7 165.8 L 297.8 149.4 L 298.0 148.3 L 298.4 147.3 L 299.0 146.2 L 299.9 145.2 L 301.1 144.2 L 306.1 140.6 L 344.8 118.3 L 348.6 115.4 L 350.7 113.5 L 351.5 112.4 L 351.7 111.5 L 351.4 110.5 L 350.5 109.6 L 343.6 104.7 L 341.4 102.6 L 340.5 101.6 L 339.2 99.4 L 337.1 94.9 L 336.5 94.1 L 335.4 92.8 L 334.4 91.9 L 332.7 90.8 L 331.3 90.4 L 325.8 89.7 L 322.1 89.7 L 319.6 89.4 L 318.0 88.9 L 316.8 88.3 L 307.5 81.5 L 306.0 80.9 L 304.2 80.4 L 299.7 80.5 L 296.9 80.8 L 271.6 80.2 L 267.2 79.4 L 265.7 78.8 L 264.5 78.2 L 261.1 75.4 L 260.0 74.7 L 258.9 74.1 L 257.3 73.7 L 226.0 69.3 L 219.9 69.2 L 205.6 71.1 L 185.0 73.0 L 182.7 72.9 L 180.7 72.4 L 179.6 72.0 L 178.6 71.5 L 177.6 70.7 L 176.8 69.8 L 175.2 67.2 L 174.4 65.5 L 173.1 63.4 L 171.6 61.4 L 170.1 60.2 L 166.2 57.5 L 165.4 56.7 L 165.1 55.9 L 164.9 55.2 L 164.9 54.9 L 164.6 53.6 L 164.4 50.6 L 164.6 48.9 L 170.2 30.1 L 178.9 27.8 L 189.3 25.1 L 199.7 22.4 L 210.2 19.6 L 215.4 18.3 L 215.4 18.3 L 215.4 18.3 L 217.0 17.6 L 222.5 12.9 L 223.4 12.3 L 223.9 12.2 L 224.0 12.1 L 224.2 12.1 L 224.3 12.0 L 224.4 12.0 Z M 78.9 156.4 L 80.2 156.4 L 81.3 155.9 L 86.4 152.1 L 91.3 148.3 L 96.7 144.2 L 100.2 141.4 L 103.2 136.7 L 106.1 132.2 L 108.2 128.9 L 110.8 124.8 L 111.9 123.7 L 113.2 123.1 L 117.2 122.4 L 121.3 121.6 L 128.0 120.3 L 134.6 119.0 L 140.8 117.8 L 146.2 116.8 L 147.2 116.0 L 149.3 111.3 L 150.8 107.9 L 152.5 104.2 L 153.9 101.1 L 154.5 100.2 L 155.5 99.4 L 160.6 96.8 L 166.2 93.9 L 169.6 92.2 L 169.9 92.0 L 169.9 92.0 L 169.9 91.9 L 169.9 91.9 L 167.6 89.4 L 162.5 84.0 L 157.5 78.5 L 152.4 73.0 L 147.3 67.5 L 147.1 67.4 L 147.0 67.2 L 146.8 67.0 L 146.7 66.9 L 140.7 60.9 L 134.7 55.1 L 134.6 55.0 L 128.6 49.0 L 122.6 43.1 L 124.4 42.6 L 134.1 39.9 L 145.5 36.8 L 157.0 33.7 L 159.7 33.0 L 168.5 30.6 L 170.2 30.1 L 164.6 48.9 L 164.4 50.6 L 164.6 53.6 L 164.9 54.9 L 164.9 55.2 L 165.1 55.9 L 165.4 56.7 L 166.2 57.5 L 170.1 60.2 L 171.6 61.4 L 173.1 63.4 L 174.4 65.5 L 175.2 67.2 L 176.8 69.8 L 177.6 70.7 L 178.6 71.5 L 179.6 72.0 L 180.7 72.4 L 182.7 72.9 L 185.0 73.0 L 205.6 71.1 L 219.9 69.2 L 226.0 69.3 L 257.3 73.7 L 258.9 74.1 L 260.0 74.7 L 261.1 75.4 L 264.5 78.2 L 265.7 78.8 L 267.2 79.4 L 271.6 80.2 L 296.9 80.8 L 299.7 80.5 L 304.2 80.4 L 306.0 80.9 L 307.5 81.5 L 316.8 88.3 L 318.0 88.9 L 319.6 89.4 L 322.1 89.7 L 325.8 89.7 L 331.3 90.4 L 332.7 90.8 L 334.4 91.9 L 335.4 92.8 L 336.5 94.1 L 337.1 94.9 L 339.2 99.4 L 340.5 101.6 L 341.4 102.6 L 343.6 104.7 L 350.5 109.6 L 351.4 110.5 L 351.7 111.5 L 351.5 112.4 L 350.7 113.5 L 348.6 115.4 L 344.8 118.3 L 306.1 140.6 L 301.1 144.2 L 299.9 145.2 L 299.0 146.2 L 298.4 147.3 L 298.0 148.3 L 297.8 149.4 L 296.7 165.8 L 296.6 166.1 L 296.4 166.8 L 296.0 167.7 L 295.2 168.8 L 288.6 174.8 L 285.7 174.2 L 284.7 174.3 L 267.2 181.0 L 250.0 190.2 L 241.9 192.3 L 224.4 200.1 L 223.2 200.8 L 222.2 201.6 L 217.1 206.8 L 215.3 205.4 L 214.7 205.1 L 213.8 204.9 L 212.7 204.8 L 211.1 205.0 L 209.7 205.4 L 204.9 207.7 L 203.7 208.1 L 202.6 208.3 L 201.5 208.2 L 200.4 207.5 L 199.7 206.8 L 198.4 203.8 L 196.4 203.9 L 195.5 203.8 L 194.5 203.4 L 193.0 202.6 L 191.9 202.3 L 190.4 202.7 L 189.2 203.3 L 187.7 203.8 L 186.0 203.8 L 176.7 202.9 L 173.9 202.4 L 168.8 200.7 L 166.6 199.6 L 163.6 197.2 L 162.7 196.2 L 162.0 195.2 L 161.5 194.2 L 160.8 192.5 L 160.3 190.4 L 159.9 187.5 L 159.8 183.2 L 160.2 175.3 L 160.0 174.2 L 159.5 173.2 L 158.7 172.5 L 157.7 172.3 L 156.6 172.7 L 153.8 175.2 L 150.7 177.1 L 149.7 177.9 L 149.0 178.9 L 148.5 179.9 L 146.6 184.4 L 146.0 185.4 L 145.3 186.2 L 144.2 186.8 L 142.9 187.0 L 134.9 186.6 L 131.1 185.9 L 124.0 183.7 L 121.4 183.3 L 117.7 183.3 L 106.6 185.6 L 101.5 187.4 L 100.8 187.4 L 99.7 187.3 L 97.7 186.8 L 97.4 186.6 L 97.1 186.3 L 85.2 171.7 L 83.7 170.5 L 81.6 169.1 L 80.5 168.6 L 71.4 166.6 L 68.4 166.6 L 64.8 167.2 L 58.6 167.6 L 49.1 169.3 L 47.1 169.8 L 45.5 170.6 L 43.9 172.0 L 43.1 172.4 L 42.0 172.6 L 35.4 172.0 L 31.6 171.2 L 30.0 171.1 L 28.4 171.4 L 24.5 171.5 L 24.5 171.5 L 24.5 171.2 L 23.7 171.0 L 23.7 170.7 L 24.4 169.6 L 25.1 167.6 L 25.5 165.5 L 25.0 164.2 L 25.0 163.6 L 25.5 162.6 L 25.9 161.6 L 26.9 157.2 L 27.1 156.5 L 27.6 155.4 L 27.5 155.1 L 27.6 154.4 L 28.0 154.0 L 29.1 153.4 L 28.8 152.6 L 28.7 151.5 L 28.8 150.8 L 29.4 151.1 L 29.4 150.9 L 29.5 150.8 L 29.5 150.7 L 29.7 150.8 L 29.4 150.0 L 29.3 149.2 L 29.5 148.5 L 34.6 149.3 L 40.1 150.2 L 47.3 151.3 L 53.7 152.4 L 60.6 153.5 L 66.1 154.4 L 68.7 154.8 L 74.1 155.7 L 78.9 156.4 Z M 607.7 752.4 L 607.6 752.5 L 602.3 755.6 L 596.6 759.0 L 595.3 759.6 L 593.8 759.8 L 587.7 759.5 L 587.0 759.5 L 586.4 759.1 L 582.5 753.6 L 579.1 748.7 L 576.1 744.5 L 574.4 743.4 L 564.1 744.9 L 556.4 746.0 L 545.2 744.8 L 536.4 743.9 L 524.9 742.7 L 515.1 741.6 L 513.0 740.9 L 505.4 736.4 L 502.8 735.9 L 495.0 735.8 L 493.9 735.8 L 488.1 735.8 L 478.7 735.7 L 477.7 736.0 L 474.8 737.1 L 473.5 737.2 L 470.3 736.5 L 467.5 736.4 L 463.0 736.9 L 459.5 737.7 L 458.6 737.8 L 456.6 737.2 L 455.7 737.1 L 455.0 737.6 L 454.3 738.8 L 453.6 739.7 L 452.7 740.1 L 451.5 739.9 L 449.8 739.0 L 449.0 738.9 L 448.0 739.4 L 447.3 740.3 L 446.7 741.2 L 446.0 742.0 L 444.9 742.1 L 444.3 742.0 L 444.0 741.9 L 443.9 741.6 L 443.7 741.2 L 443.8 740.3 L 443.8 739.7 L 443.5 739.6 L 442.5 739.9 L 441.6 740.0 L 439.8 739.8 L 438.1 740.0 L 437.2 740.0 L 436.3 739.6 L 434.4 738.1 L 432.0 735.4 L 432.1 733.9 L 433.3 728.9 L 433.2 726.3 L 432.3 723.3 L 432.1 722.1 L 432.2 720.7 L 432.6 718.8 L 433.8 707.8 L 433.7 705.8 L 433.2 703.8 L 432.5 701.6 L 432.0 699.4 L 432.1 698.2 L 432.5 696.8 L 433.4 695.0 L 434.6 693.4 L 442.1 685.4 L 447.3 680.9 L 448.8 679.4 L 449.3 678.5 L 449.9 677.5 L 451.0 674.9 L 451.6 673.7 L 452.6 672.6 L 453.7 671.8 L 454.8 671.4 L 458.0 670.7 L 460.0 670.0 L 462.2 668.9 L 464.2 667.5 L 465.1 666.6 L 465.8 665.7 L 466.4 664.7 L 466.8 663.5 L 467.1 662.2 L 467.3 660.3 L 467.3 658.6 L 467.1 656.4 L 465.5 650.2 L 465.4 649.0 L 465.7 647.7 L 466.9 645.9 L 468.0 645.0 L 471.0 643.3 L 471.8 642.7 L 472.2 642.1 L 472.6 641.0 L 472.7 639.4 L 472.7 633.2 L 485.6 641.3 L 488.9 643.0 L 491.4 643.9 L 495.8 645.0 L 507.8 645.8 L 616.3 634.0 L 622.3 632.3 L 607.7 752.4 L 607.7 752.4 Z M 432.0 735.4 L 431.2 734.4 L 429.2 733.2 L 425.8 731.7 L 425.0 731.5 L 423.5 731.4 L 422.6 731.2 L 421.6 731.4 L 420.6 731.8 L 418.3 733.2 L 414.5 727.3 L 413.7 726.3 L 412.7 725.5 L 409.2 724.2 L 408.3 723.5 L 407.6 722.6 L 406.1 719.4 L 405.5 718.4 L 404.3 717.2 L 400.7 714.3 L 400.0 713.0 L 399.7 711.8 L 399.8 709.8 L 399.6 708.8 L 399.0 708.1 L 397.2 707.7 L 396.8 707.8 L 394.7 709.1 L 392.7 710.5 L 391.9 711.4 L 391.3 712.3 L 390.2 714.3 L 388.1 722.4 L 387.7 723.4 L 387.1 724.1 L 386.2 724.5 L 385.3 724.5 L 384.2 724.0 L 383.1 723.3 L 378.8 718.7 L 378.0 717.5 L 377.4 716.4 L 377.1 715.4 L 376.5 714.3 L 375.6 713.4 L 374.3 712.7 L 373.2 712.4 L 365.9 712.3 L 364.8 712.0 L 363.9 711.5 L 362.9 710.3 L 362.4 709.3 L 361.8 707.5 L 361.5 707.0 L 360.8 706.2 L 359.6 705.5 L 358.5 705.2 L 357.5 705.1 L 354.4 705.5 L 353.5 705.3 L 352.7 704.6 L 352.3 703.2 L 352.2 702.1 L 352.3 700.9 L 353.3 695.0 L 353.2 694.0 L 353.0 693.1 L 352.5 692.4 L 350.7 691.9 L 345.5 692.3 L 347.2 686.0 L 347.3 684.6 L 347.3 683.3 L 347.0 681.9 L 343.8 672.1 L 343.3 671.2 L 342.5 670.4 L 341.6 669.8 L 340.7 669.5 L 338.7 669.1 L 336.7 668.9 L 331.6 669.0 L 330.7 668.8 L 329.8 668.3 L 329.0 667.4 L 328.5 666.5 L 328.1 665.5 L 327.8 664.4 L 327.6 662.4 L 327.9 650.9 L 328.0 650.0 L 328.4 649.5 L 329.2 649.9 L 330.0 650.5 L 330.9 651.0 L 331.8 651.0 L 332.7 650.6 L 335.0 648.8 L 337.0 647.6 L 338.1 647.3 L 339.1 647.1 L 340.1 647.0 L 345.3 647.6 L 345.9 647.6 L 346.6 647.4 L 347.5 647.0 L 348.3 646.4 L 349.0 645.5 L 349.4 644.6 L 351.0 639.6 L 351.0 638.4 L 350.7 637.2 L 348.7 633.8 L 348.5 632.9 L 348.4 631.5 L 348.4 630.4 L 349.8 624.0 L 349.9 623.0 L 349.9 622.0 L 349.6 620.9 L 349.0 619.9 L 348.3 619.1 L 347.8 618.7 L 347.1 618.4 L 346.2 618.3 L 344.2 618.4 L 342.2 619.2 L 346.8 609.0 L 347.5 606.6 L 347.8 603.1 L 348.1 601.7 L 348.9 600.4 L 349.9 599.5 L 355.4 595.6 L 356.3 594.7 L 357.4 593.2 L 357.7 592.0 L 357.5 590.8 L 357.0 589.9 L 355.8 588.8 L 355.5 587.3 L 355.4 586.0 L 357.6 578.4 L 358.5 579.8 L 363.2 589.6 L 364.0 590.5 L 364.9 591.3 L 365.8 591.9 L 366.8 592.2 L 368.2 592.1 L 369.7 591.6 L 372.2 590.2 L 373.8 589.1 L 385.5 578.5 L 394.7 573.5 L 396.0 572.4 L 397.8 570.6 L 398.9 569.8 L 400.2 569.3 L 401.9 568.9 L 404.8 568.9 L 405.5 568.8 L 406.4 568.5 L 409.2 567.3 L 410.7 566.8 L 412.7 566.6 L 414.1 566.7 L 415.3 566.9 L 418.2 567.9 L 419.6 567.8 L 421.2 567.3 L 428.5 563.0 L 433.4 561.1 L 440.2 567.2 L 442.7 570.1 L 444.2 572.5 L 446.9 576.2 L 450.8 580.4 L 451.4 581.6 L 451.7 582.6 L 451.8 583.5 L 451.7 584.5 L 451.7 584.7 L 451.4 585.7 L 451.0 586.6 L 448.2 590.8 L 447.3 592.7 L 445.5 601.2 L 445.5 602.4 L 445.9 603.9 L 446.6 605.1 L 449.3 608.3 L 453.7 615.8 L 471.9 632.6 L 472.7 633.2 L 472.7 639.4 L 472.6 641.0 L 472.2 642.1 L 471.8 642.7 L 471.0 643.3 L 468.0 645.0 L 466.9 645.9 L 465.7 647.7 L 465.4 649.0 L 465.5 650.2 L 467.1 656.4 L 467.3 658.6 L 467.3 660.3 L 467.1 662.2 L 466.8 663.5 L 466.4 664.7 L 465.8 665.7 L 465.1 666.6 L 464.2 667.5 L 462.2 668.9 L 460.0 670.0 L 458.0 670.7 L 454.8 671.4 L 453.7 671.8 L 452.6 672.6 L 451.6 673.7 L 451.0 674.9 L 449.9 677.5 L 449.3 678.5 L 448.8 679.4 L 447.3 680.9 L 442.1 685.4 L 434.6 693.4 L 433.4 695.0 L 432.5 696.8 L 432.1 698.2 L 432.0 699.4 L 432.5 701.6 L 433.2 703.8 L 433.7 705.8 L 433.8 707.8 L 432.6 718.8 L 432.2 720.7 L 432.1 722.1 L 432.3 723.3 L 433.2 726.3 L 433.3 728.9 L 432.1 733.9 L 432.0 735.4 Z M 411.1 772.5 L 411.1 772.6 L 410.8 773.5 L 410.0 773.7 L 408.1 773.1 L 407.0 772.9 L 406.4 773.1 L 406.2 773.8 L 406.1 774.9 L 405.9 775.8 L 404.7 779.0 L 404.1 779.9 L 403.1 780.6 L 401.1 781.8 L 400.4 782.1 L 398.6 782.4 L 398.1 782.7 L 398.0 783.3 L 398.1 784.1 L 398.1 784.8 L 397.7 785.6 L 396.6 786.5 L 394.9 787.2 L 392.7 788.0 L 392.6 787.9 L 392.7 786.1 L 392.3 785.6 L 393.0 784.0 L 392.7 783.0 L 390.4 780.4 L 389.9 779.3 L 389.7 778.4 L 389.8 776.2 L 390.3 774.1 L 390.3 773.2 L 389.5 773.0 L 389.8 772.6 L 389.2 772.1 L 388.7 771.3 L 388.6 770.6 L 389.1 770.3 L 388.9 769.8 L 387.6 768.6 L 387.3 768.2 L 386.7 767.4 L 385.6 766.1 L 385.3 765.9 L 383.8 765.0 L 383.3 765.0 L 382.8 765.3 L 381.2 763.0 L 381.9 760.8 L 381.5 760.1 L 381.5 757.6 L 381.3 756.8 L 380.9 756.5 L 380.4 756.3 L 380.3 755.6 L 379.9 755.2 L 379.0 755.1 L 378.1 755.2 L 377.4 755.1 L 376.9 754.6 L 376.4 753.8 L 375.8 752.4 L 375.6 751.7 L 375.4 750.0 L 375.2 749.3 L 374.7 749.0 L 372.7 748.0 L 372.8 748.9 L 373.1 749.7 L 373.9 751.0 L 373.0 751.7 L 373.5 754.9 L 372.9 755.8 L 372.7 754.8 L 372.7 751.4 L 372.5 750.4 L 371.8 748.5 L 371.0 741.8 L 370.7 740.6 L 370.5 739.7 L 370.8 737.3 L 370.7 736.2 L 370.4 735.1 L 370.1 734.7 L 369.6 734.5 L 369.2 734.4 L 368.8 734.3 L 368.6 734.1 L 368.5 733.7 L 368.2 733.1 L 363.2 728.7 L 362.8 728.6 L 362.7 728.9 L 362.3 728.4 L 361.8 727.4 L 360.9 726.1 L 360.7 725.3 L 360.5 724.9 L 360.1 724.7 L 359.1 724.9 L 358.6 724.8 L 358.4 724.2 L 358.2 723.8 L 356.2 721.7 L 356.1 721.8 L 355.8 721.9 L 355.4 722.0 L 355.2 722.0 L 354.7 721.5 L 353.3 719.5 L 352.8 719.2 L 350.1 716.6 L 349.1 717.0 L 347.3 715.8 L 346.3 715.9 L 345.9 714.6 L 345.0 713.8 L 344.0 713.1 L 343.1 712.2 L 341.2 709.7 L 340.9 708.8 L 340.9 708.2 L 341.1 707.7 L 341.0 707.3 L 340.4 707.1 L 340.1 707.0 L 340.0 706.6 L 340.0 706.2 L 340.0 705.8 L 338.0 704.0 L 337.3 703.0 L 337.7 702.1 L 337.5 701.8 L 337.5 701.8 L 337.5 701.8 L 338.3 699.7 L 338.8 698.9 L 339.5 698.0 L 340.4 697.4 L 343.3 695.8 L 344.1 694.9 L 344.7 694.2 L 345.5 692.3 L 350.7 691.9 L 352.5 692.4 L 353.0 693.1 L 353.2 694.0 L 353.3 695.0 L 352.3 700.9 L 352.2 702.1 L 352.3 703.2 L 352.7 704.6 L 353.5 705.3 L 354.4 705.5 L 357.5 705.1 L 358.5 705.2 L 359.6 705.5 L 360.8 706.2 L 361.5 707.0 L 361.8 707.5 L 362.4 709.3 L 362.9 710.3 L 363.9 711.5 L 364.8 712.0 L 365.9 712.3 L 373.2 712.4 L 374.3 712.7 L 375.6 713.4 L 376.5 714.3 L 377.1 715.4 L 377.4 716.4 L 378.0 717.5 L 378.8 718.7 L 383.1 723.3 L 384.2 724.0 L 385.3 724.5 L 386.2 724.5 L 387.1 724.1 L 387.7 723.4 L 388.1 722.4 L 390.2 714.3 L 391.3 712.3 L 391.9 711.4 L 392.7 710.5 L 394.7 709.1 L 396.8 707.8 L 397.2 707.7 L 399.0 708.1 L 399.6 708.8 L 399.8 709.8 L 399.7 711.8 L 400.0 713.0 L 400.7 714.3 L 404.3 717.2 L 405.5 718.4 L 406.1 719.4 L 407.6 722.6 L 408.3 723.5 L 409.2 724.2 L 412.7 725.5 L 413.7 726.3 L 414.5 727.3 L 418.3 733.2 L 416.5 734.4 L 412.5 737.9 L 410.2 740.7 L 410.1 741.0 L 412.8 741.8 L 413.7 742.6 L 414.1 743.6 L 414.0 744.6 L 412.9 745.1 L 411.9 745.4 L 410.7 745.9 L 409.7 746.7 L 409.4 747.6 L 409.5 748.8 L 409.2 749.8 L 408.2 751.7 L 407.9 752.8 L 408.1 753.6 L 408.5 754.4 L 408.8 755.5 L 408.8 756.5 L 408.6 757.5 L 407.8 759.4 L 407.5 760.6 L 407.7 761.4 L 408.7 763.4 L 409.2 765.2 L 409.8 765.6 L 411.5 766.1 L 411.9 766.5 L 412.3 767.0 L 412.3 767.7 L 412.1 768.2 L 411.8 768.4 L 411.4 768.6 L 410.9 768.9 L 410.3 770.0 L 410.4 770.6 L 410.8 771.4 L 411.1 772.5 Z M 364.8 771.5 L 364.8 772.2 L 364.6 773.1 L 364.3 774.2 L 364.4 775.0 L 364.8 776.5 L 364.4 777.4 L 364.4 777.5 L 363.3 777.5 L 362.1 775.9 L 361.0 775.5 L 360.0 775.4 L 359.5 775.0 L 360.8 774.4 L 361.6 773.8 L 361.3 772.8 L 360.1 772.1 L 358.9 772.3 L 357.6 772.4 L 356.6 772.6 L 355.7 773.1 L 355.0 773.6 L 354.1 773.3 L 353.0 772.2 L 352.3 771.5 L 351.2 771.3 L 350.0 770.4 L 348.9 769.5 L 348.3 768.5 L 348.0 766.9 L 347.2 766.4 L 346.4 766.4 L 345.8 766.2 L 346.0 765.9 L 345.9 764.8 L 345.2 764.0 L 344.8 763.0 L 344.9 762.1 L 345.6 762.3 L 345.8 762.7 L 346.4 763.1 L 348.2 764.0 L 349.2 765.1 L 349.6 765.8 L 349.8 767.0 L 349.8 767.6 L 350.6 768.5 L 351.4 769.3 L 351.7 769.4 L 353.4 769.3 L 354.0 770.2 L 354.9 770.2 L 355.8 769.9 L 356.6 769.9 L 357.2 770.4 L 357.2 771.0 L 357.7 771.0 L 359.1 770.4 L 357.8 770.1 L 357.1 769.0 L 357.7 768.2 L 358.0 766.7 L 358.3 766.3 L 359.0 766.2 L 359.3 766.3 L 359.7 766.4 L 360.9 767.2 L 361.0 768.1 L 361.6 769.1 L 361.5 769.6 L 362.7 769.8 L 363.0 770.7 L 364.8 771.5 Z M 352.4 767.3 L 351.7 766.7 L 351.0 765.8 L 349.8 764.3 L 348.9 762.9 L 348.5 762.3 L 348.5 762.3 L 349.0 761.9 L 350.1 761.8 L 350.9 761.6 L 351.5 761.0 L 352.0 760.2 L 352.5 760.2 L 352.6 760.2 L 352.8 759.2 L 352.5 758.0 L 351.8 757.8 L 351.2 757.5 L 350.6 757.4 L 349.6 757.2 L 349.0 757.1 L 348.9 756.9 L 349.2 756.5 L 349.7 756.3 L 349.8 756.8 L 351.3 756.9 L 352.5 757.4 L 353.3 758.3 L 353.3 758.5 L 353.6 759.9 L 353.6 760.8 L 353.3 761.9 L 353.5 762.7 L 355.0 763.1 L 355.4 764.2 L 353.5 764.2 L 353.0 765.0 L 353.3 765.8 L 354.4 766.2 L 355.0 766.6 L 355.9 767.0 L 356.2 768.2 L 356.2 768.8 L 354.9 768.0 L 353.2 767.4 L 352.4 767.3 Z M 142.2 385.5 L 139.3 381.4 L 136.4 377.5 L 135.0 375.8 L 135.0 374.4 L 135.1 374.1 L 135.2 373.6 L 135.1 373.1 L 135.0 372.7 L 134.6 372.6 L 134.0 373.2 L 133.6 373.2 L 132.7 372.7 L 132.1 371.9 L 131.3 370.2 L 132.5 370.2 L 133.6 370.4 L 134.6 370.4 L 135.8 370.0 L 136.4 369.2 L 136.4 366.7 L 137.4 364.6 L 137.3 363.5 L 136.4 361.5 L 136.1 360.3 L 136.4 357.4 L 136.3 356.3 L 136.1 355.2 L 135.7 354.2 L 135.1 353.3 L 134.3 352.3 L 133.7 351.8 L 133.2 351.5 L 132.8 351.1 L 132.4 350.2 L 132.0 349.8 L 131.1 349.1 L 130.1 348.1 L 129.3 347.0 L 128.8 345.9 L 128.7 345.4 L 128.6 344.3 L 128.5 343.9 L 128.2 343.4 L 127.5 342.7 L 127.2 342.2 L 128.0 341.6 L 127.4 340.5 L 125.3 338.5 L 125.0 337.9 L 124.2 335.8 L 124.0 335.4 L 123.3 335.0 L 123.1 334.8 L 123.0 334.5 L 123.1 333.9 L 122.9 333.6 L 122.5 333.0 L 121.9 331.6 L 121.5 331.0 L 120.9 330.6 L 119.6 330.1 L 119.0 329.7 L 117.2 326.9 L 116.0 325.5 L 115.0 325.4 L 114.9 326.0 L 115.2 326.6 L 115.4 327.1 L 114.8 327.4 L 114.2 327.2 L 112.8 326.2 L 112.1 326.0 L 111.7 325.7 L 110.7 324.4 L 110.4 324.0 L 110.3 323.7 L 110.4 322.6 L 110.3 322.3 L 109.7 322.2 L 109.4 321.9 L 108.9 320.7 L 108.8 319.5 L 109.2 318.4 L 110.2 317.4 L 110.8 316.4 L 111.0 315.0 L 110.8 313.6 L 110.4 312.5 L 109.3 311.4 L 107.8 310.6 L 106.2 310.2 L 104.7 310.1 L 103.0 309.5 L 101.9 308.1 L 98.9 301.4 L 97.9 299.7 L 95.9 297.1 L 92.4 289.0 L 88.8 282.8 L 86.6 280.1 L 83.9 277.8 L 82.7 276.4 L 81.9 274.3 L 80.5 272.0 L 79.6 268.9 L 78.8 269.1 L 78.1 268.6 L 77.1 266.9 L 74.0 264.3 L 70.3 259.8 L 69.0 257.3 L 68.9 256.9 L 68.8 256.4 L 68.9 256.0 L 69.4 255.3 L 69.5 254.9 L 69.2 254.3 L 68.1 252.7 L 64.2 248.3 L 62.0 246.9 L 61.5 246.4 L 60.4 245.1 L 59.1 243.2 L 57.7 241.9 L 56.0 238.8 L 55.4 237.5 L 55.3 236.5 L 55.2 234.7 L 55.0 233.8 L 54.6 233.2 L 53.1 231.6 L 52.2 230.3 L 51.0 227.3 L 50.1 226.0 L 49.6 225.8 L 48.7 225.4 L 48.3 225.2 L 48.1 224.8 L 47.9 224.2 L 47.4 223.2 L 47.2 221.8 L 46.7 221.1 L 44.4 218.6 L 43.6 217.4 L 43.2 216.9 L 42.5 216.6 L 40.2 214.9 L 40.2 215.2 L 39.9 215.2 L 39.4 214.6 L 40.0 214.1 L 41.0 213.7 L 41.8 213.2 L 42.3 213.4 L 42.3 213.1 L 41.8 212.4 L 41.5 212.3 L 40.3 212.0 L 39.9 211.9 L 39.6 211.9 L 39.6 212.2 L 39.3 212.2 L 39.1 211.9 L 38.8 211.6 L 38.5 211.3 L 38.2 211.2 L 37.3 211.2 L 36.9 211.2 L 36.4 210.6 L 34.2 209.2 L 33.7 209.5 L 33.2 209.5 L 32.7 209.5 L 32.8 209.7 L 33.0 210.0 L 33.2 210.2 L 32.8 209.9 L 32.2 209.6 L 31.7 209.4 L 31.1 209.7 L 30.7 210.0 L 29.3 210.4 L 28.9 210.6 L 28.6 210.8 L 28.4 211.2 L 28.1 211.2 L 28.1 210.8 L 27.8 210.8 L 27.2 211.0 L 26.3 210.8 L 25.3 210.8 L 24.7 211.5 L 24.6 211.3 L 24.5 211.3 L 24.3 211.2 L 24.3 210.8 L 24.7 210.8 L 24.7 210.5 L 24.5 210.1 L 24.7 209.9 L 25.2 209.6 L 25.6 209.5 L 25.2 209.3 L 24.7 209.3 L 24.2 209.3 L 23.7 209.5 L 23.7 209.8 L 24.0 209.8 L 24.0 210.2 L 23.5 210.3 L 23.2 210.7 L 22.8 211.5 L 22.6 211.3 L 22.5 211.3 L 22.3 211.2 L 22.1 211.2 L 22.3 210.9 L 22.6 210.6 L 23.0 210.4 L 23.4 210.2 L 23.4 210.0 L 23.4 209.8 L 23.4 209.5 L 22.8 209.5 L 22.2 209.6 L 21.9 209.9 L 21.8 210.5 L 21.6 210.3 L 21.5 210.3 L 21.4 210.4 L 21.2 210.5 L 21.2 210.3 L 21.2 210.0 L 21.2 209.8 L 20.9 209.8 L 20.9 210.2 L 20.5 210.2 L 20.3 209.8 L 20.1 209.5 L 19.9 209.6 L 19.6 209.8 L 19.2 209.5 L 19.1 209.4 L 18.8 209.0 L 18.6 208.8 L 18.3 208.2 L 18.2 208.3 L 18.0 208.4 L 17.8 208.6 L 17.7 208.8 L 17.1 208.4 L 16.9 208.6 L 16.9 209.1 L 16.7 209.5 L 16.4 209.7 L 15.7 209.9 L 15.4 210.2 L 15.4 210.5 L 16.4 211.2 L 16.4 211.5 L 16.1 211.6 L 16.0 211.6 L 15.9 211.8 L 15.8 211.9 L 15.4 211.5 L 15.2 212.4 L 15.2 213.0 L 14.9 213.4 L 13.9 213.6 L 13.9 213.3 L 14.0 213.3 L 14.1 213.3 L 14.2 213.2 L 13.9 212.9 L 13.7 212.2 L 13.6 211.5 L 13.5 210.3 L 13.2 210.0 L 12.1 210.4 L 12.3 209.8 L 12.0 209.5 L 12.7 208.6 L 13.1 208.2 L 13.5 208.0 L 13.5 207.8 L 13.8 207.6 L 14.2 207.3 L 14.5 207.1 L 14.2 206.8 L 14.3 206.5 L 14.5 206.3 L 14.8 206.2 L 15.1 206.1 L 15.1 206.4 L 15.0 206.4 L 14.9 206.4 L 14.8 206.4 L 15.3 206.7 L 15.7 206.8 L 15.9 206.6 L 16.1 206.1 L 15.8 206.1 L 15.8 205.8 L 15.5 205.5 L 15.6 205.2 L 15.9 204.9 L 16.4 204.8 L 16.4 204.4 L 16.3 204.0 L 16.7 201.7 L 16.9 201.8 L 17.2 202.0 L 17.4 202.1 L 17.4 201.9 L 17.4 201.4 L 17.1 201.6 L 17.0 201.7 L 16.7 201.4 L 17.6 200.5 L 18.6 198.9 L 19.3 197.1 L 19.8 194.8 L 20.7 193.5 L 21.0 192.1 L 21.4 191.2 L 22.7 189.1 L 22.4 186.9 L 22.2 184.5 L 21.5 182.3 L 22.4 179.3 L 23.0 177.7 L 23.7 176.4 L 23.7 176.1 L 23.4 176.1 L 24.2 174.8 L 24.3 174.2 L 24.0 173.7 L 24.0 173.4 L 24.6 171.9 L 24.5 171.5 L 24.5 171.5 L 28.4 171.4 L 30.0 171.1 L 31.6 171.2 L 35.4 172.0 L 42.0 172.6 L 43.1 172.4 L 43.9 172.0 L 45.5 170.6 L 47.1 169.8 L 49.1 169.3 L 58.6 167.6 L 64.8 167.2 L 68.4 166.6 L 71.4 166.6 L 80.5 168.6 L 81.6 169.1 L 83.7 170.5 L 85.2 171.7 L 97.1 186.3 L 97.4 186.6 L 97.7 186.8 L 99.7 187.3 L 100.8 187.4 L 101.5 187.4 L 106.6 185.6 L 117.7 183.3 L 121.4 183.3 L 124.0 183.7 L 131.1 185.9 L 134.9 186.6 L 142.9 187.0 L 144.2 186.8 L 145.3 186.2 L 146.0 185.4 L 146.6 184.4 L 148.5 179.9 L 149.0 178.9 L 149.7 177.9 L 150.7 177.1 L 153.8 175.2 L 156.6 172.7 L 157.7 172.3 L 158.7 172.5 L 159.5 173.2 L 160.0 174.2 L 160.2 175.3 L 159.8 183.2 L 159.9 187.5 L 160.3 190.4 L 160.8 192.5 L 161.5 194.2 L 162.0 195.2 L 162.7 196.2 L 163.6 197.2 L 166.6 199.6 L 168.8 200.7 L 173.9 202.4 L 176.7 202.9 L 186.0 203.8 L 187.7 203.8 L 189.2 203.3 L 190.4 202.7 L 191.9 202.3 L 193.0 202.6 L 194.5 203.4 L 195.5 203.8 L 196.4 203.9 L 198.4 203.8 L 199.7 206.8 L 200.4 207.5 L 201.5 208.2 L 202.6 208.3 L 203.7 208.1 L 204.9 207.7 L 209.7 205.4 L 211.1 205.0 L 212.7 204.8 L 213.8 204.9 L 214.7 205.1 L 215.3 205.4 L 217.1 206.8 L 217.9 207.8 L 218.7 208.3 L 219.8 208.7 L 234.7 212.0 L 237.3 212.9 L 239.0 213.8 L 240.0 214.9 L 240.2 215.2 L 241.2 216.1 L 242.6 217.1 L 245.4 218.3 L 250.9 222.6 L 253.6 225.1 L 254.2 226.2 L 254.7 227.2 L 259.7 246.5 L 260.2 247.5 L 261.0 248.4 L 261.7 249.1 L 263.5 250.2 L 269.1 253.1 L 270.1 253.9 L 271.1 255.1 L 271.3 256.1 L 271.2 257.1 L 270.8 258.1 L 270.0 259.1 L 269.2 260.1 L 263.5 264.8 L 261.4 267.5 L 260.0 270.2 L 257.3 278.1 L 256.4 279.7 L 255.6 280.7 L 254.9 281.2 L 253.4 279.0 L 252.6 278.4 L 251.5 277.8 L 250.5 277.6 L 231.2 280.5 L 226.6 280.5 L 224.3 280.2 L 222.5 279.7 L 216.9 275.6 L 211.0 273.5 L 209.4 272.7 L 208.3 271.8 L 207.6 269.8 L 207.1 268.8 L 206.0 268.0 L 205.1 267.9 L 204.6 268.4 L 204.5 269.3 L 204.7 270.3 L 204.8 271.2 L 204.6 272.0 L 203.5 272.5 L 202.4 272.4 L 201.3 272.1 L 197.8 270.5 L 196.3 270.1 L 195.2 270.0 L 194.2 270.2 L 193.5 270.5 L 189.4 273.7 L 188.2 274.4 L 186.7 274.7 L 185.8 274.5 L 185.3 273.7 L 185.3 272.8 L 185.5 271.7 L 185.5 270.7 L 185.1 269.8 L 184.3 269.0 L 181.5 267.3 L 180.8 266.5 L 180.4 265.6 L 180.3 264.8 L 180.3 264.5 L 180.4 264.3 L 180.4 264.0 L 180.3 263.4 L 179.9 262.7 L 179.1 262.2 L 178.1 261.8 L 177.1 261.7 L 172.4 261.5 L 170.4 261.1 L 169.1 260.5 L 168.0 259.6 L 165.5 255.9 L 164.5 254.2 L 163.6 252.2 L 162.3 247.6 L 161.9 246.8 L 161.3 246.0 L 160.1 245.1 L 159.2 244.9 L 158.4 244.9 L 149.7 249.4 L 148.7 249.7 L 147.6 249.9 L 146.6 249.9 L 144.6 249.5 L 143.3 249.0 L 139.3 246.6 L 137.3 245.8 L 135.8 245.5 L 134.6 245.6 L 133.5 245.9 L 121.6 251.2 L 116.3 252.5 L 115.3 252.9 L 114.5 253.7 L 114.2 254.5 L 114.4 255.3 L 115.2 255.8 L 116.2 255.9 L 119.2 255.4 L 120.1 255.3 L 120.6 255.4 L 121.5 255.7 L 122.3 256.2 L 123.0 257.0 L 123.4 257.5 L 123.8 258.4 L 124.5 261.4 L 124.6 262.7 L 124.5 265.4 L 123.5 272.1 L 123.6 274.2 L 123.8 275.4 L 124.1 276.4 L 124.6 277.5 L 125.2 278.5 L 126.0 279.5 L 127.0 280.4 L 128.0 281.0 L 129.1 281.5 L 134.4 283.0 L 135.4 283.5 L 136.2 284.4 L 136.7 285.6 L 136.8 286.8 L 136.5 287.8 L 136.2 288.6 L 133.3 293.0 L 132.5 295.0 L 132.3 296.0 L 132.2 297.1 L 132.3 298.1 L 132.6 299.1 L 135.3 304.3 L 136.0 306.3 L 136.4 308.3 L 136.7 309.2 L 137.1 309.8 L 137.8 309.6 L 139.5 308.3 L 140.5 307.9 L 141.5 308.1 L 149.8 312.6 L 150.5 313.2 L 150.8 313.4 L 150.9 313.6 L 151.6 316.3 L 152.1 317.4 L 152.6 318.4 L 153.4 319.3 L 159.4 324.1 L 160.3 325.1 L 160.9 326.1 L 161.7 327.4 L 163.1 331.2 L 164.7 337.2 L 165.1 338.1 L 165.3 338.3 L 165.6 338.4 L 166.3 338.6 L 169.2 338.7 L 170.2 338.9 L 170.8 339.3 L 171.4 339.9 L 171.8 340.7 L 171.9 341.7 L 170.2 352.9 L 170.8 369.1 L 170.6 369.8 L 170.2 370.8 L 169.3 372.0 L 168.2 372.9 L 167.1 373.4 L 165.9 373.6 L 163.7 373.5 L 161.6 373.1 L 160.5 373.1 L 159.5 373.2 L 158.5 373.8 L 157.5 374.8 L 156.3 376.4 L 155.2 377.4 L 154.0 378.2 L 152.9 378.6 L 151.9 378.8 L 150.1 379.1 L 146.3 379.1 L 145.4 379.3 L 144.4 379.8 L 143.7 380.5 L 143.2 381.4 L 142.9 382.3 L 142.3 385.2 L 142.2 385.5 Z M 125.7 342.2 L 126.2 342.6 L 126.4 342.8 L 126.3 342.8 L 126.1 342.7 L 125.8 342.7 L 125.7 342.9 L 125.9 343.2 L 125.5 343.2 L 124.6 342.6 L 124.4 342.0 L 124.5 341.7 L 124.0 341.7 L 123.5 341.8 L 123.1 341.4 L 122.9 340.7 L 122.5 340.7 L 122.0 341.1 L 121.9 340.7 L 122.2 339.8 L 122.7 339.3 L 123.2 339.3 L 123.9 339.4 L 124.4 339.7 L 124.9 340.7 L 125.2 340.7 L 125.3 340.3 L 125.5 340.6 L 125.7 342.2 Z M 121.8 342.2 L 122.5 342.2 L 122.7 342.4 L 121.8 342.9 L 121.5 343.2 L 121.0 343.7 L 120.5 344.6 L 119.8 345.1 L 118.8 344.4 L 118.0 343.5 L 117.1 342.9 L 115.3 340.9 L 115.1 340.8 L 115.0 340.5 L 115.0 340.3 L 115.1 340.4 L 115.2 340.3 L 115.1 340.0 L 114.6 339.5 L 114.1 338.8 L 114.1 338.4 L 114.6 338.5 L 115.1 338.9 L 115.9 339.9 L 116.3 340.2 L 117.1 340.7 L 118.8 341.3 L 119.5 341.5 L 120.1 341.6 L 120.6 341.8 L 120.8 342.2 L 119.8 342.2 L 119.7 342.9 L 120.0 343.4 L 120.6 343.3 L 121.1 342.7 L 121.8 342.2 Z M 117.5 336.6 L 117.0 336.5 L 116.4 335.9 L 116.5 335.2 L 117.1 334.8 L 117.8 334.9 L 118.3 335.4 L 118.3 336.0 L 117.8 336.4 L 117.5 336.6 Z M 114.7 338.3 L 114.3 338.0 L 114.1 338.0 L 113.9 337.9 L 113.6 337.5 L 113.6 337.0 L 113.2 336.9 L 112.5 336.8 L 112.4 336.6 L 112.6 336.7 L 112.6 336.5 L 112.2 335.9 L 111.5 335.5 L 110.6 335.5 L 110.2 335.8 L 110.0 335.9 L 109.7 336.1 L 109.7 335.6 L 110.2 334.9 L 110.9 334.7 L 111.7 335.0 L 114.0 336.5 L 114.3 336.9 L 114.5 337.4 L 115.2 337.8 L 116.0 338.1 L 117.0 338.7 L 118.6 340.0 L 119.1 340.5 L 119.0 340.7 L 118.8 340.8 L 118.9 341.0 L 118.6 340.9 L 117.9 340.4 L 117.3 340.0 L 116.8 339.9 L 116.6 339.6 L 116.4 339.0 L 115.9 338.8 L 115.6 338.9 L 115.2 338.8 L 114.7 338.3 Z M 119.9 335.8 L 119.8 334.4 L 119.7 334.1 L 119.7 333.5 L 120.0 333.1 L 120.5 333.0 L 120.9 333.2 L 121.1 333.6 L 121.1 334.1 L 121.0 334.5 L 120.8 334.5 L 120.5 334.3 L 120.5 334.3 L 120.6 334.7 L 120.6 334.9 L 120.5 334.8 L 120.8 335.5 L 121.1 336.8 L 120.9 337.3 L 120.4 336.5 L 120.1 336.3 L 119.9 335.8 Z M 109.8 334.7 L 109.7 335.0 L 109.5 335.5 L 109.1 335.8 L 108.8 335.6 L 108.1 335.2 L 104.4 333.4 L 103.4 333.1 L 103.1 333.8 L 102.7 333.6 L 101.8 332.8 L 101.2 332.1 L 100.9 331.1 L 101.3 330.2 L 102.4 329.1 L 102.9 328.5 L 103.3 328.2 L 103.4 328.5 L 103.1 329.1 L 102.3 330.2 L 102.4 330.7 L 102.7 331.1 L 103.1 331.3 L 103.3 331.3 L 103.6 331.4 L 103.8 331.8 L 104.2 332.0 L 104.6 332.1 L 105.8 333.3 L 106.4 333.7 L 107.0 333.8 L 107.4 333.7 L 107.5 333.8 L 107.5 334.1 L 107.7 334.5 L 108.1 334.7 L 108.5 334.7 L 108.6 334.6 L 108.4 334.6 L 108.5 334.4 L 108.7 334.2 L 109.1 334.2 L 109.8 334.7 Z M 103.3 326.8 L 103.3 326.4 L 103.2 325.4 L 103.3 323.3 L 104.0 321.7 L 105.2 320.6 L 105.5 320.5 L 104.9 321.1 L 104.4 321.8 L 104.0 322.7 L 103.9 323.6 L 104.3 324.5 L 105.2 325.3 L 105.5 325.4 L 105.8 325.5 L 105.8 325.8 L 105.4 326.5 L 105.3 327.1 L 105.3 327.4 L 105.4 327.7 L 105.7 327.9 L 106.3 327.8 L 106.4 327.9 L 106.2 328.3 L 105.7 328.5 L 105.1 328.4 L 104.2 327.7 L 103.7 327.4 L 103.3 326.8 Z M 200.6 440.7 L 200.5 439.7 L 200.3 438.3 L 200.0 437.3 L 199.9 436.4 L 199.2 435.6 L 198.8 435.0 L 198.7 434.2 L 198.6 433.4 L 197.6 434.0 L 197.1 433.7 L 196.7 433.7 L 196.8 434.5 L 197.2 434.9 L 198.4 435.4 L 198.4 435.7 L 196.8 435.6 L 195.8 434.6 L 195.8 432.2 L 193.7 429.6 L 192.6 426.3 L 192.3 425.1 L 192.1 423.9 L 191.8 422.8 L 191.0 421.9 L 190.6 421.7 L 190.1 421.5 L 189.3 421.3 L 188.9 420.8 L 188.7 420.1 L 188.3 419.2 L 187.7 418.5 L 187.0 418.3 L 186.2 418.1 L 185.6 417.7 L 185.1 417.4 L 184.7 416.6 L 183.9 415.7 L 183.6 415.4 L 182.8 414.8 L 181.8 414.6 L 181.1 414.5 L 180.0 413.7 L 179.4 413.3 L 178.5 412.5 L 177.6 411.4 L 176.6 410.7 L 175.9 410.0 L 174.5 408.7 L 174.1 408.5 L 173.7 408.4 L 173.3 408.6 L 172.9 408.8 L 171.9 408.1 L 171.1 407.5 L 169.2 406.4 L 167.8 405.3 L 168.1 404.7 L 168.9 404.1 L 170.0 404.0 L 169.6 403.5 L 168.9 403.7 L 168.0 404.2 L 167.7 403.5 L 168.2 402.7 L 168.4 401.9 L 167.9 401.7 L 167.6 402.1 L 167.0 402.2 L 166.7 402.7 L 167.0 403.0 L 167.2 403.4 L 167.2 404.0 L 167.3 404.5 L 167.0 404.8 L 166.0 404.4 L 164.6 404.7 L 162.5 403.2 L 161.8 402.6 L 160.0 401.2 L 159.6 400.2 L 159.0 399.8 L 158.2 399.4 L 157.4 399.0 L 156.7 398.4 L 155.8 397.8 L 154.7 397.8 L 154.2 397.8 L 153.5 398.3 L 153.3 398.9 L 153.6 399.9 L 151.6 400.0 L 151.1 399.2 L 149.7 398.6 L 148.7 398.9 L 147.7 397.9 L 147.0 396.8 L 146.0 395.4 L 144.4 394.0 L 143.8 392.4 L 144.3 391.4 L 144.6 391.5 L 145.5 392.1 L 145.9 391.3 L 145.6 390.4 L 142.2 385.5 L 142.3 385.2 L 142.9 382.3 L 143.2 381.4 L 143.7 380.5 L 144.4 379.8 L 145.4 379.3 L 146.3 379.1 L 150.1 379.1 L 151.9 378.8 L 152.9 378.6 L 154.0 378.2 L 155.2 377.4 L 156.3 376.4 L 157.5 374.8 L 158.5 373.8 L 159.5 373.2 L 160.5 373.1 L 161.6 373.1 L 163.7 373.5 L 165.9 373.6 L 167.1 373.4 L 168.2 372.9 L 169.3 372.0 L 170.2 370.8 L 170.6 369.8 L 170.8 369.1 L 170.2 352.9 L 171.9 341.7 L 171.8 340.7 L 171.4 339.9 L 170.8 339.3 L 170.2 338.9 L 169.2 338.7 L 166.3 338.6 L 165.6 338.4 L 165.3 338.3 L 165.1 338.1 L 164.7 337.2 L 163.1 331.2 L 161.7 327.4 L 160.9 326.1 L 160.3 325.1 L 159.4 324.1 L 153.4 319.3 L 152.6 318.4 L 152.1 317.4 L 151.6 316.3 L 150.9 313.6 L 150.8 313.4 L 150.5 313.2 L 149.8 312.6 L 141.5 308.1 L 140.5 307.9 L 139.5 308.3 L 137.8 309.6 L 137.1 309.8 L 136.7 309.2 L 136.4 308.3 L 136.0 306.3 L 135.3 304.3 L 132.6 299.1 L 132.3 298.1 L 132.2 297.1 L 132.3 296.0 L 132.5 295.0 L 133.3 293.0 L 136.2 288.6 L 136.5 287.8 L 136.8 286.8 L 136.7 285.6 L 136.2 284.4 L 135.4 283.5 L 134.4 283.0 L 129.1 281.5 L 128.0 281.0 L 127.0 280.4 L 126.0 279.5 L 125.2 278.5 L 124.6 277.5 L 124.1 276.4 L 123.8 275.4 L 123.6 274.2 L 123.5 272.1 L 124.5 265.4 L 124.6 262.7 L 124.5 261.4 L 123.8 258.4 L 123.4 257.5 L 123.0 257.0 L 122.3 256.2 L 121.5 255.7 L 120.6 255.4 L 120.1 255.3 L 119.2 255.4 L 116.2 255.9 L 115.2 255.8 L 114.4 255.3 L 114.2 254.5 L 114.5 253.7 L 115.3 252.9 L 116.3 252.5 L 121.6 251.2 L 133.5 245.9 L 134.6 245.6 L 135.8 245.5 L 137.3 245.8 L 139.3 246.6 L 143.3 249.0 L 144.6 249.5 L 146.6 249.9 L 147.6 249.9 L 148.7 249.7 L 149.7 249.4 L 158.4 244.9 L 159.2 244.9 L 160.1 245.1 L 161.3 246.0 L 161.9 246.8 L 162.3 247.6 L 163.6 252.2 L 164.5 254.2 L 165.5 255.9 L 168.0 259.6 L 169.1 260.5 L 170.4 261.1 L 172.4 261.5 L 177.1 261.7 L 178.1 261.8 L 179.1 262.2 L 179.9 262.7 L 180.3 263.4 L 180.4 264.0 L 180.4 264.3 L 180.3 264.5 L 180.3 264.8 L 180.4 265.6 L 180.8 266.5 L 181.5 267.3 L 184.3 269.0 L 185.1 269.8 L 185.5 270.7 L 185.5 271.7 L 185.3 272.8 L 185.3 273.7 L 185.8 274.5 L 186.7 274.7 L 188.2 274.4 L 189.4 273.7 L 193.5 270.5 L 194.2 270.2 L 195.2 270.0 L 196.3 270.1 L 197.8 270.5 L 201.3 272.1 L 202.4 272.4 L 203.5 272.5 L 204.6 272.0 L 204.8 271.2 L 204.7 270.3 L 204.5 269.3 L 204.6 268.4 L 205.1 267.9 L 206.0 268.0 L 207.1 268.8 L 207.6 269.8 L 208.3 271.8 L 209.4 272.7 L 211.0 273.5 L 216.9 275.6 L 222.5 279.7 L 224.3 280.2 L 226.6 280.5 L 231.2 280.5 L 250.5 277.6 L 251.5 277.8 L 252.6 278.4 L 253.4 279.0 L 254.9 281.2 L 255.8 283.3 L 256.0 284.3 L 256.1 285.5 L 256.1 286.6 L 255.7 288.4 L 255.5 289.0 L 253.8 291.9 L 253.2 293.4 L 253.3 294.6 L 253.8 295.7 L 254.6 296.4 L 255.6 296.8 L 256.7 296.9 L 258.9 296.5 L 260.0 296.5 L 261.0 297.3 L 261.4 298.3 L 261.6 299.4 L 259.0 315.9 L 259.0 317.4 L 259.2 318.6 L 260.6 324.0 L 261.4 329.0 L 261.0 342.1 L 261.3 343.4 L 261.8 344.6 L 262.4 345.5 L 263.2 346.2 L 263.7 346.6 L 264.5 347.0 L 265.5 347.3 L 266.6 347.5 L 267.6 347.4 L 268.7 347.3 L 280.2 343.4 L 282.6 343.0 L 288.1 343.1 L 290.1 342.9 L 291.0 342.7 L 291.9 342.5 L 292.6 342.2 L 293.4 341.8 L 294.3 341.1 L 295.2 340.3 L 298.6 336.2 L 299.7 335.3 L 300.9 334.6 L 302.5 334.0 L 303.8 333.7 L 311.8 333.4 L 324.8 335.3 L 328.8 336.4 L 329.9 336.8 L 336.0 338.2 L 338.1 338.9 L 339.0 339.5 L 339.7 340.5 L 340.1 341.7 L 340.2 342.8 L 339.3 355.6 L 339.5 356.7 L 339.9 357.8 L 340.8 359.2 L 341.8 360.0 L 342.9 360.6 L 348.9 362.1 L 349.7 362.5 L 350.2 362.8 L 350.3 362.9 L 351.1 364.3 L 351.8 366.2 L 354.3 375.5 L 355.2 377.5 L 355.8 378.4 L 356.5 379.1 L 360.6 382.0 L 360.6 383.7 L 360.0 385.9 L 359.4 387.3 L 359.3 387.5 L 357.2 390.2 L 356.5 391.4 L 356.2 392.2 L 356.1 392.9 L 356.2 393.3 L 356.9 394.9 L 356.9 396.0 L 356.7 397.9 L 355.9 401.7 L 355.4 410.1 L 355.5 414.6 L 349.4 413.7 L 346.5 413.9 L 345.5 414.4 L 344.5 415.0 L 343.9 415.9 L 343.7 416.9 L 343.8 417.9 L 345.0 421.2 L 345.2 422.2 L 345.3 423.2 L 345.2 425.4 L 344.9 426.6 L 344.3 427.9 L 343.0 429.8 L 341.9 430.9 L 340.8 431.7 L 332.5 435.2 L 326.5 438.6 L 324.5 440.1 L 323.0 441.6 L 322.6 442.8 L 322.8 443.8 L 323.7 444.6 L 324.7 445.4 L 329.7 448.1 L 330.5 448.9 L 330.8 450.0 L 330.3 451.3 L 329.4 452.3 L 328.3 452.9 L 323.0 454.8 L 321.7 455.6 L 320.3 456.8 L 313.8 463.1 L 300.6 473.4 L 298.8 475.4 L 295.5 480.5 L 294.3 481.8 L 293.2 482.3 L 292.0 482.3 L 284.9 480.2 L 283.8 480.0 L 282.4 480.3 L 280.5 481.5 L 275.8 485.4 L 274.8 486.0 L 274.6 486.1 L 273.4 486.4 L 272.4 486.5 L 271.3 486.5 L 268.3 486.0 L 268.1 486.0 L 267.2 485.4 L 266.6 484.6 L 266.4 483.6 L 266.6 482.6 L 267.0 480.7 L 267.3 478.5 L 267.3 477.5 L 267.0 476.4 L 266.6 475.4 L 265.9 474.5 L 265.0 473.6 L 264.1 473.0 L 262.7 472.3 L 259.7 471.4 L 258.8 471.0 L 258.1 470.2 L 258.0 469.2 L 258.2 468.2 L 260.8 462.3 L 261.0 461.4 L 261.3 459.1 L 261.3 457.6 L 261.1 456.7 L 260.8 455.7 L 260.3 454.9 L 259.4 454.2 L 258.4 453.9 L 257.4 453.8 L 253.1 454.4 L 243.2 457.4 L 239.7 458.0 L 238.6 457.6 L 238.1 456.8 L 238.0 454.7 L 237.7 453.8 L 237.2 453.0 L 236.4 452.5 L 235.0 452.4 L 230.0 453.3 L 228.2 453.5 L 226.7 453.2 L 225.6 452.5 L 224.5 451.6 L 220.9 447.4 L 217.2 444.2 L 216.6 443.5 L 214.6 440.5 L 213.7 439.6 L 212.5 439.3 L 211.1 439.4 L 207.8 440.1 L 202.0 440.6 L 200.6 440.7 Z M 337.5 701.8 L 336.9 701.1 L 336.6 700.5 L 336.4 699.9 L 336.2 699.6 L 335.8 699.5 L 335.6 699.2 L 335.8 698.4 L 334.8 698.3 L 333.9 698.0 L 334.1 697.8 L 334.2 697.7 L 334.3 697.5 L 334.5 697.4 L 334.2 696.8 L 333.8 696.5 L 333.3 696.5 L 332.7 696.7 L 333.0 696.2 L 333.2 695.8 L 333.2 695.3 L 333.0 695.0 L 333.3 694.3 L 333.0 694.0 L 332.4 693.9 L 331.7 694.0 L 331.8 693.3 L 331.7 692.4 L 331.3 691.4 L 330.9 690.8 L 330.7 690.2 L 330.4 688.3 L 330.3 687.9 L 330.2 687.5 L 330.1 684.9 L 330.0 684.6 L 329.9 684.4 L 329.6 684.2 L 329.3 684.2 L 329.1 684.0 L 329.0 683.6 L 328.9 683.1 L 328.9 682.8 L 327.2 681.7 L 326.9 681.3 L 326.9 680.8 L 326.6 680.2 L 326.3 679.7 L 325.6 679.4 L 325.3 679.1 L 325.1 678.9 L 325.0 678.8 L 324.7 678.9 L 324.2 679.4 L 324.1 679.5 L 323.6 679.3 L 323.0 679.0 L 322.6 678.6 L 322.2 678.1 L 320.9 675.3 L 320.4 674.6 L 319.8 673.9 L 319.5 673.4 L 319.5 672.7 L 319.6 671.7 L 320.7 668.5 L 320.9 667.5 L 321.0 667.1 L 321.3 666.9 L 321.3 666.6 L 320.9 665.9 L 320.7 665.9 L 319.7 665.3 L 319.6 665.3 L 317.7 664.8 L 317.2 663.3 L 317.2 663.0 L 316.3 661.8 L 316.1 661.6 L 316.1 661.1 L 316.2 660.6 L 316.4 659.6 L 316.7 659.0 L 316.9 658.7 L 317.1 658.3 L 317.2 657.4 L 317.4 656.4 L 318.0 655.2 L 317.6 654.4 L 316.7 653.9 L 315.8 653.5 L 313.8 652.9 L 313.0 652.3 L 312.5 650.9 L 311.8 649.9 L 311.7 649.4 L 311.7 648.9 L 312.0 647.7 L 312.0 647.3 L 311.7 646.4 L 311.7 645.9 L 311.5 645.4 L 310.6 645.0 L 310.4 644.5 L 310.2 643.5 L 309.7 643.0 L 309.0 642.6 L 307.8 641.6 L 307.8 641.4 L 307.9 640.8 L 307.8 640.3 L 307.3 639.5 L 307.2 639.1 L 307.2 638.6 L 306.9 637.8 L 306.9 637.3 L 307.2 636.8 L 307.7 636.4 L 307.9 636.0 L 307.6 635.6 L 307.7 635.1 L 307.6 634.6 L 307.3 634.1 L 307.2 633.6 L 303.3 632.1 L 302.2 631.5 L 299.8 629.1 L 298.7 628.5 L 298.7 628.2 L 299.2 628.2 L 300.3 628.8 L 300.6 626.8 L 300.4 624.4 L 300.1 623.3 L 298.0 620.2 L 297.1 619.6 L 294.7 619.3 L 293.8 619.3 L 293.3 619.8 L 293.9 621.1 L 293.2 620.5 L 292.6 619.4 L 292.2 618.5 L 292.2 618.0 L 291.5 617.6 L 289.6 614.8 L 288.2 613.9 L 287.9 613.6 L 287.9 613.3 L 288.5 612.0 L 288.2 611.1 L 287.7 610.6 L 286.3 609.9 L 284.5 608.9 L 284.1 608.7 L 283.7 608.1 L 283.3 607.9 L 282.9 607.7 L 281.7 606.0 L 281.3 605.8 L 280.2 605.6 L 279.8 605.5 L 278.9 605.3 L 278.0 604.7 L 275.9 603.0 L 274.2 601.1 L 274.5 600.4 L 273.7 599.9 L 272.5 599.5 L 271.1 599.3 L 270.8 599.1 L 270.4 598.5 L 269.7 597.8 L 269.3 597.3 L 269.3 597.1 L 268.8 596.8 L 267.3 595.4 L 266.6 595.1 L 265.6 595.1 L 264.4 595.3 L 263.5 595.6 L 263.1 596.1 L 262.0 595.6 L 260.0 594.5 L 259.0 594.0 L 259.0 594.6 L 259.3 595.0 L 259.7 595.2 L 260.1 595.6 L 260.3 595.7 L 260.7 596.0 L 261.0 596.3 L 260.7 596.4 L 259.9 596.2 L 255.4 593.4 L 254.7 592.9 L 254.1 592.6 L 253.2 592.3 L 252.3 591.9 L 251.6 590.4 L 250.8 589.6 L 248.3 587.7 L 247.1 586.5 L 244.3 582.0 L 243.4 581.2 L 243.4 580.9 L 243.9 580.9 L 244.2 580.8 L 244.5 580.6 L 244.7 580.2 L 244.0 580.1 L 243.4 579.7 L 242.3 578.7 L 242.0 578.1 L 241.7 576.7 L 241.5 576.2 L 240.0 574.4 L 239.8 573.6 L 240.6 572.4 L 239.0 571.9 L 238.3 571.8 L 238.4 572.2 L 238.7 572.4 L 238.9 572.6 L 239.3 572.8 L 238.4 572.5 L 237.3 571.9 L 236.7 571.2 L 237.1 570.4 L 236.6 570.2 L 236.4 569.9 L 236.5 569.5 L 236.7 569.1 L 236.9 569.5 L 237.3 569.7 L 237.8 569.9 L 238.3 570.1 L 238.1 569.5 L 238.0 569.2 L 238.0 568.9 L 237.9 568.4 L 237.7 568.4 L 237.4 568.5 L 237.1 568.4 L 236.4 567.5 L 236.2 567.5 L 236.1 568.4 L 235.1 567.8 L 233.8 566.7 L 232.8 565.5 L 232.9 564.4 L 233.1 564.6 L 233.5 564.9 L 233.8 565.0 L 233.9 564.7 L 233.7 564.1 L 233.5 563.9 L 233.1 563.8 L 232.8 563.5 L 232.3 563.3 L 231.8 563.4 L 231.3 563.6 L 230.9 563.7 L 230.9 563.5 L 229.6 561.5 L 229.3 560.8 L 229.2 559.9 L 229.1 558.8 L 229.0 558.3 L 228.3 557.9 L 228.2 557.4 L 228.1 556.8 L 228.0 556.6 L 227.7 556.5 L 225.7 555.1 L 225.2 554.6 L 224.9 553.2 L 224.5 552.3 L 224.4 551.7 L 224.5 551.4 L 224.9 550.8 L 225.0 550.5 L 224.7 549.8 L 223.0 547.1 L 222.3 546.7 L 220.9 544.4 L 224.5 541.2 L 225.1 540.0 L 225.1 538.5 L 224.8 537.0 L 224.1 536.3 L 224.1 536.0 L 224.6 535.6 L 224.5 534.9 L 223.7 533.3 L 223.2 534.3 L 222.7 534.5 L 222.2 533.9 L 221.8 532.9 L 222.2 532.6 L 221.4 531.5 L 221.2 530.1 L 221.3 528.5 L 221.2 527.2 L 220.7 525.9 L 220.8 525.1 L 221.7 524.8 L 221.9 524.5 L 222.2 523.9 L 222.2 523.1 L 221.8 522.5 L 221.5 523.5 L 221.2 523.9 L 220.9 524.2 L 220.2 524.2 L 220.1 524.0 L 220.1 523.6 L 219.9 523.2 L 219.6 522.9 L 219.4 522.7 L 219.2 522.6 L 219.0 522.2 L 218.9 521.7 L 218.8 520.9 L 218.7 520.5 L 218.6 520.4 L 218.0 520.1 L 217.9 520.0 L 217.8 519.6 L 217.7 519.4 L 216.1 517.5 L 214.8 514.5 L 213.9 510.4 L 214.0 509.4 L 215.2 509.0 L 216.5 510.6 L 217.4 510.6 L 217.6 509.5 L 217.6 508.5 L 217.7 508.0 L 217.9 507.8 L 218.5 507.4 L 218.7 507.1 L 218.7 506.2 L 219.2 504.2 L 219.3 503.2 L 219.0 503.2 L 218.3 504.9 L 218.0 504.2 L 218.2 503.6 L 218.5 503.1 L 218.7 502.4 L 218.7 500.4 L 219.0 499.0 L 220.5 497.3 L 221.0 495.2 L 221.3 494.7 L 221.7 494.3 L 222.2 493.8 L 222.8 492.4 L 223.6 491.6 L 223.7 491.4 L 223.7 490.8 L 223.5 490.2 L 223.0 489.9 L 222.5 490.0 L 222.1 490.5 L 221.8 491.9 L 221.5 492.4 L 220.4 492.6 L 220.3 491.2 L 220.9 489.2 L 220.6 486.5 L 220.9 483.7 L 220.6 482.4 L 220.2 481.7 L 218.9 480.0 L 217.7 477.2 L 216.8 475.8 L 216.5 475.0 L 216.6 474.4 L 217.8 473.3 L 217.7 472.9 L 215.5 470.4 L 214.6 469.7 L 214.2 470.0 L 214.4 470.2 L 215.2 471.1 L 215.5 471.5 L 215.6 472.0 L 215.7 472.5 L 215.8 473.0 L 216.1 473.5 L 215.8 473.9 L 215.2 472.5 L 213.9 470.5 L 212.6 469.1 L 210.2 464.9 L 210.2 464.2 L 211.6 464.9 L 213.1 468.2 L 213.9 468.5 L 214.4 468.8 L 214.9 468.7 L 215.2 468.3 L 215.5 467.8 L 215.0 467.2 L 214.2 465.7 L 213.7 465.4 L 213.4 465.3 L 213.0 464.9 L 212.7 464.4 L 212.6 463.9 L 212.2 463.1 L 211.3 462.7 L 210.2 462.5 L 209.5 462.1 L 208.5 462.2 L 207.8 461.5 L 206.9 459.4 L 207.4 458.9 L 207.8 458.2 L 208.1 457.5 L 208.2 456.8 L 208.0 455.4 L 207.8 454.6 L 207.8 454.0 L 207.2 453.8 L 206.8 454.5 L 206.2 453.5 L 205.4 452.4 L 204.6 450.7 L 203.8 449.8 L 203.4 448.7 L 202.8 447.9 L 202.7 447.3 L 202.3 446.4 L 202.3 445.7 L 202.0 444.2 L 201.3 443.1 L 200.8 441.7 L 200.6 440.7 L 202.0 440.6 L 207.8 440.1 L 211.1 439.4 L 212.5 439.3 L 213.7 439.6 L 214.6 440.5 L 216.6 443.5 L 217.2 444.2 L 220.9 447.4 L 224.5 451.6 L 225.6 452.5 L 226.7 453.2 L 228.2 453.5 L 230.0 453.3 L 235.0 452.4 L 236.4 452.5 L 237.2 453.0 L 237.7 453.8 L 238.0 454.7 L 238.1 456.8 L 238.6 457.6 L 239.7 458.0 L 243.2 457.4 L 253.1 454.4 L 257.4 453.8 L 258.4 453.9 L 259.4 454.2 L 260.3 454.9 L 260.8 455.7 L 261.1 456.7 L 261.3 457.6 L 261.3 459.1 L 261.0 461.4 L 260.8 462.3 L 258.2 468.2 L 258.0 469.2 L 258.1 470.2 L 258.8 471.0 L 259.7 471.4 L 262.7 472.3 L 264.1 473.0 L 265.0 473.6 L 265.9 474.5 L 266.6 475.4 L 267.0 476.4 L 267.3 477.5 L 267.3 478.5 L 267.0 480.7 L 266.6 482.6 L 266.4 483.6 L 266.6 484.6 L 267.2 485.4 L 268.1 486.0 L 268.3 486.0 L 271.3 486.5 L 272.4 486.5 L 273.4 486.4 L 274.6 486.1 L 274.8 486.0 L 275.8 485.4 L 280.5 481.5 L 282.4 480.3 L 283.8 480.0 L 284.9 480.2 L 292.0 482.3 L 293.2 482.3 L 294.3 481.8 L 295.5 480.5 L 298.8 475.4 L 300.6 473.4 L 313.8 463.1 L 320.3 456.8 L 321.7 455.6 L 323.0 454.8 L 328.3 452.9 L 329.4 452.3 L 330.3 451.3 L 330.8 450.0 L 330.5 448.9 L 329.7 448.1 L 324.7 445.4 L 323.7 444.6 L 322.8 443.8 L 322.6 442.8 L 323.0 441.6 L 324.5 440.1 L 326.5 438.6 L 332.5 435.2 L 340.8 431.7 L 341.9 430.9 L 343.0 429.8 L 344.3 427.9 L 344.9 426.6 L 345.2 425.4 L 345.3 423.2 L 345.2 422.2 L 345.0 421.2 L 343.8 417.9 L 343.7 416.9 L 343.9 415.9 L 344.5 415.0 L 345.5 414.4 L 346.5 413.9 L 349.4 413.7 L 355.5 414.6 L 355.0 419.3 L 355.2 422.4 L 355.5 423.4 L 356.1 424.1 L 356.6 424.5 L 358.3 425.5 L 359.3 426.3 L 360.2 427.2 L 361.1 428.7 L 363.5 436.6 L 364.7 439.1 L 365.2 440.4 L 366.5 447.4 L 372.5 461.4 L 372.9 462.0 L 373.6 462.8 L 374.5 463.5 L 375.5 464.1 L 376.5 464.6 L 377.5 464.9 L 379.2 465.2 L 386.4 465.1 L 396.5 465.9 L 398.6 466.3 L 399.7 466.7 L 400.8 467.3 L 402.1 468.3 L 402.7 469.4 L 402.9 470.4 L 402.8 471.3 L 402.1 473.4 L 401.8 478.4 L 401.8 479.6 L 402.2 480.9 L 403.2 482.7 L 404.2 483.6 L 405.2 484.3 L 407.2 484.9 L 408.3 485.0 L 409.3 484.9 L 414.8 483.5 L 415.8 483.3 L 416.9 483.4 L 422.4 484.4 L 423.4 484.7 L 424.3 485.2 L 424.9 485.9 L 425.0 486.1 L 423.7 493.4 L 423.7 495.4 L 426.0 511.9 L 426.0 512.8 L 425.8 513.9 L 425.5 514.9 L 425.1 515.9 L 424.5 516.9 L 423.1 518.7 L 422.6 519.6 L 422.2 520.6 L 422.1 521.6 L 422.7 529.8 L 422.3 531.9 L 420.5 539.1 L 420.4 540.1 L 420.5 541.1 L 420.8 542.1 L 421.3 543.1 L 433.4 561.1 L 428.5 563.0 L 421.2 567.3 L 419.6 567.8 L 418.2 567.9 L 415.3 566.9 L 414.1 566.7 L 412.7 566.6 L 410.7 566.8 L 409.2 567.3 L 406.4 568.5 L 405.5 568.8 L 404.8 568.9 L 401.9 568.9 L 400.2 569.3 L 398.9 569.8 L 397.8 570.6 L 396.0 572.4 L 394.7 573.5 L 385.5 578.5 L 373.8 589.1 L 372.2 590.2 L 369.7 591.6 L 368.2 592.1 L 366.8 592.2 L 365.8 591.9 L 364.9 591.3 L 364.0 590.5 L 363.2 589.6 L 358.5 579.8 L 357.6 578.4 L 355.0 576.2 L 354.1 575.8 L 353.0 575.7 L 351.9 575.9 L 347.6 578.3 L 346.6 578.8 L 345.6 579.1 L 340.7 579.1 L 339.2 579.3 L 337.9 579.7 L 335.6 580.6 L 334.3 581.0 L 333.3 581.0 L 332.7 580.8 L 332.0 580.2 L 331.4 579.3 L 330.8 578.3 L 329.4 574.3 L 328.7 573.3 L 327.7 572.4 L 326.3 571.8 L 325.1 571.6 L 324.0 571.7 L 323.0 572.2 L 322.1 572.9 L 321.4 573.7 L 320.9 574.4 L 320.6 575.0 L 320.4 575.8 L 320.3 576.7 L 320.4 577.8 L 320.8 579.9 L 321.6 582.8 L 321.7 584.3 L 321.7 584.8 L 321.4 586.1 L 318.1 591.9 L 316.8 595.2 L 316.2 596.1 L 315.1 597.1 L 314.0 597.6 L 312.9 597.9 L 308.4 598.7 L 307.0 599.1 L 305.8 599.7 L 304.8 600.5 L 301.3 604.1 L 300.6 605.1 L 300.5 606.0 L 300.8 606.9 L 301.5 607.7 L 302.4 608.2 L 305.9 609.2 L 306.1 609.3 L 306.5 609.7 L 307.1 610.5 L 307.5 611.5 L 307.8 612.5 L 307.9 613.6 L 307.3 618.6 L 307.4 619.7 L 308.2 622.9 L 308.4 623.9 L 308.1 628.0 L 308.1 628.9 L 308.4 629.9 L 308.9 630.9 L 309.6 631.6 L 310.1 632.0 L 313.7 634.0 L 314.8 635.0 L 317.7 638.9 L 318.7 639.7 L 319.8 640.2 L 321.0 640.5 L 322.1 640.5 L 323.2 640.3 L 324.2 640.0 L 325.1 639.6 L 325.9 638.8 L 326.5 637.9 L 326.9 637.0 L 328.0 631.7 L 330.9 623.8 L 332.2 621.7 L 332.7 621.0 L 333.2 620.6 L 334.0 620.2 L 334.9 620.0 L 339.3 620.0 L 340.9 619.8 L 342.2 619.2 L 344.2 618.4 L 346.2 618.3 L 347.1 618.4 L 347.8 618.7 L 348.3 619.1 L 349.0 619.9 L 349.6 620.9 L 349.9 622.0 L 349.9 623.0 L 349.8 624.0 L 348.4 630.4 L 348.4 631.5 L 348.5 632.9 L 348.7 633.8 L 350.7 637.2 L 351.0 638.4 L 351.0 639.6 L 349.4 644.6 L 349.0 645.5 L 348.3 646.4 L 347.5 647.0 L 346.6 647.4 L 345.9 647.6 L 345.3 647.6 L 340.1 647.0 L 339.1 647.1 L 338.1 647.3 L 337.0 647.6 L 335.0 648.8 L 332.7 650.6 L 331.8 651.0 L 330.9 651.0 L 330.0 650.5 L 329.2 649.9 L 328.4 649.5 L 328.0 650.0 L 327.9 650.9 L 327.6 662.4 L 327.8 664.4 L 328.1 665.5 L 328.5 666.5 L 329.0 667.4 L 329.8 668.3 L 330.7 668.8 L 331.6 669.0 L 336.7 668.9 L 338.7 669.1 L 340.7 669.5 L 341.6 669.8 L 342.5 670.4 L 343.3 671.2 L 343.8 672.1 L 347.0 681.9 L 347.3 683.3 L 347.3 684.6 L 347.2 686.0 L 345.5 692.3 L 344.7 694.2 L 344.1 694.9 L 343.3 695.8 L 340.4 697.4 L 339.5 698.0 L 338.8 698.9 L 338.3 699.7 L 337.5 701.8 L 337.5 701.8 L 337.5 701.8 Z M 480.0 334.8 L 480.9 334.7 L 481.8 334.4 L 482.3 333.6 L 482.6 332.7 L 482.9 331.7 L 483.0 330.2 L 482.9 328.5 L 482.5 325.6 L 482.0 323.8 L 481.4 322.4 L 480.1 320.2 L 479.7 319.0 L 479.9 317.6 L 480.5 315.3 L 480.2 313.8 L 480.1 313.5 L 476.6 309.0 L 472.5 302.4 L 471.4 301.1 L 467.7 297.6 L 466.9 296.6 L 466.4 295.6 L 466.2 294.6 L 466.2 293.6 L 467.2 287.2 L 467.2 285.0 L 466.8 282.8 L 466.9 281.7 L 467.8 280.5 L 468.8 280.0 L 469.9 279.6 L 471.8 279.3 L 472.3 279.0 L 473.1 278.3 L 476.5 273.6 L 478.2 271.7 L 480.3 269.9 L 481.4 269.2 L 482.6 268.6 L 484.8 267.8 L 485.9 267.3 L 486.8 266.6 L 487.4 265.8 L 487.8 265.0 L 487.9 264.4 L 488.0 264.2 L 488.0 263.5 L 487.9 262.6 L 487.6 261.6 L 487.2 260.5 L 486.6 259.5 L 485.8 258.5 L 484.9 257.5 L 482.9 256.0 L 480.9 254.6 L 477.9 253.4 L 477.6 252.7 L 477.1 251.0 L 477.0 250.0 L 477.1 248.9 L 477.2 248.0 L 477.7 246.4 L 478.5 244.9 L 479.7 242.9 L 480.9 241.5 L 482.4 240.1 L 483.0 239.7 L 483.1 239.6 L 485.8 238.7 L 486.7 239.4 L 486.9 239.7 L 487.0 239.8 L 487.7 240.6 L 488.5 241.2 L 489.5 241.6 L 490.6 241.7 L 491.8 241.2 L 492.7 240.7 L 494.7 238.1 L 495.1 238.3 L 499.1 241.1 L 501.0 242.8 L 501.8 243.9 L 502.5 245.0 L 503.7 249.3 L 504.3 250.6 L 505.4 252.0 L 506.5 252.9 L 519.6 260.1 L 521.8 260.7 L 525.1 261.0 L 526.2 261.2 L 527.2 261.7 L 528.1 262.5 L 531.0 265.8 L 535.4 269.8 L 537.4 271.1 L 538.4 271.6 L 540.4 272.0 L 548.1 272.2 L 550.1 272.6 L 552.1 273.3 L 555.1 274.9 L 566.5 282.7 L 567.6 283.2 L 568.7 283.5 L 569.8 283.7 L 570.8 283.7 L 577.7 282.5 L 578.9 282.6 L 579.9 282.9 L 580.9 283.5 L 588.6 290.7 L 589.8 292.5 L 590.7 293.4 L 591.6 294.0 L 606.5 299.7 L 607.0 300.1 L 607.7 300.7 L 608.3 301.6 L 608.8 302.5 L 609.1 303.4 L 609.3 305.0 L 610.4 371.1 L 610.8 373.2 L 611.1 374.0 L 611.7 375.0 L 612.6 375.9 L 629.0 387.4 L 640.7 398.8 L 642.5 401.2 L 644.5 404.3 L 646.4 408.6 L 647.5 412.1 L 648.2 418.1 L 648.0 429.1 L 634.8 535.3 L 622.3 632.3 L 616.3 634.0 L 507.8 645.8 L 495.8 645.0 L 491.4 643.9 L 488.9 643.0 L 485.6 641.3 L 472.7 633.2 L 471.9 632.6 L 453.7 615.8 L 449.3 608.3 L 446.6 605.1 L 445.9 603.9 L 445.5 602.4 L 445.5 601.2 L 447.3 592.7 L 448.2 590.8 L 451.0 586.6 L 451.4 585.7 L 451.7 584.7 L 451.7 584.5 L 451.8 583.5 L 451.7 582.6 L 451.4 581.6 L 450.8 580.4 L 446.9 576.2 L 444.2 572.5 L 442.7 570.1 L 440.2 567.2 L 433.4 561.1 L 421.3 543.1 L 420.8 542.1 L 420.5 541.1 L 420.4 540.1 L 420.5 539.1 L 422.3 531.9 L 422.7 529.8 L 422.1 521.6 L 422.2 520.6 L 422.6 519.6 L 423.1 518.7 L 424.5 516.9 L 425.1 515.9 L 425.5 514.9 L 425.8 513.9 L 426.0 512.8 L 426.0 511.9 L 423.7 495.4 L 423.7 493.4 L 425.0 486.1 L 424.9 485.9 L 424.3 485.2 L 423.4 484.7 L 422.4 484.4 L 416.9 483.4 L 415.8 483.3 L 414.8 483.5 L 409.3 484.9 L 408.3 485.0 L 407.2 484.9 L 405.2 484.3 L 404.2 483.6 L 403.2 482.7 L 402.2 480.9 L 401.8 479.6 L 401.8 478.4 L 402.1 473.4 L 402.8 471.3 L 402.9 470.4 L 402.7 469.4 L 402.1 468.3 L 400.8 467.3 L 399.7 466.7 L 398.6 466.3 L 396.5 465.9 L 386.4 465.1 L 379.2 465.2 L 377.5 464.9 L 376.5 464.6 L 375.5 464.1 L 374.5 463.5 L 373.6 462.8 L 372.9 462.0 L 372.5 461.4 L 366.5 447.4 L 365.2 440.4 L 364.7 439.1 L 363.5 436.6 L 361.1 428.7 L 360.2 427.2 L 359.3 426.3 L 358.3 425.5 L 356.6 424.5 L 356.1 424.1 L 355.5 423.4 L 355.2 422.4 L 355.0 419.3 L 355.5 414.6 L 355.4 410.1 L 355.9 401.7 L 356.7 397.9 L 356.9 396.0 L 356.9 394.9 L 356.2 393.3 L 356.1 392.9 L 356.2 392.2 L 356.5 391.4 L 357.2 390.2 L 359.3 387.5 L 359.4 387.3 L 360.0 385.9 L 360.6 383.7 L 360.6 382.0 L 361.5 380.1 L 364.5 375.6 L 365.2 375.0 L 366.4 374.1 L 367.5 373.6 L 368.6 373.4 L 369.6 373.6 L 374.5 376.0 L 376.5 376.8 L 379.8 377.5 L 388.2 378.4 L 390.5 378.4 L 397.1 377.4 L 399.3 377.5 L 402.9 378.5 L 403.8 378.5 L 404.8 378.3 L 405.9 377.8 L 407.0 376.8 L 407.9 375.6 L 408.7 373.8 L 408.7 372.5 L 408.4 371.3 L 407.2 369.3 L 406.7 368.3 L 406.5 367.3 L 406.8 366.1 L 407.4 364.7 L 411.9 359.0 L 416.2 354.7 L 417.4 353.9 L 418.5 353.4 L 434.0 349.9 L 435.8 349.0 L 437.0 348.2 L 439.5 346.0 L 442.7 343.9 L 443.7 342.9 L 444.6 341.6 L 446.3 338.2 L 447.6 336.6 L 448.3 335.9 L 448.9 335.4 L 449.7 334.9 L 450.6 334.5 L 451.6 334.2 L 452.7 334.0 L 454.8 333.9 L 464.7 335.2 L 475.7 334.4 L 480.0 334.8 Z M 477.9 253.4 L 480.9 254.6 L 482.9 256.0 L 484.9 257.5 L 485.8 258.5 L 486.6 259.5 L 487.2 260.5 L 487.6 261.6 L 487.9 262.6 L 488.0 263.5 L 488.0 264.2 L 487.9 264.4 L 487.8 265.0 L 487.4 265.8 L 486.8 266.6 L 485.9 267.3 L 484.8 267.8 L 482.6 268.6 L 481.4 269.2 L 480.3 269.9 L 478.2 271.7 L 476.5 273.6 L 473.1 278.3 L 472.3 279.0 L 471.8 279.3 L 469.9 279.6 L 468.8 280.0 L 467.8 280.5 L 466.9 281.7 L 466.8 282.8 L 467.2 285.0 L 467.2 287.2 L 466.2 293.6 L 466.2 294.6 L 466.4 295.6 L 466.9 296.6 L 467.7 297.6 L 471.4 301.1 L 472.5 302.4 L 476.6 309.0 L 480.1 313.5 L 480.2 313.8 L 480.5 315.3 L 479.9 317.6 L 479.7 319.0 L 480.1 320.2 L 481.4 322.4 L 482.0 323.8 L 482.5 325.6 L 482.9 328.5 L 483.0 330.2 L 482.9 331.7 L 482.6 332.7 L 482.3 333.6 L 481.8 334.4 L 480.9 334.7 L 480.0 334.8 L 475.7 334.4 L 464.7 335.2 L 454.8 333.9 L 452.7 334.0 L 451.6 334.2 L 450.6 334.5 L 449.7 334.9 L 448.9 335.4 L 448.3 335.9 L 447.6 336.6 L 446.3 338.2 L 444.6 341.6 L 443.7 342.9 L 442.7 343.9 L 439.5 346.0 L 437.0 348.2 L 435.8 349.0 L 434.0 349.9 L 418.5 353.4 L 417.4 353.9 L 416.2 354.7 L 411.9 359.0 L 407.4 364.7 L 406.8 366.1 L 406.5 367.3 L 406.7 368.3 L 407.2 369.3 L 408.4 371.3 L 408.7 372.5 L 408.7 373.8 L 407.9 375.6 L 407.0 376.8 L 405.9 377.8 L 404.8 378.3 L 403.8 378.5 L 402.9 378.5 L 399.3 377.5 L 397.1 377.4 L 390.5 378.4 L 388.2 378.4 L 379.8 377.5 L 376.5 376.8 L 374.5 376.0 L 369.6 373.6 L 368.6 373.4 L 367.5 373.6 L 366.4 374.1 L 365.2 375.0 L 364.5 375.6 L 361.5 380.1 L 360.6 382.0 L 356.5 379.1 L 355.8 378.4 L 355.2 377.5 L 354.3 375.5 L 351.8 366.2 L 351.1 364.3 L 350.3 362.9 L 350.2 362.8 L 349.7 362.5 L 348.9 362.1 L 342.9 360.6 L 341.8 360.0 L 340.8 359.2 L 339.9 357.8 L 339.5 356.7 L 339.3 355.6 L 340.2 342.8 L 340.1 341.7 L 339.7 340.5 L 339.0 339.5 L 338.1 338.9 L 336.0 338.2 L 329.9 336.8 L 328.8 336.4 L 330.6 334.8 L 332.4 334.2 L 335.2 333.9 L 336.8 333.5 L 344.2 329.6 L 346.0 328.9 L 347.4 328.5 L 351.9 328.1 L 353.0 327.8 L 353.8 327.1 L 354.1 326.3 L 353.9 325.5 L 353.6 324.9 L 351.5 321.0 L 351.2 320.0 L 351.1 318.9 L 351.3 317.7 L 351.9 316.6 L 353.1 315.4 L 354.2 314.9 L 355.2 314.8 L 356.0 315.0 L 359.6 316.4 L 360.7 316.6 L 361.8 316.7 L 362.7 316.4 L 363.2 315.7 L 363.4 314.8 L 363.4 314.0 L 363.3 313.6 L 362.5 309.6 L 362.4 308.6 L 362.5 307.6 L 362.7 306.6 L 363.5 304.5 L 364.5 302.5 L 365.2 301.7 L 366.1 301.2 L 367.1 301.2 L 368.2 301.3 L 369.3 301.2 L 371.5 300.7 L 372.4 300.2 L 373.1 299.4 L 373.4 298.3 L 374.2 296.6 L 375.5 294.4 L 380.9 288.4 L 393.1 279.0 L 398.7 275.6 L 409.3 271.3 L 410.9 270.2 L 411.9 269.1 L 412.5 268.0 L 414.5 264.1 L 416.1 262.1 L 418.3 260.0 L 421.8 257.9 L 439.4 249.3 L 441.7 248.5 L 442.7 248.2 L 443.8 248.2 L 444.9 248.3 L 445.9 248.7 L 447.0 249.2 L 448.7 250.6 L 452.0 254.0 L 457.9 258.5 L 459.9 259.7 L 461.1 260.0 L 465.9 260.2 L 469.0 260.9 L 470.0 260.9 L 471.0 260.7 L 471.8 260.2 L 472.4 259.7 L 476.0 255.1 L 477.9 253.4 Z M 470.0 260.9 L 469.0 260.9 L 465.9 260.2 L 461.1 260.0 L 459.9 259.7 L 457.9 258.5 L 452.0 254.0 L 448.7 250.6 L 447.0 249.2 L 445.9 248.7 L 444.9 248.3 L 443.8 248.2 L 442.7 248.2 L 441.7 248.5 L 439.4 249.3 L 421.8 257.9 L 418.3 260.0 L 416.1 262.1 L 414.5 264.1 L 412.5 268.0 L 411.9 269.1 L 410.9 270.2 L 409.3 271.3 L 398.7 275.6 L 393.1 279.0 L 380.9 288.4 L 375.5 294.4 L 374.2 296.6 L 373.4 298.3 L 373.1 299.4 L 372.4 300.2 L 371.5 300.7 L 369.3 301.2 L 368.2 301.3 L 367.1 301.2 L 366.1 301.2 L 365.2 301.7 L 364.5 302.5 L 363.5 304.5 L 362.7 306.6 L 362.5 307.6 L 362.4 308.6 L 362.5 309.6 L 363.3 313.6 L 363.4 314.0 L 363.4 314.8 L 363.2 315.7 L 362.7 316.4 L 361.8 316.7 L 360.7 316.6 L 359.6 316.4 L 356.0 315.0 L 355.2 314.8 L 354.2 314.9 L 353.1 315.4 L 351.9 316.6 L 351.3 317.7 L 351.1 318.9 L 351.2 320.0 L 351.5 321.0 L 353.6 324.9 L 353.9 325.5 L 354.1 326.3 L 353.8 327.1 L 353.0 327.8 L 351.9 328.1 L 347.4 328.5 L 346.0 328.9 L 344.2 329.6 L 336.8 333.5 L 335.2 333.9 L 332.4 334.2 L 330.6 334.8 L 328.8 336.4 L 324.8 335.3 L 311.8 333.4 L 303.8 333.7 L 302.5 334.0 L 300.9 334.6 L 299.7 335.3 L 298.6 336.2 L 295.2 340.3 L 294.3 341.1 L 293.4 341.8 L 292.6 342.2 L 291.9 342.5 L 291.0 342.7 L 290.1 342.9 L 288.1 343.1 L 282.6 343.0 L 280.2 343.4 L 268.7 347.3 L 267.6 347.4 L 266.6 347.5 L 265.5 347.3 L 264.5 347.0 L 263.7 346.6 L 263.2 346.2 L 262.4 345.5 L 261.8 344.6 L 261.3 343.4 L 261.0 342.1 L 261.4 329.0 L 260.6 324.0 L 259.2 318.6 L 259.0 317.4 L 259.0 315.9 L 261.6 299.4 L 261.4 298.3 L 261.0 297.3 L 260.0 296.5 L 258.9 296.5 L 256.7 296.9 L 255.6 296.8 L 254.6 296.4 L 253.8 295.7 L 253.3 294.6 L 253.2 293.4 L 253.8 291.9 L 255.5 289.0 L 255.7 288.4 L 256.1 286.6 L 256.1 285.5 L 256.0 284.3 L 255.8 283.3 L 254.9 281.2 L 255.6 280.7 L 256.4 279.7 L 257.3 278.1 L 260.0 270.2 L 261.4 267.5 L 263.5 264.8 L 269.2 260.1 L 270.0 259.1 L 270.8 258.1 L 271.2 257.1 L 271.3 256.1 L 271.1 255.1 L 270.1 253.9 L 269.1 253.1 L 263.5 250.2 L 261.7 249.1 L 261.0 248.4 L 260.2 247.5 L 259.7 246.5 L 254.7 227.2 L 254.2 226.2 L 253.6 225.1 L 250.9 222.6 L 245.4 218.3 L 242.6 217.1 L 241.2 216.1 L 240.2 215.2 L 240.0 214.9 L 239.0 213.8 L 237.3 212.9 L 234.7 212.0 L 219.8 208.7 L 218.7 208.3 L 217.9 207.8 L 217.1 206.8 L 222.2 201.6 L 223.2 200.8 L 224.4 200.1 L 241.9 192.3 L 250.0 190.2 L 267.2 181.0 L 284.7 174.3 L 285.7 174.2 L 288.6 174.8 L 293.9 176.9 L 296.7 177.6 L 297.7 177.6 L 322.3 172.3 L 325.7 171.9 L 327.6 171.9 L 329.1 172.2 L 340.3 175.6 L 341.9 175.8 L 343.2 175.9 L 344.4 175.7 L 350.0 174.3 L 355.0 174.0 L 356.2 174.1 L 372.0 177.6 L 374.1 178.4 L 375.2 179.0 L 376.2 179.8 L 381.8 186.1 L 383.2 187.2 L 384.8 188.1 L 387.1 188.9 L 388.8 189.2 L 390.3 189.1 L 391.7 188.8 L 393.0 188.3 L 396.7 186.4 L 398.0 185.8 L 399.4 185.5 L 401.0 185.6 L 402.0 186.0 L 402.4 186.5 L 402.5 186.9 L 402.7 190.6 L 402.8 191.2 L 403.1 192.3 L 403.9 193.8 L 404.9 194.9 L 406.5 195.9 L 407.8 196.2 L 409.0 196.3 L 413.6 195.9 L 415.2 196.0 L 416.5 196.4 L 421.4 198.8 L 423.2 199.4 L 424.4 199.5 L 425.4 199.4 L 427.3 198.5 L 432.7 195.2 L 434.0 194.7 L 435.6 194.6 L 436.8 195.0 L 437.9 195.8 L 438.7 196.8 L 446.5 210.1 L 450.4 219.8 L 452.0 221.9 L 453.1 222.9 L 454.4 223.8 L 456.0 224.5 L 457.2 224.9 L 471.5 227.0 L 473.1 227.6 L 475.2 228.7 L 476.3 229.4 L 484.0 235.9 L 485.2 237.3 L 485.8 238.7 L 483.1 239.6 L 483.0 239.7 L 482.4 240.1 L 480.9 241.5 L 479.7 242.9 L 478.5 244.9 L 477.7 246.4 L 477.2 248.0 L 477.1 248.9 L 477.0 250.0 L 477.1 251.0 L 477.6 252.7 L 477.9 253.4 L 476.0 255.1 L 472.4 259.7 L 471.8 260.2 L 471.0 260.7 L 470.0 260.9 Z M 357.6 578.4 L 355.4 586.0 L 355.5 587.3 L 355.8 588.8 L 357.0 589.9 L 357.5 590.8 L 357.7 592.0 L 357.4 593.2 L 356.3 594.7 L 355.4 595.6 L 349.9 599.5 L 348.9 600.4 L 348.1 601.7 L 347.8 603.1 L 347.5 606.6 L 346.8 609.0 L 342.2 619.2 L 340.9 619.8 L 339.3 620.0 L 334.9 620.0 L 334.0 620.2 L 333.2 620.6 L 332.7 621.0 L 332.2 621.7 L 330.9 623.8 L 328.0 631.7 L 326.9 637.0 L 326.5 637.9 L 325.9 638.8 L 325.1 639.6 L 324.2 640.0 L 323.2 640.3 L 322.1 640.5 L 321.0 640.5 L 319.8 640.2 L 318.7 639.7 L 317.7 638.9 L 314.8 635.0 L 313.7 634.0 L 310.1 632.0 L 309.6 631.6 L 308.9 630.9 L 308.4 629.9 L 308.1 628.9 L 308.1 628.0 L 308.4 623.9 L 308.2 622.9 L 307.4 619.7 L 307.3 618.6 L 307.9 613.6 L 307.8 612.5 L 307.5 611.5 L 307.1 610.5 L 306.5 609.7 L 306.1 609.3 L 305.9 609.2 L 302.4 608.2 L 301.5 607.7 L 300.8 606.9 L 300.5 606.0 L 300.6 605.1 L 301.3 604.1 L 304.8 600.5 L 305.8 599.7 L 307.0 599.1 L 308.4 598.7 L 312.9 597.9 L 314.0 597.6 L 315.1 597.1 L 316.2 596.1 L 316.8 595.2 L 318.1 591.9 L 321.4 586.1 L 321.7 584.8 L 321.7 584.3 L 321.6 582.8 L 320.8 579.9 L 320.4 577.8 L 320.3 576.7 L 320.4 575.8 L 320.6 575.0 L 320.9 574.4 L 321.4 573.7 L 322.1 572.9 L 323.0 572.2 L 324.0 571.7 L 325.1 571.6 L 326.3 571.8 L 327.7 572.4 L 328.7 573.3 L 329.4 574.3 L 330.8 578.3 L 331.4 579.3 L 332.0 580.2 L 332.7 580.8 L 333.3 581.0 L 334.3 581.0 L 335.6 580.6 L 337.9 579.7 L 339.2 579.3 L 340.7 579.1 L 345.6 579.1 L 346.6 578.8 L 347.6 578.3 L 351.9 575.9 L 353.0 575.7 L 354.1 575.8 L 355.0 576.2 L 357.6 578.4 Z";
        function isMapClosed(){ return currentData && currentData.map_enabled === false; }
        function getMapProjects(){ const raw = currentData.map_projects || {}; if(Array.isArray(raw)) return raw.filter(Boolean); return Object.keys(raw).map(k=> ({_id:k, ...raw[k]})).filter(p=>p && (p.region||p.city)); }
        function getProjectsByRegion(cityId){ function norm(s){ return String(s||'').trim().toLowerCase(); } return getMapProjects().filter(function(p){ return norm(p.region)===norm(cityId) || norm(p.city)===norm(cityId); }); }
        function getRegionCounts(){ function norm(s){ return String(s||'').trim().toLowerCase(); } const counts={}; SAUDI_CITIES.forEach(c=> counts[norm(c.id)]=0); getMapProjects().forEach(p=>{ let key=norm(p.region||p.city||''); if(!key) return; if(counts[key]!==undefined) counts[key]++; }); return counts; }
        function buildMapPage(){
            if(isMapClosed()){ return `<div class="container"><div class="map-empty" style="border-radius:22px;padding:50px 24px"><i class="fas fa-eye-slash" style="font-size:2rem;color:var(--line2)"></i><h3 style="font-family:var(--display);margin-top:12px">مغلقة ستعود قريباً</h3></div></div>`; }
            const counts = getRegionCounts(); const total = getMapProjects().length; const citiesWith = Object.values(counts).filter(v=>v>0).length;
            return `<div class="container"><div class="rv">${secHead(t('map_eyebrow','خريطة تفاعلية'), t('map_title','خريطة أعمالنا حول المملكة'), t('map_sub','اضغط على أي مدينة في الخريطة لاستعراض المشاريع — كل مشروع يفتح معرض صوره كاملاً'))}</div><div class="rv" style="transition-delay:.08s"><div class="map-stats-bar" style="margin-bottom:16px"><span class="map-stat-pill"><i class="fas fa-layer-group"></i> ${total} مشروع</span><span class="map-stat-pill"><i class="fas fa-map-location-dot"></i> ${citiesWith} مدينة</span></div><div class="map-wrap"><div class="map-canvas" id="mapCanvas">${buildSaudiMapSVG(counts)}</div></div></div><div class="rv" id="mapFeatured" style="margin-top:26px"></div></div>${buildRegionModal()}`;
        }
        function buildSaudiMapSVG(counts){
  function norm(s){ return String(s||'').trim().toLowerCase(); }
  let svg = `<div class="map-viewport" id="mapViewport" style="width:100%;height:100%;overflow:hidden;cursor:grab;touch-action:none;position:relative"><div style="position:absolute;top:12px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.72);color:#fff;padding:7px 18px;border-radius:999px;font-family:'Cairo',sans-serif;font-weight:800;font-size:.88rem;z-index:4;border:1px solid rgba(192,138,62,.32);backdrop-filter:blur(8px);white-space:nowrap">\u0645\u0634\u0627\u0631\u064a\u0639\u0646\u0627 \u062d\u0648\u0644 \u0627\u0644\u0645\u0645\u0644\u0643\u0629</div><svg viewBox="0 0 1000 800" class="map-svg-real zoomed-out" id="mapSvgReal"><path d="${SAUDI_OUTLINE_D}" class="map-outline"/>`;
  if(typeof SAUDI_REGIONS_D!=="undefined" && SAUDI_REGIONS_D) svg += `<path d="${SAUDI_REGIONS_D}" class="map-regions" style="fill:none;stroke:rgba(192,138,62,.92);stroke-width:0.85;stroke-dasharray:5 6;pointer-events:none"/>`;
  var regionMap = {};
  SAUDI_CITIES.forEach(function(c){
    var r = c.region;
    if(!regionMap[r]) regionMap[r]=[];
    regionMap[r].push(c);
  });
  Object.keys(regionMap).forEach(function(regionName){
    var cities = regionMap[regionName];
    var avgX = cities.reduce(function(s,c){return s+c.x;},0)/cities.length;
    var avgY = cities.reduce(function(s,c){return s+c.y;},0)/cities.length;
    var best=cities[0], bestD=1e9;
    cities.forEach(function(c){ var d=Math.hypot(c.x-avgX,c.y-avgY); if(d<bestD){bestD=d; best=c;} });
    var center = best;
    var centerCnt = counts[norm(center.id)]||0;
    var hasCenter = centerCnt>0;
    var cls = hasCenter?'city-pin has-projects region-pin':'city-pin region-pin';
    svg+=`<g class="${cls}" data-city="${center.id}" data-region="${regionName}" id="pin-${center.id}" onclick="openRegion('${center.id}')" style="cursor:pointer"><circle class="main" cx="${center.x}" cy="${center.y}" r="${hasCenter?14:10.5}" onclick="openRegion('${center.id}')" style="cursor:pointer;pointer-events:all"/>`;
    if(hasCenter) svg+=`<text x="${center.x}" y="${center.y+3}" class="count" onclick="openRegion('${center.id}')" style="cursor:pointer;pointer-events:all">${centerCnt}</text>`;
    svg+=`<text x="${center.x}" y="${center.y+22}" class="lbl" onclick="openRegion('${center.id}')" style="cursor:pointer;pointer-events:all">${center.name}</text></g>`;
    cities.forEach(function(sub){
      if(sub.id===center.id) return;
      var subCnt = counts[norm(sub.id)]||0;
      if(subCnt===0) return;
      svg+=`<g class="city-pin has-projects sub-pin" data-city="${sub.id}" data-region="${regionName}" id="pin-${sub.id}" onclick="openRegion('${sub.id}')" style="cursor:pointer"><circle class="main sub" cx="${sub.x}" cy="${sub.y}" r="9.5" onclick="openRegion('${sub.id}')" style="cursor:pointer;pointer-events:all"/>`;
      svg+=`<text x="${sub.x}" y="${sub.y+2.5}" class="count sub" onclick="openRegion('${sub.id}')" style="cursor:pointer;pointer-events:all">${subCnt}</text>`;
      svg+=`<text x="${sub.x}" y="${sub.y+16}" class="lbl sub" onclick="openRegion('${sub.id}')" style="cursor:pointer;pointer-events:all">${sub.name}</text></g>`;
    });
  });
  svg+=`</svg></div><div class="map-zoom-controls" style="position:absolute;top:12px;left:12px;display:flex;flex-direction:column;gap:6px;z-index:3"><button class="map-zoom-btn" onclick="mapZoom(0.2)"><i class="fas fa-plus"></i></button><button class="map-zoom-btn" onclick="mapZoom(-0.2)"><i class="fas fa-minus"></i></button><button class="map-zoom-btn" onclick="mapReset()"><i class="fas fa-expand"></i></button></div>`;
  return svg;
}
        function buildRegionModal(){ return `<div id="regionModal" class="region-modal" onclick="if(event.target===this) closeRegionModal()"><div class="region-modal-box"><div class="region-modal-head"><h3 id="regionModalTitle"><i class="fas fa-map-pin"></i> <span>\u0645\u0646\u0637\u0642\u0629</span> <small id="regionModalCount">0 \u0645\u0634\u0631\u0648\u0639</small></h3><button class="region-modal-close" onclick="closeRegionModal()"><i class="fas fa-times"></i></button></div><div class="region-modal-body" id="regionModalBody"></div><div class="region-modal-foot"><button onclick="closeRegionModal()"><i class="fas fa-arrow-right"></i> \u0627\u0644\u0639\u0648\u062f\u0629 \u0644\u0644\u0631\u0626\u064a\u0633\u064a\u0629</button></div></div></div>`; }
        let activeRegionId=null,_lastCityId=null;
        function initMapPage(){ renderMapFeatured(); }
        function renderMapFeatured(){
            const el=document.getElementById('mapFeatured'); if(!el) return;
            const all=getMapProjects();
            if(!all.length){ el.innerHTML=`<div class="map-empty"><i class="fas fa-map"></i><p>\u0644\u0627 \u064a\u0648\u062c\u062f \u0645\u0634\u0627\u0631\u064a\u0639 \u062d\u0627\u0644\u064a\u0627</p></div>`; return; }
            const byCity={};
            all.forEach(pr=>{
              const key=(pr.city||pr.region||'').toString().trim();
              const normKey=key.toLowerCase();
              const cityObj=SAUDI_CITIES.find(c=> c.id.toLowerCase()===normKey);
              const displayName=cityObj? cityObj.name : (pr.city||pr.region||'\u063a\u064a\u0631 \u0645\u062d\u062f\u062f');
              const id=cityObj? cityObj.id : normKey;
              if(!byCity[id]) byCity[id]={name:displayName, projects:[]};
              byCity[id].projects.push(pr);
            });
            const groups=Object.values(byCity).sort((a,b)=> b.projects.length - a.projects.length);
            let html=`<div class="ch-head"><div class="ch-num">\u2022</div><div><div class="ch-title">\u0645\u0634\u0627\u0631\u064a\u0639\u0646\u0627 \u062d\u0633\u0628 \u0627\u0644\u0645\u062f\u064a\u0646\u0629</div><div class="ch-sub">\u0627\u0636\u063a\u0637 \u0639\u0644\u0649 \u0627\u0633\u0645 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u0644\u0639\u0631\u0636 \u0627\u0644\u0623\u0644\u0628\u0648\u0645</div></div></div>`;
            html+=`<div style="display:grid;gap:16px;margin-top:18px">`;
            groups.forEach(g=>{
              html+=`<div style="background:#fff;border:1px solid #e7ddca;border-radius:14px;padding:14px 16px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><i class="fas fa-map-pin" style="color:var(--brass)"></i><b style="font-family:Cairo,sans-serif">${escapeHtml(g.name)}</b><small style="background:var(--brass);color:#fff;padding:2px 8px;border-radius:999px;font-size:.72rem">${g.projects.length}</small></div><div style="display:flex;flex-wrap:wrap;gap:8px">`;
              g.projects.forEach(pr=>{
                html+=`<button onclick="openMapProject('${pr._id}')" style="background:#fbf8f1;border:1px solid #e7ddca;padding:7px 12px;border-radius:999px;font-size:.85rem;color:#241d14;cursor:pointer" onmouseover="this.style.borderColor='var(--brass)'" onmouseout="this.style.borderColor='#e7ddca'">${escapeHtml(pr.name||'\u0645\u0634\u0631\u0648\u0639')}</button>`;
              });
              html+=`</div></div>`;
            });
            html+=`</div>`;
            el.innerHTML=html;
        }
        function highlightMapRegions(id){ document.querySelectorAll('.city-pin').forEach(e=>e.classList.remove('active')); if(id){ const el=document.getElementById('pin-'+id); if(el) el.classList.add('active'); } }
        function openRegion(id){
  _lastCityId=id;
  var city=SAUDI_CITIES.find(function(r){ return r.id===id; });
  if(!city) return;
  try{ highlightMapRegions(id); }catch(e){}
  var projects=getProjectsByRegion(id);
  var modal=document.getElementById('regionModal');
  if(!modal){
    var tmp=document.createElement('div');
    tmp.innerHTML=buildRegionModal();
    document.body.appendChild(tmp.firstChild);
    modal=document.getElementById('regionModal');
  }
  var body=document.getElementById('regionModalBody');
  if(!body||!modal) return;
  var title=document.querySelector('#regionModalTitle span');
  if(title) { title.textContent=city.name; title.innerText=city.name; }
  var cnt=document.getElementById('regionModalCount');
  if(cnt) { cnt.textContent=projects.length+' \u0645\u0634\u0631\u0648\u0639'; cnt.innerText=projects.length+' \u0645\u0634\u0631\u0648\u0639'; }
  if(!projects.length){
    body.innerHTML='<div class="map-empty"><p>\u0644\u0627 \u064a\u0648\u062c\u062f \u0645\u0634\u0627\u0631\u064a\u0639 \u0641\u064a '+city.name+' \u062d\u0627\u0644\u064a\u0627</p></div>';
  } else {
    body.innerHTML=projects.map(function(pr){
      return '<div class="map-project-card" onclick="openMapProject(\''+pr._id+'\')" style="padding:16px 18px; display:flex; align-items:center; justify-content:space-between; background:#fff; border:1px solid #e7ddca; border-radius:12px; cursor:pointer"><b style="font-size:.95rem; color:#241d14">'+escapeHtml(pr.name||'\u0645\u0634\u0631\u0648\u0639')+'</b><span style="color:var(--brass)"><i class="fas fa-chevron-left"></i></span></div>';
    }).join('');
  }
  modal.classList.add('open');
  document.body.style.overflow='hidden';
}
        function closeRegionModal(){ const m=document.getElementById('regionModal'); if(m) m.classList.remove('open'); document.body.style.overflow=''; highlightMapRegions(null); }
        function openMapProject(pid){
  var p=getMapProjects().find(function(x){ return String(x._id)===String(pid); });
  if(!p) return;
  var imgs=(p.images&&p.images.length?p.images:(p.cover?[p.cover]:[]));
  if(!imgs.length){ showToast('\u0644\u0627 \u064a\u0648\u062c\u062f \u0635\u0648\u0631'); return; }
  var m=document.getElementById('regionModal');
  if(m) m.classList.remove('open');
  window._mapBackCity=_lastCityId;
  currentImageList=imgs;
  currentIndex=0;
  if(typeof openLightboxAt==='function') openLightboxAt(0);
  else { var lb=document.getElementById('lightbox'); var im=document.getElementById('lightboxImg'); if(im) im.src=imgs[0]; if(lb) lb.style.display='flex'; }
  var bb=document.getElementById('mapBackToListBtn');
  var ctr=document.querySelector('.lightbox-controls');
  if(ctr){
    if(!bb){
      bb=document.createElement('button');
      bb.id='mapBackToListBtn';
      ctr.insertBefore(bb, ctr.firstChild);
    }
    bb.innerHTML='<i class="fas fa-arrow-right"></i> \u0627\u0644\u0639\u0648\u062f\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629';
    bb.style.cssText='background:var(--brass);color:#fff;padding:8px 16px;border-radius:999px;font-weight:700;border:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
    bb.onclick=function(){
      var lb2=document.getElementById('lightbox');
      if(lb2) lb2.style.display='none';
      var ov=document.querySelector('.lightbox-overlay');
      if(ov) ov.style.display='none';
      if(window._mapBackCity){
        setTimeout(function(){ openRegion(window._mapBackCity); }, 120);
      }
    };
    bb.style.display='inline-flex';
  }
}
        let mapScale=1,mapTx=0,mapTy=0,mapIsPanning=false,mapStartX=0,mapStartY=0;
        function mapZoom(d){ let ns=Math.min(3,Math.max(0.8,mapScale+d)); if(ns===mapScale) return; mapScale=ns; const svg=document.getElementById('mapSvgReal'); if(svg){ svg.style.transform=`translate(${mapTx}px,${mapTy}px) scale(${mapScale})`; if(mapScale>1.25) svg.classList.remove('zoomed-out'); else svg.classList.add('zoomed-out'); } }
        function mapReset(){ mapScale=1;mapTx=0;mapTy=0; const svg=document.getElementById('mapSvgReal'); if(svg){ svg.style.transform=`translate(0px,0px) scale(1)`; svg.classList.add('zoomed-out'); } }
        function initMapPanZoom(){ const vp=document.getElementById('mapViewport'); const svg=document.getElementById('mapSvgReal'); if(!vp||!svg) return; vp.addEventListener('wheel',e=>{e.preventDefault(); mapZoom(e.deltaY>0?-0.12:0.12);},{passive:false}); vp.addEventListener('mousedown',e=>{ if(mapScale<=1) return; mapIsPanning=true; mapStartX=e.clientX-mapTx; mapStartY=e.clientY-mapTy; }); window.addEventListener('mousemove',e=>{ if(!mapIsPanning) return; mapTx=e.clientX-mapStartX; mapTy=e.clientY-mapStartY; const svg2=document.getElementById('mapSvgReal'); if(svg2) svg2.style.transform=`translate(${mapTx}px,${mapTy}px) scale(${mapScale})`; }); window.addEventListener('mouseup',()=>{mapIsPanning=false;}); let lastDist=0; vp.addEventListener('touchstart',e=>{ if(e.touches.length===2) lastDist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); else if(e.touches.length===1&&mapScale>1){ mapIsPanning=true; mapStartX=e.touches[0].clientX-mapTx; mapStartY=e.touches[0].clientY-mapTy; }},{passive:false}); vp.addEventListener('touchmove',e=>{ if(e.touches.length===2){ e.preventDefault(); const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); if(lastDist){ mapZoom((d-lastDist)*0.008); } lastDist=d; } else if(e.touches.length===1&&mapIsPanning){ e.preventDefault(); mapTx=e.touches[0].clientX-mapStartX; mapTy=e.touches[0].clientY-mapStartY; const svg2=document.getElementById('mapSvgReal'); if(svg2) svg2.style.transform=`translate(${mapTx}px,${mapTy}px) scale(${mapScale})`; }},{passive:false}); vp.addEventListener('touchend',()=>{ lastDist=0; mapIsPanning=false; }); }
        function renderHeroMap(){ const c=document.getElementById('heroMapCanvas'); if(!c) return; if(isMapClosed()){c.innerHTML=`<div style='display:grid;place-items:center;height:380px;color:#f3ecdf'><b>خريطة أعمالنا: قريباً</b></div>`; return;} const counts=getRegionCounts(); c.innerHTML=buildSaudiMapSVG(counts); setTimeout(initMapPanZoom,80); const tot=getMapProjects().length; const citiesWith=Object.values(counts).filter(v=>v>0).length; const tt=document.getElementById('heroMapTotal'); if(tt) tt.innerText=tot; const cc=document.getElementById('heroMapCities'); if(cc) cc.innerText=citiesWith; }

        function changePage(page) {
            const target = VALID_PAGES.includes(page) ? page : 'home';
            if (location.hash === '#' + target) { loadPage(); return; }
            location.hash = target;
        }
        function bindPageLinks() {
            document.querySelectorAll('[data-page]').forEach(btn => {
                if (btn.closest('#navLinks') || btn.closest('.dock')) return;
                btn.removeEventListener('click', navHandler);
                btn.addEventListener('click', navHandler);
            });
        }
        function showToast(msg) {
            const tst = document.getElementById('toastMsg');
            tst.innerText = msg;
            tst.style.display = 'block';
            setTimeout(() => tst.style.display = 'none', 2500);
        }

        // ================================================================
        // MAINTENANCE & POPUP — نفس المسارات
        // ================================================================
        let maintenanceInterval, popupTimeout;
        function updateMaintenanceMode() {
            const d = currentData, screen = document.getElementById('maintenanceScreen');
            if (!d.maintenance_mode) {
                if (screen.style.display !== 'none') screen.style.display = 'none';
                if (maintenanceInterval) clearInterval(maintenanceInterval);
                return;
            }
            const until = d.maintenance_until,
                title = d.maintenance_title || 'الموقع في صيانة',
                msg = d.maintenance_message || 'نعمل على تحسين تجربتك، سنعود قريباً';
            if (until && until <= Date.now()) {
                db.ref(DB_PATH).update({ maintenance_mode: false, maintenance_until: null });
                return;
            }
            screen.innerHTML = `<div><div style="width:74px;height:74px;margin:0 auto 16px;border-radius:22px;background:var(--brass-soft);display:flex;align-items:center;justify-content:center"><i class="fas fa-screwdriver-wrench fa-2x" style="color:var(--brass-ink)"></i></div><h2 style="margin-bottom:8px;font-family:var(--display)">${escapeHtml(title)}</h2><p style="color:var(--muted);font-size:.9rem">${escapeHtml(msg)}</p>${until ? `<div id="maintenanceCountdown" style="font-size:2rem;font-weight:800;margin-top:18px;color:var(--brass-ink);direction:ltr"></div>` : ''}</div>`;
            screen.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            if (until) {
                const countdownEl = document.getElementById('maintenanceCountdown');
                const updateCountdown = () => {
                    let diff = until - Date.now();
                    if (diff <= 0) { clearInterval(maintenanceInterval); window.location.reload(); return; }
                    const h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
                    if (countdownEl) countdownEl.innerText = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                };
                updateCountdown();
                maintenanceInterval = setInterval(updateCountdown, 1000);
            }
        }
        function updatePopup() {
            const bubble = document.getElementById('popupBubble'), msgSpan = document.getElementById('popupMessage');
            if (!currentData.popup_enabled || !currentData.popup_message) {
                if (bubble) bubble.style.display = 'none';
                if (popupTimeout) clearTimeout(popupTimeout);
                return;
            }
            if (bubble.style.display === 'none' || bubble.style.display === '') {
                msgSpan.innerText = currentData.popup_message;
                bubble.style.display = 'block';
                if (popupTimeout) clearTimeout(popupTimeout);
                popupTimeout = setTimeout(() => { bubble.style.display = 'none'; }, (currentData.popup_duration || 7) * 1000);
            }
        }
        window.closePopup = function () {
            const bubble = document.getElementById('popupBubble');
            if (bubble) bubble.style.display = 'none';
            if (popupTimeout) clearTimeout(popupTimeout);
        };

        // ================================================================
        // REFRESH الذكي — يعيد بناء ما تغيّر فقط
        // ================================================================
        function refreshAll() {
            renderPartnersMarquee();
            loadPage();
            updateMaintenanceMode();
            updatePopup();
        }
        const HOME_TEXT_KEYS = ['home_ch1_title', 'home_ch1_sub', 'home_ch1_more', 'home_ch2_title', 'home_ch2_sub', 'home_ch2_more', 'home_ch3_title', 'home_ch3_sub', 'home_ch3_more', 'home_ch4_title', 'home_ch4_sub', 'marquee_text', 'quote_text', 'quote_label', 'hero_scroll_text', 'hero_photo_text', 'home_about_title', 'home_about_sub', 'home_cta_title', 'home_cta_sub', 'home_cta_btn'];
        const HERO_KEYS = ['hero_badge', 'hero_title1', 'hero_title_highlight', 'hero_title2', 'hero_title_suffix', 'hero_desc', 'hero_btn1_text', 'hero_btn1_page', 'hero_btn2_text', 'hero_btn2_page', 'hero_btn3_text', 'hero_btn3_page', 'hero_stat1_value', 'hero_stat1_label', 'hero_stat1_icon', 'hero_stat2_value', 'hero_stat2_label', 'hero_stat2_icon', 'hero_stat3_value', 'hero_stat3_label', 'hero_stat3_icon', 'google_rating', 'google_count', 'google_url', 'feature1_icon', 'feature1_title', 'feature1_desc', 'feature2_icon', 'feature2_title', 'feature2_desc', 'feature3_icon', 'feature3_title', 'feature3_desc', 'feature4_icon', 'feature4_title', 'feature4_desc'].concat(HOME_TEXT_KEYS);
        const CHROME_KEYS = ['whatsapp_num', 'site_name', 'site_subtitle', 'topbar_badge_text', 'topbar_location_text', 'phone_display', 'location_url', 'insta_url', 'tiktok_url', 'snap_url', 'work_schedule', 'footer_text', 'site_logo_url', 'about_text', 'footer_cta_title', 'footer_cta_sub', 'footer_cta_btn', 'footer_hours_title', 'footer_contact_title', 'footer_why_title', 'footer_why_items', 'partners_title', 'chat_widget_title', 'chat_welcome_msg', 'chat_offline_msg', 'chat_input_ph', 'chat_enabled', 'social_links', 'nav_home', 'nav_store', 'nav_works', 'nav_catalogs', 'nav_contact', 'search_head_ph', 'search_store_ph', 'store_closed_title', 'store_closed_wa_btn', 'store_note_text', 'lbl_prev', 'lbl_next', 'lbl_ask'];
        const PAGE_KEYS = ['store_eyebrow', 'store_title', 'store_sub', 'works_eyebrow', 'works_title', 'works_sub', 'catalogs_eyebrow', 'catalogs_title', 'catalogs_sub', 'contact_eyebrow', 'contact_title', 'contact_sub'];

        function refreshSmart(newData) {
            const oldData = currentData || {};
            currentData = newData || {};
            try { updateStoreClosedOverlay(); } catch (e) { }
            updateMaintenanceMode();
            updatePopup();

            if (JSON.stringify(oldData.partners) !== JSON.stringify(currentData.partners)) renderPartnersMarquee();

            const chromeChanged = CHROME_KEYS.some(k => JSON.stringify(oldData[k]) !== JSON.stringify(currentData[k]));
            if (chromeChanged) { updateFooterData(); renderNavLinks(); updateChromeTexts(); }
            const heroChanged = HERO_KEYS.some(k => JSON.stringify(oldData[k]) !== JSON.stringify(currentData[k]));
            const pageTextChanged = PAGE_KEYS.some(k => JSON.stringify(oldData[k]) !== JSON.stringify(currentData[k]));
            if (chromeChanged || pageTextChanged) updatePageTitle();

            const storeSliceChanged = JSON.stringify(oldData.store_categories) !== JSON.stringify(currentData.store_categories) || JSON.stringify(oldData.store_products) !== JSON.stringify(currentData.store_products) || oldData.store_closed !== currentData.store_closed || oldData.store_closed_message !== currentData.store_closed_message;

            if (currentPage === 'home') {
                if (heroChanged) { loadPage(); }
                else {
                    if (JSON.stringify(oldData.home_slider) !== JSON.stringify(currentData.home_slider)) initHeroRotator();
                    if (storeSliceChanged) { renderHomeShelf(); renderHomeArrivals(); }
                    if (JSON.stringify(oldData.albums) !== JSON.stringify(currentData.albums)) renderHomeCollage();
                }
            } else if (currentPage === 'store') {
                if (storeSliceChanged) buildAllProductsGrid();
                else if (pageTextChanged) loadPage();
            } else if (currentPage === 'map') {
                if (JSON.stringify(oldData.map_projects) !== JSON.stringify(currentData.map_projects)) loadPage();
            } else if (currentPage === 'works') {
                if (JSON.stringify(oldData.albums) !== JSON.stringify(currentData.albums)) buildWorksGrid();
                else if (pageTextChanged) loadPage();
            } else if (currentPage === 'catalogs') {
                if (JSON.stringify(oldData.catalogs) !== JSON.stringify(currentData.catalogs)) buildCatalogsPageGrid();
                else if (pageTextChanged) loadPage();
            } else if (currentPage === 'contact') {
                if (pageTextChanged || chromeChanged) buildContactPage();
            }

            if (currentAlbumId && currentData.albums) {
                const oldAlbum = oldData.albums ? oldData.albums[currentAlbumId] : null;
                const newAlbum = currentData.albums[currentAlbumId];
                if (newAlbum && JSON.stringify(oldAlbum) !== JSON.stringify(newAlbum)) updateRatingUI(currentAlbumId);
            }
        }

        // ================================================================
        // SPLASH INIT + BOOT
        // ================================================================
        function initSplash() {
            const items = [];
            if (currentData.splash_items && currentData.splash_items.length > 0) {
                currentData.splash_items.forEach(item => {
                    items.push({ url: item.url, type: item.type || (isVideoUrl(item.url) ? 'video' : 'image') });
                });
            } else if (currentData.splash_stories_videos && currentData.splash_stories_videos.length > 0) {
                currentData.splash_stories_videos.forEach(url => { items.push({ url, type: 'video' }); });
            } else if (currentData.splash_media_url) {
                items.push({ url: currentData.splash_media_url, type: (currentData.splash_type === 'video' ? 'video' : 'image') });
            }
            if (items.length > 0 && currentData.splash_enabled !== false) {
                showStorySplash(items, currentData.splash_duration || 5);
            } else {
                document.getElementById('splash').style.display = 'none';
            }
        }

        let forceHideTimer = null;
        function forceHideSplash() {
            const splashDiv = document.getElementById('splash');
            if (splashDiv && splashDiv.style.display !== 'none') {
                splashDiv.style.opacity = '0';
                setTimeout(() => { splashDiv.style.display = 'none'; }, 500);
            }
            if (forceHideTimer) clearTimeout(forceHideTimer);
        }

        currentPage = getHashParts().page;
        const maxWaitTime = 5000;
        forceHideTimer = setTimeout(() => {
            console.warn('⚠️ Firebase timeout, forcing splash hide');
            forceHideSplash();
            if (!currentData || Object.keys(currentData).length === 0) { currentData = {}; refreshAll(); }
        }, maxWaitTime);

        db.ref(DB_PATH).once('value').then(snap => {
            clearTimeout(forceHideTimer);
            currentData = snap.val() || {};
            applyCustomCss(currentData);
            initSplash();
            refreshAll();
            initChatSystem();
            if (!location.hash) history.replaceState(null, '', '#home');
            const initialAlbumId = getHashParts().albumId;
            if (initialAlbumId) tryOpenAlbumFromHash(initialAlbumId);
        }).catch(err => {
            console.error('❌ Firebase read error:', err);
            clearTimeout(forceHideTimer);
            currentData = {};
            forceHideSplash();
            refreshAll();
            initChatSystem();
            showToast('حدث خطأ في الاتصال، يتم عرض بيانات تجريبية');
        });

        db.ref(DB_PATH).on('value', snap => {
            if (snap.exists()) { applyCustomCss(snap.val()); refreshSmart(snap.val()); } setTimeout(function(){ try{ if(document.getElementById('aboutMedia')) startAboutCycle(); }catch(e){} }, 600);
        });

        // ================================================================
        // حماية الصور
        // ================================================================
        (function blockImageDownload() {
            function disableContextAndDrag(img) {
                img.addEventListener('contextmenu', (e) => { e.preventDefault(); return false; });
                img.addEventListener('dragstart', (e) => { e.preventDefault(); return false; });
            }
            document.querySelectorAll('img').forEach(disableContextAndDrag);
            const observer = new MutationObserver(() => {
                document.querySelectorAll('img').forEach(img => {
                    if (!img.hasAttribute('data-blocked')) {
                        img.setAttribute('data-blocked', 'true');
                        disableContextAndDrag(img);
                    }
                });
            });
            observer.observe(document.body, { childList: true, subtree: true });
            document.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                    e.preventDefault();
                    showToast('❌ تم تعطيل حفظ الصور');
                    return false;
                }
                if (e.key === 'F12') { e.preventDefault(); return false; }
                if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) { e.preventDefault(); return false; }
            });
        })();

        window.openAlbum = openAlbum;
        window.orderStoreProductById = orderStoreProductById;
        window.openStoreQuickView = openStoreQuickView;
        window.closeStoreModal = closeStoreModal;
        window.zoomStoreModalImage = zoomStoreModalImage;
        window.setStoreCat = setStoreCat;
        window.onStoreSearch = onStoreSearch;
        window.onStoreSort = onStoreSort;
        window.goStoreSearch = goStoreSearch;
        window.resetStoreFilters = resetStoreFilters;
        window.homeOpenCat = homeOpenCat;
        window.changePage = changePage;
        window.openCatalog = openCatalog;
