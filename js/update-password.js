/* =========================================
   WORSHIPHUB - UPDATE PASSWORD
   ========================================= */

document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    const updateForm = document.getElementById("updateForm");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const submitButton = updateForm.querySelector("button[type='submit']");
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

    function clearInvalidState() {
        setInvalid(newPasswordInput, false);
        setInvalid(confirmPasswordInput, false);
    }

    function setLoading(isLoading) {
        submitButton.disabled = isLoading;
        submitButton.textContent = isLoading ? "Updating..." : "Update password";
    }

    [newPasswordInput, confirmPasswordInput].forEach(function (input) {
        input.addEventListener("input", function () {
            setInvalid(input, false);
        });
    });

    const supabaseMode =
        window.WORSHIPHUB_CONFIG?.AUTH_MODE === "supabase";

    if (supabaseMode) {
        try {
            // A password recovery session may not have a role yet.
            // Do not require a dashboard identity to show this form.
            const supabaseClient =
                typeof WorshipHubAuth.getClient === "function"
                    ? WorshipHubAuth.getClient()
                    : null;

            if (!supabaseClient) {
                throw new Error("Authentication service is unavailable.");
            }

            const { data, error } =
                await supabaseClient.auth.getSession();

            if (error) throw error;

            if (!data.session) {
                showNotice(
                    "Your password reset session is missing or expired. Please request another reset link."
                );
                submitButton.disabled = true;
            }
        } catch (error) {
            showNotice(
                error.message || "Unable to verify your reset session."
            );
            submitButton.disabled = true;
        }
    } else if (!WorshipHubAuth.isDemoResetPending()) {
        showNotice("Please request a password reset first.");
        submitButton.disabled = true;
    }

    updateForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        clearNotice();
        clearInvalidState();

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (newPassword.length < 8) {
            setInvalid(newPasswordInput, true);
            showNotice(
                "Your password must contain at least 8 characters.",
                "warning"
            );
            newPasswordInput.focus();
            return;
        }

        if (newPassword !== confirmPassword) {
            setInvalid(confirmPasswordInput, true);
            showNotice("Your passwords do not match.", "warning");
            confirmPasswordInput.focus();
            return;
        }

        setLoading(true);

        try {
            await WorshipHubAuth.updatePassword(newPassword);

            showNotice(
                "Your password has been updated successfully. Redirecting to sign in...",
                "success"
            );

            updateForm.reset();

            window.setTimeout(function () {
                window.location.href = "index.html";
            }, 1800);
        } catch (error) {
            showNotice(error.message || "Unable to update your password.");
            setLoading(false);
        }
    });
});
