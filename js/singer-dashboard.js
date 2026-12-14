
/* =========================================
   WORSHIPHUB - SINGER DASHBOARD
   Singer Overview and Upcoming Assignments
========================================= */

document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    const STORAGE_KEYS = {
        assignments: "worshiphub_assignments",
        schedules: "worshiphub_schedules",
        songs: "worshiphub_songs"
    };

    // =========================================
    // AUTHENTICATION
    // =========================================

    let identity;

    try {
        identity = await window.WorshipHubAuth.getIdentity();

        if (!identity) {
            window.location.replace("index.html");
            return;
        }

        if (identity.role !== "singer") {
            const rolePages = {
                admin: "admin-dashboard.html",
                musician: "musician-dashboard.html"
            };

            window.location.replace(
                rolePages[identity.role] || "index.html"
            );

            return;
        }

    } catch (error) {
        console.error("Singer Dashboard authentication failed:", error);
        window.location.replace("index.html");
        return;
    }

    // =========================================
    // ELEMENTS
    // =========================================

    const totalAssignmentsElement =
        document.getElementById("totalAssignments");

    const upcomingAssignmentsElement =
        document.getElementById("upcomingAssignments");

    const songCountElement =
        document.getElementById("songCount");

    const assignmentsTableBody =
        document.getElementById("assignmentsTableBody");

    const emptyAssignments =
        document.getElementById("emptyAssignments");

    const userName =
        document.getElementById("userName");

    const userEmail =
        document.getElementById("userEmail");

    const welcomeText =
        document.getElementById("welcomeText");

    // =========================================
    // USER INFORMATION
    // =========================================

    userName.textContent =
        identity.name || identity.email || "Singer";

    userEmail.textContent =
        identity.email || "Singer";

    welcomeText.textContent =
        "Welcome back to WorshipHub!";

    // =========================================
    // LOCAL STORAGE
    // =========================================

    function getStoredArray(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key) || "[]");
            return Array.isArray(data) ? data : [];

        } catch (error) {
            console.error("Unable to read LocalStorage:", key, error);
            return [];
        }
    }

    function getAssignments() {
        return getStoredArray(STORAGE_KEYS.assignments);
    }

    function getSchedules() {
        return getStoredArray(STORAGE_KEYS.schedules);
    }

    function getSongs() {
        return getStoredArray(STORAGE_KEYS.songs);
    }

    // =========================================
    // HELPERS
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

    function getMyAssignments() {
        const myEmail = String(identity.email || "").toLowerCase();
        const myMemberId = identity.memberId
            ? String(identity.memberId)
            : "";

        return getAssignments().filter(function (assignment) {

            const assignmentEmail =
                String(assignment.memberEmail || "").toLowerCase();

            const assignmentMemberId = assignment.memberId
                ? String(assignment.memberId)
                : "";

            const matchesMemberId =
                myMemberId &&
                assignmentMemberId &&
                myMemberId === assignmentMemberId;

            const matchesEmail =
                myEmail &&
                assignmentEmail &&
                myEmail === assignmentEmail;

            return matchesMemberId || matchesEmail;
        });
    }

    function getSchedule(assignment) {
        return getSchedules().find(function (schedule) {
            return String(schedule.id) === String(assignment.scheduleId);
        }) || null;
    }

    function getScheduleName(schedule) {
        if (!schedule) return "Schedule unavailable";

        return schedule.activity ||
            schedule.title ||
            schedule.event ||
            schedule.name ||
            "Worship Schedule";
    }

    function getScheduleDate(schedule) {
        if (!schedule || !schedule.date) return null;

        const date = new Date(schedule.date + "T00:00:00");

        if (Number.isNaN(date.getTime())) return null;

        return date;
    }

    function formatDate(dateValue) {
        if (!dateValue) return "—";

        const date = new Date(dateValue + "T00:00:00");

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    function getStatus(assignment) {
        return String(assignment.status || "Upcoming").toLowerCase();
    }

    function getStatusBadge(status) {
        const normalized = String(status || "upcoming").toLowerCase();

        if (normalized === "completed") {
            return '<span class="status-badge completed">Completed</span>';
        }

        if (normalized === "cancelled" || normalized === "canceled") {
            return '<span class="status-badge cancelled">Cancelled</span>';
        }

        if (normalized === "planning") {
            return '<span class="status-badge planning">Planning</span>';
        }

        return '<span class="status-badge upcoming">Upcoming</span>';
    }

    // =========================================
    // SUMMARY CARDS
    // =========================================

    function updateSummary(assignments) {

        const upcomingAssignments = assignments.filter(function (assignment) {
            const status = getStatus(assignment);

            return status === "upcoming" || status === "planning";
        });

        totalAssignmentsElement.textContent = assignments.length;

        upcomingAssignmentsElement.textContent =
            upcomingAssignments.length;

        songCountElement.textContent = getSongs().length;
    }

    // =========================================
    // RENDER UPCOMING ASSIGNMENTS
    // =========================================

    function renderUpcomingAssignments() {

        const assignments = getMyAssignments();

        updateSummary(assignments);

        const upcomingAssignments = assignments.filter(function (assignment) {
            const status = getStatus(assignment);

            return status === "upcoming" || status === "planning";
        });

        const sortedAssignments = [...upcomingAssignments].sort(
            function (a, b) {

                const scheduleA = getSchedule(a);
                const scheduleB = getSchedule(b);

                const dateA = scheduleA?.date || "";
                const dateB = scheduleB?.date || "";

                if (dateA !== dateB) {
                    return dateA.localeCompare(dateB);
                }

                return String(scheduleA?.time || "").localeCompare(
                    String(scheduleB?.time || "")
                );
            }
        );

        const displayedAssignments = sortedAssignments.slice(0, 5);

        assignmentsTableBody.innerHTML = "";

        if (displayedAssignments.length === 0) {

            emptyAssignments.classList.remove("d-none");

            assignmentsTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-muted py-3">
                        No upcoming assignments available.
                    </td>
                </tr>
            `;

            return;
        }

        emptyAssignments.classList.add("d-none");

        assignmentsTableBody.innerHTML = displayedAssignments.map(
            function (assignment) {

                const schedule = getSchedule(assignment);

                const activity = escapeHTML(getScheduleName(schedule));

                const date = schedule
                    ? formatDate(schedule.date)
                    : "—";

                const position = escapeHTML(
                    assignment.musicalPart || "Singer"
                );

                const status = getStatusBadge(assignment.status);

                return `
                    <tr>
                        <td>
                            <strong>${activity}</strong>
                        </td>

                        <td>${escapeHTML(date)}</td>

                        <td>${position}</td>

                        <td>${status}</td>
                    </tr>
                `;
            }
        ).join("");
    }

    // =========================================
    // INITIALIZE
    // =========================================

    renderUpcomingAssignments();

    console.log("WorshipHub Singer Dashboard loaded.");

});
