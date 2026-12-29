/* =========================================
   WORSHIPHUB - LOGIN PAGE
   Supports Admin, Musician, and Singer
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const togglePassword = document.getElementById("togglePassword");
    const rememberInput = document.getElementById("remember");
    const signInButton = document.getElementById("signInButton");
    const signInLabel = signInButton.querySelector(".button-label");
    const loginSpinner = document.getElementById("loginSpinner");
    const notice = document.getElementById("notice");

    const DEMO_ACCOUNTS = {
        admin: { email: "admin@worshiphub.test", password: "AdminDemo123!" },
        musician: { email: "musician@worshiphub.test", password: "MusicDemo123!" },
        singer: { email: "singer@worshiphub.test", password: "SingerDemo123!" }
    };

    // =========================================
    // SHOW / CLEAR MESSAGE
    // =========================================

    function showNotice(message, type = "danger") {
        notice.className = "mb-3";
        notice.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.setAttribute("role", "alert");

        const text = document.createElement("span");
        text.textContent = message;
        alert.appendChild(text);

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "btn-close";
        closeButton.setAttribute("data-bs-dismiss", "alert");
        closeButton.setAttribute("aria-label", "Close");

        alert.appendChild(closeButton);
        notice.appendChild(alert);
    }

    function clearNotice() {
        notice.replaceChildren();
        notice.className = "alert d-none";
    }

    // =========================================
    // FIELD VALIDATION
    // =========================================

    function setInvalid(input, isInvalid) {
        input.classList.toggle("is-invalid", isInvalid);
        input.setAttribute("aria-invalid", isInvalid ? "true" : "false");
    }

    function clearInvalidState() {
        setInvalid(emailInput, false);
        setInvalid(passwordInput, false);
    }

    [emailInput, passwordInput].forEach(function (input) {
        input.addEventListener("input", function () {
            setInvalid(input, false);
        });
    });

    // =========================================
    // LOADING STATE
    // =========================================

    function setLoading(isLoading) {
        signInButton.disabled = isLoading;
        emailInput.disabled = isLoading;
        passwordInput.disabled = isLoading;
        rememberInput.disabled = isLoading;
        loginSpinner.classList.toggle("d-none", !isLoading);
        signInLabel.textContent = isLoading ? "Signing in..." : "Sign in";
    }

    // =========================================
    // REDIRECT BY ROLE
    // =========================================

    function redirectByRole(role) {
        const destinations = {
            admin: "admin-dashboard.html",
            musician: "musician-dashboard.html",
            singer: "singer-dashboard.html"
        };

        if (destinations[role]) {
            window.location.href = destinations[role];
            return;
        }

        showNotice("Your account does not have a valid role.", "danger");
    }

    // =========================================
    // PASSWORD VISIBILITY
    // =========================================

    togglePassword.addEventListener("click", function () {
        const isPassword = passwordInput.type === "password";

        passwordInput.type = isPassword ? "text" : "password";

        togglePassword.innerHTML = isPassword
            ? '<i class="bi bi-eye-slash"></i>'
            : '<i class="bi bi-eye"></i>';

        togglePassword.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );

        passwordInput.focus();
    });

    // =========================================
    // LOGIN FORM
    // =========================================

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        clearNotice();
        clearInvalidState();

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !emailInput.checkValidity()) {
            setInvalid(emailInput, true);
            showNotice("Please enter a valid email address.", "warning");
            emailInput.focus();
            return;
        }

        if (!password) {
            setInvalid(passwordInput, true);
            showNotice("Please enter your password.", "warning");
            passwordInput.focus();
            return;
        }

        setLoading(true);

        try {
            if (!window.WorshipHubAuth) {
                throw new Error(
                    "Authentication service failed to load. Check auth.js."
                );
            }

            const result = await WorshipHubAuth.signIn(
                email,
                password,
                rememberInput.checked
            );

            if (!result || !result.user) {
                throw new Error("Unable to retrieve your account information.");
            }

            redirectByRole(result.user.role);

        } catch (error) {
            console.error("WorshipHub login error:", error);

            setInvalid(passwordInput, true);
            showNotice(
                error.message || "Unable to sign in. Please try again."
            );

        } finally {
            setLoading(false);
        }
    });

    // =========================================
    // DEMO ACCOUNT BUTTONS
    // =========================================

    document.querySelectorAll("[data-demo]").forEach(function (button) {
        button.addEventListener("click", function () {
            const account = DEMO_ACCOUNTS[button.dataset.demo];

            if (!account) {
                return;
            }

            clearInvalidState();
            clearNotice();

            emailInput.value = account.email;
            passwordInput.value = account.password;

            signInButton.focus();
        });
    });
});
