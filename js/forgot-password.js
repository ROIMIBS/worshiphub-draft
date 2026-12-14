
/* =========================================
   WORSHIPHUB - FORGOT PASSWORD
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {
    const forgotForm = document.getElementById("forgotForm");
    const emailInput = document.getElementById("email");
    const submitBtn = document.getElementById("submitBtn");
    const notice = document.getElementById("notice");

    function showNotice(message, type = "danger") {
        notice.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.setAttribute("role", "alert");
        alert.textContent = message;

        notice.appendChild(alert);
    }

    forgotForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        notice.innerHTML = "";

        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) {
            showNotice("Please enter a valid email address.", "warning");
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Processing...";

        try {
            await WorshipHubAuth.requestPasswordReset(email);

            if (window.WORSHIPHUB_CONFIG.AUTH_MODE === "demo") {
                showNotice(
                    "Demo reset prepared. You can now create a new password.",
                    "success"
                );

                setTimeout(function () {
                    window.location.href = "update-password.html";
                }, 1200);
            } else {
                showNotice(
                    "If an account exists, a password reset link will be sent to your email.",
                    "success"
                );

                submitBtn.disabled = false;
                submitBtn.textContent = "Send Reset Link";
            }
        } catch (error) {
            showNotice(error.message || "Unable to process your request.");
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Reset Link";
        }
    });
});
