
/* =========================================
   WORSHIPHUB - DASHBOARD
   Supports Admin, Musician, and Singer
   ========================================= */

document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    console.log("WorshipHub dashboard loaded.");

    // =========================================
    // ELEMENTS
    // =========================================

    const logoutBtn = document.getElementById("logoutBtn");

    const userEmail = document.getElementById("userEmail");
    const userName = document.getElementById("userName");
    const userRole = document.getElementById("userRole");

    const songCount = document.getElementById("songCount");

    const totalMembers = document.getElementById("totalMembers");
    const activeTeams = document.getElementById("activeTeams");
    const upcomingScheduleCount = document.getElementById("upcomingScheduleCount");

    const dashboardUpcomingSchedules = document.getElementById(
        "dashboardUpcomingSchedules"
    );

    const totalAssignments = document.getElementById("totalAssignments");
    const upcomingAssignments = document.getElementById("upcomingAssignments");

    const assignmentsTableBody = document.getElementById(
        "assignmentsTableBody"
    );

    const emptyAssignments = document.getElementById("emptyAssignments");

    const sidebarMenuLabel = document.getElementById("sidebarMenuLabel");
    const dashboardNavLink = document.getElementById("dashboardNavLink");

    const currentPage = window.location.pathname.toLowerCase();

    // =========================================
    // ROLE CONFIGURATION
    // =========================================

    const ROLE_HOME_PAGES = {
        admin: "admin-dashboard.html",
        musician: "musician-dashboard.html",
        singer: "singer-dashboard.html"
    };

    let requiredRole = null;

    if (currentPage.endsWith("admin-dashboard.html")) {

        requiredRole = "admin";

    } else if (currentPage.endsWith("musician-dashboard.html")) {

        requiredRole = "musician";

    } else if (
        currentPage.endsWith("singer-dashboard.html") ||
        currentPage.endsWith("singer-assignments.html")
    ) {

        requiredRole = "singer";

    }

    // =========================================
    // VERIFY USER SESSION
    // =========================================

    let user;

    try {

        if (!window.WorshipHubAuth) {
            throw new Error("Authentication service is not available.");
        }

        user = await WorshipHubAuth.getIdentity();

        if (!user) {
            window.location.replace("index.html");
            return;
        }

        const allowedRoles = ["admin", "musician", "singer"];

        if (!allowedRoles.includes(user.role)) {
            throw new Error("Invalid account role.");
        }

        if (requiredRole && user.role !== requiredRole) {

            window.location.replace(
                ROLE_HOME_PAGES[user.role]
            );

            return;

        }

    } catch (error) {

        console.error("Session error:", error);
        window.location.replace("index.html");
        return;

    }

    // =========================================
    // USER INFORMATION
    // =========================================

    const roleLabels = {
        admin: "Admin",
        musician: "Musician",
        singer: "Singer"
    };

    if (userEmail) {
        userEmail.textContent = user.email || "";
    }

    if (userName) {
        userName.textContent = user.name || user.email || "User";
    }

    if (userRole) {
        userRole.textContent = roleLabels[user.role];
    }

    // =========================================
    // ROLE-BASED SIDEBAR NAVIGATION
    // =========================================

    const adminLinks = document.querySelectorAll(".admin-only");
    const musicianLinks = document.querySelectorAll(".musician-only");
    const singerLinks = document.querySelectorAll(".singer-only");

    adminLinks.forEach(function (link) {
        link.classList.add("d-none");
    });

    musicianLinks.forEach(function (link) {
        link.classList.add("d-none");
    });

    singerLinks.forEach(function (link) {
        link.classList.add("d-none");
    });

    if (user.role === "admin") {

        adminLinks.forEach(function (link) {
            link.classList.remove("d-none");
        });

        if (sidebarMenuLabel) {
            sidebarMenuLabel.textContent = "ADMIN MENU";
        }

    } else if (user.role === "musician") {

        musicianLinks.forEach(function (link) {
            link.classList.remove("d-none");
        });

        if (sidebarMenuLabel) {
            sidebarMenuLabel.textContent = "MUSICIAN MENU";
        }

    } else if (user.role === "singer") {

        singerLinks.forEach(function (link) {
            link.classList.remove("d-none");
        });

        if (sidebarMenuLabel) {
            sidebarMenuLabel.textContent = "SINGER MENU";
        }

    }

    if (dashboardNavLink) {
        dashboardNavLink.href = ROLE_HOME_PAGES[user.role];
    }

    // =========================================
    // ACTIVE SIDEBAR LINK
    // =========================================

    const sidebarLinks = document.querySelectorAll(
        ".sidebar-nav .sidebar-link"
    );

    sidebarLinks.forEach(function (link) {

        link.classList.remove("active");

        const linkPage = new URL(
            link.href,
            window.location.href
        ).pathname.toLowerCase();

        const linkLabel = link.querySelector("span")
            ?.textContent.trim().toLowerCase();

        if (
            user.role === "singer" &&
            currentPage.endsWith("singer-assignments.html") &&
            linkLabel === "dashboard"
        ) {
            return;
        }

        if (linkPage === currentPage) {
            link.classList.add("active");
        }

    });

    // =========================================
    // READ LOCAL STORAGE SAFELY
    // =========================================

    function getStoredArray(key) {

        try {

            const savedData = JSON.parse(
                localStorage.getItem(key) || "[]"
            );

            return Array.isArray(savedData) ? savedData : [];

        } catch (error) {

            console.warn("Unable to read " + key, error);

            return [];

        }

    }

    // =========================================
    // ESCAPE HTML
    // =========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];

        });

    }

    // =========================================
    // TOTAL MEMBERS
    // =========================================

    if (totalMembers) {

        const members = getStoredArray("worshiphub_members");

        totalMembers.textContent = members.length;

    }

    // =========================================
    // ACTIVE TEAMS
    // =========================================

    if (activeTeams) {

        const members = getStoredArray("worshiphub_members");

        const activeTeamNames = new Set();

        members.forEach(function (member) {

            const isActive =
                String(member.status || "").toLowerCase() === "active";

            const teamName = String(member.team || "").trim();

            if (isActive && teamName) {
                activeTeamNames.add(teamName.toLowerCase());
            }

        });

        activeTeams.textContent = activeTeamNames.size;

    }

    // =========================================
    // SONG COUNT
    // =========================================

    if (songCount) {

        const songs = getStoredArray("worshiphub_songs");

        songCount.textContent = songs.length;

    }

    // =========================================
    // MUSICIAN DASHBOARD - MY ASSIGNMENTS
    // =========================================

    if (
        user.role === "musician" &&
        totalAssignments &&
        upcomingAssignments &&
        assignmentsTableBody
    ) {

        const assignments = getStoredArray("worshiphub_assignments");

        const musicianSchedules = getStoredArray("worshiphub_schedules");

        // -------------------------------------
        // MATCH CURRENT MUSICIAN ASSIGNMENTS
        // -------------------------------------

        function isMyMusicianAssignment(assignment) {

            if (!user) {
                return false;
            }

            if (user.memberId && assignment.memberId) {

                return String(assignment.memberId) ===
                    String(user.memberId);

            }

            return String(assignment.memberEmail || "").toLowerCase() ===
                String(user.email || "").toLowerCase();

        }

        // -------------------------------------
        // FIND RELATED SCHEDULE
        // -------------------------------------

        function getMusicianSchedule(scheduleId) {

            return musicianSchedules.find(function (schedule) {

                return String(schedule.id) === String(scheduleId);

            });

        }

        // -------------------------------------
        // CHECK UPCOMING DATE
        // -------------------------------------

        function isScheduleUpcoming(schedule) {

            if (!schedule || !schedule.date) {
                return true;
            }

            const parts = String(schedule.date).split("-").map(Number);

            if (
                parts.length !== 3 ||
                parts.some(Number.isNaN)
            ) {
                return true;
            }

            const scheduleDate = new Date(
                parts[0],
                parts[1] - 1,
                parts[2]
            );

            if (Number.isNaN(scheduleDate.getTime())) {
                return true;
            }

            const today = new Date();

            today.setHours(0, 0, 0, 0);
            scheduleDate.setHours(0, 0, 0, 0);

            return scheduleDate >= today;

        }

        // -------------------------------------
        // ASSIGNMENT STATUS
        // -------------------------------------

        function getMusicianAssignmentStatus(assignment, schedule) {

            if (
                String(assignment.status || "").toLowerCase() === "completed"
            ) {
                return "Completed";
            }

            if (schedule && !isScheduleUpcoming(schedule)) {
                return "Completed";
            }

            return "Upcoming";

        }

        // -------------------------------------
        // FORMAT DATE
        // -------------------------------------

        function formatMusicianDate(dateValue) {

            if (!dateValue) {
                return "Date not available";
            }

            const parts = String(dateValue).split("-").map(Number);

            if (
                parts.length !== 3 ||
                parts.some(Number.isNaN)
            ) {
                return "Date not available";
            }

            const date = new Date(
                parts[0],
                parts[1] - 1,
                parts[2]
            );

            if (Number.isNaN(date.getTime())) {
                return "Date not available";
            }

            return date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            });

        }

        // -------------------------------------
        // GET MY ASSIGNMENTS
        // -------------------------------------

        const myAssignments = assignments.filter(
            isMyMusicianAssignment
        );

        // -------------------------------------
        // GET UPCOMING ASSIGNMENTS
        // -------------------------------------

        const upcomingMyAssignments = myAssignments.filter(
            function (assignment) {

                const schedule = getMusicianSchedule(
                    assignment.scheduleId
                );

                return getMusicianAssignmentStatus(
                    assignment,
                    schedule
                ) === "Upcoming";

            }
        );

        // -------------------------------------
        // UPDATE STATISTICS
        // -------------------------------------

        totalAssignments.textContent = myAssignments.length;

        upcomingAssignments.textContent =
            upcomingMyAssignments.length;

        // -------------------------------------
        // EMPTY STATE
        // -------------------------------------

        if (upcomingMyAssignments.length === 0) {

            assignmentsTableBody.innerHTML = "";

            if (emptyAssignments) {
                emptyAssignments.classList.remove("d-none");
            }

        } else {

            if (emptyAssignments) {
                emptyAssignments.classList.add("d-none");
            }

            // ---------------------------------
            // SORT BY DATE AND TIME
            // ---------------------------------

            const sortedAssignments = [...upcomingMyAssignments].sort(
                function (a, b) {

                    const scheduleA = getMusicianSchedule(a.scheduleId);
                    const scheduleB = getMusicianSchedule(b.scheduleId);

                    const dateA = String(scheduleA?.date || "");
                    const dateB = String(scheduleB?.date || "");

                    if (dateA !== dateB) {
                        return dateA.localeCompare(dateB);
                    }

                    return String(scheduleA?.time || "").localeCompare(
                        String(scheduleB?.time || "")
                    );

                }
            );

            // Show only the first five.
            const displayedAssignments = sortedAssignments.slice(0, 5);

            // ---------------------------------
            // RENDER TABLE
            // ---------------------------------

            assignmentsTableBody.innerHTML = displayedAssignments.map(
                function (assignment) {

                    const schedule = getMusicianSchedule(
                        assignment.scheduleId
                    );

                    const activity = escapeHTML(
                        schedule?.activity || "Schedule Not Available"
                    );

                    const date = escapeHTML(
                        formatMusicianDate(schedule?.date)
                    );

                    const musicalPart = escapeHTML(
                        assignment.musicalPart || "Not specified"
                    );

                    const status = getMusicianAssignmentStatus(
                        assignment,
                        schedule
                    );

                    const statusClass =
                        status === "Completed" ? "completed" : "upcoming";

                    return `
                        <tr>

                            <td>
                                <strong>${activity}</strong>
                            </td>

                            <td>${date}</td>

                            <td>${musicalPart}</td>

                            <td>
                                <span class="status-badge ${statusClass}">
                                    ${status}
                                </span>
                            </td>

                        </tr>
                    `;

                }
            ).join("");

        }

    }

    // =========================================
    // UPCOMING SCHEDULES - ADMIN DASHBOARD
    // =========================================

    const schedules = getStoredArray("worshiphub_schedules");

    const upcomingSchedules = schedules.filter(function (schedule) {

        const status = String(schedule.status || "").toLowerCase();

        return status === "upcoming" || status === "planning";

    });

    // =========================================
    // UPCOMING SCHEDULE COUNT
    // =========================================

    if (upcomingScheduleCount) {

        upcomingScheduleCount.textContent =
            upcomingSchedules.length;

    }

    // =========================================
    // FORMAT SCHEDULE DATE
    // =========================================

    function formatScheduleDate(dateValue) {

        if (!dateValue) {
            return "—";
        }

        const parts = String(dateValue).split("-").map(Number);

        if (
            parts.length !== 3 ||
            parts.some(Number.isNaN)
        ) {
            return "—";
        }

        const date = new Date(
            parts[0],
            parts[1] - 1,
            parts[2]
        );

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

    }

    // =========================================
    // FORMAT SCHEDULE TIME
    // =========================================

    function formatScheduleTime(timeValue) {

        if (!timeValue) {
            return "—";
        }

        const parts = String(timeValue).split(":");

        if (parts.length < 2) {
            return timeValue;
        }

        let hours = Number(parts[0]);

        const minutes = parts[1];

        if (
            !Number.isInteger(hours) ||
            hours < 0 ||
            hours > 23
        ) {
            return "—";
        }

        const period = hours >= 12 ? "PM" : "AM";

        hours = hours % 12 || 12;

        return hours + ":" + minutes + " " + period;

    }

    // =========================================
    // DISPLAY UPCOMING SCHEDULES - ADMIN
    // =========================================

    function renderUpcomingSchedules() {

        if (!dashboardUpcomingSchedules) {
            return;
        }

        if (upcomingSchedules.length === 0) {

            dashboardUpcomingSchedules.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted py-4">

                        <i class="bi bi-calendar-check fs-4 d-block mb-2"></i>

                        No upcoming schedules available.

                        <div class="mt-2">
                            <a href="schedules.html" class="text-decoration-none">
                                Create or manage schedules
                            </a>
                        </div>

                    </td>
                </tr>
            `;

            return;

        }

        const sortedSchedules = [...upcomingSchedules].sort(
            function (a, b) {

                const dateA = String(a.date || "");
                const dateB = String(b.date || "");

                if (dateA !== dateB) {
                    return dateA.localeCompare(dateB);
                }

                return String(a.time || "").localeCompare(
                    String(b.time || "")
                );

            }
        );

        const displayedSchedules = sortedSchedules.slice(0, 5);

        dashboardUpcomingSchedules.innerHTML = displayedSchedules.map(
            function (schedule) {

                const activity = escapeHTML(
                    schedule.activity || "Untitled Activity"
                );

                const date = formatScheduleDate(schedule.date);

                const time = formatScheduleTime(schedule.time);

                const team = escapeHTML(schedule.team || "—");

                const location = escapeHTML(schedule.location || "");

                const status = String(
                    schedule.status || ""
                ).toLowerCase();

                const statusClass =
                    status === "planning" ? "planning" : "upcoming";

                const statusLabel =
                    status === "planning" ? "Planning" : "Upcoming";

                return `
                    <tr>

                        <td>
                            <strong>${activity}</strong>

                            ${
                                location
                                    ? `<small class="d-block text-muted">${location}</small>`
                                    : ""
                            }
                        </td>

                        <td>${date}</td>

                        <td>${time}</td>

                        <td>${team}</td>

                        <td>
                            <span class="status-badge ${statusClass}">
                                ${statusLabel}
                            </span>
                        </td>

                    </tr>
                `;

            }
        ).join("");

    }

    renderUpcomingSchedules();

    // =========================================
    // LOGOUT
    // =========================================

    if (logoutBtn) {

        const originalLogoutHTML = logoutBtn.innerHTML;

        logoutBtn.addEventListener("click", async function (event) {

            event.preventDefault();

            try {

                logoutBtn.disabled = true;

                logoutBtn.innerHTML = `
                    <span class="spinner-border spinner-border-sm me-2"></span>
                    Signing out...
                `;

                await WorshipHubAuth.signOut();

                localStorage.removeItem("worshiphub_session");
                sessionStorage.removeItem("worshiphub_session");

                window.location.replace("index.html");

            } catch (error) {

                console.error("Logout failed:", error);

                logoutBtn.disabled = false;

                logoutBtn.innerHTML = originalLogoutHTML;

                alert("Logout failed: " + error.message);

            }

        });

    }

});
