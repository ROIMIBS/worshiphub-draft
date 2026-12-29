/* =========================================
   WORSHIPHUB - FORGOT PASSWORD
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const forgotForm = document.getElementById("forgotForm");
    const emailInput = document.getElementById("email");
    const submitBtn = document.getElementById("submitBtn");
    const notice = document.getElementById("notice");

    function showNotice(message, type = "danger") {
        notice.className = `alert alert-${type}`;
        notice.textContent = message;
    }

    function clearNotice() {
        notice.className = "alert d-none";
        notice.textContent = "";
    }

    function setInvalid(input, isInvalid) {
        input.classList.toggle("is-invalid", isInvalid);
        input.setAttribute("aria-invalid", isInvalid ? "true" : "false");
    }

    function setLoading(isLoading) {
        submitBtn.disabled = isLoading;
        submitBtn.textContent = isLoading ? "Sending..." : "Send reset link";
    }

    emailInput.addEventListener("input", function () {
        setInvalid(emailInput, false);
    });

    forgotForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        clearNotice();

        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) {
            setInvalid(emailInput, true);
            showNotice("Please enter a valid email address.", "warning");
            emailInput.focus();
            return;
        }

        setLoading(true);

        try {
            await WorshipHubAuth.requestPasswordReset(email);

            if (window.WORSHIPHUB_CONFIG?.AUTH_MODE === "demo") {
                showNotice(
                    "Demo reset prepared. Redirecting you to choose a new password...",
                    "success"
                );

                window.setTimeout(function () {
                    window.location.href = "update-password.html";
                }, 1200);
            } else {
                showNotice(
                    "If an account exists, a password reset link will be sent to your email.",
                    "success"
                );

                setLoading(false);
            }
        } catch (error) {
            showNotice(error.message || "Unable to process your request.");
            setLoading(false);
        }
    });
});
