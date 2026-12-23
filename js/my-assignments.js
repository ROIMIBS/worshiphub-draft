
/* =========================================
   WORSHIPHUB - MY ASSIGNMENTS
   Musician Assignment Viewer
   Chords Only + Automatic Transposition
   YouTube Video Player
   Weekly Worship Team Lineup
   Demo Mode - LocalStorage
   ========================================= */

(function () {
    "use strict";

    // =========================================
    // STORAGE KEYS
    // =========================================

    const ASSIGNMENTS_KEY = "worshiphub_assignments";
    const SCHEDULES_KEY = "worshiphub_schedules";
    const SONGS_KEY = "worshiphub_songs";
    const MEMBERS_KEY = "worshiphub_members";
    const FONT_SIZE_KEY = "worshiphub_song_font_size";

    // =========================================
    // NOTE CONFIGURATION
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

    const INSTRUMENTS = [
        "LEAD GUITARIST",
        "RHYTHM GUITARIST",
        "BASS",
        "KEYBOARDIST",
        "ACOUSTIC",
        "DRUMMER"
    ];

    // =========================================
    // GLOBAL VARIABLES
    // =========================================

    let currentUser = null;

    let assignments = [];
    let schedules = [];
    let songs = [];
    let members = [];

    let currentAssignedSongs = [];
    let pendingSongId = null;
    let currentSong = null;

    let detailsModal = null;
    let soloSongModal = null;

    let songFontSize = 1.15;

    // =========================================
    // DOM ELEMENTS
    // =========================================

    const assignmentsContainer =
        document.getElementById("assignmentsContainer");

    const searchInput =
        document.getElementById("assignmentSearch");

    const statusFilter =
        document.getElementById("assignmentStatusFilter");

    const songSelector =
        document.getElementById("assignedSongSelector");

    const songContent =
        document.getElementById("soloSongContent");

    const transposeSelector =
        document.getElementById("soloSongTransposeKey");

    const originalKeyDisplay =
        document.getElementById("soloSongKey");

    const displayKeyDisplay =
        document.getElementById("soloSongDisplayKey");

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

    function getElement(id) {
        return document.getElementById(id);
    }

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

        if (parts.length !== 2) {
            return timeString;
        }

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

    function isUpcoming(schedule) {
        if (!schedule) return false;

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
        }) || null;
    }

    function getSong(songId) {
        return songs.find(function (song) {
            return String(song.id) === String(songId);
        }) || null;
    }

    function getMember(memberId) {
        if (!memberId) return null;

        return members.find(function (member) {
            return String(member.id) === String(memberId);
        }) || null;
    }

    function getAssignmentStatus(assignment, schedule) {
        if (assignment.status === "Cancelled") {
            return "Cancelled";
        }

        if (assignment.status === "Completed") {
            return "Completed";
        }

        if (schedule && !isUpcoming(schedule)) {
            return "Completed";
        }

        return "Upcoming";
    }

    function getBadgeClass(status) {
        if (status === "Completed") return "bg-secondary";
        if (status === "Cancelled") return "bg-danger";

        return "bg-success";
    }

    // =========================================
    // YOUTUBE VIDEO SUPPORT
    // =========================================

    function getYouTubeVideoId(value) {
        if (!value) return null;

        const input = String(value).trim();

        // Accept a raw YouTube video ID.
        if (/^[A-Za-z0-9_-]{11}$/.test(input)) {
            return input;
        }

        try {
            const url = new URL(
                /^https?:\/\//i.test(input)
                    ? input
                    : "https://" + input
            );

            const hostname = url.hostname
                .toLowerCase()
                .replace(/^www\./, "")
                .replace(/^m\./, "");

            let videoId = "";

            if (hostname === "youtu.be") {
                videoId = url.pathname.split("/").filter(Boolean)[0] || "";
            } else if (
                hostname === "youtube.com" ||
                hostname === "youtube-nocookie.com"
            ) {
                videoId =
                    url.searchParams.get("v") ||
                    url.pathname.match(
                        /^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/
                    )?.[1] ||
                    "";
            } else {
                return null;
            }

            return /^[A-Za-z0-9_-]{11}$/.test(videoId)
                ? videoId
                : null;

        } catch (error) {
            return null;
        }
    }

    function getYouTubeSource(song) {
        if (!song) return null;

        // Prefer the dedicated YouTube field.
        // Fall back to older field names if present.
        const possibleUrls = [
            song.youtubeUrl,
            song.youtubeLink,
            song.link
        ];

        for (const value of possibleUrls) {
            const videoId = getYouTubeVideoId(value);

            if (videoId) {
                return {
                    id: videoId,
                    watchUrl: "https://www.youtube.com/watch?v=" + videoId,
                    embedUrl: "https://www.youtube-nocookie.com/embed/" + videoId
                };
            }
        }

        return null;
    }

    function getYouTubeContainer() {
        if (!songContent) return null;

        let container = getElement("soloSongVideoContainer");

        if (container) return container;

        container = document.createElement("div");
        container.id = "soloSongVideoContainer";
        container.className = "mb-4";

        const wrapper = songContent.parentElement;

        if (wrapper) {
            wrapper.insertBefore(container, songContent);
        }

        return container;
    }

    function renderYouTubeVideo(song) {
        const container = getYouTubeContainer();

        if (!container) return;

        const youtube = getYouTubeSource(song);

        if (!youtube) {
            container.innerHTML = "";
            container.classList.add("d-none");
            return;
        }

        container.classList.remove("d-none");

        container.innerHTML = `
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <div class="fw-semibold">
                    <i class="bi bi-youtube text-danger me-2"></i>
                    YouTube Reference
                </div>

                <a
                    href="${escapeHTML(youtube.watchUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-outline-danger btn-sm"
                >
                    <i class="bi bi-box-arrow-up-right me-1"></i>
                    Open in YouTube
                </a>
            </div>

            <div class="ratio ratio-16x9 rounded-3 overflow-hidden bg-dark">
                <iframe
                    src="${escapeHTML(youtube.embedUrl)}"
                    title="${escapeHTML(song.title || "Song reference video")}"
                    loading="lazy"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen
                ></iframe>
            </div>
        `;
    }

    function stopYouTubeVideo() {
        const container = getElement("soloSongVideoContainer");

        if (container) {
            // Removing the iframe stops playback.
            container.innerHTML = "";
            container.classList.add("d-none");
        }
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
            /(^|[^A-Za-z0-9])([A-G](?:#|b)?)(maj7|maj9|maj|min7b5|m7b5|min7|min9|min|m7|m9|m|dim7|dim|aug|sus2|sus4|sus|add9|7sus4|7|9|11|13|6|5)?(\/([A-G](?:#|b)?))?(?=$|[^A-Za-z0-9])/g;

        return String(content).replace(
            chordPattern,
            function (match, prefix, root, quality, slashPart, bass) {
                const rootIndex = getNoteIndex(root);

                if (rootIndex < 0) {
                    return match;
                }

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

                return (
                    prefix +
                    transposedRoot +
                    (quality || "") +
                    transposedBass
                );
            }
        );
    }

    function renderTransposedChords() {
        if (!currentSong || !songContent) return;

        const originalKey = currentSong.key || "";

        const selectedKey =
            (transposeSelector && transposeSelector.value) ||
            originalKey;

        const originalContent = currentSong.chordContent || "";

        if (originalKeyDisplay) {
            originalKeyDisplay.textContent =
                originalKey || "Not specified";
        }

        if (displayKeyDisplay) {
            displayKeyDisplay.textContent =
                selectedKey || "Not specified";
        }

        if (!String(originalContent).trim()) {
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

    function readStorage(key) {
        try {
            const parsed = JSON.parse(
                localStorage.getItem(key) || "[]"
            );

            return Array.isArray(parsed) ? parsed : [];

        } catch (error) {
            console.error("Unable to read storage:", key, error);
            return [];
        }
    }

    function loadData() {
        assignments = readStorage(ASSIGNMENTS_KEY);
        schedules = readStorage(SCHEDULES_KEY);
        songs = readStorage(SONGS_KEY);
        members = readStorage(MEMBERS_KEY);
    }

    // =========================================
    // WEEKLY WORSHIP TEAM LINEUP
    // Only show assigned members
    // =========================================

    function getLineupSearchText(lineup) {
        if (!lineup || typeof lineup !== "object") {
            return [];
        }

        const ids = [
            lineup.worshipLeadId,
            ...(Array.isArray(lineup.backupSingerIds)
                ? lineup.backupSingerIds
                : []),
            ...Object.values(lineup.musicians || {})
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

        const hasLead = Boolean(worshipLead && worshipLead.name);
        const hasSingers = hasLead || backupMembers.length > 0;
        const hasMusicians = assignedMusicians.length > 0;

        if (!hasSingers && !hasMusicians) {
            return "";
        }

        const singerHTML = `
            ${hasLead ? `
                <div class="d-flex align-items-center gap-3">
                    <div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                         style="width: 38px; height: 38px; background: rgba(214, 90, 40, 0.10);">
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
                <div class="mt-3">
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
                        <div class="small text-uppercase text-muted fw-bold mb-2"
                             style="letter-spacing: .04em;">
                            Worship Leadership
                        </div>

                        <div class="rounded-3 border bg-white p-3">
                            ${singerHTML}
                        </div>
                    </div>
                ` : ""}

                ${hasMusicians ? `
                    <div>
                        <div class="small text-uppercase text-muted fw-bold mb-2"
                             style="letter-spacing: .04em;">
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
    // FONT SIZE SETTINGS
    // =========================================

    function loadSongFontSize() {
        const savedSize = Number(
            localStorage.getItem(FONT_SIZE_KEY)
        );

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
        if (!songContent) return;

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

        localStorage.setItem(
            FONT_SIZE_KEY,
            String(songFontSize)
        );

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

            if (
                getAssignmentStatus(assignment, schedule) === "Upcoming"
            ) {
                upcomingCount++;
            }

            (assignment.songIds || []).forEach(function (songId) {
                assignedSongIds.add(String(songId));
            });
        });

        const totalAssignments = getElement("totalAssignments");
        const upcomingAssignments = getElement("upcomingAssignments");
        const totalAssignedSongs = getElement("totalAssignedSongs");

        if (totalAssignments) {
            totalAssignments.textContent = myAssignments.length;
        }

        if (upcomingAssignments) {
            upcomingAssignments.textContent = upcomingCount;
        }

        if (totalAssignedSongs) {
            totalAssignedSongs.textContent = assignedSongIds.size;
        }
    }

    // =========================================
    // RENDER ASSIGNMENTS
    // =========================================

    function renderAssignments() {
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
                    ...assignedSongs.map(song => song.title),
                    ...assignedSongs.map(song => song.artist),
                    ...getLineupSearchText(assignment.teamLineup)
                ].join(" ").toLowerCase();

                const matchesSearch =
                    searchableText.includes(searchTerm);

                const matchesStatus =
                    selectedStatus === "all" ||
                    assignmentStatus === selectedStatus;

                return matchesSearch && matchesStatus;
            }
        );

        const assignmentCount = getElement("assignmentCount");

        if (assignmentCount) {
            assignmentCount.textContent =
                filteredAssignments.length +
                (
                    filteredAssignments.length === 1
                        ? " assignment"
                        : " assignments"
                );
        }

        if (!assignmentsContainer) return;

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

        assignmentsContainer.innerHTML =
            filteredAssignments.map(function (assignment) {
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

                const badgeClass = getBadgeClass(status);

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
                                    data-assignment-id="${escapeHTML(assignment.id)}"
                                >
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

        if (!assignment || !isMyAssignment(assignment)) {
            return;
        }

        currentAssignedSongs = (assignment.songIds || [])
            .map(getSong)
            .filter(Boolean);

        const schedule = getSchedule(assignment.scheduleId);

        const detailActivity = getElement("detailActivity");
        const detailDate = getElement("detailDate");
        const detailLocation = getElement("detailLocation");
        const detailPart = getElement("detailPart");
        const detailStatus = getElement("detailStatus");
        const detailNotes = getElement("detailNotes");
        const detailSongs = getElement("detailSongs");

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
                                data-song-id="${escapeHTML(song.id)}"
                            >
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

        if (detailsModal) {
            detailsModal.show();
        }
    }

    // =========================================
    // SONG SELECTOR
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
    // OPEN SOLO SONG VIEWER
    // =========================================

    function openSongViewer(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        pendingSongId = songId;

        if (detailsModal) {
            detailsModal.hide();
        }
    }

    // =========================================
    // DISPLAY CHORDS + YOUTUBE VIDEO
    // =========================================

    function displaySoloSong(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        currentSong = song;

        const title = getElement("soloSongTitle");
        const artist = getElement("soloSongArtist");
        const tempo = getElement("soloSongTempo");
        const format = getElement("soloSongFormat");

        if (title) {
            title.textContent = song.title || "Untitled Song";
        }

        if (artist) {
            artist.textContent = song.artist || "Unknown Artist";
        }

        if (tempo) {
            tempo.textContent = song.tempo
                ? song.tempo + " BPM"
                : "Not specified";
        }

        if (format) {
            format.textContent = "Chords Only";
        }

        const originalKey = song.key || "";

        if (transposeSelector) {
            transposeSelector.value = originalKey;
        }

        // Display the YouTube player above the chord arrangement.
        renderYouTubeVideo(song);

        renderTransposedChords();
        loadSongFontSize();

        const scrollArea = getElement("soloSongScrollArea");

        if (scrollArea) {
            scrollArea.scrollTop = 0;
            scrollArea.scrollLeft = 0;
        }

        if (soloSongModal) {
            soloSongModal.show();
        }
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {
        if (searchInput) {
            searchInput.addEventListener(
                "input",
                renderAssignments
            );
        }

        if (statusFilter) {
            statusFilter.addEventListener(
                "change",
                renderAssignments
            );
        }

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

        if (songSelector) {
            songSelector.addEventListener(
                "change",
                function () {
                    if (!songSelector.value) return;

                    openSongViewer(songSelector.value);
                }
            );
        }

        const detailSongs = getElement("detailSongs");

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

        const detailsModalElement =
            getElement("assignmentDetailsModal");

        if (detailsModalElement) {
            detailsModalElement.addEventListener(
                "hidden.bs.modal",
                function () {
                    if (!pendingSongId) return;

                    const selectedSongId = pendingSongId;

                    pendingSongId = null;

                    displaySoloSong(selectedSongId);
                }
            );
        }

        const soloSongModalElement =
            getElement("soloSongModal");

        if (soloSongModalElement) {
            soloSongModalElement.addEventListener(
                "hidden.bs.modal",
                function () {
                    // Stop YouTube playback when viewer closes.
                    stopYouTubeVideo();

                    currentSong = null;

                    if (detailsModal) {
                        detailsModal.show();
                    }
                }
            );
        }

        if (transposeSelector) {
            transposeSelector.addEventListener(
                "change",
                renderTransposedChords
            );
        }

        const resetSongKey = getElement("resetSongKey");

        if (resetSongKey) {
            resetSongKey.addEventListener(
                "click",
                function () {
                    if (!currentSong || !transposeSelector) {
                        return;
                    }

                    transposeSelector.value =
                        currentSong.key || "";

                    renderTransposedChords();
                }
            );
        }

        const decreaseSongFont = getElement("decreaseSongFont");

        if (decreaseSongFont) {
            decreaseSongFont.addEventListener(
                "click",
                function () {
                    changeSongFontSize(-0.1);
                }
            );
        }

        const increaseSongFont = getElement("increaseSongFont");

        if (increaseSongFont) {
            increaseSongFont.addEventListener(
                "click",
                function () {
                    changeSongFontSize(0.1);
                }
            );
        }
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

            const userName = getElement("userName");
            const userEmail = getElement("userEmail");

            if (userName) {
                userName.textContent =
                    currentUser.name || "Musician";
            }

            if (userEmail) {
                userEmail.textContent =
                    currentUser.email || "Musician";
            }

            const detailsModalElement =
                getElement("assignmentDetailsModal");

            const soloSongModalElement =
                getElement("soloSongModal");

            if (
                !detailsModalElement ||
                !soloSongModalElement ||
                !window.bootstrap
            ) {
                throw new Error(
                    "Required assignment modal or Bootstrap component is missing."
                );
            }

            detailsModal = new bootstrap.Modal(
                detailsModalElement
            );

            soloSongModal = new bootstrap.Modal(
                soloSongModalElement
            );

            loadData();
            loadSongFontSize();
            initializeEvents();
            renderAssignments();

        } catch (error) {
            console.error(
                "My Assignments initialization error:",
                error
            );

            if (assignmentsContainer) {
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
    }

    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

})();
