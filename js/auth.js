
/* =========================================
   WORSHIPHUB - AUTHENTICATION SERVICE
   Demo mode now, Supabase integration later
   ========================================= */

(function () {
    "use strict";

    const DEMO_USERS = [
        {
            email: "admin@worshiphub.test",
            password: "AdminDemo123!",
            name: "WorshipHub Administrator",
            role: "admin",
            memberId: null
        },
        {
            email: "musician@worshiphub.test",
            password: "MusicDemo123!",
            name: "Demo Musician",
            role: "musician",
            memberId: "demo-musician-member"
        },
        {
            email: "singer@worshiphub.test",
            password: "SingerDemo123!",
            name: "Demo Singer",
            role: "singer",
            memberId: "demo-singer-member"
        }
    ];

    const SESSION_KEY = "worshiphub_session";
    const DEMO_USERS_KEY = "worshiphub_demo_users";
    const RESET_EMAIL_KEY = "worshiphub_reset_email";
    const RESET_PENDING_KEY = "worshiphub_reset_pending";

    const ALLOWED_ROLES = ["admin", "musician", "singer"];

    function getMode() {
        return window.WORSHIPHUB_CONFIG?.AUTH_MODE || "demo";
    }

    function getDemoUsers() {
        try {
            const saved = localStorage.getItem(DEMO_USERS_KEY);

            if (!saved) {
                saveDemoUsers(DEMO_USERS);
                return [...DEMO_USERS];
            }

            const users = JSON.parse(saved);

            // Add newly introduced demo accounts to older saved lists.
            DEMO_USERS.forEach(defaultUser => {
                const exists = users.some(
                    user =>
                        user.email.toLowerCase() ===
                        defaultUser.email.toLowerCase()
                );

                if (!exists) {
                    users.push(defaultUser);
                }
            });

            // Ensure existing demo accounts have their member IDs.
            users.forEach(user => {
                const defaultUser = DEMO_USERS.find(
                    item =>
                        item.email.toLowerCase() ===
                        user.email.toLowerCase()
                );

                if (defaultUser && !user.memberId) {
                    user.memberId = defaultUser.memberId;
                }
            });

            saveDemoUsers(users);

            return users;

        } catch (error) {
            console.error("Unable to load demo users:", error);
            return [...DEMO_USERS];
        }
    }

    function saveDemoUsers(users) {
        localStorage.setItem(
            DEMO_USERS_KEY,
            JSON.stringify(users)
        );
    }

    function getDemoSession() {
        const remembered = localStorage.getItem(SESSION_KEY);
        const temporary = sessionStorage.getItem(SESSION_KEY);
        const rawSession = remembered || temporary;

        if (!rawSession) return null;

        try {
            const session = JSON.parse(rawSession);

            if (session.expiresAt && Date.now() > session.expiresAt) {
                localStorage.removeItem(SESSION_KEY);
                sessionStorage.removeItem(SESSION_KEY);
                return null;
            }

            return session;

        } catch (error) {
            console.error("Invalid demo session:", error);

            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);

            return null;
        }
    }

    function saveDemoSession(user, remember) {
        const session = {
            email: user.email,
            name: user.name,
            role: user.role,
            memberId: user.memberId || null,
            expiresAt: remember
                ? Date.now() + (7 * 24 * 60 * 60 * 1000)
                : Date.now() + (8 * 60 * 60 * 1000)
        };

        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        const storage = remember ? localStorage : sessionStorage;

        storage.setItem(
            SESSION_KEY,
            JSON.stringify(session)
        );
    }

    function getSupabaseClient() {
        if (
            !window.WORSHIPHUB_CONFIG?.SUPABASE_URL ||
            !window.WORSHIPHUB_CONFIG?.SUPABASE_ANON_KEY
        ) {
            throw new Error("Supabase configuration is missing.");
        }

        if (!window.supabase?.createClient) {
            throw new Error("Supabase library did not load.");
        }

        if (!window.worshipHubSupabase) {
            window.worshipHubSupabase = window.supabase.createClient(
                window.WORSHIPHUB_CONFIG.SUPABASE_URL,
                window.WORSHIPHUB_CONFIG.SUPABASE_ANON_KEY,
                {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: true
                    }
                }
            );
        }

        return window.worshipHubSupabase;
    }

    async function signIn(email, password, remember = false) {
        if (getMode() === "demo") {
            const users = getDemoUsers();

            const user = users.find(
                item =>
                    item.email.toLowerCase() === email.toLowerCase() &&
                    item.password === password
            );

            if (!user) {
                throw new Error("Invalid email address or password.");
            }

            saveDemoSession(user, remember);

            return {
                user: {
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    memberId: user.memberId || null
                }
            };
        }

        const client = getSupabaseClient();

        const { data, error } = await client.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        const role = data.user?.app_metadata?.role;

        if (!ALLOWED_ROLES.includes(role)) {
            await client.auth.signOut();

            throw new Error(
                "Your account does not have an authorized WorshipHub role."
            );
        }

        return {
            user: {
                email: data.user.email,
                name:
                    data.user.user_metadata?.full_name ||
                    data.user.email,
                role,
                memberId: data.user.app_metadata?.member_id || null
            },
            session: data.session
        };
    }

    async function getIdentity() {
        if (getMode() === "demo") {
            const session = getDemoSession();

            if (!session) return null;

            return {
                email: session.email,
                name: session.name,
                role: session.role,
                memberId: session.memberId || null
            };
        }

        const client = getSupabaseClient();

        const { data, error } = await client.auth.getSession();

        if (error) throw error;

        const user = data.session?.user;

        if (!user) return null;

        const role = user.app_metadata?.role;

        if (!ALLOWED_ROLES.includes(role)) {
            return null;
        }

        return {
            email: user.email,
            name:
                user.user_metadata?.full_name ||
                user.email,
            role,
            memberId: user.app_metadata?.member_id || null
        };
    }

    async function signOut() {
        if (getMode() === "demo") {
            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);
            return;
        }

        const client = getSupabaseClient();

        const { error } = await client.auth.signOut();

        if (error) throw error;
    }

    async function requestPasswordReset(email) {
        if (getMode() === "demo") {
            const users = getDemoUsers();

            const user = users.find(
                item =>
                    item.email.toLowerCase() === email.toLowerCase()
            );

            if (!user) {
                throw new Error(
                    "No demo account was found with that email."
                );
            }

            sessionStorage.setItem(RESET_EMAIL_KEY, user.email);
            sessionStorage.setItem(RESET_PENDING_KEY, "true");

            return {
                message: "Demo password reset is ready."
            };
        }

        const client = getSupabaseClient();

        const redirectTo = new URL(
            "update-password.html",
            window.location.href
        ).toString();

        const { error } = await client.auth.resetPasswordForEmail(
            email,
            { redirectTo }
        );

        if (error) throw error;

        return {
            message:
                "If an account exists, a password reset link will be sent."
        };
    }

    async function updatePassword(newPassword) {
        if (getMode() === "demo") {
            const pending = sessionStorage.getItem(RESET_PENDING_KEY);
            const email = sessionStorage.getItem(RESET_EMAIL_KEY);

            if (pending !== "true" || !email) {
                throw new Error(
                    "Please request a password reset first."
                );
            }

            const users = getDemoUsers();

            const user = users.find(
                item =>
                    item.email.toLowerCase() === email.toLowerCase()
            );

            if (!user) {
                throw new Error("Demo account could not be found.");
            }

            user.password = newPassword;

            saveDemoUsers(users);

            sessionStorage.removeItem(RESET_PENDING_KEY);
            sessionStorage.removeItem(RESET_EMAIL_KEY);

            return true;
        }

        const client = getSupabaseClient();

        const { data, error } = await client.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;

        return data;
    }

    async function updateProfile(newName) {
        const name = newName.trim();

        if (!name) {
            throw new Error("Full name is required.");
        }

        if (getMode() === "demo") {
            const session = getDemoSession();

            if (!session) {
                throw new Error("Please log in again.");
            }

            const users = getDemoUsers();

            const user = users.find(
                item =>
                    item.email.toLowerCase() ===
                    session.email.toLowerCase()
            );

            if (!user) {
                throw new Error("Account could not be found.");
            }

            user.name = name;

            saveDemoUsers(users);

            const updatedSession = {
                ...session,
                name
            };

            const storage = localStorage.getItem(SESSION_KEY)
                ? localStorage
                : sessionStorage;

            storage.setItem(
                SESSION_KEY,
                JSON.stringify(updatedSession)
            );

            return true;
        }

        const client = getSupabaseClient();

        const { error } = await client.auth.updateUser({
            data: {
                full_name: name
            }
        });

        if (error) throw error;

        return true;
    }

    async function changePassword(currentPassword, newPassword) {
        if (getMode() === "demo") {
            const session = getDemoSession();

            if (!session) {
                throw new Error("Please log in again.");
            }

            const users = getDemoUsers();

            const user = users.find(
                item =>
                    item.email.toLowerCase() ===
                    session.email.toLowerCase()
            );

            if (!user || user.password !== currentPassword) {
                throw new Error(
                    "Your current password is incorrect."
                );
            }

            user.password = newPassword;

            saveDemoUsers(users);

            return true;
        }

        const client = getSupabaseClient();

        const identity = await getIdentity();

        if (!identity) {
            throw new Error("Please log in again.");
        }

        const { error: loginError } =
            await client.auth.signInWithPassword({
                email: identity.email,
                password: currentPassword
            });

        if (loginError) {
            throw new Error(
                "Your current password is incorrect."
            );
        }

        const { error } = await client.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;

        return true;
    }

    function isDemoResetPending() {
        return (
            getMode() === "demo" &&
            sessionStorage.getItem(RESET_PENDING_KEY) === "true"
        );
    }

    window.WorshipHubAuth = {
        getClient: getSupabaseClient,
        signIn,
        getIdentity,
        signOut,
        requestPasswordReset,
        updatePassword,
        updateProfile,
        changePassword,
        isDemoResetPending
    };

})();
