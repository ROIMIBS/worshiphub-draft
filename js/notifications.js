
/* =========================================
   WORSHIPHUB - NOTIFICATIONS
   Admin, Musician & Singer
   Demo Mode - LocalStorage
   Member ID-Based Notifications
   ========================================= */

(function () {
    "use strict";

    // =========================================
    // STORAGE KEYS
    // =========================================

    const ASSIGNMENTS_KEY = "worshiphub_assignments";
    const NOTIFICATIONS_KEY = "worshiphub_notifications";
    const TRACKED_KEY = "worshiphub_tracked_assignments";
    const MEMBERS_KEY = "worshiphub_members";

    let currentUser = null;
    let notifications = [];
    let members = [];

    const notificationsContainer =
        document.getElementById("notificationsContainer");

    const searchInput =
        document.getElementById("notificationSearch");

    const filterSelect =
        document.getElementById("notificationFilter");

    const markAllReadBtn =
        document.getElementById("markAllReadBtn");

    const announcementForm =
        document.getElementById("announcementForm");

    const announcementSection =
        document.getElementById("adminAnnouncementSection");

    const announcementRecipient =
        document.getElementById("announcementRecipient");

    const individualRecipientGroup =
        document.getElementById("individualRecipientGroup");

    const individualRecipient =
        document.getElementById("individualRecipient");

    // =========================================
    // STORAGE HELPERS
    // =========================================

    function getStorage(key, fallback) {
        try {
            const data = JSON.parse(localStorage.getItem(key));

            return data === null ? fallback : data;

        } catch (error) {
            console.error("Storage error:", key, error);
            return fallback;
        }
    }

    function saveStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;

        } catch (error) {
            console.error("Unable to save:", key, error);

            alert(
                "Unable to save data. Please check your browser storage."
            );

            return false;
        }
    }

    function getAllNotifications() {
        const data = getStorage(NOTIFICATIONS_KEY, []);

        return Array.isArray(data) ? data : [];
    }

    function saveAllNotifications(data) {
        return saveStorage(NOTIFICATIONS_KEY, data);
    }

    function getMembers() {
        const data = getStorage(MEMBERS_KEY, []);

        return Array.isArray(data) ? data : [];
    }

    function getAssignments() {
        const data = getStorage(ASSIGNMENTS_KEY, []);

        return Array.isArray(data) ? data : [];
    }

    function getSchedules() {
        const data = getStorage("worshiphub_schedules", []);

        return Array.isArray(data) ? data : [];
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function normalizeEmail(email) {
        return String(email || "").trim().toLowerCase();
    }

    function createId() {
        return (
            "notification-" +
            Date.now() +
            "-" +
            Math.random().toString(36).slice(2, 9)
        );
    }

    // =========================================
    // CURRENT USER HELPERS
    // =========================================

    function getCurrentMemberId() {
        return currentUser && currentUser.memberId
            ? String(currentUser.memberId)
            : "";
    }

    function getCurrentEmail() {
        return normalizeEmail(currentUser?.email);
    }

    function getCurrentTrackingKey() {
        const identity = getCurrentMemberId() ||
            getCurrentEmail() ||
            currentUser?.role ||
            "unknown-user";

        return TRACKED_KEY + ":" + identity;
    }

    // =========================================
    // MEMBER MATCHING
    // =========================================

    function isCurrentUserMember(member) {
        if (!member || !currentUser) return false;

        const currentMemberId = getCurrentMemberId();
        const memberId = member.id
            ? String(member.id)
            : "";

        if (currentMemberId && memberId) {
            return currentMemberId === memberId;
        }

        const memberEmail = normalizeEmail(member.email);
        const currentEmail = getCurrentEmail();

        return Boolean(
            currentEmail &&
            memberEmail &&
            currentEmail === memberEmail
        );
    }

    function isCurrentUserAssignment(assignment) {
        if (!assignment || !currentUser) return false;

        const currentMemberId = getCurrentMemberId();
        const assignmentMemberId = assignment.memberId
            ? String(assignment.memberId)
            : "";

        if (currentMemberId && assignmentMemberId) {
            return currentMemberId === assignmentMemberId;
        }

        const assignmentEmail = normalizeEmail(
            assignment.memberEmail
        );

        const currentEmail = getCurrentEmail();

        return Boolean(
            currentEmail &&
            assignmentEmail &&
            currentEmail === assignmentEmail
        );
    }

    // =========================================
    // SIDEBAR NAVIGATION
    // =========================================

    function configureSidebar() {
        const sidebarNav = document.getElementById("sidebarNav");
        const sidebarMenuLabel =
            document.getElementById("sidebarMenuLabel");

        if (!sidebarNav || !sidebarMenuLabel) return;

        const menus = {
            admin: {
                label: "ADMIN MENU",
                links: [
                    ["admin-dashboard.html", "bi-grid", "Dashboard"],
                    ["schedules.html", "bi-calendar-event", "Schedules"],
                    ["song-library.html", "bi-music-note-list", "Song Library"],
                    ["notifications.html", "bi-bell", "Notifications"],
                    ["members-teams.html", "bi-people", "Members & Teams"],
                    ["setlists.html", "bi-list-check", "Setlists"],
                    ["manage-assignments.html", "bi-person-check", "Assignments"]
                ]
            },

            musician: {
                label: "MUSICIAN MENU",
                links: [
                    ["musician-dashboard.html", "bi-grid", "Dashboard"],
                    ["my-assignments.html", "bi-person-check", "My Assignments"],
                    ["song-library.html", "bi-music-note-list", "Song Library"],
                    ["notifications.html", "bi-bell", "Notifications"]
                ]
            },

            singer: {
                label: "SINGER MENU",
                links: [
                    ["singer-dashboard.html", "bi-grid", "Dashboard"],
                    ["singer-assignments.html", "bi-person-check", "My Assignments"],
                    ["song-library.html", "bi-music-note-list", "Song Library"],
                    ["notifications.html", "bi-bell", "Notifications"]
                ]
            }
        };

        const menu = menus[currentUser.role];

        if (!menu) return;

        sidebarMenuLabel.textContent = menu.label;

        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        sidebarNav.innerHTML = menu.links.map(link => {
            const href = link[0];
            const icon = link[1];
            const label = link[2];

            const isActive =
                href.toLowerCase() === currentPage;

            return `
                <a
                    href="${href}"
                    class="sidebar-link ${isActive ? "active" : ""}">

                    <i class="bi ${icon}"></i>
                    <span>${label}</span>

                </a>
            `;
        }).join("");
    }

    // =========================================
    // USER INTERFACE
    // =========================================

    function configureUserInterface() {
        const isAdmin = currentUser.role === "admin";
        const isSinger = currentUser.role === "singer";

        const userName = document.getElementById("userName");
        const userEmail = document.getElementById("userEmail");

        const workspaceLabel =
            document.getElementById("workspaceLabel");

        const pageDescription =
            document.getElementById("pageDescription");

        if (userName) {
            userName.textContent =
                currentUser.name || "WorshipHub User";
        }

        if (userEmail) {
            userEmail.textContent = currentUser.email || "";
        }

        if (workspaceLabel) {
            workspaceLabel.textContent = isAdmin
                ? "Admin Workspace"
                : isSinger
                    ? "Singer Workspace"
                    : "Musician Workspace";
        }

        if (pageDescription) {
            pageDescription.textContent = isAdmin
                ? "Manage announcements and review notifications."
                : "Stay updated with your worship assignments and activities.";
        }

        if (announcementSection) {
            announcementSection.hidden = !isAdmin;
        }

        configureSidebar();
    }

    // =========================================
    // RECIPIENT SELECTION
    // =========================================

    function populateIndividualRecipients() {
        members = getMembers();

        if (!individualRecipient) return;

        const activeMembers = members.filter(member =>
            member &&
            member.status === "Active" &&
            member.id
        );

        individualRecipient.innerHTML =
            '<option value="">Select a member</option>';

        activeMembers.forEach(member => {
            const option = document.createElement("option");

            option.value = String(member.id);

            option.textContent =
                `${member.name || "Unnamed Member"} (${member.team || "No Team"})`;

            individualRecipient.appendChild(option);
        });
    }

    function updateRecipientSelection() {
        if (!announcementRecipient || !individualRecipientGroup) {
            return;
        }

        const isIndividual =
            announcementRecipient.value === "individual";

        individualRecipientGroup.hidden = !isIndividual;

        if (individualRecipient) {
            individualRecipient.required = isIndividual;
        }
    }

    // =========================================
    // ADMIN ANNOUNCEMENTS
    // =========================================

    function sendAnnouncement(event) {
        event.preventDefault();

        if (!currentUser || currentUser.role !== "admin") {
            alert("Only administrators can send announcements.");
            return;
        }

        const title = document.getElementById("announcementTitle")
            .value.trim();

        const message = document.getElementById("announcementMessage")
            .value.trim();

        const recipientType = announcementRecipient.value;

        if (!title || !message) {
            alert("Please complete the announcement title and message.");
            return;
        }

        members = getMembers();

        let recipients = members.filter(member =>
            member &&
            member.status === "Active" &&
            member.id
        );

        if (
            recipientType === "Musician" ||
            recipientType === "Singer"
        ) {
            recipients = recipients.filter(member =>
                String(member.team || "").toLowerCase() ===
                recipientType.toLowerCase()
            );
        }

        if (recipientType === "individual") {
            const selectedMemberId =
                String(individualRecipient.value || "");

            if (!selectedMemberId) {
                alert("Please select a member.");
                return;
            }

            recipients = recipients.filter(member =>
                String(member.id) === selectedMemberId
            );
        }

        if (recipients.length === 0) {
            alert("No active recipients were found.");
            return;
        }

        const allNotifications = getAllNotifications();
        const createdAt = new Date().toISOString();

        const newNotifications = recipients.map(member => ({
            id: createId(),

            recipientMemberId: String(member.id),
            recipientEmail: normalizeEmail(member.email),

            type: "announcement",
            title: title,
            message: message,

            sender: currentUser.email || "Administrator",

            read: false,
            createdAt: createdAt
        }));

        const saved = saveAllNotifications([
            ...allNotifications,
            ...newNotifications
        ]);

        if (!saved) return;

        announcementForm.reset();
        updateRecipientSelection();

        alert(
            "Announcement saved successfully for " +
            recipients.length +
            (recipients.length === 1 ? " member." : " members.") +
            "\n\nMembers need a linked account to view their notifications."
        );

        loadNotifications();
        renderNotifications();
    }

    // =========================================
    // SCHEDULE HELPERS
    // =========================================

    function getSchedule(scheduleId) {
        return getSchedules().find(schedule =>
            schedule &&
            String(schedule.id) === String(scheduleId)
        );
    }

    function formatDate(dateString) {
        if (!dateString || typeof dateString !== "string") {
            return "Date not available";
        }

        const parts = dateString.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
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
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    // =========================================
    // ASSIGNMENT SIGNATURE
    // =========================================

    function getAssignmentSignature(assignment) {
        return JSON.stringify({
            memberId: assignment.memberId || "",
            scheduleId: assignment.scheduleId || "",
            musicalPart: assignment.musicalPart || "",
            songIds: Array.isArray(assignment.songIds)
                ? [...assignment.songIds].map(String).sort()
                : [],
            status: assignment.status || "",
            notes: assignment.notes || ""
        });
    }

    // =========================================
    // ASSIGNMENT NOTIFICATIONS
    // =========================================

    function generateAssignmentNotifications() {
        if (!["musician", "singer"].includes(currentUser.role)) {
            return;
        }

        const assignments = getAssignments();

        let trackedAssignments = getStorage(
            getCurrentTrackingKey(),
            {}
        );

        if (
            !trackedAssignments ||
            typeof trackedAssignments !== "object" ||
            Array.isArray(trackedAssignments)
        ) {
            trackedAssignments = {};
        }

        const currentMemberId = getCurrentMemberId();
        const currentEmail = getCurrentEmail();

        const allNotifications = getAllNotifications();

        let changed = false;

        assignments.forEach(assignment => {
            if (!isCurrentUserAssignment(assignment)) {
                return;
            }

            const assignmentId = String(assignment.id || "");

            if (!assignmentId) return;

            const signature =
                getAssignmentSignature(assignment);

            const previousSignature =
                trackedAssignments[assignmentId];

            const schedule =
                getSchedule(assignment.scheduleId);

            const activity =
                schedule?.activity || "a worship activity";

            const scheduleDate = schedule
                ? formatDate(schedule.date)
                : "Date not available";

            if (!previousSignature) {
                allNotifications.push({
                    id: createId(),

                    recipientMemberId: currentMemberId,
                    recipientEmail: currentEmail,

                    assignmentId: assignmentId,

                    type: "new",
                    title: "New Assignment Received",

                    message:
                        "You have been assigned to " +
                        activity +
                        " on " +
                        scheduleDate +
                        ". Your assigned part is " +
                        (assignment.musicalPart || "Not specified") +
                        ".",

                    read: false,
                    createdAt: new Date().toISOString()
                });

                changed = true;

            } else if (previousSignature !== signature) {
                allNotifications.push({
                    id: createId(),

                    recipientMemberId: currentMemberId,
                    recipientEmail: currentEmail,

                    assignmentId: assignmentId,

                    type: "updated",
                    title: "Assignment Updated",

                    message:
                        "Your assignment for " +
                        activity +
                        " has been updated. Please review your assigned songs and part.",

                    read: false,
                    createdAt: new Date().toISOString()
                });

                changed = true;
            }

            trackedAssignments[assignmentId] = signature;
        });

        saveStorage(
            getCurrentTrackingKey(),
            trackedAssignments
        );

        if (changed) {
            saveAllNotifications(allNotifications);
        }
    }

    // =========================================
    // NOTIFICATION RECIPIENT MATCHING
    // =========================================

    function isNotificationForCurrentUser(notification) {
        if (!notification || !currentUser) return false;

        const currentMemberId = getCurrentMemberId();

        const recipientMemberId =
            notification.recipientMemberId
                ? String(notification.recipientMemberId)
                : "";

        if (recipientMemberId) {
            return Boolean(
                currentMemberId &&
                currentMemberId === recipientMemberId
            );
        }

        const recipientEmail = normalizeEmail(
            notification.recipientEmail
        );

        const currentEmail = getCurrentEmail();

        return Boolean(
            recipientEmail &&
            currentEmail &&
            recipientEmail === currentEmail
        );
    }

    // =========================================
    // LOAD USER NOTIFICATIONS
    // =========================================

    function loadNotifications() {
        const allNotifications = getAllNotifications();

        notifications = allNotifications.filter(
            isNotificationForCurrentUser
        );

        notifications.sort((a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        );
    }

    // =========================================
    // UPDATE NOTIFICATION STORAGE
    // =========================================

    function updateNotificationStorage() {
        const allNotifications = getAllNotifications();

        const updatedNotifications = allNotifications.map(notification => {
            if (!notification) return notification;

            const updated = notifications.find(item =>
                String(item.id) === String(notification.id)
            );

            return updated &&
                isNotificationForCurrentUser(notification)
                ? updated
                : notification;
        });

        saveAllNotifications(updatedNotifications);
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics() {
        const total =
            document.getElementById("totalNotifications");

        const unread =
            document.getElementById("unreadNotifications");

        /*
         * ADMIN:
         * Count all notifications across WorshipHub.
         *
         * MUSICIAN / SINGER:
         * Count only their own notifications.
         */

        const statisticsNotifications =
            currentUser && currentUser.role === "admin"
                ? getAllNotifications()
                : notifications;

        const totalCount = statisticsNotifications.length;

        const unreadCount = statisticsNotifications.filter(
            notification => notification.read !== true
        ).length;

        if (total) {
            total.textContent = totalCount;
        }

        if (unread) {
            unread.textContent = unreadCount;
        }
    }

    // =========================================
    // TIME FORMAT
    // =========================================

    function formatNotificationTime(dateString) {
        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    // =========================================
    // RENDER NOTIFICATIONS
    // =========================================

    function renderNotifications() {
        updateStatistics();

        const searchTerm =
            searchInput.value.trim().toLowerCase();

        const selectedFilter =
            filterSelect.value;

        const filteredNotifications = notifications.filter(notification => {
            const searchableText = [
                notification.title || "",
                notification.message || ""
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(searchTerm);

            const matchesFilter =
                selectedFilter === "all" ||
                (
                    selectedFilter === "unread" &&
                    !notification.read
                ) ||
                (
                    selectedFilter === "read" &&
                    notification.read
                );

            return matchesSearch && matchesFilter;
        });

        const notificationCount =
            document.getElementById("notificationCount");

        if (notificationCount) {
            notificationCount.textContent =
                filteredNotifications.length +
                (
                    filteredNotifications.length === 1
                        ? " notification"
                        : " notifications"
                );
        }

        if (filteredNotifications.length === 0) {
            notificationsContainer.innerHTML = `
                <div class="card border-0 shadow-sm">
                    <div class="card-body text-center py-5">

                        <i class="bi bi-bell-slash fs-1 text-muted"></i>

                        <h5 class="fw-bold mt-3">
                            No Notifications Found
                        </h5>

                        <p class="text-muted mb-0">
                            You currently have no notifications matching this filter.
                        </p>

                    </div>
                </div>
            `;

            return;
        }

        notificationsContainer.innerHTML =
            filteredNotifications.map(notification => {
                let icon = "bi-calendar-plus";
                let iconColor = "text-primary";

                if (notification.type === "updated") {
                    icon = "bi-pencil-square";
                    iconColor = "text-warning";

                } else if (notification.type === "announcement") {
                    icon = "bi-megaphone";
                    iconColor = "text-success";
                }

                const unreadClass = notification.read
                    ? ""
                    : "border-start border-primary border-4";

                const readLabel = notification.read
                    ? '<span class="badge bg-secondary">Read</span>'
                    : '<span class="badge bg-primary">Unread</span>';

                return `
                    <div class="card border-0 shadow-sm ${unreadClass}">
                        <div class="card-body p-4">

                            <div class="d-flex gap-3">

                                <div class="${iconColor} fs-3">
                                    <i class="bi ${icon}"></i>
                                </div>

                                <div class="flex-grow-1">

                                    <div class="d-flex flex-column flex-md-row justify-content-between gap-2">

                                        <div>

                                            <h6 class="fw-bold mb-1">
                                                ${escapeHTML(notification.title)}
                                            </h6>

                                            <p class="text-muted mb-2">
                                                ${escapeHTML(notification.message)}
                                            </p>

                                            <span class="small text-muted">
                                                <i class="bi bi-clock me-1"></i>
                                                ${escapeHTML(
                                                    formatNotificationTime(
                                                        notification.createdAt
                                                    )
                                                )}
                                            </span>

                                        </div>

                                        <div class="d-flex flex-column align-items-md-end gap-2">

                                            ${readLabel}

                                            ${notification.read ? "" : `
                                                <button
                                                    type="button"
                                                    class="btn btn-sm btn-outline-primary mark-read-btn"
                                                    data-notification-id="${escapeHTML(notification.id)}">

                                                    Mark as Read

                                                </button>
                                            `}

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>
                    </div>
                `;
            }).join("");
    }

    // =========================================
    // MARK AS READ
    // =========================================

    function markAsRead(notificationId) {
        const notification = notifications.find(item =>
            String(item.id) === String(notificationId)
        );

        if (!notification || notification.read) return;

        notification.read = true;

        updateNotificationStorage();
        loadNotifications();
        renderNotifications();
    }

    function markAllAsRead() {
        const hasUnread = notifications.some(
            notification => !notification.read
        );

        if (!hasUnread) return;

        notifications.forEach(notification => {
            notification.read = true;
        });

        updateNotificationStorage();
        loadNotifications();
        renderNotifications();
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {
        searchInput.addEventListener(
            "input",
            renderNotifications
        );

        filterSelect.addEventListener(
            "change",
            renderNotifications
        );

        markAllReadBtn.addEventListener(
            "click",
            markAllAsRead
        );

        notificationsContainer.addEventListener("click", event => {
            const button = event.target.closest(".mark-read-btn");

            if (!button) return;

            markAsRead(button.dataset.notificationId);
        });

        if (announcementForm) {
            announcementForm.addEventListener(
                "submit",
                sendAnnouncement
            );
        }

        if (announcementRecipient) {
            announcementRecipient.addEventListener(
                "change",
                updateRecipientSelection
            );
        }
    }

    // =========================================
    // INITIALIZE
    // =========================================

    async function initialize() {
        if (!window.WorshipHubAuth) {
            window.location.replace("index.html");
            return;
        }

        try {
            currentUser = await window.WorshipHubAuth.getIdentity();

            if (!currentUser) {
                window.location.replace("index.html");
                return;
            }

            if (!["admin", "musician", "singer"].includes(currentUser.role)) {
                alert("You are not authorized to access Notifications.");

                window.location.replace("index.html");
                return;
            }

            if (
                !notificationsContainer ||
                !searchInput ||
                !filterSelect ||
                !markAllReadBtn
            ) {
                console.error(
                    "Required notification HTML elements are missing."
                );

                return;
            }

            configureUserInterface();

            if (currentUser.role === "admin") {
                populateIndividualRecipients();
            }

            generateAssignmentNotifications();

            loadNotifications();

            initializeEvents();

            updateRecipientSelection();

            renderNotifications();

        } catch (error) {
            console.error(
                "Notifications initialization error:",
                error
            );

            if (notificationsContainer) {
                notificationsContainer.innerHTML = `
                    <div class="alert alert-danger">
                        Unable to load notifications. Please refresh the page.
                    </div>
                `;
            }
        }
    }

    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

})();
