
document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // WORSHIPHUB - SETLIST MANAGEMENT
    // =========================================

    const SETLISTS_KEY = "worshiphub_setlists";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const SONGS_KEY = "worshiphub_songs";

    let setlists = JSON.parse(localStorage.getItem(SETLISTS_KEY)) || [];
    let schedules = [];
    let songs = [];
    let selectedDeleteId = null;

    // =========================================
    // HTML ELEMENTS
    // =========================================

    const setlistForm = document.getElementById("setlistForm");
    const tableBody = document.getElementById("setlistsTableBody");
    const searchInput = document.getElementById("setlistSearch");
    const statusFilter = document.getElementById("setlistStatusFilter");

    const setlistModalElement = document.getElementById("setlistModal");
    const viewModalElement = document.getElementById("viewSetlistModal");
    const deleteModalElement = document.getElementById("deleteSetlistModal");

    const setlistModal = bootstrap.Modal.getOrCreateInstance(setlistModalElement);
    const viewModal = bootstrap.Modal.getOrCreateInstance(viewModalElement);
    const deleteModal = bootstrap.Modal.getOrCreateInstance(deleteModalElement);

    // =========================================
    // LOAD EXISTING DATA
    // =========================================

    function refreshData() {

        try {
            schedules = JSON.parse(localStorage.getItem(SCHEDULES_KEY)) || [];
            songs = JSON.parse(localStorage.getItem(SONGS_KEY)) || [];
            setlists = JSON.parse(localStorage.getItem(SETLISTS_KEY)) || [];

            if (!Array.isArray(schedules)) schedules = [];
            if (!Array.isArray(songs)) songs = [];
            if (!Array.isArray(setlists)) setlists = [];

        } catch (error) {
            console.error("Error loading WorshipHub data:", error);
        }
    }

    function saveSetlists() {
        localStorage.setItem(SETLISTS_KEY, JSON.stringify(setlists));
    }

    // =========================================
    // HELPER FUNCTIONS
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

    function generateId() {
        return "setlist-" + Date.now();
    }

    function formatDate(date) {

        if (!date) return "-";

        const parsedDate = new Date(date + "T00:00:00");

        if (Number.isNaN(parsedDate.getTime())) return "-";

        return parsedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    function getSchedule(scheduleId) {
        return schedules.find(schedule =>
            String(schedule.id) === String(scheduleId)
        );
    }

    function getScheduleName(scheduleId) {

        const schedule = getSchedule(scheduleId);

        return schedule ? schedule.activity : "Unavailable Schedule";
    }

    function getSong(songId) {
        return songs.find(song =>
            String(song.id) === String(songId)
        );
    }

    function getStatusClass(status) {

        const classes = {
            Upcoming: "bg-success-subtle text-success",
            Completed: "bg-secondary-subtle text-secondary",
            Draft: "bg-warning-subtle text-warning-emphasis"
        };

        return classes[status] || "bg-light text-dark";
    }

    // =========================================
    // LOAD SCHEDULE DROPDOWN
    // =========================================

    function loadScheduleOptions(selectedId = "") {

        refreshData();

        const select = document.getElementById("setlistService");

        select.innerHTML = '<option value="">Select service</option>';

        schedules.forEach(schedule => {

            const option = document.createElement("option");

            option.value = schedule.id;

            option.textContent =
                `${schedule.activity} - ${formatDate(schedule.date)}`;

            if (String(schedule.id) === String(selectedId)) {
                option.selected = true;
            }

            select.appendChild(option);

        });

        if (schedules.length === 0) {
            select.innerHTML = '<option value="">No schedules available</option>';
        }
    }

    // =========================================
    // LOAD SONG CHECKBOXES
    // =========================================

    function loadSongOptions(selectedSongIds = []) {

        refreshData();

        const container = document.getElementById("setlistSongsContainer");

        if (songs.length === 0) {

            container.innerHTML = `
                <div class="text-center py-3">
                    <i class="bi bi-music-note-list fs-2 text-muted"></i>
                    <p class="text-muted mt-2 mb-2">Your Song Library is empty.</p>
                    <a href="song-library.html" class="btn btn-sm btn-outline-primary">
                        Go to Song Library
                    </a>
                </div>
            `;

            return;
        }

        container.innerHTML = songs.map(song => {

            const isSelected = selectedSongIds.some(id =>
                String(id) === String(song.id)
            );

            return `
                <div class="form-check border-bottom py-2">

                    <input
                        class="form-check-input setlist-song-checkbox"
                        type="checkbox"
                        value="${escapeHTML(song.id)}"
                        id="song-${escapeHTML(song.id)}"
                        ${isSelected ? "checked" : ""}
                    >

                    <label class="form-check-label w-100"
                        for="song-${escapeHTML(song.id)}">

                        <strong>${escapeHTML(song.title)}</strong>

                        <small class="text-muted d-block">
                            ${escapeHTML(song.artist)}
                            | ${escapeHTML(song.category)}
                            | Key: ${escapeHTML(song.key || "-")}
                        </small>

                    </label>

                </div>
            `;

        }).join("");
    }

    // =========================================
    // GET SELECTED SONGS
    // =========================================

    function getSelectedSongIds() {

        return Array.from(
            document.querySelectorAll(".setlist-song-checkbox:checked")
        ).map(input => input.value);

    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics() {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcoming = setlists.filter(setlist => {

            if (setlist.status !== "Upcoming" || !setlist.date) {
                return false;
            }

            return new Date(setlist.date + "T00:00:00") >= today;

        }).length;

        const totalSongs = setlists.reduce((total, setlist) => {
            return total + (setlist.songIds || []).length;
        }, 0);

        document.getElementById("totalSetlists").textContent = setlists.length;
        document.getElementById("upcomingSetlists").textContent = upcoming;
        document.getElementById("totalSetlistSongs").textContent = totalSongs;
    }

    // =========================================
    // DISPLAY SETLISTS
    // =========================================

    function renderSetlists() {

        refreshData();

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filtered = setlists.filter(setlist => {

            const scheduleName = getScheduleName(setlist.scheduleId);

            const matchesSearch =
                (setlist.name || "").toLowerCase().includes(searchTerm) ||
                scheduleName.toLowerCase().includes(searchTerm);

            const matchesStatus =
                selectedStatus === "all" ||
                setlist.status === selectedStatus;

            return matchesSearch && matchesStatus;

        });

        if (filtered.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-5">
                        <i class="bi bi-music-note-list fs-2 text-muted"></i>
                        <h6 class="mt-3">No Setlists Yet</h6>
                        <p class="text-muted mb-0">
                            Click "Create Setlist" to prepare songs for a worship service.
                        </p>
                    </td>
                </tr>
            `;

            updateStatistics();
            return;
        }

        filtered.sort((a, b) => a.date.localeCompare(b.date));

        tableBody.innerHTML = filtered.map(setlist => {

            const songCount = (setlist.songIds || []).length;

            return `
                <tr>

                    <td>
                        <strong>${escapeHTML(setlist.name)}</strong>
                    </td>

                    <td>${escapeHTML(getScheduleName(setlist.scheduleId))}</td>

                    <td>${formatDate(setlist.date)}</td>

                    <td>
                        <span class="badge bg-light text-dark">
                            ${songCount} Songs
                        </span>
                    </td>

                    <td>
                        <span class="badge ${getStatusClass(setlist.status)}">
                            ${escapeHTML(setlist.status)}
                        </span>
                    </td>

                    <td class="text-center">
                        <div class="btn-group btn-group-sm">

                            <button class="btn btn-outline-info"
                                data-action="view"
                                data-id="${escapeHTML(setlist.id)}">
                                <i class="bi bi-eye"></i>
                            </button>

                            <button class="btn btn-outline-primary"
                                data-action="edit"
                                data-id="${escapeHTML(setlist.id)}">
                                <i class="bi bi-pencil"></i>
                            </button>

                            <button class="btn btn-outline-danger"
                                data-action="delete"
                                data-id="${escapeHTML(setlist.id)}">
                                <i class="bi bi-trash"></i>
                            </button>

                        </div>
                    </td>

                </tr>
            `;

        }).join("");

        updateStatistics();
    }

    // =========================================
    // RESET FORM
    // =========================================

    function resetForm() {

        setlistForm.reset();

        document.getElementById("setlistId").value = "";

        document.getElementById("setlistModalTitle").textContent =
            "Create Setlist";

        loadScheduleOptions();
        loadSongOptions();
    }

    // =========================================
    // CREATE SETLIST
    // =========================================

    document.getElementById("addSetlistBtn").addEventListener("click", function () {

        resetForm();

        document.getElementById("setlistDate").value =
            new Date().toLocaleDateString("en-CA");

        setlistModal.show();

    });

    // =========================================
    // AUTO-FILL DATE FROM SCHEDULE
    // =========================================

    document.getElementById("setlistService").addEventListener("change", function () {

        const schedule = getSchedule(this.value);

        if (schedule && schedule.date) {
            document.getElementById("setlistDate").value = schedule.date;
        }

    });

    // =========================================
    // SAVE / UPDATE SETLIST
    // =========================================

    setlistForm.addEventListener("submit", function (event) {

        event.preventDefault();

        refreshData();

        const id = document.getElementById("setlistId").value;

        const name = document.getElementById("setlistName").value.trim();
        const scheduleId = document.getElementById("setlistService").value;
        const date = document.getElementById("setlistDate").value;
        const status = document.getElementById("setlistStatus").value;
        const notes = document.getElementById("setlistNotes").value.trim();
        const songIds = getSelectedSongIds();

        if (!name || !scheduleId || !date) {
            alert("Please complete the setlist name, service, and date.");
            return;
        }

        if (!getSchedule(scheduleId)) {
            alert("The selected schedule is no longer available. Please select another schedule.");
            return;
        }

        if (songIds.length === 0) {
            alert("Please select at least one song.");
            return;
        }

        const existing = setlists.find(item =>
            String(item.id) === String(id)
        );

        const setlistData = {
            id: id || generateId(),
            name,
            scheduleId,
            date,
            status,
            songIds,
            notes,
            createdAt: existing ? existing.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (existing) {

            setlists = setlists.map(item =>
                String(item.id) === String(id) ? setlistData : item
            );

        } else {

            setlists.push(setlistData);

        }

        saveSetlists();

// Keep existing assignments connected to the updated setlist.
let assignments = [];

try {
    assignments = JSON.parse(
        localStorage.getItem("worshiphub_assignments") || "[]"
    );

    if (!Array.isArray(assignments)) {
        assignments = [];
    }
} catch (error) {
    console.error("Unable to load assignments for setlist sync:", error);
    assignments = [];
}

assignments = assignments.map(assignment => {
    if (String(assignment.setlistId) === String(setlistData.id)) {
        return {
            ...assignment,
            setlistName: setlistData.name,
            songIds: [...setlistData.songIds]
        };
    }

    return assignment;
});

localStorage.setItem(
    "worshiphub_assignments",
    JSON.stringify(assignments)
);

renderSetlists();
setlistModal.hide();

    });

    // =========================================
    // VIEW SETLIST
    // =========================================

    function viewSetlist(id) {

        const setlist = setlists.find(item =>
            String(item.id) === String(id)
        );

        if (!setlist) return;

        document.getElementById("viewSetlistName").textContent = setlist.name;
        document.getElementById("viewSetlistService").textContent =
            getScheduleName(setlist.scheduleId);

        document.getElementById("viewSetlistDate").textContent =
            formatDate(setlist.date);

        document.getElementById("viewSetlistStatus").innerHTML = `
            <span class="badge ${getStatusClass(setlist.status)}">
                ${escapeHTML(setlist.status)}
            </span>
        `;

        const songContainer = document.getElementById("viewSetlistSongs");

        if (!setlist.songIds || setlist.songIds.length === 0) {

            songContainer.innerHTML = '<p class="text-muted">No songs selected.</p>';

        } else {

            songContainer.innerHTML = `
                <ol class="list-group list-group-numbered">
                    ${setlist.songIds.map(songId => {

                        const song = getSong(songId);

                        return `
                            <li class="list-group-item">
                                ${escapeHTML(song ? song.title : "Unavailable Song")}
                                ${song ? `<small class="text-muted d-block">${escapeHTML(song.artist)}</small>` : ""}
                            </li>
                        `;

                    }).join("")}
                </ol>
            `;

        }

        document.getElementById("viewSetlistNotes").textContent =
            setlist.notes || "No notes available.";

        viewModal.show();
    }

    // =========================================
    // EDIT SETLIST
    // =========================================

    function editSetlist(id) {

        const setlist = setlists.find(item =>
            String(item.id) === String(id)
        );

        if (!setlist) return;

        resetForm();

        document.getElementById("setlistId").value = setlist.id;
        document.getElementById("setlistName").value = setlist.name;
        document.getElementById("setlistDate").value = setlist.date;
        document.getElementById("setlistStatus").value = setlist.status;
        document.getElementById("setlistNotes").value = setlist.notes || "";

        document.getElementById("setlistModalTitle").textContent =
            "Edit Setlist";

        loadScheduleOptions(setlist.scheduleId);
        loadSongOptions(setlist.songIds || []);

        setlistModal.show();
    }

    // =========================================
    // DELETE SETLIST
    // =========================================

    function deleteSetlist(id) {

        const setlist = setlists.find(item =>
            String(item.id) === String(id)
        );

        if (!setlist) return;

        selectedDeleteId = id;

        document.getElementById("deleteSetlistName").textContent =
            setlist.name;

        deleteModal.show();
    }

    document.getElementById("confirmDeleteSetlistBtn")
        .addEventListener("click", function () {

            if (selectedDeleteId === null) return;

            setlists = setlists.filter(item =>
                String(item.id) !== String(selectedDeleteId)
            );

            saveSetlists();
            renderSetlists();

            selectedDeleteId = null;
            deleteModal.hide();

        });

    // =========================================
    // TABLE ACTIONS
    // =========================================

    tableBody.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;

        if (button.dataset.action === "view") viewSetlist(id);
        if (button.dataset.action === "edit") editSetlist(id);
        if (button.dataset.action === "delete") deleteSetlist(id);

    });

    // =========================================
    // SEARCH AND FILTER
    // =========================================

    searchInput.addEventListener("input", renderSetlists);
    statusFilter.addEventListener("change", renderSetlists);

    // =========================================
    // MODAL RESET
    // =========================================

    setlistModalElement.addEventListener("hidden.bs.modal", resetForm);

    // =========================================
    // INITIALIZE
    // =========================================

    refreshData();
    renderSetlists();

    console.log("WorshipHub Setlists module loaded successfully.");
});
