const GlossaApp = {
    csrfToken: '',
    currentUser: null,
    _userPromise: null,
    authSuccessCallback: null,
    authRedirectTarget: null,

    setMetaToken(token) {
        if (!token) return;
        this.csrfToken = token;
        let meta = document.querySelector('meta[name="csrf-token"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'csrf-token';
            document.head.appendChild(meta);
        }
        meta.content = token;
    },

    async getCsrfToken() {
        if (this.csrfToken) return this.csrfToken;
        const metaTag = document.querySelector('meta[name="csrf-token"]');
        if (metaTag && metaTag.content) {
            this.csrfToken = metaTag.content;
            return this.csrfToken;
        }
        try {
            const res = await fetch('api/auth.php?action=csrf');
            const data = await res.json();
            if (data.csrf_token) {
                this.setMetaToken(data.csrf_token);
                return this.csrfToken;
            }
        } catch (e) {
            console.warn('Failed to fetch CSRF token:', e);
        }
        return '';
    },

    async getCurrentUser(force = false) {
        if (!force && this._userPromise) return this._userPromise;
        this._userPromise = (async () => {
            try {
                const res = await fetch('api/auth.php?action=me');
                const data = await res.json();
                if (data.csrf_token) {
                    this.setMetaToken(data.csrf_token);
                }
                this.currentUser = data.authenticated ? data.user : null;
                return this.currentUser;
            } catch (e) {
                console.warn('Failed to check login session:', e);
                this.currentUser = null;
                return null;
            }
        })();
        return this._userPromise;
    },

    async logout() {
        this._userPromise = null;
        try {
            await fetch('api/auth.php?action=logout', { method: 'POST' });
        } catch (e) { }
        try {
            localStorage.removeItem('glossa_latest_scan');
            localStorage.removeItem('glossa_latest_scan_image');
        } catch (e) { }
        this.currentUser = null;
        window.location.href = '/';
    },

    ensureAuthModal() {
        let modal = document.getElementById('authModal');
        if (modal) {
            this.bindAuthModalEvents(modal);
            return modal;
        }

        const div = document.createElement('div');
        div.className = 'modal-overlay';
        div.id = 'authModal';
        div.setAttribute('aria-hidden', 'true');
        div.innerHTML = `
        <div class="modal-card modal-sm">
            <button type="button" class="modal-close modal-close-corner" id="closeAuthModal" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <div class="modal-body">
                <div id="modalLoginPanel">
                    <div class="auth-header-center">
                        <div class="auth-logo"><img src="assets/images/logo.png" alt="Glossa logo"></div>
                        <h2 class="auth-title">Glossa</h2>
                        <p class="auth-subtitle">WELCOME BACK!</p>
                    </div>
                    <div class="alert alert-error" id="modalLoginAlert" style="display: none;"></div>
                    <form id="modalLoginForm" class="auth-form">
                        <div class="form-group">
                            <label for="modalLoginEmail">Email</label>
                            <input type="email" id="modalLoginEmail" name="email" required placeholder="nama@email.com">
                        </div>
                        <div class="form-group">
                            <div class="label-with-link">
                                <label for="modalLoginPassword">Password</label>
                                <a href="/forgot-password" class="forgot-link">Forgot password?</a>
                            </div>
                            <div class="password-input-wrapper">
                                <input type="password" id="modalLoginPassword" name="password" required placeholder="Enter password">
                                <button type="button" class="btn-toggle-password" aria-label="Show password" title="Show password">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                </button>
                            </div>
                        </div>
                        <div class="auth-remember">
                            <label>
                                <input type="checkbox" name="remember" id="modalRememberMe"> Remember me
                            </label>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block" id="modalLoginSubmitBtn">Sign In</button>
                    </form>
                    <div class="auth-modal-footer">
                        Never had an account? <a href="javascript:void(0)" class="auth-link" id="toRegisterLink" role="button">Register</a>
                    </div>
                </div>

                <div id="modalRegisterPanel" style="display: none;">
                    <div class="auth-header-center">
                        <div class="auth-logo"><img src="assets/images/logo.png" alt="Glossa logo"></div>
                        <h2 class="auth-title">Glossa</h2>
                        <p class="auth-subtitle">CREATE ACCOUNT</p>
                    </div>
                    <div class="alert alert-error" id="modalRegisterAlert" style="display: none;"></div>
                    <form id="modalRegisterForm" class="auth-form">
                        <div class="form-group">
                            <label for="modalRegName">Full Name</label>
                            <input type="text" id="modalRegName" name="name" required placeholder="Your full name">
                        </div>
                        <div class="form-group">
                            <label for="modalRegBirth">Date of Birth</label>
                            <input type="date" id="modalRegBirth" name="birth_date" required>
                        </div>
                        <div class="form-group">
                            <label for="modalRegEmail">Email</label>
                            <input type="email" id="modalRegEmail" name="email" required placeholder="nama@email.com">
                        </div>
                        <div class="form-group">
                            <label for="modalRegPassword">Password (min. 6 characters)</label>
                            <div class="password-input-wrapper">
                                <input type="password" id="modalRegPassword" name="password" minlength="6" required placeholder="Create password">
                                <button type="button" class="btn-toggle-password" aria-label="Show password" title="Show password">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                </button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="modalRegConfirm">Confirm Password</label>
                            <div class="password-input-wrapper">
                                <input type="password" id="modalRegConfirm" name="confirm_password" minlength="6" required placeholder="Repeat password">
                                <button type="button" class="btn-toggle-password" aria-label="Show password" title="Show password">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                                </button>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block" id="modalRegisterSubmitBtn">Create Account</button>
                    </form>
                    <div class="auth-modal-footer">
                        Already have an account? <a href="javascript:void(0)" class="auth-link" id="toLoginLink" role="button">Log in</a>
                    </div>
                </div>
            </div>
        </div>
        `;
        document.body.appendChild(div);
        this.bindAuthModalEvents(div);
        return div;
    },

    bindAuthModalEvents(modal) {
        if (!modal || modal.dataset.authBound === '1') return;
        modal.dataset.authBound = '1';

        const toRegisterLink = modal.querySelector('#toRegisterLink');
        const toLoginLink = modal.querySelector('#toLoginLink');
        const closeBtn = modal.querySelector('#closeAuthModal');
        const loginForm = modal.querySelector('#modalLoginForm');
        const registerForm = modal.querySelector('#modalRegisterForm');
        const loginAlert = modal.querySelector('#modalLoginAlert');
        const registerAlert = modal.querySelector('#modalRegisterAlert');
        const loginSubmitBtn = modal.querySelector('#modalLoginSubmitBtn');
        const registerSubmitBtn = modal.querySelector('#modalRegisterSubmitBtn');

        if (toRegisterLink) {
            toRegisterLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showModalRegister();
            });
        }
        if (toLoginLink) {
            toLoginLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showModalLogin();
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeAuthModal());
        }

        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeAuthModal();
        });

        const eyeSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
        const eyeOffSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

        modal.querySelectorAll('.btn-toggle-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const wrap = btn.closest('.password-input-wrapper');
                const input = wrap ? wrap.querySelector('input') : null;
                if (!input) return;
                if (input.type === 'password') {
                    input.type = 'text';
                    btn.innerHTML = eyeOffSvg;
                    btn.title = 'Hide password';
                    btn.setAttribute('aria-label', 'Hide password');
                } else {
                    input.type = 'password';
                    btn.innerHTML = eyeSvg;
                    btn.title = 'Show password';
                    btn.setAttribute('aria-label', 'Show password');
                }
            });
        });

        const modalRegBirth = modal.querySelector('#modalRegBirth');
        if (modalRegBirth) {
            const d = new Date();
            d.setFullYear(d.getFullYear() - 15);
            modalRegBirth.max = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (loginAlert) loginAlert.style.display = 'none';
                if (loginSubmitBtn) {
                    loginSubmitBtn.disabled = true;
                    loginSubmitBtn.textContent = 'Signing in...';
                }

                try {
                    const response = await fetch('api/auth.php?action=login', {
                        method: 'POST',
                        headers: { 'X-Requested-With': 'XMLHttpRequest' },
                        body: new FormData(loginForm)
                    });
                    const res = await response.json();
                    if (res.success) {
                        if (res.csrf_token) this.setMetaToken(res.csrf_token);
                        this._userPromise = null;
                        this.currentUser = res.user;
                        this.closeAuthModal();
                        await this.initNavbar();

                        const btnScan = document.getElementById('btnScanCamera');
                        if (btnScan) btnScan.dataset.auth = '1';

                        const cb = this.authSuccessCallback;
                        const redir = this.authRedirectTarget;
                        this.authSuccessCallback = null;
                        this.authRedirectTarget = null;

                        if (typeof cb === 'function') {
                            cb(res.user);
                        } else if (redir) {
                            window.location.href = redir;
                        }
                    } else {
                        if (loginAlert) {
                            loginAlert.textContent = res.error || 'Sign in failed.';
                            loginAlert.style.display = 'block';
                        }
                    }
                } catch (err) {
                    if (loginAlert) {
                        loginAlert.textContent = 'Failed to connect to server.';
                        loginAlert.style.display = 'block';
                    }
                } finally {
                    if (loginSubmitBtn) {
                        loginSubmitBtn.disabled = false;
                        loginSubmitBtn.textContent = 'Sign In';
                    }
                }
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (registerAlert) registerAlert.style.display = 'none';

                const p1 = modal.querySelector('#modalRegPassword')?.value || '';
                const p2 = modal.querySelector('#modalRegConfirm')?.value || '';
                if (p1 && p2 && p1 !== p2) {
                    if (registerAlert) {
                        registerAlert.textContent = 'Password confirmation does not match.';
                        registerAlert.style.display = 'block';
                    }
                    return;
                }

                const birthInput = modal.querySelector('#modalRegBirth');
                if (birthInput && birthInput.value) {
                    const bDate = new Date(birthInput.value);
                    const today = new Date();
                    let age = today.getFullYear() - bDate.getFullYear();
                    const m = today.getMonth() - bDate.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
                        age--;
                    }
                    if (bDate > today || age < 15) {
                        if (registerAlert) {
                            registerAlert.textContent = 'Pendaftaran hanya diizinkan untuk usia minimal 15 tahun.';
                            registerAlert.style.display = 'block';
                        }
                        return;
                    }
                }

                if (registerSubmitBtn) {
                    registerSubmitBtn.disabled = true;
                    registerSubmitBtn.textContent = 'Creating account...';
                }

                try {
                    const response = await fetch('api/auth.php?action=register', {
                        method: 'POST',
                        headers: { 'X-Requested-With': 'XMLHttpRequest' },
                        body: new FormData(registerForm)
                    });
                    const res = await response.json();
                    if (res.success) {
                        if (res.csrf_token) this.setMetaToken(res.csrf_token);
                        this._userPromise = null;
                        this.currentUser = res.user;
                        this.closeAuthModal();
                        await this.initNavbar();

                        const btnScan = document.getElementById('btnScanCamera');
                        if (btnScan) btnScan.dataset.auth = '1';

                        const cb = this.authSuccessCallback;
                        const redir = this.authRedirectTarget;
                        this.authSuccessCallback = null;
                        this.authRedirectTarget = null;

                        if (typeof cb === 'function') {
                            cb(res.user);
                        } else if (redir) {
                            window.location.href = redir;
                        }
                    } else {
                        if (registerAlert) {
                            registerAlert.textContent = res.error || 'Registration failed.';
                            registerAlert.style.display = 'block';
                        }
                    }
                } catch (err) {
                    if (registerAlert) {
                        registerAlert.textContent = 'Failed to connect to server.';
                        registerAlert.style.display = 'block';
                    }
                } finally {
                    if (registerSubmitBtn) {
                        registerSubmitBtn.disabled = false;
                        registerSubmitBtn.textContent = 'Create Account';
                    }
                }
            });
        }
    },

    showModalLogin(callback = null, targetRedirect = null) {
        const modal = this.ensureAuthModal();
        this.authSuccessCallback = callback;
        this.authRedirectTarget = targetRedirect;

        const loginPanel = modal.querySelector('#modalLoginPanel');
        const registerPanel = modal.querySelector('#modalRegisterPanel');
        const loginAlert = modal.querySelector('#modalLoginAlert');
        const registerAlert = modal.querySelector('#modalRegisterAlert');

        if (registerPanel) registerPanel.style.display = 'none';
        if (loginPanel) loginPanel.style.display = 'block';
        if (loginAlert) loginAlert.style.display = 'none';
        if (registerAlert) registerAlert.style.display = 'none';

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    },

    showModalRegister(callback = null, targetRedirect = null) {
        const modal = this.ensureAuthModal();
        this.authSuccessCallback = callback;
        this.authRedirectTarget = targetRedirect;

        const loginPanel = modal.querySelector('#modalLoginPanel');
        const registerPanel = modal.querySelector('#modalRegisterPanel');
        const loginAlert = modal.querySelector('#modalLoginAlert');
        const registerAlert = modal.querySelector('#modalRegisterAlert');

        if (loginPanel) loginPanel.style.display = 'none';
        if (registerPanel) registerPanel.style.display = 'block';
        if (loginAlert) loginAlert.style.display = 'none';
        if (registerAlert) registerAlert.style.display = 'none';

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    },

    closeAuthModal() {
        const modal = document.getElementById('authModal');
        if (modal) {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
        }
    },

    async initNavbar() {
        const navLinks = document.querySelector('.nav-links');
        if (!navLinks) return;

        const cleanPath = window.location.pathname.toLowerCase().replace(/^\/+|\/+$/g, '');
        const isBeautyProfile = cleanPath === 'beauty-profile' || cleanPath === 'beauty_profile' || cleanPath.startsWith('beauty-profile');
        const isProfile = cleanPath === 'profile' || cleanPath.startsWith('profile');
        const isSignIn = cleanPath === 'login' || cleanPath === 'register' || cleanPath.startsWith('forgot');
        const isDashboard = !isBeautyProfile && !isProfile && !isSignIn;

        const user = await this.getCurrentUser();

        if (user) {
            navLinks.innerHTML = `
                <a href="/" class="nav-link ${isDashboard ? 'active' : ''}">Dashboard</a>
                <a href="/beauty-profile" class="nav-link ${isBeautyProfile ? 'active' : ''}">Beauty Profile</a>
                <a href="/profile" class="icon-btn ${isProfile ? 'active' : ''}" id="navProfileIconBtn" aria-label="Profile">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
                </a>
                <a href="#" id="navLogoutBtn" class="icon-btn" aria-label="Sign Out" title="Sign Out">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                </a>
            `;

            const profileBtn = document.getElementById('navProfileIconBtn');
            if (profileBtn) {
                profileBtn.title = user.name || 'Profile';
            }

            const logoutBtn = document.getElementById('navLogoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (confirm('Are you sure you want to sign out?')) {
                        GlossaApp.logout();
                    }
                });
            }
        } else {
            navLinks.innerHTML = `
                <a href="/" class="nav-link ${isDashboard ? 'active' : ''}">Dashboard</a>
                <a href="javascript:void(0)" class="nav-link ${isBeautyProfile ? 'active' : ''}" id="navBeautyProfileBtn">Beauty Profile</a>
                <a href="javascript:void(0)" id="navLoginBtn" class="nav-link ${isSignIn ? 'active' : ''}">Sign In</a>
            `;

            const navBeautyProfileBtn = document.getElementById('navBeautyProfileBtn');
            if (navBeautyProfileBtn) {
                navBeautyProfileBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    GlossaApp.showModalLogin(null, '/beauty-profile');
                });
            }

            const navLoginBtn = document.getElementById('navLoginBtn');
            if (navLoginBtn) {
                navLoginBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    GlossaApp.showModalLogin();
                });
            }
        }

        const greetingName = document.querySelector('.greeting-name');
        const greetingSubtitle = document.querySelector('.greeting-subtitle');
        const btnScan = document.getElementById('btnScanCamera');

        if (greetingName && user) {
            greetingName.textContent = user.name;
        }
        if (greetingSubtitle && user) {
            greetingSubtitle.textContent = 'Welcome back,';
        }
        if (btnScan) {
            btnScan.dataset.auth = user ? '1' : '0';
        }

        return user;
    }
};

window.GlossaApp = GlossaApp;
window.showModalLogin = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    GlossaApp.showModalLogin();
};
window.showModalRegister = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    GlossaApp.showModalRegister();
};

document.addEventListener('click', (e) => {
    const navLogin = e.target.closest && e.target.closest('a[href*="login"], #navLoginBtn');
    if (navLogin) {
        e.preventDefault();
        GlossaApp.showModalLogin();
        return;
    }
    const navReg = e.target.closest && e.target.closest('a[href*="register"]');
    if (navReg) {
        e.preventDefault();
        GlossaApp.showModalRegister();
        return;
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('authModal');
        if (modal && modal.classList.contains('open')) {
            GlossaApp.closeAuthModal();
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const existingModal = document.getElementById('authModal');
    if (existingModal) GlossaApp.bindAuthModalEvents(existingModal);
    GlossaApp.initNavbar();
});
