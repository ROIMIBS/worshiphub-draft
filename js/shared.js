/* =========================================
   WORSHIPHUB - SHARED UTILITIES
   Loaded on every page before page scripts.

   Exposes window.WorshipHub:
   - escapeHTML(value)
   - readJSON(key, fallback) / writeJSON(key, value)
   - parseLocalDate(value)
   - formatDate(value, options)
   - formatTime(value, fallback)
   - showToast(message, type)
   - getCurrentPage()
   - renderSidebar(user)
   - ROLE_HOME_PAGES / ROLE_LABELS / ROLE_MENUS
   ========================================= */

(function () {
    "use strict";

    // =========================================
    // ROLES & NAVIGATION
    // =========================================

    const ROLE_HOME_PAGES = {
        admin: "admin-dashboard.html",
        musician: "musician-dashboard.html",
        singer: "singer-dashboard.html"
    };

    const ROLE_LABELS = {
        admin: "Admin",
        musician: "Musician",
        singer: "Singer"
    };

    // Single source of truth for the sidebar menu of each role.
    const ROLE_MENUS = {
        admin: {
            label: "ADMIN MENU",
            links: [
                { page: "admin-dashboard.html", icon: "bi-grid", label: "Dashboard" },
                { page: "schedules.html", icon: "bi-calendar-event", label: "Schedules" },
                { page: "song-library.html", icon: "bi-music-note-list", label: "Song Library" },
                { page: "notifications.html", icon: "bi-megaphone", label: "Manage Notifications" },
                { page: "members-teams.html", icon: "bi-people", label: "Members & Teams" },
                { page: "setlists.html", icon: "bi-list-check", label: "Setlists" },
                { page: "manage-assignments.html", icon: "bi-person-check", label: "Assignments" }
            ]
        },

        musician: {
            label: "MUSICIAN MENU",
            links: [
                { page: "musician-dashboard.html", icon: "bi-grid", label: "Dashboard" },
                { page: "my-assignments.html", icon: "bi-person-check", label: "My Assignments" },
                { page: "song-library.html", icon: "bi-music-note-list", label: "Song Library" },
                { page: "notifications.html", icon: "bi-bell", label: "Notifications" }
            ]
        },

        singer: {
            label: "SINGER MENU",
            links: [
                { page: "singer-dashboard.html", icon: "bi-grid", label: "Dashboard" },
                { page: "singer-assignments.html", icon: "bi-person-check", label: "My Assignments" },
                { page: "song-library.html", icon: "bi-music-note-list", label: "Song Library" },
                { page: "notifications.html", icon: "bi-bell", label: "Notifications" }
            ]
        }
    };

    function getCurrentPage() {
        const segments = window.location.pathname.split("/");
        const page = segments.pop() || "index.html";
        return page.toLowerCase() || "index.html";
    }

    function renderSidebar(user) {
        const role = String(user && user.role ? user.role : "").toLowerCase();
        const menu = ROLE_MENUS[role];

        const sidebar = document.getElementById("dashboardSidebar");
        const nav =
            document.getElementById("sidebarNav") ||
            (sidebar ? sidebar.querySelector(".sidebar-nav") : null) ||
            document.querySelector(".sidebar-nav");

        if (!menu || !nav) {
            return false;
        }

        const label =
            document.getElementById("sidebarMenuLabel") ||
            (sidebar ? sidebar.querySelector(".sidebar-label") : null);

        if (label) {
            label.textContent = menu.label;
        }

        const currentPage = getCurrentPage();

        nav.innerHTML = menu.links
            .map(function (link) {
                const isActive = link.page === currentPage;

                return (
                    `<a href="${link.page}" class="sidebar-link${isActive ? " active" : ""}"` +
                    `${isActive ? ' aria-current="page"' : ""}>` +
                    `<i class="bi ${link.icon}" aria-hidden="true"></i>` +
                    `<span>${escapeHTML(link.label)}</span>` +
                    `</a>`
                );
            })
            .join("");

        return true;
    }

    // =========================================
    // HTML ESCAPING
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    // =========================================
    // SAFE LOCAL STORAGE
    // =========================================

    function readJSON(key, fallback = null) {
        try {
            const raw = localStorage.getItem(key);

            if (raw === null || raw === undefined) {
                return fallback;
            }

            const value = JSON.parse(raw);
            return value === null ? fallback : value;
        } catch (error) {
            console.error("WorshipHub storage read error:", key, error);
            return fallback;
        }
    }

    function writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("WorshipHub storage write error:", key, error);
            return false;
        }
    }

    // =========================================
    // DATE & TIME FORMATTING
    // =========================================

    // Parses "YYYY-MM-DD" as a local date (no UTC shift) and
    // full timestamps / Date values as-is. Returns null if invalid.
    function parseLocalDate(value) {
        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? null : value;
        }

        if (typeof value === "number") {
            const fromNumber = new Date(value);
            return Number.isNaN(fromNumber.getTime()) ? null : fromNumber;
        }

        const text = String(value ?? "").trim();

        if (!text) {
            return null;
        }

        const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);

        if (dateOnly) {
            const date = new Date(
                Number(dateOnly[1]),
                Number(dateOnly[2]) - 1,
                Number(dateOnly[3])
            );

            return Number.isNaN(date.getTime()) ? null : date;
        }

        const parsed = new Date(text);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    function formatDate(value, options = {}) {
        const {
            month = "short",
            day = "numeric",
            year = "numeric",
            includeTime = false,
            locale = "en-US",
            fallback = "Date unavailable"
        } = options;

        const date = parseLocalDate(value);

        if (!date) {
            return fallback;
        }

        const formatOptions = { year, month, day };

        if (includeTime) {
            formatOptions.hour = "numeric";
            formatOptions.minute = "2-digit";
        }

        return date.toLocaleString(locale, formatOptions);
    }

    function formatTime(value, fallback = "—") {
        if (!value) {
            return fallback;
        }

        const parts = String(value).split(":");

        if (parts.length < 2) {
            return value;
        }

        let hours = Number(parts[0]);
        const minutes = parts[1];

        if (!Number.isInteger(hours) || hours < 0 || hours > 23) {
            return fallback;
        }

        const period = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12;

        return hours + ":" + minutes + " " + period;
    }

    // =========================================
    // NON-BLOCKING TOAST
    // =========================================

    const TOAST_ICONS = {
        success: "bi-check-circle-fill",
        error: "bi-exclamation-triangle-fill",
        warning: "bi-exclamation-circle-fill",
        info: "bi-info-circle-fill"
    };

    function showToast(message, type = "info", timeout = 4500) {
        if (!document.body) {
            return;
        }

        let stack = document.querySelector(".wh-toast-stack");

        if (!stack) {
            stack = document.createElement("div");
            stack.className = "wh-toast-stack";
            document.body.appendChild(stack);
        }

        const toast = document.createElement("div");
        toast.className = `wh-toast wh-toast-${type}`;
        toast.setAttribute("role", type === "error" ? "alert" : "status");

        const icon = document.createElement("i");
        icon.className = `bi ${TOAST_ICONS[type] || TOAST_ICONS.info}`;
        icon.setAttribute("aria-hidden", "true");

        const text = document.createElement("span");
        text.textContent = String(message ?? "");

        toast.append(icon, text);
        stack.appendChild(toast);

        window.setTimeout(function () {
            toast.classList.add("wh-toast-hide");
            window.setTimeout(function () {
                toast.remove();

                if (stack && stack.childElementCount === 0) {
                    stack.remove();
                }
            }, 250);
        }, timeout);
    }

    // =========================================
    // PUBLIC API
    // =========================================

    window.WorshipHub = {
        ROLE_HOME_PAGES,
        ROLE_LABELS,
        ROLE_MENUS,
        getCurrentPage,
        renderSidebar,
        escapeHTML,
        readJSON,
        writeJSON,
        parseLocalDate,
        formatDate,
        formatTime,
        showToast
    };
})();
