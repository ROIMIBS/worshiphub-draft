/* =========================================
   WORSHIPHUB - MOBILE SIDEBAR
   Hamburger Navigation (drawer)
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    const sidebar = document.getElementById("dashboardSidebar");
    const toggleButton = document.getElementById("mobileSidebarToggle");
    const backdrop = document.getElementById("sidebarBackdrop");

    if (!sidebar || !toggleButton || !backdrop) {
        return;
    }

    function isOpen() {
        return sidebar.classList.contains("show");
    }

    function openSidebar() {
        sidebar.classList.add("show");
        backdrop.classList.add("show");
        document.body.classList.add("sidebar-open");

        toggleButton.setAttribute("aria-expanded", "true");
        toggleButton.setAttribute("aria-label", "Close navigation menu");
        toggleButton.innerHTML = '<i class="bi bi-x-lg" aria-hidden="true"></i>';

        // Move focus into the drawer once it becomes visible.
        const firstItem = sidebar.querySelector(
            "a.sidebar-link, button.sidebar-link"
        );

        if (firstItem) {
            window.requestAnimationFrame(function () {
                firstItem.focus();
            });
        }
    }

    function closeSidebar(restoreFocus = false) {
        if (!isOpen()) {
            return;
        }

        const focusWasInside = sidebar.contains(document.activeElement);

        sidebar.classList.remove("show");
        backdrop.classList.remove("show");
        document.body.classList.remove("sidebar-open");

        toggleButton.setAttribute("aria-expanded", "false");
        toggleButton.setAttribute("aria-label", "Open navigation menu");
        toggleButton.innerHTML = '<i class="bi bi-list" aria-hidden="true"></i>';

        if (restoreFocus || focusWasInside) {
            toggleButton.focus();
        }
    }

    function toggleSidebar() {
        if (isOpen()) {
            closeSidebar(true);
        } else {
            openSidebar();
        }
    }

    // Hamburger button
    toggleButton.addEventListener("click", toggleSidebar);

    // Close when backdrop is clicked
    backdrop.addEventListener("click", function () {
        closeSidebar(true);
    });

    // Event delegation: sidebar links are rendered by shared.js
    // after this listener is attached.
    sidebar.addEventListener("click", function (event) {
        if (event.target.closest("a.sidebar-link")) {
            closeSidebar();
        }
    });

    // Close when Escape is pressed while the drawer is open
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && isOpen()) {
            closeSidebar(true);
        }
    });

    // Close automatically when switching back to desktop
    window.addEventListener("resize", function () {
        if (window.innerWidth > 767.98) {
            closeSidebar();
        }
    });

});
