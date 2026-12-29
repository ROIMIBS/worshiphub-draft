
/* =========================================
   WORSHIPHUB - SINGER ASSIGNMENTS
   Unified Full-Screen Song Viewer
   Lyrics / Lyrics with Chords
   Automatic Chord Transposition
   YouTube Embedded Video
   Font Size Controls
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
    const FONT_SIZE_KEY = "worshiphub_singer_lyrics_font_size";

    let currentUser = null;
    let assignments = [];
    let schedules = [];
    let songs = [];
    let members = [];

    let currentAssignedSongs = [];
    let currentAssignment = null;
    let currentSong = null;
    let pendingSongId = null;

    let detailsModal = null;
    let soloSongModal = null;

    let songFontSize = 1.15;
    let currentDisplayMode = "lyrics";
    let originalSongKey = "C";
    let currentDisplayKey = "C";

    // =========================================
    // HTML ELEMENTS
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

    const soloSongModalElement =
        document.getElementById("soloSongModal");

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
        });
    }

    function getSong(songId) {
        return songs.find(function (song) {
            return String(song.id) === String(songId);
        });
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

    function getElement(id) {
        return document.getElementById(id);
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

            members = JSON.parse(
                localStorage.getItem(MEMBERS_KEY) || "[]"
            );

            if (!Array.isArray(assignments)) assignments = [];
            if (!Array.isArray(schedules)) schedules = [];
            if (!Array.isArray(songs)) songs = [];
            if (!Array.isArray(members)) members = [];

        } catch (error) {
            console.error("Unable to load assignment data:", error);

            assignments = [];
            schedules = [];
            songs = [];
            members = [];
        }
    }

    // =========================================
    // WEEKLY WORSHIP TEAM LINEUP
    // =========================================

    const INSTRUMENTS = [
        "LEAD GUITARIST",
        "RHYTHM GUITARIST",
        "BASS",
        "KEYBOARDIST",
        "ACOUSTIC",
        "DRUMMER"
    ];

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
    // CHORD TRANSPOSITION
    // =========================================

    const SHARP_NOTES = [
        "C", "C#", "D", "D#", "E", "F",
        "F#", "G", "G#", "A", "A#", "B"
    ];

    const FLAT_NOTES = [
        "C", "Db", "D", "Eb", "E", "F",
        "Gb", "G", "Ab", "A", "Bb", "B"
    ];

    const FLAT_KEYS = [
        "F", "Bb", "Eb", "Ab", "Db", "Gb", "C",
        "Fm", "Bbm", "Ebm", "Abm", "Dbm", "Gbm"
    ];

    function getNoteIndex(note) {
        const normalized = String(note || "")
            .trim()
            .replace(/♯/g, "#")
            .replace(/♭/g, "b");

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

    function shouldUseFlats(key) {
        const normalized = String(key || "")
            .replace(/m$/, "");

        return FLAT_KEYS.some(function (flatKey) {
            return flatKey.replace(/m$/, "") === normalized;
        });
    }

    function getNoteName(index, useFlats) {
        const normalizedIndex = ((index % 12) + 12) % 12;

        return useFlats
            ? FLAT_NOTES[normalizedIndex]
            : SHARP_NOTES[normalizedIndex];
    }

    function transposeSingleChord(chord, semitones, useFlats) {
        if (!chord || !semitones) {
            return chord;
        }

        const match = chord.match(
            /^([A-G](?:#|b)?)(.*)$/
        );

        if (!match) return chord;

        const root = match[1];
        let suffix = match[2];

        const rootIndex = getNoteIndex(root);

        if (rootIndex < 0) return chord;

        const newRoot = getNoteName(
            rootIndex + semitones,
            useFlats
        );

        // Also transpose slash-chord bass notes.
        suffix = suffix.replace(
            /\/([A-G](?:#|b)?)(?=$|[^A-Za-z])/g,
            function (fullMatch, bassNote) {
                const bassIndex = getNoteIndex(bassNote);

                if (bassIndex < 0) {
                    return fullMatch;
                }

                return "/" + getNoteName(
                    bassIndex + semitones,
                    useFlats
                );
            }
        );

        return newRoot + suffix;
    }

    function isChordToken(token) {
        if (!token) return false;

        const cleaned = token
            .replace(/^[([{]+/, "")
            .replace(/[)\]},;]+$/, "");

        if (!cleaned) return false;

        return /^([A-G](?:#|b)?)(?:(?:maj|min|m|M|dim|aug|sus|add|no|ø|°|\+|-|\d|\(|\)|\/|[A-G#b])*)$/.test(
            cleaned
        );
    }

    function transposeChordLine(line, semitones, useFlats) {
        if (!line || !semitones) {
            return line;
        }

        // Handle chord symbols enclosed in brackets, e.g. [G], [D/F#].
        let result = line.replace(
            /\[([A-G](?:#|b)?(?:maj|min|m|M|dim|aug|sus|add|no|ø|°|\+|-|\d|\(|\)|\/|[A-G#b])*)\]/g,
            function (match, chord) {
                if (!isChordToken(chord)) return match;

                return "[" + transposeSingleChord(
                    chord,
                    semitones,
                    useFlats
                ) + "]";
            }
        );

        // Also handle chord-only lines while preserving spacing.
        const tokens = result.match(/\S+/g) || [];

        if (!tokens.length) return result;

        const chordCount = tokens.filter(function (token) {
            return isChordToken(token);
        }).length;

        const isChordLine =
            chordCount > 0 &&
            chordCount / tokens.length >= 0.5;

        if (!isChordLine) {
            return result;
        }

        return result.replace(/\S+/g, function (token) {
            const prefix = token.match(/^[([{]*/)?.[0] || "";
            const suffix = token.match(/[)\]},;]*$/)?.[0] || "";

            const chord = token.slice(
                prefix.length,
                token.length - suffix.length
            );

            if (!isChordToken(chord)) {
                return token;
            }

            return prefix + transposeSingleChord(
                chord,
                semitones,
                useFlats
            ) + suffix;
        });
    }

    function transposeChordText(content, semitones, useFlats) {
        if (!content || !semitones) {
            return String(content || "");
        }

        return String(content)
            .split("\n")
            .map(function (line) {
                return transposeChordLine(
                    line,
                    semitones,
                    useFlats
                );
            })
            .join("\n");
    }

    function getTransposeAmount() {
        const originalIndex = getNoteIndex(originalSongKey);
        const targetIndex = getNoteIndex(currentDisplayKey);

        if (originalIndex < 0 || targetIndex < 0) {
            return 0;
        }

        return (targetIndex - originalIndex + 12) % 12;
    }

    function updateSongKeyDisplay() {
        const originalKeyElement = getElement("soloSongKey");
        const displayKeyElement = getElement("soloSongDisplayKey");

        if (originalKeyElement) {
            originalKeyElement.textContent =
                originalSongKey || "Not specified";
        }

        if (displayKeyElement) {
            displayKeyElement.textContent =
                currentDisplayKey || originalSongKey || "Not specified";
        }
    }

    function renderTransposedChords() {
        if (!currentSong || !songContent) return;

        const chordContent = String(
            currentSong.chordContent || ""
        ).trim();

        if (!chordContent) {
            songContent.textContent =
                "Chords have not been added to this song yet.";

            return;
        }

        const semitones = getTransposeAmount();
        const useFlats = shouldUseFlats(currentDisplayKey);

        songContent.textContent = transposeChordText(
            chordContent,
            semitones,
            useFlats
        );

        updateSongKeyDisplay();
    }

    function setSongTransposeKey(key) {
        if (!key) return;

        currentDisplayKey = key;

        updateSongKeyDisplay();
        renderTransposedChords();
    }

    function resetSongTranspose() {
        currentDisplayKey = originalSongKey;

        const transposeSelect =
            getElement("soloSongTransposeKey");

        if (transposeSelect) {
            transposeSelect.value = originalSongKey;
        }

        updateSongKeyDisplay();
        renderTransposedChords();
    }

    // =========================================
    // DISPLAY MODE
    // =========================================

    function updateDisplayModeButtons() {
        const lyricsButton =
            getElement("soloSongLyricsButton");

        const chordsButton =
            getElement("soloSongChordsButton");

        if (lyricsButton) {
            const active = currentDisplayMode === "lyrics";

            lyricsButton.classList.toggle("active", active);
            lyricsButton.setAttribute(
                "aria-pressed",
                String(active)
            );
        }

        if (chordsButton) {
            const active = currentDisplayMode === "chords";

            chordsButton.classList.toggle("active", active);
            chordsButton.setAttribute(
                "aria-pressed",
                String(active)
            );
        }

        const transposeControls =
            getElement("soloSongTransposeControls");

        if (transposeControls) {
            transposeControls.classList.toggle(
                "d-none",
                currentDisplayMode !== "chords"
            );
        }

        const formatElement =
            getElement("soloSongFormat");

        if (formatElement) {
            formatElement.textContent =
                currentDisplayMode === "lyrics"
                    ? "Lyrics Only"
                    : "Lyrics with Chords";
        }
    }

    function setDisplayMode(mode) {
        if (!currentSong) return;

        if (mode !== "lyrics" && mode !== "chords") {
            return;
        }

        currentDisplayMode = mode;

        updateDisplayModeButtons();

        if (mode === "lyrics") {
            const lyrics = String(
                currentSong.lyrics || ""
            ).trim();

            songContent.textContent = lyrics ||
                "Lyrics have not been added to this song yet.";
        } else {
            renderTransposedChords();
        }

        updateSongFontSize();
    }

    // =========================================
    // YOUTUBE VIDEO SUPPORT
    // =========================================

    function getYouTubeVideoId(url) {
        if (!url) return "";

        let input = String(url).trim();

        if (/^[A-Za-z0-9_-]{11}$/.test(input)) {
            return input;
        }

        try {
            if (!/^https?:\/\//i.test(input)) {
                input = "https://" + input;
            }

            const parsedURL = new URL(input);

            const hostname = parsedURL.hostname
                .replace(/^www\./, "")
                .toLowerCase();

            let videoId = "";

            if (hostname === "youtu.be") {
                videoId = parsedURL.pathname
                    .split("/")
                    .filter(Boolean)[0] || "";
            }

            if (
                hostname === "youtube.com" ||
                hostname === "m.youtube.com" ||
                hostname === "music.youtube.com" ||
                hostname === "youtube-nocookie.com"
            ) {
                if (parsedURL.pathname === "/watch") {
                    videoId = parsedURL.searchParams.get("v") || "";
                } else {
                    const pathParts = parsedURL.pathname
                        .split("/")
                        .filter(Boolean);

                    if (
                        ["embed", "shorts", "live"].includes(pathParts[0])
                    ) {
                        videoId = pathParts[1] || "";
                    }
                }
            }

            if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
                return videoId;
            }

        } catch (error) {
            console.warn("Invalid YouTube URL:", error);
        }

        return "";
    }

    function getYouTubeWatchURL(videoId) {
        return "https://www.youtube.com/watch?v=" +
            encodeURIComponent(videoId);
    }

    function getYouTubeContainer() {
        let container = getElement("soloSongVideoContainer");

        if (container) {
            return container;
        }

        if (!songContent || !songContent.parentElement) {
            return null;
        }

        container = document.createElement("div");
        container.id = "soloSongVideoContainer";
        container.className = "mb-4";

        songContent.parentElement.insertBefore(
            container,
            songContent
        );

        return container;
    }

    function renderYouTubeVideo(song) {
        const container = getYouTubeContainer();

        if (!container) return;

        const videoId = getYouTubeVideoId(
            song.youtubeUrl ||
            song.youtubeLink ||
            song.link
        );

        if (!videoId) {
            container.innerHTML = "";
            container.classList.add("d-none");
            container.hidden = true;
            return;
        }

        const embedURL =
            "https://www.youtube-nocookie.com/embed/" +
            encodeURIComponent(videoId);

        const watchURL = getYouTubeWatchURL(videoId);

        container.hidden = false;
        container.classList.remove("d-none");

        container.innerHTML = `
            <div class="mb-2 fw-semibold text-uppercase small">
                <i class="bi bi-youtube text-danger me-2"></i>
                Song Video
            </div>

            <div class="ratio ratio-16x9 rounded-3 overflow-hidden bg-black">
                <iframe
                    src="${embedURL}"
                    title="${escapeHTML(song.title || "Song Video")}"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allowfullscreen
                ></iframe>
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">

                <small class="text-muted">
                    Video not playing? Open it directly on YouTube.
                </small>

                <a
                    href="${watchURL}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-outline-danger btn-sm"
                >
                    <i class="bi bi-youtube me-1"></i>
                    Watch on YouTube
                    <i class="bi bi-box-arrow-up-right ms-1"></i>
                </a>

            </div>
        `;
    }

    function stopYouTubeVideo() {
        const container = getElement("soloSongVideoContainer");

        if (!container) return;

        container.innerHTML = "";
        container.classList.add("d-none");
        container.hidden = true;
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

        const totalAssignments =
            getElement("totalAssignments");

        const upcomingAssignments =
            getElement("upcomingAssignments");

        const totalAssignedSongs =
            getElement("totalAssignedSongs");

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
        if (!assignmentsContainer) return;

        const myAssignments = getMyAssignments();

        updateStatistics(myAssignments);

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const selectedStatus = statusFilter
            ? statusFilter.value
            : "all";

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
        });

        const assignmentCount =
            getElement("assignmentCount");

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

            const status = getAssignmentStatus(assignment, schedule);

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
                : `<span class="small text-muted">No songs assigned</span>`;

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
                                    <i class="bi bi-mic me-1"></i>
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

        getElement("detailActivity").textContent =
            schedule
                ? schedule.activity
                : "Schedule Not Available";

        getElement("detailDate").textContent =
            schedule
                ? formatDate(schedule.date) +
                    " at " +
                    formatTime(schedule.time)
                : "Date and time not available";

        getElement("detailLocation").textContent =
            schedule
                ? schedule.location || "Not available"
                : "Not available";

        getElement("detailPart").textContent =
            assignment.musicalPart || "Not specified";

        getElement("detailStatus").textContent =
            getAssignmentStatus(assignment, schedule);

        getElement("detailNotes").textContent =
            assignment.notes || "No additional notes.";

        const detailSongs =
            getElement("detailSongs");

        if (currentAssignedSongs.length === 0) {
            detailSongs.innerHTML = `
                <p class="text-muted small mb-0">
                    No songs assigned.
                </p>
            `;
        } else {
            detailSongs.innerHTML = currentAssignedSongs.map(function (song) {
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

        renderSongSelector();

        const lyricsPreview =
            getElement("detailSongLyrics");

        if (lyricsPreview) {
            lyricsPreview.innerHTML = `
                <p class="text-muted small mb-0">
                    Select a song to open its full-screen song viewer.
                </p>
            `;
        }

        pendingSongId = null;

        detailsModal.show();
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
    // OPEN FULL-SCREEN SONG VIEWER
    // =========================================

    function openSongViewer(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        pendingSongId = String(songId);

        detailsModal.hide();
    }

    // =========================================
    // DISPLAY SONG
    // =========================================

    function displaySoloSong(songId) {
        const song = currentAssignedSongs.find(function (item) {
            return String(item.id) === String(songId);
        });

        if (!song) return;

        currentSong = song;

        // Singer default display mode.
        currentDisplayMode = "lyrics";

        // Song metadata.
        const titleElement = getElement("soloSongTitle");
        const artistElement = getElement("soloSongArtist");
        const tempoElement = getElement("soloSongTempo");

        if (titleElement) {
            titleElement.textContent =
                song.title || "Untitled Song";
        }

        if (artistElement) {
            artistElement.textContent =
                song.artist || "Unknown Artist";
        }

        if (tempoElement) {
            tempoElement.textContent =
                song.tempo ? song.tempo + " BPM" : "Not specified";
        }

        // Original song key and selected display key.
        originalSongKey = String(song.key || "C")
            .trim()
            .replace(/♯/g, "#")
            .replace(/♭/g, "b");

        currentDisplayKey = originalSongKey;

        const transposeSelect =
            getElement("soloSongTransposeKey");

        if (transposeSelect) {
            const matchingOption = Array.from(
                transposeSelect.options
            ).find(function (option) {
                return option.value === originalSongKey;
            });

            if (matchingOption) {
                transposeSelect.value = originalSongKey;
            } else {
                transposeSelect.value = "C";
                currentDisplayKey = "C";
            }
        }

        updateSongKeyDisplay();

        // Reset mode controls and display singer lyrics.
        updateDisplayModeButtons();
        setDisplayMode("lyrics");

        // Apply saved font size.
        updateSongFontSize();

        // Render YouTube video.
        renderYouTubeVideo(song);

        // Reset viewer scroll position.
        const scrollArea =
            getElement("soloSongScrollArea");

        if (scrollArea) {
            scrollArea.scrollTop = 0;
            scrollArea.scrollLeft = 0;
        }

        soloSongModal.show();
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    function initializeEvents() {
        if (searchInput) {
            searchInput.addEventListener("input", renderAssignments);
        }

        if (statusFilter) {
            statusFilter.addEventListener("change", renderAssignments);
        }

        // View Assignment Details.
        if (assignmentsContainer) {
            assignmentsContainer.addEventListener("click", function (event) {
                const button = event.target.closest(".view-assignment-btn");

                if (!button) return;

                viewAssignmentDetails(button.dataset.assignmentId);
            });
        }

        // Select song using dropdown.
        if (songSelector) {
            songSelector.addEventListener("change", function () {
                if (!songSelector.value) return;

                openSongViewer(songSelector.value);
            });
        }

        // Select song by clicking its button.
        const detailSongs =
            getElement("detailSongs");

        if (detailSongs) {
            detailSongs.addEventListener("click", function (event) {
                const button = event.target.closest(".assigned-song-btn");

                if (!button) return;

                openSongViewer(button.dataset.songId);
            });
        }

        // Optional existing Full Screen button.
        const openLyricsButton =
            getElement("openLyricsViewer");

        if (openLyricsButton) {
            openLyricsButton.addEventListener("click", function () {
                if (!songSelector || !songSelector.value) {
                    alert("Please select a song first.");
                    return;
                }

                openSongViewer(songSelector.value);
            });
        }

        // Assignment Details closes first, then song viewer opens.
        const assignmentDetailsModal =
            getElement("assignmentDetailsModal");

        if (assignmentDetailsModal) {
            assignmentDetailsModal.addEventListener(
                "hidden.bs.modal",
                function () {
                    if (!pendingSongId) return;

                    const selectedSongId = pendingSongId;

                    pendingSongId = null;

                    displaySoloSong(selectedSongId);
                }
            );
        }

        // Close song viewer and stop video playback.
        if (soloSongModalElement) {
            soloSongModalElement.addEventListener(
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

        // Lyrics display mode.
        const lyricsButton =
            getElement("soloSongLyricsButton");

        if (lyricsButton) {
            lyricsButton.addEventListener("click", function () {
                setDisplayMode("lyrics");
            });
        }

        // Lyrics with Chords display mode.
        const chordsButton =
            getElement("soloSongChordsButton");

        if (chordsButton) {
            chordsButton.addEventListener("click", function () {
                setDisplayMode("chords");
            });
        }

        // Transposition dropdown.
        const transposeSelect =
            getElement("soloSongTransposeKey");

        if (transposeSelect) {
            transposeSelect.addEventListener("change", function () {
                if (!transposeSelect.value) return;

                setSongTransposeKey(transposeSelect.value);
            });
        }

        // Reset transposition.
        const resetTransposeButton =
            getElement("resetSongKey");

        if (resetTransposeButton) {
            resetTransposeButton.addEventListener("click", function () {
                resetSongTranspose();
            });
        }

        // Decrease lyrics font.
        const decreaseButton =
            getElement("decreaseSongFont");

        if (decreaseButton) {
            decreaseButton.addEventListener("click", function () {
                changeSongFontSize(-0.1);
            });
        }

        // Increase lyrics font.
        const increaseButton =
            getElement("increaseSongFont");

        if (increaseButton) {
            increaseButton.addEventListener("click", function () {
                changeSongFontSize(0.1);
            });
        }

        // Logout.
        const logoutBtn =
            getElement("logoutBtn");

        if (logoutBtn) {
            logoutBtn.addEventListener("click", function (event) {
                event.preventDefault();

                if (
                    typeof window.WorshipHubAuth?.logout === "function"
                ) {
                    window.WorshipHubAuth.logout();
                } else {
                    localStorage.removeItem("worshiphub_session");
                    window.location.href = "index.html";
                }
            });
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
            currentUser = await window.WorshipHubAuth.getIdentity();

            if (!currentUser) {
                window.location.href = "index.html";
                return;
            }

            if (currentUser.role !== "singer") {
                if (currentUser.role === "admin") {
                    window.location.href = "admin-dashboard.html";
                } else if (currentUser.role === "musician") {
                    window.location.href = "musician-dashboard.html";
                } else {
                    window.location.href = "index.html";
                }

                return;
            }

            const userName =
                getElement("userName");

            if (userName) {
                userName.textContent = currentUser.name || "Singer";
            }

            const userEmail =
                getElement("userEmail");

            if (userEmail) {
                userEmail.textContent =
                    currentUser.email || "Singer";
            }

            detailsModal = new bootstrap.Modal(
                getElement("assignmentDetailsModal")
            );

            soloSongModal = new bootstrap.Modal(
                soloSongModalElement
            );

            loadData();
            loadSongFontSize();
            initializeEvents();
            renderAssignments();

            console.log("WorshipHub Singer Assignments loaded.");

        } catch (error) {
            console.error(
                "Singer Assignments initialization error:",
                error
            );

            if (assignmentsContainer) {
                assignmentsContainer.innerHTML = `
                    <div class="col-12">
                        <div class="alert alert-danger">
                            Unable to load your assignments. Please refresh the page.
                        </div>
                    </div>
                `;
            }
        }
    }

    initialize();

})();
