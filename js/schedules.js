
document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // WORSHIPHUB SCHEDULE MANAGEMENT
    // =====================================

    const scheduleForm = document.getElementById("scheduleForm");
    const scheduleTableBody = document.getElementById("scheduleTableBody");
    const scheduleSearch = document.getElementById("scheduleSearch");
    const scheduleFilter = document.getElementById("scheduleFilter");
    const emptySchedules = document.getElementById("emptySchedules");

    const scheduleModalElement = document.getElementById("scheduleModal");
    const scheduleModal = bootstrap.Modal.getOrCreateInstance(scheduleModalElement);

    const totalSchedules = document.getElementById("totalSchedules");
    const upcomingSchedules = document.getElementById("upcomingSchedules");
    const completedSchedules = document.getElementById("completedSchedules");

    const scheduleTeam = document.getElementById("scheduleTeam");

    const STORAGE_KEY = "worshiphub_schedules";
    const MEMBERS_STORAGE_KEY = "worshiphub_members";

    let schedules = [];

    try {
        schedules = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

        if (!Array.isArray(schedules)) {
            schedules = [];
        }
    } catch (error) {
        console.error("Unable to load schedules:", error);
        schedules = [];
    }

    // =====================================
    // DYNAMIC ASSIGNED TEAM DROPDOWN
    // =====================================

    function getAvailableTeams() {

        let members = [];

        try {
            members = JSON.parse(
                localStorage.getItem(MEMBERS_STORAGE_KEY)
            ) || [];
        } catch (error) {
            console.error("Unable to load members:", error);
        }

        if (!Array.isArray(members)) {
            members = [];
        }

        const teams = [
            ...new Set(
                members
                    .map(member => String(member.team || "").trim())
                    .filter(Boolean)
            )
        ];

        if (teams.length === 0) {
            teams.push("Musician", "Singer");
        }

        return teams;
    }

    function populateTeamDropdown(selectedTeam = "") {

        const teams = getAvailableTeams();

        scheduleTeam.innerHTML = `
            <option value="">Select team</option>
        `;

        teams.forEach(function (team) {

            const option = document.createElement("option");

            option.value = team;
            option.textContent = team;

            scheduleTeam.appendChild(option);

        });

        // Special option for everyone.
        const allTeamsOption = document.createElement("option");

        allTeamsOption.value = "All Teams";
        allTeamsOption.textContent = "All Teams";

        scheduleTeam.appendChild(allTeamsOption);

        // Preserve old schedule team values when editing.
        if (
            selectedTeam &&
            !Array.from(scheduleTeam.options).some(option =>
                option.value === selectedTeam
            )
        ) {

            const legacyOption = document.createElement("option");

            legacyOption.value = selectedTeam;
            legacyOption.textContent = selectedTeam;

            scheduleTeam.insertBefore(
                legacyOption,
                allTeamsOption
            );

        }

        scheduleTeam.value = selectedTeam;

    }

    // =====================================
    // MIGRATE OLD SCHEDULE TEAM NAMES
    // =====================================

    function migrateScheduleTeams() {

        const oldTeamMap = {
            "Worship Team": "All Teams",
            "Music Team": "Musician",
            "Vocal Team": "Singer"
        };

        let changed = false;

        schedules = schedules.map(function (schedule) {

            const oldTeam = schedule.team;

            if (oldTeamMap[oldTeam]) {

                changed = true;

                return {
                    ...schedule,
                    team: oldTeamMap[oldTeam]
                };

            }

            return schedule;

        });

        if (changed) {
            saveSchedules();
        }

    }

    // =====================================
    // DEMO SCHEDULES
    // =====================================

    if (schedules.length === 0) {

        schedules = [
            {
                id: 1,
                activity: "Sunday Worship",
                date: "2026-12-13",
                time: "08:00",
                location: "Main Church",
                team: "All Teams",
                status: "Upcoming"
            },
            {
                id: 2,
                activity: "Prayer Meeting",
                date: "2026-12-16",
                time: "18:00",
                location: "Prayer Hall",
                team: "Musician",
                status: "Planning"
            },
            {
                id: 3,
                activity: "Christmas Service",
                date: "2026-12-20",
                time: "09:00",
                location: "Main Church",
                team: "All Teams",
                status: "Upcoming"
            }
        ];

        saveSchedules();

    }

    migrateScheduleTeams();

    // =====================================
    // SAVE SCHEDULES
    // =====================================

    function saveSchedules() {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(schedules)
        );

    }

    // =====================================
    // ESCAPE HTML
    // =====================================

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

    // =====================================
    // FORMAT DATE
    // =====================================

    function formatDate(date) {

        const dateObject = new Date(date + "T00:00:00");

        return dateObject.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

    }

    // =====================================
    // FORMAT TIME
    // =====================================

    function formatTime(time) {

        if (!time) return "";

        const [hours, minutes] = time.split(":");
        const date = new Date();

        date.setHours(Number(hours), Number(minutes));

        return date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });

    }

    // =====================================
    // UPDATE STATISTICS
    // =====================================

    function updateStatistics() {

        totalSchedules.textContent = schedules.length;

        const upcoming = schedules.filter(function (schedule) {
            return schedule.status === "Upcoming";
        });

        const completed = schedules.filter(function (schedule) {
            return schedule.status === "Completed";
        });

        upcomingSchedules.textContent = upcoming.length;
        completedSchedules.textContent = completed.length;

    }

    // =====================================
    // DISPLAY SCHEDULES
    // =====================================

    function renderSchedules() {

        const searchValue = scheduleSearch.value.toLowerCase().trim();
        const filterValue = scheduleFilter.value;

        const filteredSchedules = schedules.filter(function (schedule) {

            const matchesSearch =
                String(schedule.activity || "").toLowerCase().includes(searchValue) ||
                String(schedule.location || "").toLowerCase().includes(searchValue) ||
                String(schedule.team || "").toLowerCase().includes(searchValue);

            const matchesFilter =
                filterValue === "all" ||
                schedule.status === filterValue;

            return matchesSearch && matchesFilter;

        });

        scheduleTableBody.innerHTML = "";

        filteredSchedules.sort(function (a, b) {
            return String(a.date || "").localeCompare(String(b.date || ""));
        });

        filteredSchedules.forEach(function (schedule) {

            const row = document.createElement("tr");

            const statusClass = {
                Upcoming: "upcoming",
                Completed: "completed",
                Planning: "planning"
            };

            row.innerHTML = `
                <td>
                    <strong>${escapeHTML(schedule.activity)}</strong>
                </td>

                <td>${formatDate(schedule.date)}</td>

                <td>${formatTime(schedule.time)}</td>

                <td>${escapeHTML(schedule.location)}</td>

                <td>${escapeHTML(schedule.team)}</td>

                <td>
                    <span class="status-badge ${statusClass[schedule.status] || "planning"}">
                        ${escapeHTML(schedule.status)}
                    </span>
                </td>

                <td>
                    <div class="d-flex gap-2">

                        <button type="button"
                                class="btn btn-sm btn-outline-primary edit-schedule"
                                data-id="${schedule.id}"
                                title="Edit Schedule">
                            <i class="bi bi-pencil"></i>
                        </button>

                        <button type="button"
                                class="btn btn-sm btn-outline-danger delete-schedule"
                                data-id="${schedule.id}"
                                title="Delete Schedule">
                            <i class="bi bi-trash"></i>
                        </button>

                    </div>
                </td>
            `;

            scheduleTableBody.appendChild(row);

        });

        emptySchedules.classList.toggle(
            "d-none",
            filteredSchedules.length !== 0
        );

        updateStatistics();

    }

    // =====================================
    // RESET FORM
    // =====================================

    function resetScheduleForm() {

        scheduleForm.reset();

        document.getElementById("scheduleId").value = "";

        document.getElementById("scheduleModalTitle").textContent =
            "Add New Schedule";

        populateTeamDropdown();

    }

    // =====================================
    // OPEN ADD SCHEDULE MODAL
    // =====================================

    document.getElementById("addScheduleBtn").addEventListener("click", function () {

        resetScheduleForm();

    });

    // =====================================
    // ADD OR UPDATE SCHEDULE
    // =====================================

    scheduleForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const id = document.getElementById("scheduleId").value;

        const scheduleData = {

            id: id ? Number(id) : Date.now(),

            activity: document.getElementById("activityName").value.trim(),

            date: document.getElementById("scheduleDate").value,

            time: document.getElementById("scheduleTime").value,

            location: document.getElementById("scheduleLocation").value.trim(),

            team: scheduleTeam.value,

            status: document.getElementById("scheduleStatus").value

        };

        if (
            !scheduleData.activity ||
            !scheduleData.date ||
            !scheduleData.time ||
            !scheduleData.location ||
            !scheduleData.team ||
            !scheduleData.status
        ) {

            alert("Please complete all required fields.");
            return;

        }

        if (id) {

            schedules = schedules.map(function (schedule) {

                return schedule.id === Number(id)
                    ? scheduleData
                    : schedule;

            });

        } else {

            schedules.push(scheduleData);

        }

        saveSchedules();
        renderSchedules();

        scheduleModal.hide();
        resetScheduleForm();

    });

    // =====================================
    // EDIT AND DELETE SCHEDULES
    // =====================================

    scheduleTableBody.addEventListener("click", function (event) {

        const editButton = event.target.closest(".edit-schedule");
        const deleteButton = event.target.closest(".delete-schedule");

        if (editButton) {

            const id = Number(editButton.dataset.id);

            const schedule = schedules.find(function (item) {
                return item.id === id;
            });

            if (!schedule) return;

            document.getElementById("scheduleId").value = schedule.id;
            document.getElementById("activityName").value = schedule.activity;
            document.getElementById("scheduleDate").value = schedule.date;
            document.getElementById("scheduleTime").value = schedule.time;
            document.getElementById("scheduleLocation").value = schedule.location;

            populateTeamDropdown(schedule.team);

            document.getElementById("scheduleStatus").value = schedule.status;

            document.getElementById("scheduleModalTitle").textContent =
                "Edit Schedule";

            scheduleModal.show();

        }

        if (deleteButton) {

            const id = Number(deleteButton.dataset.id);

            const confirmed = confirm(
                "Are you sure you want to delete this schedule?"
            );

            if (!confirmed) return;

            schedules = schedules.filter(function (schedule) {
                return schedule.id !== id;
            });

            saveSchedules();
            renderSchedules();

        }

    });

    // =====================================
    // SEARCH SCHEDULES
    // =====================================

    scheduleSearch.addEventListener("input", renderSchedules);

    // =====================================
    // FILTER SCHEDULES
    // =====================================

    scheduleFilter.addEventListener("change", renderSchedules);

    // =====================================
    // INITIAL DISPLAY
    // =====================================

    populateTeamDropdown();
    renderSchedules();

    console.log("WorshipHub Schedules module loaded.");

});
