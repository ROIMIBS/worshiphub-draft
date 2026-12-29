
/* =========================================
   WORSHIPHUB - MY PROFILE
   ========================================= */

document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    const profileForm = document.getElementById("profileForm");
    const passwordForm = document.getElementById("passwordForm");
    const alertBox = document.getElementById("profileAlert");

    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profileRole = document.getElementById("profileRole");

    const displayName = document.getElementById("displayName");
    const displayEmail = document.getElementById("displayEmail");
    const displayRole = document.getElementById("displayRole");
    const profileInitial = document.getElementById("profileInitial");

    const saveProfileBtn = document.getElementById("saveProfileBtn");
    const changePasswordBtn = document.getElementById("changePasswordBtn");

    let currentUser = null;

    function showAlert(message, type = "success") {
        alertBox.textContent = message;
        alertBox.className = `alert alert-${type}`;
    }

    function hideAlert() {
        alertBox.textContent = "";
        alertBox.className = "alert d-none";
    }

    const ROLE_LABELS = window.WorshipHub.ROLE_LABELS;

    function updateProfileDisplay(user) {
        displayName.textContent = user.name || "WorshipHub User";
        displayEmail.textContent = user.email || "";
        displayRole.textContent = ROLE_LABELS[user.role] || user.role || "Member";

        profileInitial.textContent = (user.name || "W")
            .trim()
            .charAt(0)
            .toUpperCase();

        profileName.value = user.name || "";
        profileEmail.value = user.email || "";
        profileRole.value = user.role || "";
    }

    // Load logged-in user
    try {
        currentUser = await WorshipHubAuth.getIdentity();

        if (!currentUser) {
            window.location.href = "index.html";
            return;
        }

        updateProfileDisplay(currentUser);

    } catch (error) {
        console.error("Profile loading error:", error);
        showAlert("Unable to load your profile. Please try again.", "danger");
        return;
    }

    // Save personal information
    profileForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        hideAlert();

        const newName = profileName.value.trim();

        if (!newName) {
            showAlert("Please enter your full name.", "warning");
            return;
        }

        saveProfileBtn.disabled = true;
        saveProfileBtn.textContent = "Saving...";

        try {
            await WorshipHubAuth.updateProfile(newName);

            currentUser.name = newName;
            updateProfileDisplay(currentUser);

            showAlert("Your profile has been updated successfully.");

        } catch (error) {
            console.error("Profile update error:", error);
            showAlert(error.message || "Unable to update your profile.", "danger");

        } finally {
            saveProfileBtn.disabled = false;
            saveProfileBtn.innerHTML =
                '<i class="bi bi-check-circle me-1"></i> Save Changes';
        }
    });

    // Change password
    passwordForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        hideAlert();

        const currentPassword =
            document.getElementById("currentPassword").value;

        const newPassword =
            document.getElementById("newPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (newPassword.length < 8) {
            showAlert("Your new password must have at least 8 characters.", "warning");
            return;
        }

        if (newPassword !== confirmPassword) {
            showAlert("Your new passwords do not match.", "warning");
            return;
        }

        if (currentPassword === newPassword) {
            showAlert("Your new password must be different from your current password.", "warning");
            return;
        }

        changePasswordBtn.disabled = true;
        changePasswordBtn.textContent = "Updating...";

        try {
            await WorshipHubAuth.changePassword(
                currentPassword,
                newPassword
            );

            passwordForm.reset();

            showAlert("Your password has been changed successfully.");

        } catch (error) {
            console.error("Password update error:", error);
            showAlert(error.message || "Unable to change your password.", "danger");

        } finally {
            changePasswordBtn.disabled = false;
            changePasswordBtn.innerHTML =
                '<i class="bi bi-key me-1"></i> Update Password';
        }
    });

});
