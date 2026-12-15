
/* =========================================
   WORSHIPHUB - ADMIN ASSIGNMENT MANAGEMENT
   Setlist-Based Bulk Assignment
   Demo Mode - LocalStorage
   Supports Musicians and Singers
   ========================================= */

(function () {
    "use strict";

    const KEYS = {
        members: "worshiphub_members",
        schedules: "worshiphub_schedules",
        songs: "worshiphub_songs",
        setlists: "worshiphub_setlists",
        assignments: "worshiphub_assignments"
    };

    let currentUser = null;
    let members = [];
    let schedules = [];
    let songs = [];
    let setlists = [];
    let assignments = [];

    let selectedDeleteId = null;

    let assignmentModal;
    let viewModal;
    let deleteModal;
    let toast;

    const $ = id => document.getElementById(id);

    const form = $("assignmentForm");
    const tableBody = $("assignmentsTableBody");

    const memberSelect = $("assignmentMember");
    const scheduleSelect = $("assignmentSchedule");
    const setlistSelect = $("assignmentSetlist");
    const statusSelect = $("assignmentStatus");

    const searchInput = $("assignmentSearch");
    const statusFilter = $("assignmentStatusFilter");

    // =========================================
    // HELPERS
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function readStorage(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key) || "[]");
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error("Storage error:", key, error);
            return [];
        }
    }

    function loadData() {
        members = readStorage(KEYS.members);
        schedules = readStorage(KEYS.schedules);
        songs = readStorage(KEYS.songs);
        setlists = readStorage(KEYS.setlists);
        assignments = readStorage(KEYS.assignments);
    }

    function saveAssignments() {
        localStorage.setItem(KEYS.assignments, JSON.stringify(assignments));
    }

    function getLocalDate(value) {
        if (!value) return null;

        const parts = String(value).split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return null;
        }

        const date = new Date(parts[0], parts[1] - 1, parts[2]);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(value) {
        const date = getLocalDate(value);

        if (!date) return "Date unavailable";

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function getMember(id) {
        return members.find(item => String(item.id) === String(id));
    }

    function getSchedule(id) {
        return schedules.find(item => String(item.id) === String(id));
    }

    function getSetlist(id) {
        return setlists.find(item => String(item.id) === String(id));
    }

    function getSong(id) {
        return songs.find(item => String(item.id) === String(id));
    }

    function getAssignmentStatus(assignment) {
        if (assignment.status === "Completed") return "Completed";

        const schedule = getSchedule(assignment.scheduleId);
        const date = schedule ? getLocalDate(schedule.date) : null;

        if (date) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            date.setHours(0, 0, 0, 0);

            if (date < today) return "Completed";
        }

        return "Upcoming";
    }

    function getInitialStatus(scheduleId) {
        const schedule = getSchedule(scheduleId);
        const date = schedule ? getLocalDate(schedule.date) : null;

        if (!date) return "Upcoming";

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);

        return date < today ? "Completed" : "Upcoming";
    }

    function showToast(message) {
        $("assignmentToastMessage").textContent = message;
        toast.show();
    }

    function getSelectedMembers() {
        return Array.from(memberSelect.selectedOptions)
            .map(option => getMember(option.value))
            .filter(Boolean);
    }

    // =========================================
    // DROPDOWNS
    // =========================================

    function populateMembers(selectedIds = []) {
        const activeMembers = members.filter(member =>
            member.status === "Active"
        );

        memberSelect.innerHTML = activeMembers.map(member => {
            const selected = selectedIds.some(id =>
                String(id) === String(member.id)
            );

            return `
                <option value="${escapeHTML(member.id)}"
                    ${selected ? "selected" : ""}>
                    ${escapeHTML(member.name)}
                    (${escapeHTML(member.team || "Member")} -
                    ${escapeHTML(member.position || "No position")})
                </option>
            `;
        }).join("");

        if (!activeMembers.length) {
            memberSelect.innerHTML =
                '<option value="" disabled>No active members available</option>';
        }
    }

    function populateSchedules(selectedId = "") {
        scheduleSelect.innerHTML =
            '<option value="">Select a schedule</option>';

        schedules.forEach(schedule => {
            const option = document.createElement("option");
            option.value = schedule.id;
            option.textContent =
                `${schedule.activity} - ${formatDate(schedule.date)}`;

            if (String(schedule.id) === String(selectedId)) {
                option.selected = true;
            }

            scheduleSelect.appendChild(option);
        });

        if (!schedules.length) {
            scheduleSelect.innerHTML =
                '<option value="">No schedules available</option>';
        }
    }

    function populateSetlists(selectedId = "") {
        const scheduleId = scheduleSelect.value;

        setlistSelect.innerHTML = "";
        setlistSelect.disabled = true;

        if (!scheduleId) {
            setlistSelect.innerHTML =
                '<option value="">Select a schedule first</option>';

            renderSetlistPreview();
            return;
        }

        const matchingSetlists = setlists.filter(setlist =>
            String(setlist.scheduleId) === String(scheduleId)
        );

        if (!matchingSetlists.length) {
            setlistSelect.innerHTML =
                '<option value="">No setlist found for this schedule</option>';

            renderSetlistPreview();
            return;
        }

        setlistSelect.innerHTML =
            '<option value="">Select a setlist</option>';

        matchingSetlists.forEach(setlist => {
            const option = document.createElement("option");
            option.value = setlist.id;
            option.textContent =
                `${setlist.name} (${(setlist.songIds || []).length} songs)`;

            if (String(setlist.id) === String(selectedId)) {
                option.selected = true;
            }

            setlistSelect.appendChild(option);
        });

        setlistSelect.disabled = false;
        renderSetlistPreview();
    }

    // =========================================
    // SETLIST PREVIEW
    // =========================================

    function renderSetlistPreview() {
        const setlist = getSetlist(setlistSelect.value);
        const preview = $("assignmentSetlistPreview");

        if (!setlist) {
            preview.textContent =
                "Select a schedule and setlist to preview its songs.";
            return;
        }

        const assignedSongs = (setlist.songIds || [])
            .map(getSong)
            .filter(Boolean);

        if (!assignedSongs.length) {
            preview.textContent = "This setlist has no available songs.";
            return;
        }

        preview.innerHTML = `
            <div class="fw-semibold mb-2">
                ${escapeHTML(setlist.name)}
            </div>
            <ol class="mb-0 ps-3">
                ${assignedSongs.map(song => `
                    <li>
                        ${escapeHTML(song.title)}
                        <span class="text-muted">
                            - ${escapeHTML(song.artist || "Unknown Artist")}
                        </span>
                    </li>
                `).join("")}
            </ol>
            <div class="mt-2 text-muted">
                ${assignedSongs.length} songs will be assigned to each selected member.
            </div>
        `;
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics() {
        const upcoming = assignments.filter(assignment =>
            getAssignmentStatus(assignment) === "Upcoming"
        ).length;

        const uniqueMembers = new Set(
            assignments.map(assignment =>
                String(assignment.memberId || assignment.memberEmail || assignment.id)
            )
        );

        $("totalAssignments").textContent = assignments.length;
        $("upcomingAssignments").textContent = upcoming;
        $("assignedMembers").textContent = uniqueMembers.size;
    }

    // =========================================
    // RENDER TABLE
    // =========================================

    function renderAssignments() {
        updateStatistics();

        const term = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filtered = assignments.filter(assignment => {
            const member = getMember(assignment.memberId);
            const schedule = getSchedule(assignment.scheduleId);

            const searchable = [
                member?.name,
                assignment.memberName,
                assignment.memberEmail,
                member?.team,
                member?.position,
                assignment.memberPosition,
                schedule?.activity,
                assignment.musicalPart
            ].join(" ").toLowerCase();

            const status = getAssignmentStatus(assignment);

            return searchable.includes(term) &&
                (selectedStatus === "all" || status === selectedStatus);
        });

        filtered.sort((a, b) => {
            const dateA = getSchedule(a.scheduleId)?.date || "";
            const dateB = getSchedule(b.scheduleId)?.date || "";
            return dateA.localeCompare(dateB);
        });

        if (!filtered.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted py-5">
                        <i class="bi bi-inbox fs-2 d-block mb-2"></i>
                        No assignments found.
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filtered.map(assignment => {
            const member = getMember(assignment.memberId);
            const schedule = getSchedule(assignment.scheduleId);

            const name = member?.name ||
                assignment.memberName || "Unknown Member";

            const team = member?.team ||
                assignment.memberTeam || "Member";

            const position = member?.position ||
                assignment.memberPosition ||
                assignment.musicalPart || "-";

            const status = getAssignmentStatus(assignment);

            const badgeClass = status === "Completed"
                ? "bg-secondary"
                : "bg-success";

            return `
                <tr>
                    <td>
                        <div class="fw-semibold">${escapeHTML(name)}</div>
                        <small class="text-muted">${escapeHTML(team)}</small>
                    </td>

                    <td>${escapeHTML(schedule?.activity || "Unknown Schedule")}</td>

                    <td>${escapeHTML(schedule ? formatDate(schedule.date) : "Date unavailable")}</td>

                    <td>${escapeHTML(position)}</td>

                    <td>
                        <span class="badge ${badgeClass}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td class="text-end">
                        <div class="btn-group btn-group-sm">
                            <button type="button"
                                class="btn btn-outline-secondary"
                                data-action="view"
                                data-id="${escapeHTML(assignment.id)}"
                                title="View">
                                <i class="bi bi-eye"></i>
                            </button>

                            <button type="button"
                                class="btn btn-outline-primary"
                                data-action="edit"
                                data-id="${escapeHTML(assignment.id)}"
                                title="Edit">
                                <i class="bi bi-pencil"></i>
                            </button>

                            <button type="button"
                                class="btn btn-outline-danger"
                                data-action="delete"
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
    // FORM RESET
    // =========================================

    function resetForm() {
        form.reset();

        $("assignmentId").value = "";

        $("assignmentModalTitle").textContent = "Create Assignment";

        $("saveAssignmentBtn").innerHTML =
            '<i class="bi bi-check-lg me-1"></i>Save Assignment';

        populateMembers();
        populateSchedules();
        populateSetlists();

        $("assignmentNotes").value = "";
        statusSelect.value = "Upcoming";
    }

    // =========================================
    // CREATE
    // =========================================

    function openCreateModal() {
        loadData();
        resetForm();
        assignmentModal.show();
    }

    // =========================================
    // EDIT
    // =========================================

    function openEditModal(id) {
        loadData();

        const assignment = assignments.find(item =>
            String(item.id) === String(id)
        );

        if (!assignment) return;

        resetForm();

        $("assignmentId").value = assignment.id;

        populateSchedules(assignment.scheduleId);
        populateSetlists(assignment.setlistId || "");

        populateMembers([assignment.memberId]);

        statusSelect.value = assignment.status || "Upcoming";
        $("assignmentNotes").value = assignment.notes || "";

        $("assignmentModalTitle").textContent = "Edit Assignment";

        $("saveAssignmentBtn").innerHTML =
            '<i class="bi bi-check-lg me-1"></i>Update Assignment';

        renderSetlistPreview();

        assignmentModal.show();
    }

    // =========================================
    // SAVE ASSIGNMENTS
    // =========================================

    function handleSaveAssignment(event) {
        event.preventDefault();

        loadData();

        const editingId = $("assignmentId").value;
        const schedule = getSchedule(scheduleSelect.value);
        const setlist = getSetlist(setlistSelect.value);
        const selectedMembers = getSelectedMembers();

        const status = statusSelect.value;
        const notes = $("assignmentNotes").value.trim();

        if (!schedule) {
            alert("Please select a valid schedule.");
            return;
        }

        if (!setlist ||
            String(setlist.scheduleId) !== String(schedule.id)) {
            alert("Please select a valid setlist for the selected schedule.");
            return;
        }

        if (!selectedMembers.length) {
            alert("Please select at least one active member.");
            return;
        }

        const selectedSongs = (setlist.songIds || [])
            .filter(id => getSong(id));

        if (!selectedSongs.length) {
            alert("The selected setlist has no available songs.");
            return;
        }

        if (editingId && selectedMembers.length !== 1) {
            alert("When editing an assignment, select only one member.");
            return;
        }

        let createdCount = 0;
        let updatedCount = 0;
        let skippedCount = 0;

        selectedMembers.forEach(member => {
            const existing = assignments.find(assignment =>
                String(assignment.memberId) === String(member.id) &&
                String(assignment.scheduleId) === String(schedule.id) &&
                String(assignment.id) !== String(editingId)
            );

            if (existing) {
                skippedCount++;
                return;
            }

            const assignmentData = {
                id: editingId || "assignment-" + Date.now() + "-" +
                    Math.random().toString(36).slice(2, 8),

                memberId: member.id,
                memberName: member.name,
                memberEmail: member.email || "",

                memberTeam: member.team || "",
                memberPosition: member.position || "",

                scheduleId: schedule.id,

                setlistId: setlist.id,
                setlistName: setlist.name,

                songIds: selectedSongs.map(String),

                musicalPart: member.position || "",
                status: status,
                notes: notes
            };

            if (editingId) {
                const index = assignments.findIndex(item =>
                    String(item.id) === String(editingId)
                );

                if (index !== -1) {
                    assignments[index] = assignmentData;
                    updatedCount++;
                }
            } else {
                assignments.push(assignmentData);
                createdCount++;
            }
        });

        if (editingId && updatedCount === 0) {
            alert("This assignment could not be updated.");
            return;
        }

        if (!editingId && createdCount === 0) {
            alert("No assignments were created. The selected members may already have assignments for this schedule.");
            return;
        }

        saveAssignments();
        renderAssignments();
        assignmentModal.hide();

        if (editingId) {
            showToast("Assignment updated successfully.");
        } else {
            let message = `${createdCount} assignment(s) created successfully.`;

            if (skippedCount) {
                message += ` ${skippedCount} member(s) skipped because they already have an assignment for this schedule.`;
            }

            showToast(message);
        }
    }

    // =========================================
    // VIEW
    // =========================================

    function openViewModal(id) {
        loadData();

        const assignment = assignments.find(item =>
            String(item.id) === String(id)
        );

        if (!assignment) return;

        const member = getMember(assignment.memberId);
        const schedule = getSchedule(assignment.scheduleId);

        $("viewAssignmentMember").textContent =
            member?.name || assignment.memberName || "Unknown Member";

        $("viewAssignmentEmail").textContent =
            assignment.memberEmail || "";

        $("viewAssignmentSchedule").textContent =
            schedule?.activity || "Schedule unavailable";

        $("viewAssignmentDate").textContent = schedule
            ? `${formatDate(schedule.date)} at ${schedule.time || "Time unavailable"}`
            : "Date unavailable";

        $("viewAssignmentLocation").textContent =
            schedule?.location || "Location unavailable";

        $("viewAssignmentPart").textContent =
            member?.position || assignment.memberPosition ||
            assignment.musicalPart || "Not specified";

        $("viewAssignmentSetlist").textContent =
            getSetlist(assignment.setlistId)?.name ||
            assignment.setlistName || "Previously assigned songs";

        $("viewAssignmentStatus").textContent =
            getAssignmentStatus(assignment);

        $("viewAssignmentNotes").textContent =
            assignment.notes || "No additional notes.";

        const assignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        $("viewAssignmentSongs").innerHTML = assignedSongs.length
            ? assignedSongs.map(song => `
                <div class="border rounded p-2 mb-2">
                    <div class="fw-semibold">${escapeHTML(song.title)}</div>
                    <div class="small text-muted">
                        ${escapeHTML(song.artist || "Unknown Artist")}
                    </div>
                    <div class="small text-muted">
                        Key: ${escapeHTML(song.key || "Not specified")}
                        ${song.tempo ? ` | Tempo: ${escapeHTML(song.tempo)} BPM` : ""}
                    </div>
                </div>
            `).join("")
            : '<p class="text-muted small">No songs available.</p>';

        viewModal.show();
    }

    // =========================================
    // DELETE
    // =========================================

    function openDeleteModal(id) {
        const assignment = assignments.find(item =>
            String(item.id) === String(id)
        );

        if (!assignment) return;

        selectedDeleteId = assignment.id;

        const member = getMember(assignment.memberId);

        $("deleteAssignmentMember").textContent =
            member?.name || assignment.memberName || "this member";

        deleteModal.show();
    }

    function confirmDeleteAssignment() {
        if (selectedDeleteId === null) return;

        assignments = assignments.filter(item =>
            String(item.id) !== String(selectedDeleteId)
        );

        saveAssignments();
        renderAssignments();

        selectedDeleteId = null;
        deleteModal.hide();

        showToast("Assignment deleted successfully.");
    }

    // =========================================
    // EVENTS
    // =========================================

    function initializeEvents() {
        $("addAssignmentBtn").addEventListener("click", openCreateModal);

        form.addEventListener("submit", handleSaveAssignment);

        scheduleSelect.addEventListener("change", function () {
            populateSetlists();
            statusSelect.value = getInitialStatus(this.value);
        });

        setlistSelect.addEventListener("change", renderSetlistPreview);

        searchInput.addEventListener("input", renderAssignments);
        statusFilter.addEventListener("change", renderAssignments);

        $("confirmDeleteAssignmentBtn")
            .addEventListener("click", confirmDeleteAssignment);

        tableBody.addEventListener("click", function (event) {
            const button = event.target.closest("button[data-action]");
            if (!button) return;

            const id = button.dataset.id;

            if (button.dataset.action === "view") openViewModal(id);
            if (button.dataset.action === "edit") openEditModal(id);
            if (button.dataset.action === "delete") openDeleteModal(id);
        });

        $("assignmentModal").addEventListener("hidden.bs.modal", function () {
            resetForm();
        });
    }

    // =========================================
    // INITIALIZE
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
                    window.location.href = "singer-dashboard.html";
                } else {
                    window.location.href = "index.html";
                }
                return;
            }

            assignmentModal = bootstrap.Modal.getOrCreateInstance(
                $("assignmentModal")
            );

            viewModal = bootstrap.Modal.getOrCreateInstance(
                $("viewAssignmentModal")
            );

            deleteModal = bootstrap.Modal.getOrCreateInstance(
                $("deleteAssignmentModal")
            );

            toast = bootstrap.Toast.getOrCreateInstance(
                $("assignmentToast")
            );

            loadData();
            populateMembers();
            populateSchedules();
            populateSetlists();

            initializeEvents();
            renderAssignments();

            console.log("WorshipHub Assignment Management loaded.");

        } catch (error) {
            console.error("Assignment Management Error:", error);

            tableBody.innerHTML = `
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
