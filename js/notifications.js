/* =========================================
   WORSHIPHUB - ANNOUNCEMENTS & NOTIFICATIONS
   Admin, Musician & Singer
   Demo Mode - LocalStorage
   Member ID-Based Notifications
   ========================================= */

(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", initializeNotifications);

    // =========================================
    // STORAGE KEYS
    // =========================================

    const MEMBERS_KEY = "worshiphub_members";
    const ASSIGNMENTS_KEY = "worshiphub_assignments";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const NOTIFICATIONS_KEY = "worshiphub_notifications";
    const TRACKED_KEY = "worshiphub_tracked_assignments";

    let currentUser = null;

    // =========================================
    // INITIALIZATION
    // =========================================

    function initializeNotifications() {
        currentUser = getCurrentUser();

        if (!currentUser || !currentUser.role) {
            console.error("WorshipHub: User identity could not be loaded.");
            showPageError("Unable to load your account. Please log in again.");
            return;
        }

        currentUser.role = String(currentUser.role).toLowerCase();

        if (!["admin", "musician", "singer"].includes(currentUser.role)) {
            showPageError("Your account does not have permission to access this page.");
            return;
        }

        configureUserInterface();
        configureSidebar();
        bindEventListeners();

        if (currentUser.role === "admin") {
            loadIndividualRecipients();
        }

        if (currentUser.role === "musician") {
            generateAssignmentNotifications();
        }

        renderNotifications();
    }

    // =========================================
    // USER IDENTITY
    // =========================================

    function getCurrentUser() {
        let identity = {};

        try {
            if (
                window.WorshipHubAuth &&
                typeof WorshipHubAuth.getIdentity === "function"
            ) {
                identity = WorshipHubAuth.getIdentity() || {};
            }
        } catch (error) {
            console.error("Unable to retrieve WorshipHub identity:", error);
        }

        let session = {};

        try {
            const storedSession =
                localStorage.getItem("worshiphub_session") ||
                sessionStorage.getItem("worshiphub_session");

            if (storedSession) {
                session = JSON.parse(storedSession) || {};
            }
        } catch (error) {
            console.error("Unable to read WorshipHub session:", error);
        }

        const user = session.user || session;

        return {
            role: identity.role || session.role || user.role || "",
            memberId:
                identity.memberId ||
                session.memberId ||
                user.memberId ||
                null,
            name:
                identity.name ||
                identity.fullName ||
                user.name ||
                user.fullName ||
                user.username ||
                "",
            email:
                identity.email ||
                user.email ||
                session.email ||
                ""
        };
    }

    // =========================================
    // LOCAL STORAGE HELPERS
    // =========================================

    function readStorage(key, fallback = []) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value === null ? fallback : value;
        } catch (error) {
            console.error("Storage read error:", key, error);
            return fallback;
        }
    }

    function saveStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("Storage save error:", key, error);
            alert("Unable to save data. Please check your browser storage.");
            return false;
        }
    }

    function getMembers() {
        const members = readStorage(MEMBERS_KEY, []);
        return Array.isArray(members) ? members : [];
    }

    function getAssignments() {
        const assignments = readStorage(ASSIGNMENTS_KEY, []);
        return Array.isArray(assignments) ? assignments : [];
    }

    function getSchedules() {
        const schedules = readStorage(SCHEDULES_KEY, []);
        return Array.isArray(schedules) ? schedules : [];
    }

    function getNotifications() {
        const notifications = readStorage(NOTIFICATIONS_KEY, []);
        return Array.isArray(notifications) ? notifications : [];
    }

    function saveNotifications(notifications) {
        return saveStorage(NOTIFICATIONS_KEY, notifications);
    }

    // =========================================
    // ROLE-BASED SIDEBAR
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
                    ["notifications.html", "bi-megaphone", "Manage Announcements"],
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

            const isActive = href.toLowerCase() === currentPage;

            return `
                <a href="${href}"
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
        const workspaceLabel = document.getElementById("workspaceLabel");
        const pageDescription = document.getElementById("pageDescription");
        const pageTopTitle = document.getElementById("pageTopTitle");
        const pageHeading = document.getElementById("pageHeading");
        const announcementSection =
            document.getElementById("adminAnnouncementSection");

        const pageTitle = isAdmin
            ? "Manage Announcements"
            : "Notifications";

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

        if (pageTopTitle) {
            pageTopTitle.textContent = pageTitle;
        }

        if (pageHeading) {
            pageHeading.textContent = pageTitle;
        }

        document.title = pageTitle + " | WorshipHub";

        if (pageDescription) {
            pageDescription.textContent = isAdmin
                ? "Create, publish, and manage announcements for worship team members."
                : "Stay updated with your worship assignments and activities.";
        }

        if (announcementSection) {
            announcementSection.hidden = !isAdmin;
        }

        const markAllButton = document.getElementById("markAllReadBtn");

        if (markAllButton) {
            markAllButton.hidden = isAdmin;
        }
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function bindEventListeners() {
        const searchInput = document.getElementById("notificationSearch");
        const filterSelect = document.getElementById("notificationFilter");
        const markAllButton = document.getElementById("markAllReadBtn");
        const announcementForm = document.getElementById("announcementForm");
        const announcementRecipient =
            document.getElementById("announcementRecipient");
        const notificationsContainer =
            document.getElementById("notificationsContainer");

        if (searchInput) {
            searchInput.addEventListener("input", renderNotifications);
        }

        if (filterSelect) {
            filterSelect.addEventListener("change", renderNotifications);
        }

        if (markAllButton) {
            markAllButton.addEventListener("click", markAllAsRead);
        }

        if (announcementForm) {
            announcementForm.addEventListener("submit", sendAnnouncement);
        }

        if (announcementRecipient) {
            announcementRecipient.addEventListener(
                "change",
                toggleIndividualRecipient
            );
        }

        if (notificationsContainer) {
            notificationsContainer.addEventListener(
                "click",
                handleNotificationAction
            );
        }
    }

    // =========================================
    // MEMBER HELPERS
    // =========================================

    function normalizeEmail(email) {
        return String(email || "").trim().toLowerCase();
    }

    function getMemberEmail(member) {
        return normalizeEmail(
            member.email ||
            member.memberEmail ||
            member.userEmail ||
            ""
        );
    }

    function getMemberId(member) {
        return member.id || member.memberId || null;
    }

    function getMemberTeam(member) {
        return String(
            member.team ||
            member.role ||
            member.memberType ||
            ""
        ).toLowerCase();
    }

    function isActiveMember(member) {
        return String(member.status || "").toLowerCase() === "active";
    }

    function getCurrentMember() {
        const members = getMembers();

        if (currentUser.memberId) {
            const byId = members.find(member =>
                String(getMemberId(member)) ===
                String(currentUser.memberId)
            );

            if (byId) return byId;
        }

        const email = normalizeEmail(currentUser.email);

        if (email) {
            return members.find(member =>
                getMemberEmail(member) === email
            ) || null;
        }

        return null;
    }

    function memberMatchesCurrentUser(member) {
        const currentMemberId = currentUser.memberId;
        const memberId = getMemberId(member);

        if (currentMemberId && memberId) {
            if (String(currentMemberId) === String(memberId)) {
                return true;
            }
        }

        const currentEmail = normalizeEmail(currentUser.email);

        return Boolean(
            currentEmail &&
            getMemberEmail(member) === currentEmail
        );
    }

    // =========================================
    // INDIVIDUAL RECIPIENTS
    // =========================================

    function loadIndividualRecipients() {
        const select = document.getElementById("individualRecipient");

        if (!select) return;

        const members = getMembers()
            .filter(member =>
                isActiveMember(member) &&
                getMemberEmail(member)
            )
            .sort((a, b) => {
                const nameA = String(a.name || a.fullName || "");
                const nameB = String(b.name || b.fullName || "");
                return nameA.localeCompare(nameB);
            });

        select.innerHTML = '<option value="">Select a member</option>';

        members.forEach(member => {
            const option = document.createElement("option");

            option.value = getMemberId(member)
                ? "id:" + getMemberId(member)
                : "email:" + getMemberEmail(member);

            option.textContent =
                (member.name || member.fullName || "Unnamed Member") +
                " (" + getMemberEmail(member) + ")";

            select.appendChild(option);
        });
    }

    function toggleIndividualRecipient() {
        const recipientSelect =
            document.getElementById("announcementRecipient");

        const group =
            document.getElementById("individualRecipientGroup");

        const individualSelect =
            document.getElementById("individualRecipient");

        if (!recipientSelect || !group || !individualSelect) return;

        const isIndividual = recipientSelect.value === "individual";

        group.hidden = !isIndividual;
        individualSelect.required = isIndividual;

        if (isIndividual) {
            loadIndividualRecipients();
        } else {
            individualSelect.value = "";
        }
    }

    // =========================================
    // SEND ANNOUNCEMENT
    // =========================================

    function sendAnnouncement(event) {
        event.preventDefault();

        if (currentUser.role !== "admin") return;

        const titleInput = document.getElementById("announcementTitle");
        const messageInput = document.getElementById("announcementMessage");
        const recipientSelect =
            document.getElementById("announcementRecipient");
        const individualSelect =
            document.getElementById("individualRecipient");

        if (!titleInput || !messageInput || !recipientSelect) return;

        const title = titleInput.value.trim();
        const message = messageInput.value.trim();
        const recipientType = recipientSelect.value;

        if (!title || !message) {
            alert("Please complete the announcement title and message.");
            return;
        }

        const activeMembers = getMembers().filter(member =>
            isActiveMember(member) && getMemberEmail(member)
        );

        let recipients = [];

        if (recipientType === "all") {
            recipients = activeMembers;
        } else if (
            recipientType === "Musician" ||
            recipientType === "Singer"
        ) {
            const targetTeam = recipientType.toLowerCase();

            recipients = activeMembers.filter(member =>
                getMemberTeam(member) === targetTeam
            );
        } else if (recipientType === "individual") {
            const selectedValue = individualSelect
                ? individualSelect.value
                : "";

            if (!selectedValue) {
                alert("Please select an individual member.");
                return;
            }

            if (selectedValue.startsWith("id:")) {
                const selectedId = selectedValue.substring(3);

                recipients = activeMembers.filter(member =>
                    String(getMemberId(member)) === selectedId
                );
            } else if (selectedValue.startsWith("email:")) {
                const selectedEmail = normalizeEmail(
                    selectedValue.substring(6)
                );

                recipients = activeMembers.filter(member =>
                    getMemberEmail(member) === selectedEmail
                );
            }
        }

        if (recipients.length === 0) {
            alert("No active recipients were found for this announcement.");
            return;
        }

        const notifications = getNotifications();
        const createdAt = new Date().toISOString();

        recipients.forEach(member => {
            notifications.push({
                id: createId(),
                recipientMemberId: getMemberId(member),
                recipientEmail: getMemberEmail(member),
                type: "announcement",
                title: title,
                message: message,
                sender: currentUser.name || "WorshipHub Administrator",
                read: false,
                createdAt: createdAt
            });
        });

        if (!saveNotifications(notifications)) return;

        document.getElementById("announcementForm").reset();

        const individualGroup =
            document.getElementById("individualRecipientGroup");

        if (individualGroup) {
            individualGroup.hidden = true;
        }

        if (individualSelect) {
            individualSelect.required = false;
        }

        alert(
            "Announcement sent successfully to " +
            recipients.length +
            " active member(s)."
        );

        renderNotifications();
    }

    // =========================================
    // ASSIGNMENT NOTIFICATIONS
    // =========================================

    function generateAssignmentNotifications() {
        if (currentUser.role !== "musician") return;

        const member = getCurrentMember();

        if (!member) return;

        const memberId = getMemberId(member);
        const memberEmail = getMemberEmail(member);

        const assignments = getAssignments();
        const schedules = getSchedules();

        const trackedKey =
            TRACKED_KEY + ":" + (memberId || memberEmail);

        const tracked = readStorage(trackedKey, {});
        const notifications = getNotifications();

        let changed = false;

        assignments.forEach(assignment => {
            const assignmentMemberId =
                assignment.memberId ||
                assignment.recipientMemberId ||
                null;

            const assignmentEmail = normalizeEmail(
                assignment.memberEmail ||
                assignment.email ||
                assignment.recipientEmail ||
                ""
            );

            const matchesById =
                memberId &&
                assignmentMemberId &&
                String(memberId) === String(assignmentMemberId);

            const matchesByEmail =
                memberEmail &&
                assignmentEmail &&
                memberEmail === assignmentEmail;

            if (!matchesById && !matchesByEmail) return;

            const assignmentId = assignment.id;

            if (!assignmentId) return;

            const songIds = Array.isArray(assignment.songIds)
                ? assignment.songIds.map(String).sort()
                : [];

            const signatureData = {
                memberId: assignmentMemberId || memberId,
                scheduleId: assignment.scheduleId || "",
                musicalPart: assignment.musicalPart || "",
                songIds: songIds,
                status: assignment.status || "",
                notes: assignment.notes || ""
            };

            const signature = JSON.stringify(signatureData);
            const previousSignature = tracked[assignmentId];

            if (previousSignature === signature) return;

            const schedule = schedules.find(item =>
                String(item.id) === String(assignment.scheduleId)
            );

            const scheduleName = schedule
                ? schedule.title || schedule.name || "Worship Schedule"
                : "Worship Schedule";

            const isUpdated = Boolean(previousSignature);

            notifications.push({
                id: createId(),
                recipientMemberId: memberId,
                recipientEmail: memberEmail,
                type: isUpdated ? "updated" : "new",
                title: isUpdated
                    ? "Assignment Updated"
                    : "New Assignment Received",
                message: isUpdated
                    ? "Your assignment for " + scheduleName +
                      " has been updated. Please review your assignment."
                    : "You have a new assignment for " + scheduleName +
                      ". Please check your My Assignments page.",
                assignmentId: assignmentId,
                read: false,
                createdAt: new Date().toISOString()
            });

            tracked[assignmentId] = signature;
            changed = true;
        });

        if (changed) {
            saveNotifications(notifications);
            saveStorage(trackedKey, tracked);
        }
    }

    // =========================================
    // NOTIFICATION RECIPIENT FILTERING
    // =========================================

    function getMyNotifications() {
        const notifications = getNotifications();

        if (currentUser.role === "admin") {
            return notifications.filter(notification => {
                const email = normalizeEmail(
                    notification.recipientEmail
                );

                return email &&
                    email === normalizeEmail(currentUser.email);
            });
        }

        const member = getCurrentMember();
        const memberId = member
            ? getMemberId(member)
            : currentUser.memberId;

        const email = normalizeEmail(currentUser.email);

        return notifications.filter(notification => {
            const notificationMemberId =
                notification.recipientMemberId || null;

            const notificationEmail = normalizeEmail(
                notification.recipientEmail
            );

            if (
                memberId &&
                notificationMemberId &&
                String(memberId) === String(notificationMemberId)
            ) {
                return true;
            }

            return Boolean(
                email &&
                notificationEmail &&
                email === notificationEmail
            );
        });
    }

    // =========================================
    // RENDER NOTIFICATIONS
    // =========================================

    function renderNotifications() {
        const container =
            document.getElementById("notificationsContainer");

        if (!container) return;

        const searchInput =
            document.getElementById("notificationSearch");

        const filterSelect =
            document.getElementById("notificationFilter");

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const filterValue = filterSelect
            ? filterSelect.value
            : "all";

        const notifications = getMyNotifications().sort((a, b) => {
            return new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0);
        });

        const total = notifications.length;

        const unread = notifications.filter(notification =>
            !notification.read
        ).length;

        updateStatistics(total, unread);

        const filtered = notifications.filter(notification => {
            const matchesSearch =
                String(notification.title || "")
                    .toLowerCase()
                    .includes(searchTerm) ||
                String(notification.message || "")
                    .toLowerCase()
                    .includes(searchTerm);

            const matchesFilter =
                filterValue === "all" ||
                (filterValue === "unread" && !notification.read) ||
                (filterValue === "read" && notification.read);

            return matchesSearch && matchesFilter;
        });

        const count = document.getElementById("notificationCount");

        if (count) {
            count.textContent =
                filtered.length +
                (filtered.length === 1 ? " notification" : " notifications");
        }

        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-bell-slash text-muted"
                       style="font-size: 2.5rem;"></i>

                    <h6 class="mt-3 mb-1">No notifications found</h6>

                    <p class="text-muted mb-0">
                        ${
                            total === 0
                                ? "You don't have any notifications yet."
                                : "Try changing your search or filter."
                        }
                    </p>
                </div>
            `;
            return;
        }

        container.innerHTML = filtered.map(notification => {
            const isRead = Boolean(notification.read);

            const icon = getNotificationIcon(notification.type);
            const date = formatDate(notification.createdAt);

            return `
                <div class="notification-item border rounded-3 p-3
                            ${isRead ? "bg-white" : "bg-light"}">

                    <div class="d-flex gap-3 align-items-start">

                        <div class="stat-icon ${
                            notification.type === "announcement"
                                ? "teal"
                                : "orange"
                        } flex-shrink-0">
                            <i class="bi ${icon}"></i>
                        </div>

                        <div class="flex-grow-1">

                            <div class="d-flex flex-wrap justify-content-between
                                        align-items-start gap-2">

                                <div>
                                    <h6 class="mb-1 fw-bold">
                                        ${escapeHTML(notification.title || "Notification")}
                                    </h6>

                                    <small class="text-muted">
                                        ${escapeHTML(date)}
                                    </small>
                                </div>

                                ${
                                    isRead
                                        ? '<span class="badge bg-secondary">Read</span>'
                                        : '<span class="badge bg-primary">Unread</span>'
                                }

                            </div>

                            <p class="mb-2 mt-2">
                                ${escapeHTML(notification.message || "")}
                            </p>

                            ${
                                notification.sender
                                    ? `<small class="text-muted">
                                        From: ${escapeHTML(notification.sender)}
                                       </small>`
                                    : ""
                            }

                            ${
                                !isRead
                                    ? `
                                        <div class="mt-3">
                                            <button type="button"
                                                    class="btn btn-sm btn-outline-primary"
                                                    data-action="read"
                                                    data-id="${escapeHTML(notification.id)}">
                                                <i class="bi bi-check2 me-1"></i>
                                                Mark as Read
                                            </button>
                                        </div>
                                      `
                                    : ""
                            }

                        </div>

                    </div>

                </div>
            `;
        }).join("");
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics(total, unread) {
        const totalElement =
            document.getElementById("totalNotifications");

        const unreadElement =
            document.getElementById("unreadNotifications");

        if (totalElement) {
            totalElement.textContent = total;
        }

        if (unreadElement) {
            unreadElement.textContent = unread;
        }
    }

    // =========================================
    // MARK AS READ
    // =========================================

    function handleNotificationAction(event) {
        const button = event.target.closest(
            'button[data-action="read"]'
        );

        if (!button) return;

        markNotificationAsRead(button.dataset.id);
    }

    function markNotificationAsRead(notificationId) {
        const notifications = getNotifications();

        const notification = notifications.find(item =>
            String(item.id) === String(notificationId)
        );

        if (!notification) return;

        notification.read = true;

        if (saveNotifications(notifications)) {
            renderNotifications();
        }
    }

    function markAllAsRead() {
        const myNotifications = getMyNotifications();

        if (myNotifications.length === 0) return;

        const myIds = new Set(
            myNotifications.map(notification =>
                String(notification.id)
            )
        );

        const notifications = getNotifications();

        notifications.forEach(notification => {
            if (myIds.has(String(notification.id))) {
                notification.read = true;
            }
        });

        if (saveNotifications(notifications)) {
            renderNotifications();
        }
    }

    // =========================================
    // HELPERS
    // =========================================

    function createId() {
        if (
            window.crypto &&
            typeof window.crypto.randomUUID === "function"
        ) {
            return window.crypto.randomUUID();
        }

        return "notification-" +
            Date.now() +
            "-" +
            Math.random().toString(16).slice(2);
    }

    function getNotificationIcon(type) {
        if (type === "announcement") {
            return "bi-megaphone";
        }

        if (type === "updated") {
            return "bi-arrow-repeat";
        }

        return "bi-calendar-check";
    }

    function formatDate(value) {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function showPageError(message) {
        const container =
            document.getElementById("notificationsContainer");

        if (container) {
            container.innerHTML = `
                <div class="alert alert-warning mb-0">
                    ${escapeHTML(message)}
                </div>
            `;
        }
    }

})();