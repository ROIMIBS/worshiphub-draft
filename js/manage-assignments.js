
/* =========================================
   WORSHIPHUB - ADMIN ASSIGNMENT MANAGEMENT
   Demo Mode - LocalStorage
   Supports Musicians and Singers
   ========================================= */

(function () {
    "use strict";

    // =========================================
    // STORAGE KEYS
    // =========================================

    const MEMBERS_KEY = "worshiphub_members";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const SONGS_KEY = "worshiphub_songs";
    const ASSIGNMENTS_KEY = "worshiphub_assignments";

    let currentUser = null;
    let members = [];
    let schedules = [];
    let songs = [];
    let assignments = [];

    let selectedDeleteId = null;

    let assignmentModal;
    let viewModal;
    let deleteModal;
    let toast;

    // =========================================
    // ELEMENTS
    // =========================================

    const assignmentForm = document.getElementById("assignmentForm");
    const assignmentTableBody = document.getElementById("assignmentsTableBody");

    const memberSelect = document.getElementById("assignmentMember");
    const scheduleSelect = document.getElementById("assignmentSchedule");
    const partSelect = document.getElementById("assignmentPart");
    const statusSelect = document.getElementById("assignmentStatus");
    const songsContainer = document.getElementById("assignmentSongsContainer");

    const searchInput = document.getElementById("assignmentSearch");
    const statusFilter = document.getElementById("assignmentStatusFilter");

    // =========================================
    // HELPER FUNCTIONS
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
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

    function getLocalDate(dateString) {
        if (!dateString) return null;

        const parts = dateString.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return null;
        }

        return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    function formatDate(dateString) {
        const date = getLocalDate(dateString);

        if (!date || Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function getAssignmentStatus(assignment) {
        if (assignment.status === "Completed") {
            return "Completed";
        }

        const schedule = getSchedule(assignment.scheduleId);

        if (schedule) {
            const scheduleDate = getLocalDate(schedule.date);
            const today = new Date();

            today.setHours(0, 0, 0, 0);

            if (scheduleDate) {
                scheduleDate.setHours(0, 0, 0, 0);

                if (scheduleDate < today) {
                    return "Completed";
                }
            }
        }

        return "Upcoming";
    }

    function getMember(memberId) {
        return members.find(function (member) {
            return String(member.id) === String(memberId);
        });
    }

    function getSchedule(scheduleId) {
        return schedules.find(function (schedule) {
            return String(schedule.id) === String(scheduleId);
        });
    }

    function getSong(songId) {
        return songs.find(function (song) {
            return String(song.id) === String(songId);
        });
    }

    function showToast(message) {
        document.getElementById("assignmentToastMessage").textContent = message;
        toast.show();
    }

    function saveAssignments() {
        localStorage.setItem(
            ASSIGNMENTS_KEY,
            JSON.stringify(assignments)
        );
    }

    function saveMembers() {
        localStorage.setItem(
            MEMBERS_KEY,
            JSON.stringify(members)
        );
    }

    // =========================================
    // DEMO MEMBER CONNECTIONS
    // =========================================

    function ensureDemoMember(demoMember) {
        const existingById = members.find(function (member) {
            return String(member.id) === String(demoMember.id);
        });

        if (existingById) {
            return;
        }

        const existingByEmail = members.find(function (member) {
            return (
                member.email &&
                member.email.toLowerCase() === demoMember.email.toLowerCase()
            );
        });

        if (existingByEmail) {
            return;
        }

        members.push(demoMember);
        saveMembers();
    }

    function ensureDemoMembers() {
        ensureDemoMember({
            id: "demo-musician-member",
            name: "Demo Musician",
            email: "musician@worshiphub.test",
            contact: "",
            team: "Musician",
            position: "KEYBOARDIST",
            status: "Active"
        });

        ensureDemoMember({
            id: "demo-singer-member",
            name: "Demo Singer",
            email: "singer@worshiphub.test",
            contact: "",
            team: "Singer",
            position: "LEAD VOCALIST",
            status: "Active"
        });
    }

    // =========================================
    // LOAD DATA
    // =========================================

    function loadData() {
        try {
            members = JSON.parse(
                localStorage.getItem(MEMBERS_KEY) || "[]"
            );

            schedules = JSON.parse(
                localStorage.getItem(SCHEDULES_KEY) || "[]"
            );

            songs = JSON.parse(
                localStorage.getItem(SONGS_KEY) || "[]"
            );

            assignments = JSON.parse(
                localStorage.getItem(ASSIGNMENTS_KEY) || "[]"
            );

            if (!Array.isArray(members)) members = [];
            if (!Array.isArray(schedules)) schedules = [];
            if (!Array.isArray(songs)) songs = [];
            if (!Array.isArray(assignments)) assignments = [];

            ensureDemoMembers();

        } catch (error) {
            console.error("Error loading assignment data:", error);

            members = [];
            schedules = [];
            songs = [];
            assignments = [];
        }
    }

    // =========================================
    // POPULATE MEMBER DROPDOWN
    // =========================================

    function populateMembers() {
        const activeMembers = members.filter(function (member) {
            return member.status === "Active";
        });

        memberSelect.innerHTML = `
            <option value="">Select a member</option>

            ${activeMembers.map(function (member) {
                return `
                    <option value="${escapeHTML(member.id)}">
                        ${escapeHTML(member.name)}
                        (${escapeHTML(member.team || "Member")}
                        - ${escapeHTML(member.position || "No position")})
                    </option>
                `;
            }).join("")}
        `;

        if (activeMembers.length === 0) {
            memberSelect.innerHTML = `
                <option value="">No active members available</option>
            `;
        }
    }

    // =========================================
    // POPULATE SCHEDULE DROPDOWN
    // =========================================

    function populateSchedules() {
        scheduleSelect.innerHTML = `
            <option value="">Select a schedule</option>

            ${schedules.map(function (schedule) {
                return `
                    <option value="${escapeHTML(schedule.id)}">
                        ${escapeHTML(schedule.activity)}
                        - ${escapeHTML(formatDate(schedule.date))}
                    </option>
                `;
            }).join("")}
        `;

        if (schedules.length === 0) {
            scheduleSelect.innerHTML = `
                <option value="">No schedules available</option>
            `;
        }
    }

    // =========================================
    // POPULATE SONG CHECKBOXES
    // =========================================

    function populateSongs(selectedSongIds = []) {
        if (songs.length === 0) {
            songsContainer.innerHTML = `
                <p class="text-muted small mb-0">
                    No songs available. Add songs in the Song Library first.
                </p>
            `;

            return;
        }

        songsContainer.innerHTML = songs.map(function (song) {
            const checked = selectedSongIds.some(function (id) {
                return String(id) === String(song.id);
            });

            return `
                <div class="form-check mb-2">

                    <input
                        class="form-check-input assignment-song-checkbox"
                        type="checkbox"
                        value="${escapeHTML(song.id)}"
                        id="song-${escapeHTML(song.id)}"
                        ${checked ? "checked" : ""}
                    >

                    <label
                        class="form-check-label"
                        for="song-${escapeHTML(song.id)}">

                        <span class="fw-semibold">
                            ${escapeHTML(song.title)}
                        </span>

                        <span class="small text-muted">
                            - ${escapeHTML(song.artist || "Unknown Artist")}
                            ${song.key ? "| Key: " + escapeHTML(song.key) : ""}
                        </span>

                    </label>

                </div>
            `;
        }).join("");
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics() {
        const upcomingCount = assignments.filter(function (assignment) {
            return getAssignmentStatus(assignment) === "Upcoming";
        }).length;

        const assignedMemberIds = new Set(
            assignments.map(function (assignment) {
                return String(
                    assignment.memberId || assignment.memberEmail || assignment.id
                );
            })
        );

        document.getElementById("totalAssignments").textContent =
            assignments.length;

        document.getElementById("upcomingAssignments").textContent =
            upcomingCount;

        document.getElementById("assignedMembers").textContent =
            assignedMemberIds.size;
    }

    // =========================================
    // RENDER ASSIGNMENT TABLE
    // =========================================

    function renderAssignments() {
        updateStatistics();

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredAssignments = assignments.filter(function (assignment) {
            const member = getMember(assignment.memberId);
            const schedule = getSchedule(assignment.scheduleId);

            const memberName = member
                ? member.name
                : assignment.memberName || "Unknown Member";

            const scheduleName = schedule
                ? schedule.activity
                : "Unknown Schedule";

            const status = getAssignmentStatus(assignment);

            const searchableText = [
                memberName,
                assignment.memberEmail,
                member?.team,
                member?.position,
                scheduleName,
                assignment.musicalPart
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus === "all" ||
                status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        if (filteredAssignments.length === 0) {
            assignmentTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted py-5">
                        <i class="bi bi-inbox fs-2 d-block mb-2"></i>
                        No assignments found.
                    </td>
                </tr>
            `;

            return;
        }

        filteredAssignments.sort(function (a, b) {
            const scheduleA = getSchedule(a.scheduleId);
            const scheduleB = getSchedule(b.scheduleId);

            return (scheduleA?.date || "").localeCompare(
                scheduleB?.date || ""
            );
        });

        assignmentTableBody.innerHTML = filteredAssignments.map(function (assignment) {
            const member = getMember(assignment.memberId);
            const schedule = getSchedule(assignment.scheduleId);

            const memberName = member
                ? member.name
                : assignment.memberName || "Unknown Member";

            const teamName = member?.team || "Member";

            const scheduleName = schedule
                ? schedule.activity
                : "Unknown Schedule";

            const date = schedule
                ? formatDate(schedule.date)
                : "Date unavailable";

            const status = getAssignmentStatus(assignment);

            const badgeClass = status === "Completed"
                ? "bg-secondary"
                : "bg-success";

            return `
                <tr>

                    <td>
                        <div class="fw-semibold">
                            ${escapeHTML(memberName)}
                        </div>

                        <small class="text-muted">
                            ${escapeHTML(teamName)}
                        </small>
                    </td>

                    <td>${escapeHTML(scheduleName)}</td>

                    <td>${escapeHTML(date)}</td>

                    <td>${escapeHTML(assignment.musicalPart || "-")}</td>

                    <td>
                        <span class="badge ${badgeClass}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td class="text-end">

                        <div class="btn-group btn-group-sm">

                            <button
                                type="button"
                                class="btn btn-outline-secondary view-assignment-btn"
                                data-id="${escapeHTML(assignment.id)}"
                                title="View">

                                <i class="bi bi-eye"></i>
                            </button>

                            <button
                                type="button"
                                class="btn btn-outline-primary edit-assignment-btn"
                                data-id="${escapeHTML(assignment.id)}"
                                title="Edit">

                                <i class="bi bi-pencil"></i>
                            </button>

                            <button
                                type="button"
                                class="btn btn-outline-danger delete-assignment-btn"
                                data-id="${escapeHTML(assignment.id)}"
                                title="Delete">

                                <i class="bi bi-trash"></i>
                            </button>

                        </div>

                    </td>

                </tr>
            `;
        }).join("");
    }

    // =========================================
    // RESET FORM
    // =========================================

    function resetForm() {
        assignmentForm.reset();

        document.getElementById("assignmentId").value = "";

        document.getElementById("assignmentModalTitle").textContent =
            "Create Assignment";

        document.getElementById("saveAssignmentBtn").innerHTML = `
            <i class="bi bi-check-lg me-1"></i>
            Save Assignment
        `;

        statusSelect.value = "Upcoming";

        populateSongs();
    }

    // =========================================
    // OPEN CREATE MODAL
    // =========================================

    function openCreateModal() {
        resetForm();

        populateMembers();
        populateSchedules();

        assignmentModal.show();
    }

    // =========================================
    // OPEN EDIT MODAL
    // =========================================

    function openEditModal(assignmentId) {
        const assignment = assignments.find(function (item) {
            return String(item.id) === String(assignmentId);
        });

        if (!assignment) return;

        resetForm();

        populateMembers();
        populateSchedules();

        document.getElementById("assignmentId").value = assignment.id;

        memberSelect.value = String(assignment.memberId || "");
        scheduleSelect.value = String(assignment.scheduleId || "");
        partSelect.value = assignment.musicalPart || "";
        statusSelect.value = assignment.status || "Upcoming";

        document.getElementById("assignmentNotes").value =
            assignment.notes || "";

        populateSongs(assignment.songIds || []);

        document.getElementById("assignmentModalTitle").textContent =
            "Edit Assignment";

        document.getElementById("saveAssignmentBtn").innerHTML = `
            <i class="bi bi-check-lg me-1"></i>
            Update Assignment
        `;

        assignmentModal.show();
    }

    // =========================================
    // SAVE ASSIGNMENT
    // =========================================

    function handleSaveAssignment(event) {
        event.preventDefault();

        const assignmentId =
            document.getElementById("assignmentId").value;

        const member = getMember(memberSelect.value);
        const schedule = getSchedule(scheduleSelect.value);

        const musicalPart = partSelect.value;
        const status = statusSelect.value;

        const notes = document.getElementById("assignmentNotes").value.trim();

        const selectedSongIds = Array.from(
            document.querySelectorAll(".assignment-song-checkbox:checked")
        ).map(function (checkbox) {
            return checkbox.value;
        });

        if (!member) {
            alert("Please select an active member.");
            return;
        }

        if (!schedule) {
            alert("Please select a schedule.");
            return;
        }

        if (!musicalPart) {
            alert("Please select a musical part.");
            return;
        }

        if (selectedSongIds.length === 0) {
            alert("Please assign at least one song.");
            return;
        }

        const duplicate = assignments.find(function (assignment) {
            return (
                String(assignment.memberId) === String(member.id) &&
                String(assignment.scheduleId) === String(schedule.id) &&
                String(assignment.id) !== String(assignmentId)
            );
        });

        if (duplicate) {
            alert(
                "This member already has an assignment for this schedule. Please edit the existing assignment instead."
            );

            return;
        }

        const assignmentData = {
            id: assignmentId || "assignment-" + Date.now(),

            memberId: member.id,
            memberName: member.name,
            memberEmail: member.email || "",

            memberTeam: member.team || "",
            memberPosition: member.position || "",

            scheduleId: schedule.id,
            songIds: selectedSongIds,

            musicalPart: musicalPart,
            status: status,
            notes: notes
        };

        if (assignmentId) {
            const index = assignments.findIndex(function (assignment) {
                return String(assignment.id) === String(assignmentId);
            });

            if (index !== -1) {
                assignments[index] = assignmentData;
            }

            showToast("Assignment updated successfully.");

        } else {
            assignments.push(assignmentData);

            showToast("Assignment created successfully.");
        }

        saveAssignments();
        renderAssignments();

        assignmentModal.hide();
    }

    // =========================================
    // VIEW ASSIGNMENT
    // =========================================

    function openViewModal(assignmentId) {
        const assignment = assignments.find(function (item) {
            return String(item.id) === String(assignmentId);
        });

        if (!assignment) return;

        const member = getMember(assignment.memberId);
        const schedule = getSchedule(assignment.scheduleId);

        const assignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        document.getElementById("viewAssignmentMember").textContent =
            member
                ? member.name
                : assignment.memberName || "Unknown Member";

        document.getElementById("viewAssignmentEmail").textContent =
            assignment.memberEmail || "";

        document.getElementById("viewAssignmentSchedule").textContent =
            schedule
                ? schedule.activity
                : "Schedule unavailable";

        document.getElementById("viewAssignmentDate").textContent =
            schedule
                ? formatDate(schedule.date) +
                    " at " +
                    (schedule.time || "Time unavailable")
                : "Date unavailable";

        document.getElementById("viewAssignmentLocation").textContent =
            schedule
                ? schedule.location || "Location unavailable"
                : "Location unavailable";

        document.getElementById("viewAssignmentPart").textContent =
            assignment.musicalPart || "Not specified";

        document.getElementById("viewAssignmentStatus").textContent =
            getAssignmentStatus(assignment);

        document.getElementById("viewAssignmentNotes").textContent =
            assignment.notes || "No additional notes.";

        const viewSongs = document.getElementById("viewAssignmentSongs");

        if (assignedSongs.length === 0) {
            viewSongs.innerHTML = `
                <p class="text-muted small">No songs assigned.</p>
            `;
        } else {
            viewSongs.innerHTML = assignedSongs.map(function (song) {
                return `
                    <div class="border rounded p-2 mb-2">

                        <div class="fw-semibold">
                            ${escapeHTML(song.title)}
                        </div>

                        <div class="small text-muted">
                            ${escapeHTML(song.artist || "Unknown Artist")}
                        </div>

                        <div class="small text-muted">
                            Key: ${escapeHTML(song.key || "Not specified")}
                            ${song.tempo
                                ? "| Tempo: " + escapeHTML(song.tempo) + " BPM"
                                : ""}
                        </div>

                    </div>
                `;
            }).join("");
        }

        viewModal.show();
    }

    // =========================================
    // DELETE ASSIGNMENT
    // =========================================

    function openDeleteModal(assignmentId) {
        const assignment = assignments.find(function (item) {
            return String(item.id) === String(assignmentId);
        });

        if (!assignment) return;

        selectedDeleteId = assignment.id;

        const member = getMember(assignment.memberId);

        document.getElementById("deleteAssignmentMember").textContent =
            member
                ? member.name
                : assignment.memberName || "this member";

        deleteModal.show();
    }

    function confirmDeleteAssignment() {
        if (!selectedDeleteId) return;

        assignments = assignments.filter(function (assignment) {
            return String(assignment.id) !== String(selectedDeleteId);
        });

        saveAssignments();
        renderAssignments();

        selectedDeleteId = null;

        deleteModal.hide();

        showToast("Assignment deleted successfully.");
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {
        document.getElementById("addAssignmentBtn")
            .addEventListener("click", openCreateModal);

        assignmentForm.addEventListener("submit", handleSaveAssignment);

        searchInput.addEventListener("input", renderAssignments);

        statusFilter.addEventListener("change", renderAssignments);

        document.getElementById("confirmDeleteAssignmentBtn")
            .addEventListener("click", confirmDeleteAssignment);

        assignmentTableBody.addEventListener("click", function (event) {
            const viewButton = event.target.closest(".view-assignment-btn");
            const editButton = event.target.closest(".edit-assignment-btn");
            const deleteButton = event.target.closest(".delete-assignment-btn");

            if (viewButton) {
                openViewModal(viewButton.dataset.id);
            }

            if (editButton) {
                openEditModal(editButton.dataset.id);
            }

            if (deleteButton) {
                openDeleteModal(deleteButton.dataset.id);
            }
        });
    }

    // =========================================
    // INITIALIZE MODULE
    // =========================================

    async function initialize() {
        if (!window.WorshipHubAuth) {
            window.location.href = "index.html";
            return;
        }

        try {
            currentUser = await WorshipHubAuth.getIdentity();

            if (!currentUser) {
                window.location.href = "index.html";
                return;
            }

            if (currentUser.role !== "admin") {
                if (currentUser.role === "musician") {
                    window.location.href = "musician-dashboard.html";
                } else if (currentUser.role === "singer") {
                    window.location.href = "singer-assignments.html";
                } else {
                    window.location.href = "index.html";
                }

                return;
            }

            assignmentModal = new bootstrap.Modal(
                document.getElementById("assignmentModal")
            );

            viewModal = new bootstrap.Modal(
                document.getElementById("viewAssignmentModal")
            );

            deleteModal = new bootstrap.Modal(
                document.getElementById("deleteAssignmentModal")
            );

            toast = new bootstrap.Toast(
                document.getElementById("assignmentToast")
            );

            loadData();

            populateMembers();
            populateSchedules();
            populateSongs();

            initializeEvents();
            renderAssignments();

        } catch (error) {
            console.error("Assignment Management Error:", error);

            assignmentTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger py-4">
                        Unable to load assignment records. Please refresh the page.
                    </td>
                </tr>
            `;
        }
    }

    document.addEventListener("DOMContentLoaded", initialize);

})();
