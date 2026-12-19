
/* =========================================
   WORSHIPHUB - MY ASSIGNMENTS
   Musician Assignment Viewer
   Chords Only + Automatic Transposition
   Demo Mode - LocalStorage
   ========================================= */

(function () {
    "use strict";

    const ASSIGNMENTS_KEY = "worshiphub_assignments";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const SONGS_KEY = "worshiphub_songs";
    const FONT_SIZE_KEY = "worshiphub_song_font_size";

    const SHARP_NOTES = [
        "C", "C#", "D", "D#", "E", "F",
        "F#", "G", "G#", "A", "A#", "B"
    ];

    const FLAT_NOTES = [
        "C", "Db", "D", "Eb", "E", "F",
        "Gb", "G", "Ab", "A", "Bb", "B"
    ];

    const FLAT_KEYS = ["F", "Bb", "Eb", "Ab", "Db", "Gb"];

    let currentUser = null;
    let assignments = [];
    let schedules = [];
    let songs = [];

    let currentAssignedSongs = [];
    let pendingSongId = null;
    let currentSong = null;

    let detailsModal = null;
    let soloSongModal = null;

    const assignmentsContainer = document.getElementById("assignmentsContainer");
    const searchInput = document.getElementById("assignmentSearch");
    const statusFilter = document.getElementById("assignmentStatusFilter");

    const songSelector = document.getElementById("assignedSongSelector");
    const songContent = document.getElementById("soloSongContent");
    const transposeSelector = document.getElementById("soloSongTransposeKey");
    const originalKeyDisplay = document.getElementById("soloSongKey");
    const displayKeyDisplay = document.getElementById("soloSongDisplayKey");

    let songFontSize = 1.15;

    // =========================================
    // HELPERS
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
            return "Date not available";
        }

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function formatTime(timeString) {
        if (!timeString) return "Time not available";

        const parts = timeString.split(":");

        if (parts.length !== 2) return timeString;

        const date = new Date();
        date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);

        return date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function isUpcoming(schedule) {
        const date = getLocalDate(schedule.date);

        if (!date) return false;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);

        return date >= today;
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

    function getAssignmentStatus(assignment, schedule) {
        if (assignment.status === "Completed") return "Completed";

        if (schedule && !isUpcoming(schedule)) return "Completed";

        return "Upcoming";
    }

    // =========================================
    // CHORD TRANSPOSITION ENGINE
    // =========================================

    function getNoteIndex(note) {
        const normalized = String(note || "").trim();

        const noteMap = {
            "C": 0,
            "B#": 0,
            "C#": 1,
            "Db": 1,
            "D": 2,
            "D#": 3,
            "Eb": 3,
            "E": 4,
            "Fb": 4,
            "E#": 5,
            "F": 5,
            "F#": 6,
            "Gb": 6,
            "G": 7,
            "G#": 8,
            "Ab": 8,
            "A": 9,
            "A#": 10,
            "Bb": 10,
            "B": 11,
            "Cb": 11
        };

        return Object.prototype.hasOwnProperty.call(noteMap, normalized)
            ? noteMap[normalized]
            : -1;
    }

    function getNoteName(index, targetKey) {
        const normalizedIndex = ((index % 12) + 12) % 12;
        const useFlats = FLAT_KEYS.includes(targetKey);

        return useFlats
            ? FLAT_NOTES[normalizedIndex]
            : SHARP_NOTES[normalizedIndex];
    }

    function transposeChordText(content, originalKey, targetKey) {
        const originalIndex = getNoteIndex(originalKey);
        const targetIndex = getNoteIndex(targetKey);

        if (originalIndex < 0 || targetIndex < 0) {
            return content;
        }

        const semitoneDifference =
            (targetIndex - originalIndex + 12) % 12;

        if (semitoneDifference === 0) {
            return content;
        }

        const chordPattern =
            /(^|[^A-Za-z0-9])([A-G](?:#|b)?)(maj7|maj9|maj|min7|min9|min|m7b5|m7|m9|m|dim7|dim|aug|sus2|sus4|sus|add9|7sus4|7|9|11|13|6|5)?(\/([A-G](?:#|b)?))?(?=$|[^A-Za-z0-9])/g;

        return String(content).replace(
            chordPattern,
            function (match, prefix, root, quality, slashPart, bass) {
                const rootIndex = getNoteIndex(root);

                if (rootIndex < 0) return match;

                const transposedRoot = getNoteName(
                    rootIndex + semitoneDifference,
                    targetKey
                );

                let transposedBass = "";

                if (bass) {
                    const bassIndex = getNoteIndex(bass);

                    if (bassIndex >= 0) {
                        transposedBass =
                            "/" + getNoteName(
                                bassIndex + semitoneDifference,
                                targetKey
                            );
                    }
                }

                return prefix +
                    transposedRoot +
                    (quality || "") +
                    transposedBass;
            }
        );
    }

    function renderTransposedChords() {
        if (!currentSong) return;

        const originalKey = currentSong.key || "";
        const selectedKey = transposeSelector.value || originalKey;

        const originalContent = currentSong.chordContent || "";

        originalKeyDisplay.textContent = originalKey || "Not specified";
        displayKeyDisplay.textContent = selectedKey || "Not specified";

        if (!originalContent.trim()) {
            songContent.textContent =
                "No chord arrangement has been added to this song yet.";
            return;
        }

        if (!originalKey || !selectedKey) {
            songContent.textContent = originalContent;
            return;
        }

        songContent.textContent = transposeChordText(
            originalContent,
            originalKey,
            selectedKey
        );
    }

    // =========================================
    // LOAD DATA
    // =========================================

    function loadData() {
        try {
            assignments = JSON.parse(
                localStorage.getItem(ASSIGNMENTS_KEY) || "[]"
            );

            schedules = JSON.parse(
                localStorage.getItem(SCHEDULES_KEY) || "[]"
            );

            songs = JSON.parse(
                localStorage.getItem(SONGS_KEY) || "[]"
            );

            if (!Array.isArray(assignments)) assignments = [];
            if (!Array.isArray(schedules)) schedules = [];
            if (!Array.isArray(songs)) songs = [];

        } catch (error) {
            console.error("Unable to load assignment data:", error);

            assignments = [];
            schedules = [];
            songs = [];
        }
    }

    // =========================================
    // FONT SIZE SETTINGS
    // =========================================

    function loadSongFontSize() {
        const savedSize = Number(localStorage.getItem(FONT_SIZE_KEY));

        if (
            Number.isFinite(savedSize) &&
            savedSize >= 0.85 &&
            savedSize <= 2
        ) {
            songFontSize = savedSize;
        } else {
            songFontSize = 1.15;
        }

        updateSongFontSize();
    }

    function updateSongFontSize() {
        songContent.style.fontSize = songFontSize + "rem";
    }

    function changeSongFontSize(amount) {
        songFontSize = Math.min(
            2,
            Math.max(
                0.85,
                Math.round((songFontSize + amount) * 100) / 100
            )
        );

        localStorage.setItem(FONT_SIZE_KEY, String(songFontSize));
        updateSongFontSize();
    }

    // =========================================
    // GET CURRENT USER ASSIGNMENTS
    // =========================================

    function isMyAssignment(assignment) {
        if (!currentUser) return false;

        if (currentUser.memberId && assignment.memberId) {
            return String(assignment.memberId) ===
                String(currentUser.memberId);
        }

        return String(assignment.memberEmail || "").toLowerCase() ===
            String(currentUser.email || "").toLowerCase();
    }

    function getMyAssignments() {
        return assignments.filter(isMyAssignment);
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics(myAssignments) {
        let upcomingCount = 0;
        const assignedSongIds = new Set();

        myAssignments.forEach(function (assignment) {
            const schedule = getSchedule(assignment.scheduleId);

            if (getAssignmentStatus(assignment, schedule) === "Upcoming") {
                upcomingCount++;
            }

            (assignment.songIds || []).forEach(function (songId) {
                assignedSongIds.add(String(songId));
            });
        });

        document.getElementById("totalAssignments").textContent =
            myAssignments.length;

        document.getElementById("upcomingAssignments").textContent =
            upcomingCount;

        document.getElementById("totalAssignedSongs").textContent =
            assignedSongIds.size;
    }

    // =========================================
    // RENDER ASSIGNMENTS
    // =========================================

    function renderAssignments() {
        const myAssignments = getMyAssignments();

        updateStatistics(myAssignments);

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredAssignments = myAssignments.filter(function (assignment) {
            const schedule = getSchedule(assignment.scheduleId);

            const assignmentStatus = getAssignmentStatus(
                assignment,
                schedule
            );

            const assignedSongs = (assignment.songIds || [])
                .map(getSong)
                .filter(Boolean);

            const searchableText = [
                schedule ? schedule.activity : "",
                schedule ? schedule.location : "",
                assignment.musicalPart,
                ...assignedSongs.map(song => song.title),
                ...assignedSongs.map(song => song.artist)
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus === "all" ||
                assignmentStatus === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        document.getElementById("assignmentCount").textContent =
            filteredAssignments.length +
            (filteredAssignments.length === 1
                ? " assignment"
                : " assignments");

        if (filteredAssignments.length === 0) {
            assignmentsContainer.innerHTML = `
                <div class="col-12">
                    <div class="card border-0 shadow-sm text-center py-5">
                        <div class="card-body">
                            <i class="bi bi-calendar-x fs-1 text-muted"></i>
                            <h5 class="fw-bold mt-3">No Assignments Found</h5>
                            <p class="text-muted mb-0">
                                No assignments match your search or selected filter.
                            </p>
                        </div>
                    </div>
                </div>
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

        assignmentsContainer.innerHTML = filteredAssignments.map(function (assignment) {
            const schedule = getSchedule(assignment.scheduleId);

            const activity = schedule
                ? schedule.activity
                : "Schedule Not Available";

            const date = schedule
                ? formatDate(schedule.date)
                : "Date not available";

            const time = schedule
                ? formatTime(schedule.time)
                : "Time not available";

            const location = schedule
                ? schedule.location || "Location not available"
                : "Location not available";

            const status = getAssignmentStatus(assignment, schedule);

            const badgeClass = status === "Completed"
                ? "bg-secondary"
                : "bg-success";

            const assignedSongs = (assignment.songIds || [])
                .map(getSong)
                .filter(Boolean);

            const songList = assignedSongs.length
                ? assignedSongs.map(function (song) {
                    return `
                        <span class="badge bg-light text-dark border me-1 mb-1">
                            <i class="bi bi-music-note me-1"></i>
                            ${escapeHTML(song.title)}
                        </span>
                    `;
                }).join("")
                : `<span class="small text-muted">No songs assigned</span>`;

            return `
                <div class="col-lg-6">
                    <div class="card border-0 shadow-sm h-100">
                        <div class="card-body p-4">

                            <div class="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <span class="small text-muted">Worship Activity</span>
                                    <h5 class="fw-bold mt-1 mb-0">
                                        ${escapeHTML(activity)}
                                    </h5>
                                </div>

                                <span class="badge ${badgeClass}">
                                    ${escapeHTML(status)}
                                </span>
                            </div>

                            <div class="mb-2">
                                <i class="bi bi-calendar3 text-muted me-2"></i>
                                ${escapeHTML(date)}
                            </div>

                            <div class="mb-2">
                                <i class="bi bi-clock text-muted me-2"></i>
                                ${escapeHTML(time)}
                            </div>

                            <div class="mb-3">
                                <i class="bi bi-geo-alt text-muted me-2"></i>
                                ${escapeHTML(location)}
                            </div>

                            <hr>

                            <div class="mb-3">
                                <span class="small text-muted d-block mb-1">
                                    Your Musical Part
                                </span>

                                <span class="badge text-bg-primary">
                                    <i class="bi bi-music-note-beamed me-1"></i>
                                    ${escapeHTML(assignment.musicalPart || "Not specified")}
                                </span>
                            </div>

                            <div class="mb-3">
                                <span class="small text-muted d-block mb-2">
                                    Assigned Songs
                                </span>
                                ${songList}
                            </div>

                            <button type="button"
                                class="btn btn-outline-primary btn-sm view-assignment-btn"
                                data-assignment-id="${escapeHTML(assignment.id)}">
                                <i class="bi bi-eye me-1"></i>
                                View Details
                            </button>

                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // =========================================
    // RENDER ASSIGNMENT DETAILS
    // =========================================

    function viewAssignmentDetails(assignmentId) {
        const assignment = assignments.find(function (item) {
            return String(item.id) === String(assignmentId);
        });

        if (!assignment || !isMyAssignment(assignment)) return;

        currentAssignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        const schedule = getSchedule(assignment.scheduleId);

        document.getElementById("detailActivity").textContent =
            schedule ? schedule.activity : "Schedule Not Available";

        document.getElementById("detailDate").textContent =
            schedule
                ? formatDate(schedule.date) + " at " + formatTime(schedule.time)
                : "Date and time not available";

        document.getElementById("detailLocation").textContent =
            schedule ? schedule.location || "Not available" : "Not available";

        document.getElementById("detailPart").textContent =
            assignment.musicalPart || "Not specified";

        document.getElementById("detailStatus").textContent =
            getAssignmentStatus(assignment, schedule);

        document.getElementById("detailNotes").textContent =
            assignment.notes || "No additional notes.";

        const detailSongs = document.getElementById("detailSongs");

        if (currentAssignedSongs.length === 0) {
            detailSongs.innerHTML = `
                <p class="text-muted small mb-0">No songs assigned.</p>
            `;
        } else {
            detailSongs.innerHTML = currentAssignedSongs.map(function (song) {
                return `
                    <button type="button"
                        class="btn btn-light border w-100 text-start mb-2 assigned-song-btn"
                        data-song-id="${escapeHTML(song.id)}">

                        <span class="fw-semibold d-block">
                            <i class="bi bi-music-note-beamed me-2"></i>
                            ${escapeHTML(song.title)}
                        </span>

                        <span class="small text-muted">
                            ${escapeHTML(song.artist || "Unknown Artist")}
                        </span>

                    </button>
                `;
            }).join("");
        }

        renderSongSelector();
        detailsModal.show();
    }

    // =========================================
    // SONG SELECTOR
    // =========================================

    function renderSongSelector() {
        if (currentAssignedSongs.length === 0) {
            songSelector.innerHTML = `<option value="">No songs available</option>`;
            songSelector.disabled = true;
            return;
        }

        songSelector.disabled = false;

        songSelector.innerHTML = `
            <option value="">Choose a song to open</option>
            ${currentAssignedSongs.map(function (song) {
                return `
                    <option value="${escapeHTML(song.id)}">
                        ${escapeHTML(song.title)}
                    </option>
                `;
            }).join("")}
        `;
    }

    // =========================================
    // OPEN SOLO SONG VIEWER
    // =========================================

    function openSongViewer(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        pendingSongId = songId;
        detailsModal.hide();
    }

    // =========================================
    // DISPLAY CHORDS ONLY
    // =========================================

    function displaySoloSong(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        currentSong = song;

        document.getElementById("soloSongTitle").textContent =
            song.title || "Untitled Song";

        document.getElementById("soloSongArtist").textContent =
            song.artist || "Unknown Artist";

        document.getElementById("soloSongTempo").textContent =
            song.tempo ? song.tempo + " BPM" : "Not specified";

        document.getElementById("soloSongFormat").textContent =
            "Chords Only";

        const originalKey = song.key || "";

        transposeSelector.value = originalKey;

        if (!transposeSelector.value) {
            transposeSelector.value = "";
        }

        renderTransposedChords();

        loadSongFontSize();

        const scrollArea = document.getElementById("soloSongScrollArea");
        scrollArea.scrollTop = 0;
        scrollArea.scrollLeft = 0;

        soloSongModal.show();
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {
        searchInput.addEventListener("input", renderAssignments);
        statusFilter.addEventListener("change", renderAssignments);

        assignmentsContainer.addEventListener("click", function (event) {
            const button = event.target.closest(".view-assignment-btn");
            if (!button) return;

            viewAssignmentDetails(button.dataset.assignmentId);
        });

        songSelector.addEventListener("change", function () {
            if (!songSelector.value) return;
            openSongViewer(songSelector.value);
        });

        document.getElementById("detailSongs").addEventListener(
            "click",
            function (event) {
                const button = event.target.closest(".assigned-song-btn");
                if (!button) return;

                openSongViewer(button.dataset.songId);
            }
        );

        document.getElementById("assignmentDetailsModal").addEventListener(
            "hidden.bs.modal",
            function () {
                if (!pendingSongId) return;

                const selectedSongId = pendingSongId;
                pendingSongId = null;

                displaySoloSong(selectedSongId);
            }
        );

        document.getElementById("soloSongModal").addEventListener(
            "hidden.bs.modal",
            function () {
                currentSong = null;
                detailsModal.show();
            }
        );

        transposeSelector.addEventListener("change", renderTransposedChords);

        document.getElementById("resetSongKey").addEventListener(
            "click",
            function () {
                if (!currentSong) return;

                transposeSelector.value = currentSong.key || "";
                renderTransposedChords();
            }
        );

        document.getElementById("decreaseSongFont").addEventListener(
            "click",
            function () {
                changeSongFontSize(-0.1);
            }
        );

        document.getElementById("increaseSongFont").addEventListener(
            "click",
            function () {
                changeSongFontSize(0.1);
            }
        );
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

            if (currentUser.role !== "musician") {
                if (currentUser.role === "admin") {
                    window.location.href = "admin-dashboard.html";
                } else if (currentUser.role === "singer") {
                    window.location.href = "singer-assignments.html";
                } else {
                    window.location.href = "index.html";
                }

                return;
            }

            document.getElementById("userName").textContent =
                currentUser.name || "Musician";

            document.getElementById("userEmail").textContent =
                currentUser.email || "Musician";

            detailsModal = new bootstrap.Modal(
                document.getElementById("assignmentDetailsModal")
            );

            soloSongModal = new bootstrap.Modal(
                document.getElementById("soloSongModal")
            );

            loadData();
            loadSongFontSize();
            initializeEvents();
            renderAssignments();

        } catch (error) {
            console.error("My Assignments initialization error:", error);

            assignmentsContainer.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-danger">
                        Unable to load your assignments. Please refresh the page.
                    </div>
                </div>
            `;
        }
    }

    document.addEventListener("DOMContentLoaded", initialize);

})();
