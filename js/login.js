
/* =========================================
   WORSHIPHUB - LOGIN PAGE
   Supports Admin, Musician, and Singer
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const togglePassword = document.getElementById("togglePassword");
    const rememberInput = document.getElementById("remember");
    const signInButton = document.getElementById("signInButton");
    const loginSpinner = document.getElementById("loginSpinner");
    const notice = document.getElementById("notice");

    // =========================================
    // SHOW MESSAGE
    // =========================================

    function showNotice(message, type = "danger") {

        notice.className = "mb-3";

        const alert = document.createElement("div");
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.setAttribute("role", "alert");

        alert.appendChild(document.createTextNode(message));

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "btn-close";
        closeButton.setAttribute("data-bs-dismiss", "alert");
        closeButton.setAttribute("aria-label", "Close");

        alert.appendChild(closeButton);

        notice.replaceChildren(alert);
    }

    // =========================================
    // LOADING STATE
    // =========================================

    function setLoading(isLoading) {

        signInButton.disabled = isLoading;

        loginSpinner.classList.toggle("d-none", !isLoading);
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

    showError("Your account does not have a valid role.");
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

    });

    // =========================================
    // LOGIN FORM
    // =========================================

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        notice.replaceChildren();
        notice.className = "mb-3";

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !password) {

            showNotice(
                "Please enter your email address and password.",
                "warning"
            );

            return;
        }

        if (!emailInput.checkValidity()) {

            showNotice(
                "Please enter a valid email address.",
                "warning"
            );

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

            const role = button.dataset.demo;

            if (role === "admin") {

                emailInput.value = "admin@worshiphub.test";
                passwordInput.value = "AdminDemo123!";

            } else if (role === "musician") {

                emailInput.value = "musician@worshiphub.test";
                passwordInput.value = "MusicDemo123!";

            } else if (role === "singer") {

                emailInput.value = "singer@worshiphub.test";
                passwordInput.value = "SingerDemo123!";

            }

        });

    });

});
