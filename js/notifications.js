// =========================================
// ROLE-BASED PAGE CONFIGURATION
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

    const workspaceLabel =
        document.getElementById("workspaceLabel");

    const pageDescription =
        document.getElementById("pageDescription");

    const pageTopTitle =
        document.getElementById("pageTopTitle");

    const pageHeading =
        document.querySelector(".dashboard-content h2");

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

    if (document.title) {
        document.title = pageTitle + " | WorshipHub";
    }

    if (pageDescription) {
        pageDescription.textContent = isAdmin
            ? "Create, publish, and manage announcements for worship team members."
            : "Stay updated with your worship assignments and activities.";
    }

    if (announcementSection) {
        announcementSection.hidden = !isAdmin;
    }

    configureSidebar();
}
