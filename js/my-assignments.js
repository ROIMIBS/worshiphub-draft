
/* =========================================
   WORSHIPHUB - MY ASSIGNMENTS
   Musician Assignment Viewer
   Song Library-Style Full-Screen Viewer
   Lyrics / Lyrics with Chords
   Automatic Chord Transposition
   YouTube Embedded Video
   Weekly Worship Team Lineup
   Font Size Controls
   Demo Mode - LocalStorage
   ========================================= */

(function () {
    "use strict";

    const escapeHTML = window.WorshipHub.escapeHTML;

    // =========================================
    // STORAGE KEYS
    // =========================================

    const ASSIGNMENTS_KEY = "worshiphub_assignments";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const SONGS_KEY = "worshiphub_songs";
    const MEMBERS_KEY = "worshiphub_members";
    const FONT_SIZE_KEY = "worshiphub_song_font_size";

    // =========================================
    // MUSICAL NOTES
    // =========================================

    const SHARP_NOTES = [
        "C", "C#", "D", "D#", "E", "F",
        "F#", "G", "G#", "A", "A#", "B"
    ];

    const FLAT_NOTES = [
        "C", "Db", "D", "Eb", "E", "F",
        "Gb", "G", "Ab", "A", "Bb", "B"
    ];

    const FLAT_KEYS = ["F", "Bb", "Eb", "Ab", "Db", "Gb"];

    const KEY_OPTIONS = [
        "C", "C#", "Db", "D", "D#", "Eb",
        "E", "F", "F#", "Gb", "G", "G#",
        "Ab", "A", "A#", "Bb", "B"
    ];

    const INSTRUMENTS = [
        "LEAD GUITARIST",
        "RHYTHM GUITARIST",
        "BASS",
        "KEYBOARDIST",
        "ACOUSTIC",
        "DRUMMER"
    ];

    // =========================================
    // APPLICATION STATE
    // =========================================

    let currentUser = null;

    let assignments = [];
    let schedules = [];
    let songs = [];
    let members = [];

    let currentAssignedSongs = [];
    let currentAssignment = null;
    let currentSong = null;

    let pendingSongId = null;
    let currentDisplayMode = "chords";
    let songFontSize = 1.15;

    let detailsModal = null;
    let soloSongModal = null;

    // =========================================
    // HTML ELEMENT HELPER
    // =========================================

    const $ = function (id) {
        return document.getElementById(id);
    };

    const assignmentsContainer = $("assignmentsContainer");
    const searchInput = $("assignmentSearch");
    const statusFilter = $("assignmentStatusFilter");
    const songSelector = $("assignedSongSelector");

    const songContent = $("soloSongContent");
    const songTitle = $("soloSongTitle");
    const songArtist = $("soloSongArtist");
    const songFormat = $("soloSongFormat");

    const originalKeyDisplay = $("soloSongKey");
    const displayKeyDisplay = $("soloSongDisplayKey");
    const songTempo = $("soloSongTempo");

    const transposeSelector = $("soloSongTransposeKey");
    const transposeControls = $("soloSongTransposeControls");

    const lyricsButton = $("soloSongLyricsButton");
    const chordsButton = $("soloSongChordsButton");

    const videoContainer =
        $("soloSongYouTubeContainer") ||
        $("soloSongVideoContainer");

    // The outer viewer body scrolls; #soloSongScrollArea is the song sheet.
    const scrollArea =
        $("soloSongBody") ||
        $("soloSongScrollArea");

    // =========================================
    // GENERAL HELPERS
    // =========================================

    function getLocalDate(dateString) {
        if (!dateString) return null;

        const parts = String(dateString).split("-").map(Number);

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

        const parts = String(timeString).split(":");

        if (parts.length !== 2) return timeString;

        const date = new Date();

        date.setHours(
            Number(parts[0]),
            Number(parts[1]),
            0,
            0
        );

        return date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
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

    function isUpcoming(schedule) {
        if (!schedule || !schedule.date) return false;

        const date = getLocalDate(schedule.date);

        if (!date) return false;

        const today = new Date();

        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);

        return date >= today;
    }

    function getAssignmentStatus(assignment, schedule) {
        const status = String(assignment.status || "").toLowerCase();

        if (status === "cancelled" || status === "canceled") {
            return "Cancelled";
        }

        if (status === "completed") {
            return "Completed";
        }

        if (schedule && !isUpcoming(schedule)) {
            return "Completed";
        }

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
            /(^|[^A-Za-z0-9])([A-G](?:#|b)?)(7sus4|maj7|maj9|maj|min7|min9|min|m7b5|m7|m9|m|dim7|dim|aug|sus2|sus4|sus|add9|7|9|11|13|6|5)?(\/([A-G](?:#|b)?))?(?=$|[^A-Za-z0-9])/g;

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

    // =========================================
    // LOAD DATA
    // =========================================

    function loadData() {
        const readList = function (key) {
            const value = window.WorshipHub.readJSON(key, []);
            return Array.isArray(value) ? value : [];
        };

        assignments = readList(ASSIGNMENTS_KEY);
        schedules = readList(SCHEDULES_KEY);
        songs = readList(SONGS_KEY);
        members = readList(MEMBERS_KEY);
    }

    // =========================================
    // CURRENT USER ASSIGNMENTS
    // =========================================

    function isMyAssignment(assignment) {
        if (!currentUser) return false;

        const myMemberId = currentUser.memberId
            ? String(currentUser.memberId)
            : "";

        const assignmentMemberId = assignment.memberId
            ? String(assignment.memberId)
            : "";

        if (
            myMemberId &&
            assignmentMemberId &&
            myMemberId === assignmentMemberId
        ) {
            return true;
        }

        const myEmail = String(currentUser.email || "").toLowerCase();
        const assignmentEmail =
            String(assignment.memberEmail || "").toLowerCase();

        return Boolean(myEmail) && myEmail === assignmentEmail;
    }

    function getMyAssignments() {
        return assignments.filter(isMyAssignment);
    }

    // =========================================
    // WEEKLY WORSHIP TEAM LINEUP
    // =========================================

    function getMember(memberId) {
        if (!memberId) return null;

        return members.find(function (member) {
            return String(member.id) === String(memberId);
        }) || null;
    }

    function getLineupSearchText(lineup) {
        if (!lineup || typeof lineup !== "object") {
            return [];
        }

        const backupIds = Array.isArray(lineup.backupSingerIds)
            ? lineup.backupSingerIds
            : [];

        const musicians = lineup.musicians || {};

        const ids = [
            lineup.worshipLeadId,
            ...backupIds,
            ...Object.values(musicians)
        ].filter(Boolean);

        return ids.map(function (id) {
            const member = getMember(id);
            return member ? member.name || "" : "";
        });
    }

    function renderWeeklyLineup(lineup) {
        if (!lineup || typeof lineup !== "object") {
            return "";
        }

        const worshipLead = getMember(lineup.worshipLeadId);

        const backupIds = Array.isArray(lineup.backupSingerIds)
            ? lineup.backupSingerIds
            : [];

        const backupMembers = backupIds
            .map(getMember)
            .filter(function (member) {
                return member && member.name;
            });

        const musicians = lineup.musicians || {};

        const assignedMusicians = INSTRUMENTS
            .map(function (instrument) {
                const member = getMember(musicians[instrument]);

                if (!member || !member.name) {
                    return null;
                }

                return {
                    instrument: instrument,
                    name: member.name
                };
            })
            .filter(Boolean);

        const hasLead = Boolean(
            worshipLead && worshipLead.name
        );

        const hasSingers = hasLead || backupMembers.length > 0;
        const hasMusicians = assignedMusicians.length > 0;

        if (!hasSingers && !hasMusicians) {
            return "";
        }

        const singerHTML = `
            ${hasLead ? `
                <div class="d-flex align-items-center gap-3">
                    <div
                        class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style="
                            width: 38px;
                            height: 38px;
                            background: rgba(214, 90, 40, 0.10);
                        "
                    >
                        <i class="bi bi-mic-fill text-primary"></i>
                    </div>

                    <div class="min-w-0">
                        <div class="small text-muted fw-semibold">
                            Worship Lead
                        </div>

                        <div class="fw-semibold text-break">
                            ${escapeHTML(worshipLead.name)}
                        </div>
                    </div>
                </div>
            ` : ""}

            ${backupMembers.length > 0 ? `
                <div class="${hasLead ? "mt-3" : ""}">
                    <div class="small text-muted fw-semibold mb-2">
                        Backup Singers
                    </div>

                    <div class="d-flex flex-wrap gap-2">
                        ${backupMembers.map(function (member) {
                            return `
                                <span class="badge rounded-pill bg-light text-dark border fw-medium px-3 py-2">
                                    <i class="bi bi-person-fill me-1 text-muted"></i>
                                    ${escapeHTML(member.name)}
                                </span>
                            `;
                        }).join("")}
                    </div>
                </div>
            ` : ""}
        `;

        const musicianHTML = assignedMusicians.map(function (item) {
            return `
                <div class="col-12 col-sm-6">
                    <div class="h-100 rounded-3 border bg-white px-3 py-2">

                        <div class="small text-muted fw-semibold mb-1">
                            ${escapeHTML(item.instrument)}
                        </div>

                        <div class="fw-semibold text-break">
                            <i class="bi bi-person-fill me-1 text-muted"></i>
                            ${escapeHTML(item.name)}
                        </div>

                    </div>
                </div>
            `;
        }).join("");

        return `
            <div class="border rounded-3 p-3 mb-3 bg-light">

                <div class="d-flex align-items-center gap-2 fw-bold mb-3">
                    <i class="bi bi-people-fill text-primary"></i>
                    <span>Weekly Worship Team Lineup</span>
                </div>

                ${hasSingers ? `
                    <div class="mb-3">

                        <div
                            class="small text-uppercase text-muted fw-bold mb-2"
                            style="letter-spacing: .04em;"
                        >
                            Worship Leadership
                        </div>

                        <div class="rounded-3 border bg-white p-3">
                            ${singerHTML}
                        </div>

                    </div>
                ` : ""}

                ${hasMusicians ? `
                    <div>

                        <div
                            class="small text-uppercase text-muted fw-bold mb-2"
                            style="letter-spacing: .04em;"
                        >
                            Musicians
                        </div>

                        <div class="row g-2">
                            ${musicianHTML}
                        </div>

                    </div>
                ` : ""}

            </div>
        `;
    }

    // =========================================
    // FONT SIZE CONTROLS
    // =========================================

    function loadSongFontSize() {
        const savedSize = Number(
            localStorage.getItem(FONT_SIZE_KEY)
        );

        if (
            Number.isFinite(savedSize) &&
            savedSize >= 0.85 &&
            savedSize <= 2.5
        ) {
            songFontSize = savedSize;
        } else {
            songFontSize = 1.15;
        }

        updateSongFontSize();
    }

    function updateSongFontSize() {
        if (!songContent) return;

        songContent.style.fontSize =
            songFontSize + "rem";
    }

    function changeSongFontSize(amount) {
        songFontSize = Math.min(
            2.5,
            Math.max(
                0.85,
                Math.round((songFontSize + amount) * 100) / 100
            )
        );

        localStorage.setItem(
            FONT_SIZE_KEY,
            String(songFontSize)
        );

        updateSongFontSize();
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics(myAssignments) {
        let upcomingCount = 0;

        const assignedSongIds = new Set();

        myAssignments.forEach(function (assignment) {
            const schedule = getSchedule(assignment.scheduleId);

            if (
                getAssignmentStatus(assignment, schedule) === "Upcoming"
            ) {
                upcomingCount++;
            }

            (assignment.songIds || []).forEach(function (songId) {
                assignedSongIds.add(String(songId));
            });
        });

        const totalElement = $("totalAssignments");
        const upcomingElement = $("upcomingAssignments");
        const totalSongsElement = $("totalAssignedSongs");

        if (totalElement) {
            totalElement.textContent = myAssignments.length;
        }

        if (upcomingElement) {
            upcomingElement.textContent = upcomingCount;
        }

        if (totalSongsElement) {
            totalSongsElement.textContent = assignedSongIds.size;
        }
    }

    // =========================================
    // RENDER ASSIGNMENTS
    // =========================================

    function renderAssignments() {
        if (!assignmentsContainer) return;

        const myAssignments = getMyAssignments();

        updateStatistics(myAssignments);

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const selectedStatus = statusFilter
            ? statusFilter.value
            : "all";

        const filteredAssignments = myAssignments.filter(
            function (assignment) {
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
                    assignment.notes,
                    ...assignedSongs.map(song => song.title),
                    ...assignedSongs.map(song => song.artist),
                    ...getLineupSearchText(assignment.teamLineup)
                ].join(" ").toLowerCase();

                const matchesSearch =
                    searchableText.includes(searchTerm);

                const matchesStatus =
                    selectedStatus === "all" ||
                    assignmentStatus.toLowerCase() ===
                    selectedStatus.toLowerCase();

                return matchesSearch && matchesStatus;
            }
        );

        const assignmentCount = $("assignmentCount");

        if (assignmentCount) {
            assignmentCount.textContent =
                filteredAssignments.length +
                (filteredAssignments.length === 1
                    ? " assignment"
                    : " assignments");
        }

        if (filteredAssignments.length === 0) {
            assignmentsContainer.innerHTML = `
                <div class="col-12">
                    <div class="card border-0 shadow-sm text-center py-5">
                        <div class="card-body">

                            <i class="bi bi-calendar-x fs-1 text-muted"></i>

                            <h5 class="fw-bold mt-3">
                                No Assignments Found
                            </h5>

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

                    const status = getAssignmentStatus(
                        assignment,
                        schedule
                    );

                    const badgeClass = status === "Completed"
                        ? "bg-secondary"
                        : status === "Cancelled"
                            ? "bg-danger"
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
                        : `
                            <span class="small text-muted">
                                No songs assigned
                            </span>
                        `;

                    return `
                        <div class="col-lg-6">
                            <div class="card border-0 shadow-sm h-100">
                                <div class="card-body p-4">

                                    <div class="d-flex justify-content-between align-items-start mb-3">
                                        <div>
                                            <span class="small text-muted">
                                                Worship Activity
                                            </span>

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

                                    ${renderWeeklyLineup(assignment.teamLineup)}

                                    <button
                                        type="button"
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
    // ASSIGNMENT DETAILS
    // =========================================

    function viewAssignmentDetails(assignmentId) {
        const assignment = assignments.find(function (item) {
            return String(item.id) === String(assignmentId);
        });

        if (!assignment || !isMyAssignment(assignment)) return;

        currentAssignment = assignment;

        currentAssignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        const schedule = getSchedule(assignment.scheduleId);

        const detailActivity = $("detailActivity");
        const detailDate = $("detailDate");
        const detailLocation = $("detailLocation");
        const detailPart = $("detailPart");
        const detailStatus = $("detailStatus");
        const detailNotes = $("detailNotes");

        if (detailActivity) {
            detailActivity.textContent = schedule
                ? schedule.activity
                : "Schedule Not Available";
        }

        if (detailDate) {
            detailDate.textContent = schedule
                ? formatDate(schedule.date) + " at " + formatTime(schedule.time)
                : "Date and time not available";
        }

        if (detailLocation) {
            detailLocation.textContent = schedule
                ? schedule.location || "Not available"
                : "Not available";
        }

        if (detailPart) {
            detailPart.textContent =
                assignment.musicalPart || "Not specified";
        }

        if (detailStatus) {
            detailStatus.textContent =
                getAssignmentStatus(assignment, schedule);
        }

        if (detailNotes) {
            detailNotes.textContent =
                assignment.notes || "No additional notes.";
        }

        // WEEKLY LINEUP
        const lineupContainer = $("weeklyLineupContainer");

        if (lineupContainer) {
            lineupContainer.innerHTML =
                renderWeeklyLineup(assignment.teamLineup) || `
                    <p class="text-muted small mb-0">
                        No lineup information available.
                    </p>
                `;
        }

        // ASSIGNED SONGS
        const detailSongs = $("detailSongs");

        if (detailSongs) {
            if (currentAssignedSongs.length === 0) {
                detailSongs.innerHTML = `
                    <p class="text-muted small mb-0">
                        No songs assigned.
                    </p>
                `;
            } else {
                detailSongs.innerHTML =
                    currentAssignedSongs.map(function (song) {
                        return `
                            <button
                                type="button"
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
        }

        renderSongSelector();

        pendingSongId = null;

        if (detailsModal) {
            detailsModal.show();
        }
    }

    // =========================================
    // ASSIGNED SONG SELECTOR
    // =========================================

    function renderSongSelector() {
        if (!songSelector) return;

        if (currentAssignedSongs.length === 0) {
            songSelector.innerHTML = `
                <option value="">No songs available</option>
            `;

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
    // OPEN SONG VIEWER
    // =========================================

    function openSongViewer(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song || !detailsModal) return;

        pendingSongId = String(songId);

        detailsModal.hide();
    }

    // =========================================
    // TRANSPOSE KEY OPTIONS
    // =========================================

    function prepareTransposeOptions() {
        if (!transposeSelector) return;

        const existingOptions = Array.from(
            transposeSelector.options
        );

        const hasValidOptions = existingOptions.some(function (option) {
            return getNoteIndex(option.value) >= 0;
        });

        if (hasValidOptions) return;

        transposeSelector.innerHTML = `
            <option value="">Original</option>
            ${KEY_OPTIONS.map(function (key) {
                return `<option value="${key}">${key}</option>`;
            }).join("")}
        `;
    }

    // =========================================
    // DISPLAY MODE
    // =========================================

    function setDisplayMode(mode) {
        if (!currentSong || !songContent) return;

        currentDisplayMode = mode === "lyrics"
            ? "lyrics"
            : "chords";

        const isLyricsOnly =
            currentDisplayMode === "lyrics";

        if (lyricsButton) {
            lyricsButton.classList.toggle("active", isLyricsOnly);
            lyricsButton.classList.toggle("btn-secondary", isLyricsOnly);
            lyricsButton.classList.toggle("btn-outline-secondary", !isLyricsOnly);

            lyricsButton.setAttribute(
                "aria-pressed",
                String(isLyricsOnly)
            );
        }

        if (chordsButton) {
            chordsButton.classList.toggle("active", !isLyricsOnly);
            chordsButton.classList.toggle("btn-secondary", !isLyricsOnly);
            chordsButton.classList.toggle("btn-outline-secondary", isLyricsOnly);

            chordsButton.setAttribute(
                "aria-pressed",
                String(!isLyricsOnly)
            );
        }

        if (transposeControls) {
            transposeControls.hidden = isLyricsOnly;
            transposeControls.classList.toggle("d-none", isLyricsOnly);
        }

        if (transposeSelector) {
            transposeSelector.disabled = isLyricsOnly;
        }

        if (songFormat) {
            songFormat.textContent = isLyricsOnly
                ? "Lyrics Only"
                : "Lyrics with Chords";
        }

        renderCurrentSongContent();

        if (scrollArea) {
            scrollArea.scrollTop = 0;
            scrollArea.scrollLeft = 0;
        }
    }

    // =========================================
    // SONG CONTENT
    // =========================================

    function getLyricsContent(song) {
        return String(song.lyrics || "");
    }

    function getChordContent(song) {
        return String(song.chordContent || "");
    }

    function renderCurrentSongContent() {
        if (!currentSong || !songContent) return;

        if (currentDisplayMode === "lyrics") {
            const lyrics = getLyricsContent(currentSong);

            songContent.textContent = lyrics.trim()
                ? lyrics
                : "No lyrics have been added to this song yet.";

            return;
        }

        renderTransposedChords();
    }

    // =========================================
    // TRANSPOSE DISPLAYED CHORDS
    // =========================================

    function renderTransposedChords() {
        if (!currentSong || !songContent) return;

        const originalKey = currentSong.key || "";

        const selectedKey = transposeSelector
            ? transposeSelector.value || originalKey
            : originalKey;

        const originalContent = getChordContent(currentSong);

        if (originalKeyDisplay) {
            originalKeyDisplay.textContent =
                originalKey || "Not specified";
        }

        if (displayKeyDisplay) {
            displayKeyDisplay.textContent =
                selectedKey || "Not specified";
        }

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
    // YOUTUBE VIDEO
    // =========================================

    function getYouTubeVideoId(url) {
        if (!url) return null;

        try {
            const parsedURL = new URL(url);

            const hostname = parsedURL.hostname
                .replace(/^www\./, "")
                .toLowerCase();

            if (hostname === "youtu.be") {
                return parsedURL.pathname
                    .split("/")
                    .filter(Boolean)[0] || null;
            }

            if (
                hostname === "youtube.com" ||
                hostname === "m.youtube.com" ||
                hostname === "music.youtube.com" ||
                hostname === "youtube-nocookie.com"
            ) {
                const videoId = parsedURL.searchParams.get("v");

                if (videoId) return videoId;

                const parts = parsedURL.pathname
                    .split("/")
                    .filter(Boolean);

                if (
                    ["embed", "shorts", "live"].includes(parts[0]) &&
                    parts[1]
                ) {
                    return parts[1];
                }
            }

        } catch (error) {
            return null;
        }

        return null;
    }

    function renderYouTubeVideo(song) {
        if (!videoContainer) return;

        videoContainer.innerHTML = "";
        videoContainer.style.display = "none";

        const videoURL =
            song.youtubeUrl || song.link || "";

        const videoId = getYouTubeVideoId(videoURL);

        if (!videoId) return;

        const wrapper = document.createElement("div");

        wrapper.className = "ratio ratio-16x9 mx-auto";
        wrapper.style.maxWidth = "800px";

        const iframe = document.createElement("iframe");

        iframe.src =
            "https://www.youtube-nocookie.com/embed/" +
            encodeURIComponent(videoId) +
            "?rel=0";

        iframe.title =
            (song.title || "Song") + " YouTube video";

        iframe.loading = "lazy";

        iframe.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

        iframe.allowFullscreen = true;

        iframe.referrerPolicy =
            "strict-origin-when-cross-origin";

        wrapper.appendChild(iframe);
        videoContainer.appendChild(wrapper);

        videoContainer.style.display = "block";
    }

    function stopYouTubeVideo() {
        if (!videoContainer) return;

        videoContainer.innerHTML = "";
        videoContainer.style.display = "none";
    }

    // =========================================
    // DISPLAY SOLO SONG
    // =========================================

    function displaySoloSong(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        currentSong = song;

        if (songTitle) {
            songTitle.textContent =
                song.title || "Untitled Song";
        }

        if (songArtist) {
            songArtist.textContent =
                song.artist || "Unknown Artist";
        }

        if (originalKeyDisplay) {
            originalKeyDisplay.textContent =
                song.key || "Not specified";
        }

        if (displayKeyDisplay) {
            displayKeyDisplay.textContent =
                song.key || "Not specified";
        }

        if (songTempo) {
            songTempo.textContent =
                song.tempo
                    ? song.tempo + " BPM"
                    : "Not specified";
        }

        // Prepare transpose dropdown.
        prepareTransposeOptions();

        // Reset dropdown to original key.
        if (transposeSelector) {
            if (
                song.key &&
                !Array.from(transposeSelector.options).some(function (option) {
                    return option.value === song.key;
                })
            ) {
                const option = document.createElement("option");

                option.value = song.key;
                option.textContent = song.key;

                transposeSelector.appendChild(option);
            }

            transposeSelector.value = song.key || "";
        }

        // Musician default: Lyrics with Chords.
        currentDisplayMode = "chords";

        // Load saved font size.
        loadSongFontSize();

        // Load YouTube video.
        renderYouTubeVideo(song);

        // Reset viewer scroll.
        if (scrollArea) {
            scrollArea.scrollTop = 0;
            scrollArea.scrollLeft = 0;
        }

        // Display default mode.
        setDisplayMode("chords");

        if (soloSongModal) {
            soloSongModal.show();
        }
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {

        // Search assignments.
        if (searchInput) {
            searchInput.addEventListener(
                "input",
                renderAssignments
            );
        }

        // Filter assignments.
        if (statusFilter) {
            statusFilter.addEventListener(
                "change",
                renderAssignments
            );
        }

        // View assignment details.
        if (assignmentsContainer) {
            assignmentsContainer.addEventListener(
                "click",
                function (event) {
                    const button = event.target.closest(
                        ".view-assignment-btn"
                    );

                    if (!button) return;

                    viewAssignmentDetails(
                        button.dataset.assignmentId
                    );
                }
            );
        }

        // Click assigned song.
        const detailSongs = $("detailSongs");

        if (detailSongs) {
            detailSongs.addEventListener(
                "click",
                function (event) {
                    const button = event.target.closest(
                        ".assigned-song-btn"
                    );

                    if (!button) return;

                    openSongViewer(button.dataset.songId);
                }
            );
        }

        // Select assigned song using dropdown.
        if (songSelector) {
            songSelector.addEventListener("change", function () {
                if (!songSelector.value) return;

                openSongViewer(songSelector.value);
            });
        }

        // Assignment details closes first,
        // then the song viewer opens.
        const assignmentDetailsElement =
            $("assignmentDetailsModal");

        if (assignmentDetailsElement) {
            assignmentDetailsElement.addEventListener(
                "hidden.bs.modal",
                function () {
                    if (!pendingSongId) return;

                    const selectedSongId = pendingSongId;

                    pendingSongId = null;

                    displaySoloSong(selectedSongId);
                }
            );
        }

        // Lyrics only.
        if (lyricsButton) {
            lyricsButton.addEventListener(
                "click",
                function () {
                    setDisplayMode("lyrics");
                }
            );
        }

        // Lyrics with chords.
        if (chordsButton) {
            chordsButton.addEventListener(
                "click",
                function () {
                    setDisplayMode("chords");
                }
            );
        }

        // Transpose key.
        if (transposeSelector) {
            transposeSelector.addEventListener(
                "change",
                function () {
                    if (currentDisplayMode !== "chords") return;

                    renderTransposedChords();
                }
            );
        }

        // Reset original key.
        const resetKeyButton = $("resetSongKey");

        if (resetKeyButton) {
            resetKeyButton.addEventListener(
                "click",
                function () {
                    if (!currentSong || !transposeSelector) return;

                    transposeSelector.value =
                        currentSong.key || "";

                    renderTransposedChords();
                }
            );
        }

        // Decrease font size.
        const decreaseFontButton = $("decreaseSongFont");

        if (decreaseFontButton) {
            decreaseFontButton.addEventListener(
                "click",
                function () {
                    changeSongFontSize(-0.1);
                }
            );
        }

        // Increase font size.
        const increaseFontButton = $("increaseSongFont");

        if (increaseFontButton) {
            increaseFontButton.addEventListener(
                "click",
                function () {
                    changeSongFontSize(0.1);
                }
            );
        }

        // Close song viewer and return to assignment details.
        const soloSongElement = $("soloSongModal");

        if (soloSongElement) {
            soloSongElement.addEventListener(
                "hidden.bs.modal",
                function () {
                    stopYouTubeVideo();

                    currentSong = null;

                    if (currentAssignment && detailsModal) {
                        detailsModal.show();
                    }
                }
            );
        }

        // Logout is handled once for every dashboard page by dashboard.js.
    }

    // =========================================
    // INITIALIZE MODULE
    // =========================================

    async function initialize() {
        if (!window.WorshipHubAuth) {
            window.location.href = "index.html";
            return;
        }

        if (!assignmentsContainer) {
            console.error("Assignments container was not found.");
            return;
        }

        try {
            currentUser =
                await window.WorshipHubAuth.getIdentity();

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

            // USER INFORMATION
            const userName = $("userName");

            if (userName) {
                userName.textContent =
                    currentUser.name || "Musician";
            }

            const userEmail = $("userEmail");

            if (userEmail) {
                userEmail.textContent =
                    currentUser.email || "Musician";
            }

            // BOOTSTRAP MODALS
            const detailsModalElement =
                $("assignmentDetailsModal");

            const soloSongModalElement =
                $("soloSongModal");

            if (!detailsModalElement || !soloSongModalElement) {
                throw new Error("Required modal elements were not found.");
            }

            detailsModal = new bootstrap.Modal(
                detailsModalElement
            );

            soloSongModal = new bootstrap.Modal(
                soloSongModalElement
            );

            // LOAD DATA
            loadData();

            // LOAD FONT SIZE
            loadSongFontSize();

            // PREPARE KEY OPTIONS
            prepareTransposeOptions();

            // REGISTER EVENTS
            initializeEvents();

            // DISPLAY ASSIGNMENTS
            renderAssignments();

            console.log(
                "WorshipHub My Assignments loaded successfully."
            );

        } catch (error) {
            console.error(
                "My Assignments initialization error:",
                error
            );

            assignmentsContainer.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-danger">
                        Unable to load your assignments.
                        Please refresh the page.
                    </div>
                </div>
            `;
        }
    }

    // =========================================
    // START APPLICATION
    // =========================================

    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

})();
