/* =========================================
   WORSHIPHUB - MOBILE SIDEBAR
   Hamburger Navigation
   ========================================= */

document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    const sidebar = document.getElementById("dashboardSidebar");
    const toggleButton = document.getElementById("mobileSidebarToggle");
    const backdrop = document.getElementById("sidebarBackdrop");

    if (!sidebar || !toggleButton || !backdrop) {
        return;
    }

    function openSidebar() {
        sidebar.classList.add("show");
        backdrop.classList.add("show");
        document.body.classList.add("sidebar-open");

        toggleButton.setAttribute("aria-expanded", "true");
        toggleButton.setAttribute("aria-label", "Close navigation menu");
        toggleButton.innerHTML = '<i class="bi bi-x-lg"></i>';
    }

    function closeSidebar() {
        sidebar.classList.remove("show");
        backdrop.classList.remove("show");
        document.body.classList.remove("sidebar-open");

        toggleButton.setAttribute("aria-expanded", "false");
        toggleButton.setAttribute("aria-label", "Open navigation menu");
        toggleButton.innerHTML = '<i class="bi bi-list"></i>';
    }

    function toggleSidebar() {
        if (sidebar.classList.contains("show")) {
            closeSidebar();
        } else {
            openSidebar();
        }
    }

    // Hamburger button
    toggleButton.addEventListener("click", toggleSidebar);

    // Close when backdrop is clicked
    backdrop.addEventListener("click", closeSidebar);

    // Close when a navigation link is selected
    sidebar.querySelectorAll("a.sidebar-link").forEach(function (link) {
        link.addEventListener("click", closeSidebar);
    });

    // Close when Escape is pressed
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    // Close automatically when switching back to desktop
    window.addEventListener("resize", function () {
        if (window.innerWidth > 767.98) {
            closeSidebar();
        }
    });

});