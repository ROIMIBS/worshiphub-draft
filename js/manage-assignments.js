
(function () {
    "use strict";

    const escapeHTML = window.WorshipHub.escapeHTML;

    // =========================================
    // WORSHIPHUB - WEEKLY TEAM ASSIGNMENTS
    // Schedule-based lineup management
    // Demo Mode - LocalStorage
    // =========================================

    const KEYS = {
        members: "worshiphub_members",
        schedules: "worshiphub_schedules",
        songs: "worshiphub_songs",
        setlists: "worshiphub_setlists",
        assignments: "worshiphub_assignments"
    };

    const INSTRUMENTS = [
        "LEAD GUITARIST",
        "RHYTHM GUITARIST",
        "BASS",
        "KEYBOARDIST",
        "ACOUSTIC",
        "DRUMMER"
    ];

    const ROLE_FIELDS = {
        "LEAD GUITARIST": "leadGuitaristSelect",
        "RHYTHM GUITARIST": "rhythmGuitaristSelect",
        "BASS": "bassSelect",
        "KEYBOARDIST": "keyboardistSelect",
        "ACOUSTIC": "acousticSelect",
        "DRUMMER": "drummerSelect"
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

    const scheduleSelect = $("assignmentSchedule");
    const setlistSelect = $("assignmentSetlist");
    const statusSelect = $("assignmentStatus");

    const searchInput = $("assignmentSearch");
    const statusFilter = $("assignmentStatusFilter");

    // =========================================
    // HELPERS
    // =========================================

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
        try {
            localStorage.setItem(
                KEYS.assignments,
                JSON.stringify(assignments)
            );
            return true;
        } catch (error) {
            console.error("Unable to save assignments:", error);
            window.WorshipHub.showToast("Unable to save assignments. Please check browser storage.", "error");
            return false;
        }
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
        return members.find(member =>
            String(member.id) === String(id)
        );
    }

    function getSchedule(id) {
        return schedules.find(schedule =>
            String(schedule.id) === String(id)
        );
    }

    function getSetlist(id) {
        return setlists.find(setlist =>
            String(setlist.id) === String(id)
        );
    }

    function getSong(id) {
        return songs.find(song =>
            String(song.id) === String(id)
        );
    }

    function isActive(member) {
        return String(member.status || "Active").toLowerCase() === "active";
    }

    function getAssignmentStatus(assignment) {
        const savedStatus = String(assignment.status || "Upcoming");

        if (savedStatus === "Cancelled") return "Cancelled";
        if (savedStatus === "Completed") return "Completed";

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

    function getSelectedValues(selectElement) {
        return Array.from(selectElement.selectedOptions)
            .map(option => option.value)
            .filter(Boolean);
    }

    // =========================================
    // LINEUP DATA
    // =========================================

    function createEmptyLineup() {
        const musicians = {};

        INSTRUMENTS.forEach(instrument => {
            musicians[instrument] = "";
        });

        return {
            worshipLeadId: "",
            backupSingerIds: [],
            musicians
        };
    }

    function normalizeLineup(lineup) {
        const normalized = createEmptyLineup();

        if (!lineup || typeof lineup !== "object") {
            return normalized;
        }

        normalized.worshipLeadId = lineup.worshipLeadId
            ? String(lineup.worshipLeadId)
            : "";

        normalized.backupSingerIds = Array.isArray(lineup.backupSingerIds)
            ? lineup.backupSingerIds.map(String).filter(Boolean)
            : [];

        INSTRUMENTS.forEach(instrument => {
            normalized.musicians[instrument] =
                lineup.musicians && lineup.musicians[instrument]
                    ? String(lineup.musicians[instrument])
                    : "";
        });

        return normalized;
    }

    function getScheduleLineup(scheduleId) {
        const record = assignments.find(assignment =>
            String(assignment.scheduleId) === String(scheduleId) &&
            assignment.teamLineup
        );

        return record
            ? normalizeLineup(record.teamLineup)
            : createEmptyLineup();
    }

    function getLineupParticipants(lineup) {
        const participants = new Map();

        function addParticipant(memberId, role) {
            if (!memberId) return;

            const member = getMember(memberId);
            if (!member || !isActive(member)) return;

            const key = String(member.id);

            if (!participants.has(key)) {
                participants.set(key, {
                    member,
                    roles: []
                });
            }

            const participant = participants.get(key);

            if (!participant.roles.includes(role)) {
                participant.roles.push(role);
            }
        }

        addParticipant(lineup.worshipLeadId, "WORSHIP LEAD");

        lineup.backupSingerIds.forEach(memberId => {
            addParticipant(memberId, "BACKUP SINGER");
        });

        INSTRUMENTS.forEach(instrument => {
            addParticipant(lineup.musicians[instrument], instrument);
        });

        return Array.from(participants.values());
    }

    function getLineupMemberName(memberId) {
        if (!memberId) return "Not assigned";

        const member = getMember(memberId);

        return member ? member.name : "Member unavailable";
    }

    function renderLineupHTML(lineup) {
        const normalized = normalizeLineup(lineup);

        const backupNames = normalized.backupSingerIds.length
            ? normalized.backupSingerIds.map(getLineupMemberName)
            : ["Not assigned"];

        const instrumentRows = INSTRUMENTS.map(instrument => {
            const name = getLineupMemberName(
                normalized.musicians[instrument]
            );

            return `
                <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
                    <span class="small fw-semibold">
                        ${escapeHTML(instrument)}
                    </span>
                    <span class="small text-end">
                        ${escapeHTML(name)}
                    </span>
                </div>
            `;
        }).join("");

        return `
            <div class="border rounded-3 p-3 bg-light">

                <div class="mb-3">
                    <div class="small text-muted fw-semibold">Worship Lead</div>
                    <div>${escapeHTML(
                        getLineupMemberName(normalized.worshipLeadId)
                    )}</div>
                </div>

                <div class="mb-3">
                    <div class="small text-muted fw-semibold mb-1">
                        Backup Singers
                    </div>

                    ${backupNames.map(name => `
                        <div class="small py-1">${escapeHTML(name)}</div>
                    `).join("")}
                </div>

                <div class="small text-muted fw-semibold mb-1">
                    Musicians
                </div>

                ${instrumentRows}

            </div>
        `;
    }

    // =========================================
    // POPULATE MEMBER ROLE SELECTS
    // =========================================

    function populateRoleSelect(selectId, team, selectedId = "") {
        const select = $(selectId);

        if (!select) return;

        const activeMembers = members
            .filter(member =>
                isActive(member) &&
                member.team === team
            )
            .sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
            );

        select.innerHTML = "";

        const emptyOption = document.createElement("option");
        emptyOption.value = "";
        emptyOption.textContent = "Not assigned";
        select.appendChild(emptyOption);

        activeMembers.forEach(member => {
            const option = document.createElement("option");

            option.value = member.id;
            option.textContent = member.name;

            if (String(member.id) === String(selectedId)) {
                option.selected = true;
            }

            select.appendChild(option);
        });

        if (
            selectedId &&
            !activeMembers.some(member =>
                String(member.id) === String(selectedId)
            )
        ) {
            const unavailableOption = document.createElement("option");
            unavailableOption.value = selectedId;
            unavailableOption.textContent = "Previously selected member (inactive or unavailable)";
            unavailableOption.selected = true;
            select.appendChild(unavailableOption);
        }
    }

    function populateBackupSingers(selectedIds = []) {
        const select = $("backupSingerSelect");

        const activeSingers = members
            .filter(member =>
                isActive(member) &&
                member.team === "Singer"
            )
            .sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
            );

        select.innerHTML = "";

        activeSingers.forEach(member => {
            const option = document.createElement("option");

            option.value = member.id;
            option.textContent = member.name;
            option.selected = selectedIds.some(id =>
                String(id) === String(member.id)
            );

            select.appendChild(option);
        });

        selectedIds.forEach(id => {
            const exists = activeSingers.some(member =>
                String(member.id) === String(id)
            );

            if (!exists) {
                const option = document.createElement("option");
                option.value = id;
                option.textContent =
                    "Previously selected member (inactive or unavailable)";
                option.selected = true;
                select.appendChild(option);
            }
        });
    }

    function populateLineupSelects(lineup = createEmptyLineup()) {
        lineup = normalizeLineup(lineup);

        populateRoleSelect(
            "worshipLeadSelect",
            "Singer",
            lineup.worshipLeadId
        );

        populateBackupSingers(lineup.backupSingerIds);

        populateRoleSelect(
            ROLE_FIELDS["LEAD GUITARIST"],
            "Musician",
            lineup.musicians["LEAD GUITARIST"]
        );

        populateRoleSelect(
            ROLE_FIELDS["RHYTHM GUITARIST"],
            "Musician",
            lineup.musicians["RHYTHM GUITARIST"]
        );

        populateRoleSelect(
            ROLE_FIELDS.BASS,
            "Musician",
            lineup.musicians.BASS
        );

        populateRoleSelect(
            ROLE_FIELDS.KEYBOARDIST,
            "Musician",
            lineup.musicians.KEYBOARDIST
        );

        populateRoleSelect(
            ROLE_FIELDS.ACOUSTIC,
            "Musician",
            lineup.musicians.ACOUSTIC
        );

        populateRoleSelect(
            ROLE_FIELDS.DRUMMER,
            "Musician",
            lineup.musicians.DRUMMER
        );
    }

    function readLineupFromForm() {
        const musicians = {};

        INSTRUMENTS.forEach(instrument => {
            musicians[instrument] = $(
                ROLE_FIELDS[instrument]
            ).value || "";
        });

        return {
            worshipLeadId: $("worshipLeadSelect").value || "",
            backupSingerIds: getSelectedValues(
                $("backupSingerSelect")
            ),
            musicians
        };
    }

    // =========================================
    // SCHEDULE AND SETLIST DROPDOWNS
    // =========================================

    function populateSchedules(selectedId = "") {
        scheduleSelect.innerHTML =
            '<option value="">Select a schedule</option>';

        schedules
            .slice()
            .sort((a, b) =>
                String(a.date || "").localeCompare(String(b.date || ""))
            )
            .forEach(schedule => {
                const option = document.createElement("option");

                option.value = schedule.id;
                option.textContent =
                    `${schedule.activity || "Worship Schedule"} - ${formatDate(schedule.date)}`;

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
            preview.innerHTML = `
                <span class="text-muted small">
                    Select a schedule and setlist to preview its songs.
                </span>
            `;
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

            <ol class="mb-2 ps-3">
                ${assignedSongs.map(song => `
                    <li>
                        ${escapeHTML(song.title)}
                        <span class="text-muted">
                            - ${escapeHTML(song.artist || "Unknown Artist")}
                        </span>
                    </li>
                `).join("")}
            </ol>

            <div class="small text-muted">
                ${assignedSongs.length} song(s) will be assigned to every selected team member.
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
                String(
                    assignment.memberId ||
                    assignment.memberEmail ||
                    assignment.id
                )
            )
        );

        $("totalAssignments").textContent = assignments.length;
        $("upcomingAssignments").textContent = upcoming;
        $("assignedMembers").textContent = uniqueMembers.size;
    }

    // =========================================
    // RENDER ASSIGNMENT TABLE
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

            const role = assignment.musicalPart || "Not assigned";
            const status = getAssignmentStatus(assignment);

            const badgeClass = status === "Completed"
                ? "bg-secondary"
                : status === "Cancelled"
                    ? "bg-danger"
                    : "bg-success";

            return `
                <tr>
                    <td>
                        <div class="fw-semibold">${escapeHTML(name)}</div>
                        <small class="text-muted">${escapeHTML(team)}</small>
                    </td>

                    <td>
                        ${escapeHTML(
                            schedule?.activity || "Unknown Schedule"
                        )}
                    </td>

                    <td>
                        ${escapeHTML(
                            schedule
                                ? formatDate(schedule.date)
                                : "Date unavailable"
                        )}
                    </td>

                    <td>${escapeHTML(role)}</td>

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
                                title="Edit weekly lineup">
                                <i class="bi bi-pencil"></i>
                            </button>

                            <button type="button"
                                class="btn btn-outline-danger"
                                data-action="delete"
                                data-id="${escapeHTML(assignment.id)}"
                                title="Delete member assignment">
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
        form.reset();

        $("assignmentId").value = "";

        $("assignmentModalTitle").textContent =
            "Create Weekly Lineup";

        $("saveAssignmentBtn").innerHTML =
            '<i class="bi bi-check-lg me-1"></i>Save Weekly Lineup';

        populateSchedules();
        populateSetlists();
        populateLineupSelects(createEmptyLineup());

        statusSelect.value = "Upcoming";
        $("assignmentNotes").value = "";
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
    // EDIT EXISTING SCHEDULE LINEUP
    // =========================================

    function openEditModal(id) {
        loadData();

        const assignment = assignments.find(item =>
            String(item.id) === String(id)
        );

        if (!assignment) return;

        const scheduleId = assignment.scheduleId;
        const scheduleAssignments = assignments.filter(item =>
            String(item.scheduleId) === String(scheduleId)
        );

        const sharedLineupRecord = scheduleAssignments.find(item =>
            item.teamLineup
        );

        const lineup = sharedLineupRecord
            ? normalizeLineup(sharedLineupRecord.teamLineup)
            : createEmptyLineup();

        resetForm();

        $("assignmentId").value = scheduleId;

        populateSchedules(scheduleId);
        populateSetlists(assignment.setlistId || "");
        populateLineupSelects(lineup);

        statusSelect.value = assignment.status || "Upcoming";
        $("assignmentNotes").value = assignment.notes || "";

        $("assignmentModalTitle").textContent =
            "Edit Weekly Lineup";

        $("saveAssignmentBtn").innerHTML =
            '<i class="bi bi-check-lg me-1"></i>Update Weekly Lineup';

        renderSetlistPreview();

        assignmentModal.show();
    }

    // =========================================
    // VALIDATE LINEUP
    // =========================================

    function validateLineup(lineup) {
        const participants = getLineupParticipants(lineup);

        if (!participants.length) {
            window.WorshipHub.showToast("Please assign at least one member to the weekly lineup.", "warning");
            return false;
        }

        if (
            lineup.worshipLeadId &&
            !getMember(lineup.worshipLeadId)
        ) {
            window.WorshipHub.showToast("The selected Worship Lead is unavailable.", "warning");
            return false;
        }

        for (const memberId of lineup.backupSingerIds) {
            const member = getMember(memberId);

            if (!member || member.team !== "Singer") {
                window.WorshipHub.showToast("Please select valid Singer members for Backup Singers.", "warning");
                return false;
            }
        }

        for (const instrument of INSTRUMENTS) {
            const memberId = lineup.musicians[instrument];

            if (!memberId) continue;

            const member = getMember(memberId);

            if (!member || member.team !== "Musician") {
                window.WorshipHub.showToast(`Please select a valid Musician for ${instrument}.`, "warning");
                return false;
            }
        }

        return true;
    }

    // =========================================
    // SAVE WEEKLY LINEUP
    // =========================================

    function handleSaveAssignment(event) {
        event.preventDefault();

        loadData();

        const editingScheduleId = $("assignmentId").value;
        const schedule = getSchedule(scheduleSelect.value);
        const setlist = getSetlist(setlistSelect.value);

        const lineup = readLineupFromForm();
        const status = statusSelect.value;
        const notes = $("assignmentNotes").value.trim();

        if (!schedule) {
            window.WorshipHub.showToast("Please select a valid schedule.", "warning");
            return;
        }

        if (
            !setlist ||
            String(setlist.scheduleId) !== String(schedule.id)
        ) {
            window.WorshipHub.showToast("Please select a valid setlist for the selected schedule.", "warning");
            return;
        }

        const selectedSongs = (setlist.songIds || [])
            .filter(songId => getSong(songId));

        if (!selectedSongs.length) {
            window.WorshipHub.showToast("The selected setlist has no available songs.", "warning");
            return;
        }

        if (!validateLineup(lineup)) {
            return;
        }

        const participants = getLineupParticipants(lineup);

        const existingForSchedule = assignments.filter(assignment =>
            String(assignment.scheduleId) === String(schedule.id)
        );

        const otherAssignments = assignments.filter(assignment =>
            String(assignment.scheduleId) !== String(schedule.id)
        );

        const previousByMember = new Map();

        existingForSchedule.forEach(assignment => {
            previousByMember.set(
                String(assignment.memberId),
                assignment
            );
        });

        const newAssignments = participants.map(participant => {
            const member = participant.member;

            const previous = previousByMember.get(String(member.id));

            return {
                id: previous
                    ? previous.id
                    : "assignment-" + Date.now() + "-" +
                        Math.random().toString(36).slice(2, 9),

                memberId: member.id,
                memberName: member.name,
                memberEmail: member.email || "",
                memberTeam: member.team || "",

                scheduleId: schedule.id,

                setlistId: setlist.id,
                setlistName: setlist.name,

                songIds: selectedSongs.map(String),

                // This role belongs to this schedule only.
                musicalPart: participant.roles.join(" / "),

                // Every member's assignment stores the same lineup.
                teamLineup: lineup,

                status,
                notes
            };
        });

        assignments = [
            ...otherAssignments,
            ...newAssignments
        ];

        if (!saveAssignments()) {
            loadData();
            return;
        }

        renderAssignments();
        assignmentModal.hide();

        showToast(
            editingScheduleId
                ? "Weekly worship lineup updated successfully."
                : "Weekly worship lineup saved successfully."
        );
    }

    // =========================================
    // VIEW ASSIGNMENT
    // =========================================

    function openViewModal(id) {
        loadData();

        const assignment = assignments.find(item =>
            String(item.id) === String(id)
        );

        if (!assignment) return;

        const member = getMember(assignment.memberId);
        const schedule = getSchedule(assignment.scheduleId);
        const setlist = getSetlist(assignment.setlistId);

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
            assignment.musicalPart || "Not assigned";

        $("viewAssignmentSetlist").textContent =
            setlist?.name ||
            assignment.setlistName ||
            "Setlist unavailable";

        $("viewAssignmentStatus").textContent =
            getAssignmentStatus(assignment);

        $("viewAssignmentNotes").textContent =
            assignment.notes || "No additional notes.";

        $("viewAssignmentLineup").innerHTML =
            renderLineupHTML(assignment.teamLineup);

        const assignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        $("viewAssignmentSongs").innerHTML = assignedSongs.length
            ? assignedSongs.map(song => `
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
                            ? ` | Tempo: ${escapeHTML(song.tempo)} BPM`
                            : ""}
                    </div>
                </div>
            `).join("")
            : '<p class="text-muted small">No songs available.</p>';

        viewModal.show();
    }

    // =========================================
    // DELETE MEMBER ASSIGNMENT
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

    function removeMemberFromLineup(lineup, memberId) {
        const updated = normalizeLineup(lineup);
        const targetId = String(memberId);

        if (String(updated.worshipLeadId) === targetId) {
            updated.worshipLeadId = "";
        }

        updated.backupSingerIds =
            updated.backupSingerIds.filter(id =>
                String(id) !== targetId
            );

        INSTRUMENTS.forEach(instrument => {
            if (
                String(updated.musicians[instrument]) === targetId
            ) {
                updated.musicians[instrument] = "";
            }
        });

        return updated;
    }

    function confirmDeleteAssignment() {
        if (selectedDeleteId === null) return;

        const target = assignments.find(item =>
            String(item.id) === String(selectedDeleteId)
        );

        if (!target) {
            selectedDeleteId = null;
            deleteModal.hide();
            return;
        }

        const scheduleId = target.scheduleId;
        const memberId = target.memberId;

        const remainingScheduleAssignments = assignments.filter(item =>
            String(item.scheduleId) === String(scheduleId) &&
            String(item.id) !== String(selectedDeleteId)
        );

        const otherAssignments = assignments.filter(item =>
            String(item.scheduleId) !== String(scheduleId)
        );

        if (remainingScheduleAssignments.length) {
            const currentLineup =
                remainingScheduleAssignments.find(item => item.teamLineup)
                    ?.teamLineup || createEmptyLineup();

            const updatedLineup = removeMemberFromLineup(
                currentLineup,
                memberId
            );

            remainingScheduleAssignments.forEach(item => {
                item.teamLineup = updatedLineup;
            });
        }

        assignments = [
            ...otherAssignments,
            ...remainingScheduleAssignments
        ];

        if (!saveAssignments()) {
            loadData();
            return;
        }

        renderAssignments();

        selectedDeleteId = null;
        deleteModal.hide();

        showToast("Member assignment deleted.");
    }

    // =========================================
    // EVENTS
    // =========================================

    function initializeEvents() {
        $("addAssignmentBtn").addEventListener(
            "click",
            openCreateModal
        );

        form.addEventListener(
            "submit",
            handleSaveAssignment
        );

        scheduleSelect.addEventListener("change", function () {
            populateSetlists();

            const existingLineup = getScheduleLineup(this.value);
            populateLineupSelects(existingLineup);

            statusSelect.value = getInitialStatus(this.value);
        });

        setlistSelect.addEventListener(
            "change",
            renderSetlistPreview
        );

        searchInput.addEventListener(
            "input",
            renderAssignments
        );

        statusFilter.addEventListener(
            "change",
            renderAssignments
        );

        $("confirmDeleteAssignmentBtn").addEventListener(
            "click",
            confirmDeleteAssignment
        );

        tableBody.addEventListener("click", function (event) {
            const button = event.target.closest("button[data-action]");

            if (!button) return;

            const id = button.dataset.id;

            if (button.dataset.action === "view") {
                openViewModal(id);
            }

            if (button.dataset.action === "edit") {
                openEditModal(id);
            }

            if (button.dataset.action === "delete") {
                openDeleteModal(id);
            }
        });

        $("assignmentModal").addEventListener(
            "hidden.bs.modal",
            resetForm
        );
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
            currentUser = await window.WorshipHubAuth.getIdentity();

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

            const userName = $("userName");
            const userEmail = $("userEmail");

            if (userName) {
                userName.textContent =
                    currentUser.name || currentUser.email || "Admin";
            }

            if (userEmail) {
                userEmail.textContent = currentUser.email || "";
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

            populateSchedules();
            populateSetlists();
            populateLineupSelects();

            initializeEvents();
            renderAssignments();

            console.log("WorshipHub Weekly Team Assignments loaded.");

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
