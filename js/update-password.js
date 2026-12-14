
/* =========================================
   WORSHIPHUB - UPDATE PASSWORD
   ========================================= */

document.addEventListener("DOMContentLoaded", async function () {
    const updateForm = document.getElementById("updateForm");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const notice = document.getElementById("notice");

    function showNotice(message, type = "danger") {
        notice.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.setAttribute("role", "alert");
        alert.textContent = message;

        notice.appendChild(alert);
    }

    const supabaseMode =
        window.WORSHIPHUB_CONFIG.AUTH_MODE === "supabase";

    if (supabaseMode) {
        try {
            const client = window.WorshipHubAuth;
            const identity = await client.getIdentity();

            // A password recovery session may not have a role yet.
            // Do not require a dashboard identity to show this form.
            const supabaseClient = window.worshipHubSupabase;

            if (!supabaseClient) {
                throw new Error("Authentication service is unavailable.");
            }

            const { data, error } = await supabaseClient.auth.getSession();

            if (error) throw error;

            if (!data.session) {
                showNotice(
                    "Your password reset session is missing or expired. Please request another reset link."
                );
                updateForm.querySelector("button[type='submit']").disabled = true;
            }
        } catch (error) {
            showNotice(error.message || "Unable to verify your reset session.");
            updateForm.querySelector("button[type='submit']").disabled = true;
        }
    } else if (!WorshipHubAuth.isDemoResetPending()) {
        showNotice("Please request a password reset first.");
        updateForm.querySelector("button[type='submit']").disabled = true;
    }

    updateForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        notice.innerHTML = "";

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (newPassword.length < 8) {
            showNotice("Your password must contain at least 8 characters.", "warning");
            return;
        }

        if (newPassword !== confirmPassword) {
            showNotice("Your passwords do not match.", "warning");
            return;
        }

        const submitButton = updateForm.querySelector("button[type='submit']");

        submitButton.disabled = true;
        submitButton.textContent = "Updating...";

        try {
            await WorshipHubAuth.updatePassword(newPassword);

            showNotice(
                "Your password has been updated successfully. You can now sign in.",
                "success"
            );

            updateForm.reset();

            setTimeout(function () {
                window.location.href = "index.html";
            }, 1800);
        } catch (error) {
            showNotice(error.message || "Unable to update your password.");
            submitButton.disabled = false;
            submitButton.textContent = "Update Password";
        }
    });
});
