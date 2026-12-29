
/* =========================================
   WORSHIPHUB - SONG LIBRARY
   Admin, Musician and Singer
   Full-Screen Solo Song Viewer
   Unified Song Content Editor
   Automatic Chord / Lyrics Separation
   Button-Based Display Mode
   Musician and Singer Chord Transposition
   Admin YouTube Link Checker
   YouTube Embedded Song Viewer
   Demo Mode - LocalStorage
   ========================================= */

(function () {
    "use strict";

    const escapeHTML = window.WorshipHub.escapeHTML;
    const showToast = window.WorshipHub.showToast;

    // =========================================
    // STORAGE
    // =========================================

    const STORAGE_KEY = "worshiphub_songs";
    const FONT_SIZE_KEY = "worshiphub_song_font_size";
    const SINGER_FONT_SIZE_KEY = "worshiphub_singer_lyrics_font_size";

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
        ["C", "C"],
        ["Db", "C# / Db"],
        ["D", "D"],
        ["Eb", "D# / Eb"],
        ["E", "E"],
        ["F", "F"],
        ["Gb", "F# / Gb"],
        ["G", "G"],
        ["Ab", "G# / Ab"],
        ["A", "A"],
        ["Bb", "A# / Bb"],
        ["B", "B"]
    ];

    // =========================================
    // APPLICATION STATE
    // =========================================

    let currentUser = null;

    let isAdmin = false;
    let isSinger = false;
    let isMusician = false;

    let songToDelete = null;
    let currentViewedSong = null;

    let soloSongFontSize = 1.15;
    let displayMode = "lyrics";

    let displayModeControls = null;
    let transposeControls = null;
    let transposeSelector = null;
    let displayKeyElement = null;

    // YouTube state
    let youtubeInput = null;
    let youtubeStatus = null;
    let youtubePreviewContainer = null;
    let youtubePreviewPlayer = null;
    let youtubeCheckToken = 0;
    let youtubeApiPromise = null;

    // =========================================
    // HTML ELEMENTS
    // =========================================

    const songForm = document.getElementById("songForm");
    const songTableBody = document.getElementById("songTableBody");
    const emptySongs = document.getElementById("emptySongs");

    const songSearch = document.getElementById("songSearch");
    const categoryFilter = document.getElementById("categoryFilter");

    const totalSongs = document.getElementById("totalSongs");
    const praiseSongs = document.getElementById("praiseSongs");
    const worshipSongs = document.getElementById("worshipSongs");

    const addSongBtn = document.getElementById("addSongBtn");

    const songModalElement = document.getElementById("songModal");
    const soloSongModalElement = document.getElementById("soloSongModal");
    const deleteSongModalElement = document.getElementById("deleteSongModal");

    const songId = document.getElementById("songId");
    const songTitle = document.getElementById("songTitle");
    const songArtist = document.getElementById("songArtist");
    const songCategory = document.getElementById("songCategory");
    const songKey = document.getElementById("songKey");
    const songTempo = document.getElementById("songTempo");

    const songContent = document.getElementById("songContent");
    const songContentHelp = document.getElementById("songContentHelp");
    const songLink = document.getElementById("songLink");

    const songModalTitle = document.getElementById("songModalTitle");
    const saveSongBtn = document.getElementById("saveSongBtn");

    const deleteSongName = document.getElementById("deleteSongName");
    const confirmDeleteSongBtn = document.getElementById("confirmDeleteSongBtn");

    const soloSongTitle = document.getElementById("soloSongTitle");
    const soloSongArtist = document.getElementById("soloSongArtist");
    const soloSongContent = document.getElementById("soloSongContent");

    const decreaseSongFont = document.getElementById("decreaseSongFont");
    const increaseSongFont = document.getElementById("increaseSongFont");

    // =========================================
    // BOOTSTRAP MODALS
    // =========================================

    const songModal = songModalElement
        ? new bootstrap.Modal(songModalElement)
        : null;

    const soloSongModal = soloSongModalElement
        ? new bootstrap.Modal(soloSongModalElement)
        : null;

    const deleteSongModal = deleteSongModalElement
        ? new bootstrap.Modal(deleteSongModalElement)
        : null;

    // =========================================
    // GENERAL HELPERS
    // =========================================

    function getElement(id) {
        return document.getElementById(id);
    }

    function setText(id, value) {
        const element = getElement(id);
        if (element) element.textContent = value;
    }

    function generateSongId() {
        return "song-" + Date.now() + "-" +
            Math.floor(Math.random() * 10000);
    }

    function trimBlankLines(value) {
        return String(value || "")
            .replace(/\r/g, "")
            .replace(/^\s*\n+/, "")
            .trimEnd();
    }

    // =========================================
    // SONG CONTENT EDITOR
    // =========================================

    function updateSongContentHelp() {
        if (!songContent) return;

        songContent.placeholder =
            "[Verse I]\n" +
            "     A\n" +
            "I'll praise in the valley\n" +
            "D             A\n" +
            "Praise on the mountain";

        if (songContentHelp) {
            songContentHelp.textContent =
                "Paste the complete song sheet. Chord lines are detected automatically.";
        }
    }

    // =========================================
    // CHORD DETECTION
    // =========================================

    const LABEL =
        /^\s*(\[[^\]]+\]|(?:intro|outro|interlude|instrumental|verse|chorus|bridge|pre-chorus|tag|ending|refrain)[^:\n]*:)\s*$/i;

    const CHORD_TOKEN_PATTERN =
        /^(?:[A-G](?:#|b)?(?:maj(?:7|9|11|13)?|m(?:aj)?(?:7|9|11|13)?|min(?:7|9|11|13)?|m7b5|min7b5|dim7|dim|aug|sus2|sus4|sus|add\d+|7sus4|7|9|11|13|6|5)?(?:\([#b]?\d+\))?(?:\/[A-G](?:#|b)?)?|N\.?C\.?)$/i;

    function isChordToken(token) {
        return CHORD_TOKEN_PATTERN.test(String(token || "").trim());
    }

    function isChordOnlyLine(line) {
        const original = String(line || "");

        if (LABEL.test(original.trim())) return false;

        const cleaned = original.trim();
        if (!cleaned) return false;

        const tokens = cleaned.split(/[\s|]+/).filter(Boolean);
        if (!tokens.length) return false;

        const filler = /^(-+|\.+|%|\(?x\d+\)?|\d+x)$/i;
        const hasChord = tokens.some(isChordToken);

        return hasChord && tokens.every(token =>
            isChordToken(token) || filler.test(token)
        );
    }

    function extractLyricsFromChordSheet(content) {
        const result = [];

        String(content || "")
            .replace(/\r/g, "")
            .split("\n")
            .forEach(line => {
                if (!isChordOnlyLine(line)) {
                    result.push(line.trim());
                }
            });

        return trimBlankLines(result.join("\n"));
    }

    function getSongContentForEditor(song) {
        return {
            content: song.chordContent || song.lyrics || ""
        };
    }

    function getSongContentForSaving() {
        const content = trimBlankLines(
            songContent ? songContent.value : ""
        );

        const hasChords = content
            .split(/\r?\n/)
            .some(isChordOnlyLine);

        return {
            contentFormat: hasChords
                ? "lyrics-with-chords"
                : "lyrics-only",

            lyrics: hasChords
                ? extractLyricsFromChordSheet(content)
                : content,

            chordContent: hasChords ? content : ""
        };
    }

    function getChordContent(song) {
        if (!song) return "";

        if (song.chordContent && song.chordContent.trim()) {
            return song.chordContent;
        }

        if (
            song.lyrics &&
            song.lyrics.trim() &&
            song.lyrics.split(/\r?\n/).some(isChordOnlyLine)
        ) {
            return song.lyrics;
        }

        return "";
    }

    function getLyricsContent(song) {
        if (!song) return "";

        const chordContent = getChordContent(song);

        if (song.lyrics && song.lyrics.trim()) {
            if (
                song.lyrics === chordContent &&
                chordContent.split(/\r?\n/).some(isChordOnlyLine)
            ) {
                return extractLyricsFromChordSheet(chordContent);
            }

            return song.lyrics;
        }

        return chordContent
            ? extractLyricsFromChordSheet(chordContent)
            : "";
    }

    // =========================================
    // YOUTUBE URL HELPERS
    // =========================================

    function getYouTubeVideoId(value) {
        if (!value) return null;

        try {
            const url = new URL(String(value).trim());

            const host = url.hostname
                .toLowerCase()
                .replace(/^www\./, "");

            const allowedHosts = [
                "youtube.com",
                "m.youtube.com",
                "music.youtube.com",
                "youtube-nocookie.com",
                "youtu.be"
            ];

            if (!allowedHosts.includes(host)) return null;

            let videoId = "";

            if (host === "youtu.be") {
                videoId = url.pathname.split("/").filter(Boolean)[0] || "";
            } else if (url.pathname === "/watch") {
                videoId = url.searchParams.get("v") || "";
            } else {
                const parts = url.pathname.split("/").filter(Boolean);

                if (
                    parts.length >= 2 &&
                    ["embed", "shorts", "live", "v"].includes(parts[0])
                ) {
                    videoId = parts[1];
                }
            }

            return /^[A-Za-z0-9_-]{11}$/.test(videoId)
                ? videoId
                : null;

        } catch (error) {
            return null;
        }
    }

    // =========================================
    // YOUTUBE IFRAME API
    // =========================================

    function loadYouTubeAPI() {
        if (window.YT && window.YT.Player) {
            return Promise.resolve();
        }

        if (youtubeApiPromise) return youtubeApiPromise;

        youtubeApiPromise = new Promise((resolve, reject) => {
            const previousCallback = window.onYouTubeIframeAPIReady;

            window.onYouTubeIframeAPIReady = function () {
                if (typeof previousCallback === "function") {
                    previousCallback();
                }
                resolve();
            };

            let script = document.querySelector(
                'script[src="https://www.youtube.com/iframe_api"]'
            );

            if (!script) {
                script = document.createElement("script");
                script.src = "https://www.youtube.com/iframe_api";
                script.async = true;

                script.onerror = function () {
                    youtubeApiPromise = null;
                    reject(new Error("YouTube API could not be loaded."));
                };

                document.head.appendChild(script);
            }

            setTimeout(function () {
                if (!(window.YT && window.YT.Player)) {
                    youtubeApiPromise = null;
                    reject(new Error("YouTube API loading timed out."));
                }
            }, 15000);
        });

        return youtubeApiPromise;
    }

    // =========================================
    // ADMIN YOUTUBE FIELD
    // =========================================

    function createYouTubeField() {
        if (!isAdmin || youtubeInput || !songLink) return;

        const linkContainer = songLink.closest(
            ".col-12, .col-md-6, .col-md-4, .mb-3"
        ) || songLink.parentElement;

        if (!linkContainer || !linkContainer.parentElement) return;

        const wrapper = document.createElement("div");
        wrapper.className = "col-12 mt-3";
        wrapper.id = "youtubeAdminField";

        wrapper.innerHTML = `
            <label for="songYoutubeUrl" class="form-label fw-semibold">
                <i class="bi bi-youtube text-danger me-1"></i>
                YouTube Video URL
                <span class="text-muted fw-normal">(Optional)</span>
            </label>

            <div class="youtube-link-controls">
                <input
                    type="url"
                    class="form-control"
                    id="songYoutubeUrl"
                    placeholder="https://www.youtube.com/watch?v=..."
                    aria-label="YouTube video URL"
                >

                <button
                    type="button"
                    class="btn btn-outline-danger youtube-check-btn"
                    id="checkYouTubeBtn"
                >
                    <i class="bi bi-youtube me-1"></i>
                    Check Link
                </button>
            </div>

            <div class="form-text mt-2">
                Check whether the video is available and allows embedding before saving.
            </div>

            <div
                id="youtubeCheckStatus"
                class="small mt-2"
                role="status"
                aria-live="polite"
            >
                No YouTube link checked yet.
            </div>

            <div id="youtubePreviewContainer" class="mt-3 d-none">
                <div class="fw-semibold small mb-2">YouTube Preview</div>
                <div class="ratio ratio-16x9">
                    <div id="youtubePreviewPlayer"></div>
                </div>
            </div>
        `;

        linkContainer.parentElement.insertBefore(
            wrapper,
            linkContainer.nextSibling
        );

        youtubeInput = getElement("songYoutubeUrl");
        youtubeStatus = getElement("youtubeCheckStatus");
        youtubePreviewContainer = getElement("youtubePreviewContainer");

        youtubeInput.addEventListener("input", function () {
            youtubeCheckToken++;
            resetYouTubeCheckButton();
            destroyYouTubePreview();

            setYouTubeStatus(
                "Link changed. Check the new URL before saving.",
                "text-secondary"
            );
        });

        getElement("checkYouTubeBtn").addEventListener(
            "click",
            checkYouTubeLink
        );
    }

    function setYouTubeStatus(message, className) {
        if (!youtubeStatus) return;

        youtubeStatus.className = "small mt-2 " + (className || "");
        youtubeStatus.textContent = message;
    }

    function resetYouTubeCheckButton() {
        const button = getElement("checkYouTubeBtn");
        if (!button) return;

        button.disabled = false;
        button.innerHTML =
            '<i class="bi bi-youtube me-1"></i> Check Link';
    }

    function destroyYouTubePreview() {
        if (youtubePreviewPlayer) {
            try {
                youtubePreviewPlayer.destroy();
            } catch (error) {
                console.warn("Unable to destroy YouTube preview:", error);
            }

            youtubePreviewPlayer = null;
        }

        const playerContainer = getElement("youtubePreviewPlayer");

        if (playerContainer) playerContainer.innerHTML = "";

        if (youtubePreviewContainer) {
            youtubePreviewContainer.classList.add("d-none");
        }
    }

    async function checkYouTubeLink() {
        if (!isAdmin || !youtubeInput) return;

        const url = youtubeInput.value.trim();

        if (!url) {
            setYouTubeStatus(
                "Please paste a YouTube URL first.",
                "text-danger"
            );
            return;
        }

        const videoId = getYouTubeVideoId(url);

        if (!videoId) {
            destroyYouTubePreview();

            setYouTubeStatus(
                "Invalid YouTube URL. Please check the link.",
                "text-danger"
            );
            return;
        }

        const token = ++youtubeCheckToken;
        const button = getElement("checkYouTubeBtn");

        if (button) {
            button.disabled = true;
            button.innerHTML = `
                <span class="spinner-border spinner-border-sm me-1"></span>
                Checking...
            `;
        }

        destroyYouTubePreview();

        setYouTubeStatus(
            "Checking video availability and embedding permission...",
            "text-primary"
        );

        try {
            await loadYouTubeAPI();

            if (token !== youtubeCheckToken) return;

            youtubePreviewContainer.classList.remove("d-none");

            youtubePreviewPlayer = new YT.Player(
                "youtubePreviewPlayer",
                {
                    width: "100%",
                    height: "100%",
                    videoId: videoId,

                    playerVars: {
                        playsinline: 1,
                        rel: 0
                    },

                    events: {
                        onReady: function (event) {
                            if (token !== youtubeCheckToken) {
                                event.target.destroy();
                                return;
                            }

                            event.target.cueVideoById(videoId);

                            setYouTubeStatus(
                                "Video loaded. Embedding appears to be allowed.",
                                "text-success"
                            );
                        },

                        onError: function (event) {
                            if (token !== youtubeCheckToken) return;

                            const messages = {
                                100: "Video unavailable, deleted, or private.",
                                101: "Embedding is not allowed for this video.",
                                150: "Embedding is not allowed for this video.",
                                2: "Invalid video ID."
                            };

                            setYouTubeStatus(
                                messages[event.data] ||
                                "YouTube returned an error. The video could not be verified.",
                                "text-danger"
                            );
                        }
                    }
                }
            );

        } catch (error) {
            console.error("YouTube link check failed:", error);

            setYouTubeStatus(
                "Unable to verify this video. Check your internet connection or try again later.",
                "text-warning"
            );

            destroyYouTubePreview();

        } finally {
            if (token === youtubeCheckToken) {
                resetYouTubeCheckButton();
            }
        }
    }

    // =========================================
    // CHORD TRANSPOSITION
    // =========================================

    function getNoteIndex(note) {
        const noteMap = {
            "C": 0, "B#": 0,
            "C#": 1, "Db": 1,
            "D": 2,
            "D#": 3, "Eb": 3,
            "E": 4, "Fb": 4,
            "E#": 5, "F": 5,
            "F#": 6, "Gb": 6,
            "G": 7,
            "G#": 8, "Ab": 8,
            "A": 9,
            "A#": 10, "Bb": 10,
            "B": 11, "Cb": 11
        };

        const normalized = String(note || "").trim();

        return Object.prototype.hasOwnProperty.call(noteMap, normalized)
            ? noteMap[normalized]
            : -1;
    }

    function getNoteName(index, targetKey) {
        const normalizedIndex = ((index % 12) + 12) % 12;

        return FLAT_KEYS.includes(targetKey)
            ? FLAT_NOTES[normalizedIndex]
            : SHARP_NOTES[normalizedIndex];
    }

    function toSelectorKey(key) {
        const match = String(key || "")
            .trim()
            .match(/^[A-G](?:#|b)?/i);

        if (!match) return "C";

        const index = getNoteIndex(match[0]);

        return index < 0 ? "C" : FLAT_NOTES[index];
    }

    function transposeChordToken(token, steps, targetKey) {
        if (!isChordToken(token) || /^N\.?C\.?$/i.test(token)) {
            return token;
        }

        const match = token.match(
            /^([A-G](?:#|b)?)(.*?)(?:\/([A-G](?:#|b)?))?$/i
        );

        if (!match) return token;

        const root = match[1];
        const suffix = match[2] || "";
        const bass = match[3] || "";

        const rootIndex = getNoteIndex(root);
        if (rootIndex < 0) return token;

        const newRoot = getNoteName(rootIndex + steps, targetKey);

        let newBass = "";

        if (bass) {
            const bassIndex = getNoteIndex(bass);
            if (bassIndex < 0) return token;

            newBass = "/" + getNoteName(
                bassIndex + steps,
                targetKey
            );
        }

        return newRoot + suffix + newBass;
    }

    function transposeChordText(content, originalKey, targetKey) {
        const originalIndex = getNoteIndex(toSelectorKey(originalKey));
        const targetIndex = getNoteIndex(targetKey);

        if (originalIndex < 0 || targetIndex < 0) return content;

        const steps = (targetIndex - originalIndex + 12) % 12;

        if (steps === 0) return content;

        return String(content || "")
            .replace(/\r/g, "")
            .split("\n")
            .map(function (line) {
                if (!isChordOnlyLine(line)) return line;

                // Preserve original spacing and chord alignment.
                return line.replace(/[^\s|]+/g, function (token) {
                    return transposeChordToken(token, steps, targetKey);
                });
            })
            .join("\n");
    }

    // =========================================
    // SONG DISPLAY MODE BUTTONS
    // =========================================

    function createDisplayModeControls() {
        if (isAdmin || displayModeControls || !soloSongContent) return;

        const soloSongBody = soloSongContent.closest(".solo-song-body");

        if (!soloSongBody) {
            console.error("Song viewer body was not found.");
            return;
        }

        displayModeControls = document.createElement("div");

        displayModeControls.id = "songLibraryDisplayModeControls";
        displayModeControls.className =
            "container-fluid px-3 py-3 border-bottom bg-light";

        displayModeControls.innerHTML = `
            <div class="d-flex flex-wrap align-items-center gap-3">
                <span class="small fw-semibold">Song Display:</span>

                <div
                    class="btn-group btn-group-sm"
                    role="group"
                    aria-label="Song display mode"
                >
                    <button
                        type="button"
                        class="btn btn-outline-secondary"
                        id="songLibraryLyricsButton"
                        data-display-mode="lyrics"
                    >
                        <i class="bi bi-file-text me-1"></i>
                        Lyrics Only
                    </button>

                    <button
                        type="button"
                        class="btn btn-outline-secondary"
                        id="songLibraryChordsButton"
                        data-display-mode="chords"
                    >
                        <i class="bi bi-music-note-list me-1"></i>
                        Lyrics with Chords
                    </button>
                </div>
            </div>
        `;

        soloSongBody.insertBefore(
            displayModeControls,
            soloSongBody.firstChild
        );

        displayModeControls
            .querySelectorAll("[data-display-mode]")
            .forEach(button => {
                button.addEventListener("click", function () {
                    if (!currentViewedSong) return;

                    displayMode = button.dataset.displayMode;

                    updateDisplayModeButtons();
                    updateTransposeVisibility();
                    renderCurrentSongContent();
                });
            });
    }

    function updateDisplayModeButtons() {
        if (!displayModeControls) return;

        displayModeControls
            .querySelectorAll("[data-display-mode]")
            .forEach(button => {
                const active =
                    button.dataset.displayMode === displayMode;

                button.classList.toggle("btn-primary", active);
                button.classList.toggle(
                    "btn-outline-secondary",
                    !active
                );

                button.setAttribute(
                    "aria-pressed",
                    active ? "true" : "false"
                );
            });
    }

    // =========================================
    // TRANSPOSITION VIEWER CONTROLS
    // BOTH MUSICIAN AND SINGER
    // =========================================

    function createTranspositionControls() {
        if (isAdmin || transposeControls || !soloSongContent) return;

        const soloSongBody = soloSongContent.closest(".solo-song-body");

        if (!soloSongBody) {
            console.error("Song viewer body was not found.");
            return;
        }

        transposeControls = document.createElement("div");

        transposeControls.id = "songLibraryTransposeControls";
        transposeControls.className =
            "container-fluid px-3 py-3 border-bottom bg-light";

        const optionsHTML = KEY_OPTIONS.map(option => `
            <option value="${option[0]}">${option[1]}</option>
        `).join("");

        transposeControls.innerHTML = `
            <div class="row g-2 align-items-end">

                <div class="col-12 col-sm-5 col-md-4">
                    <label
                        for="songLibraryTransposeKey"
                        class="form-label small fw-semibold mb-1"
                    >
                        <i class="bi bi-music-note me-1"></i>
                        Change Song Key
                    </label>

                    <select
                        class="form-select form-select-sm"
                        id="songLibraryTransposeKey"
                    >
                        ${optionsHTML}
                    </select>
                </div>

                <div class="col-auto">
                    <button
                        type="button"
                        class="btn btn-sm btn-outline-secondary"
                        id="songLibraryResetKey"
                    >
                        <i class="bi bi-arrow-counterclockwise me-1"></i>
                        Original Key
                    </button>
                </div>

                <div class="col-12">
                    <small
                        class="text-muted"
                        id="songLibraryDisplayKey"
                    ></small>
                </div>

            </div>
        `;

        if (
            displayModeControls &&
            displayModeControls.parentElement === soloSongBody
        ) {
            displayModeControls.insertAdjacentElement(
                "afterend",
                transposeControls
            );
        } else {
            soloSongBody.insertBefore(
                transposeControls,
                soloSongBody.firstChild
            );
        }

        transposeSelector = getElement("songLibraryTransposeKey");
        displayKeyElement = getElement("songLibraryDisplayKey");

        if (transposeSelector) {
            transposeSelector.addEventListener("change", function () {
                renderCurrentSongContent();
            });
        }

        const resetButton = getElement("songLibraryResetKey");

        if (resetButton) {
            resetButton.addEventListener("click", function () {
                if (!currentViewedSong || !transposeSelector) return;

                transposeSelector.value = toSelectorKey(
                    currentViewedSong.key
                );

                renderCurrentSongContent();
            });
        }
    }

    function updateTransposeVisibility() {
        if (isAdmin) return;

        if (!transposeControls) {
            createTranspositionControls();
        }

        if (!transposeControls) return;

        const chordContent = getChordContent(currentViewedSong);

        const shouldShow =
            Boolean(currentViewedSong) &&
            displayMode === "chords" &&
            Boolean(chordContent.trim());

        transposeControls.classList.toggle("d-none", !shouldShow);
        transposeControls.style.display = shouldShow ? "" : "none";
    }

    function renderTransposedSong() {
        if (!currentViewedSong) return "";

        const originalKey = currentViewedSong.key || "";
        const originalContent = getChordContent(currentViewedSong);

        const selectedKey = transposeSelector
            ? transposeSelector.value
            : toSelectorKey(originalKey);

        if (displayKeyElement) {
            displayKeyElement.textContent =
                "Original key: " + (originalKey || "Not specified") +
                " | Display key: " + selectedKey;
        }

        if (!originalContent.trim()) {
            return "No chord content has been added for this song.";
        }

        if (!originalKey) return originalContent;

        return transposeChordText(
            originalContent,
            originalKey,
            selectedKey
        );
    }

    // =========================================
    // DISPLAY CONTENT RENDERING
    // =========================================

    function renderCurrentSongContent() {
        if (!currentViewedSong || !soloSongContent) return;

        const song = currentViewedSong;
        const chordContent = getChordContent(song);
        const lyricsContent = getLyricsContent(song);

        const hasLyrics = Boolean(lyricsContent.trim());
        const hasChords = Boolean(chordContent.trim());

        if (isAdmin) {
            soloSongContent.textContent = hasChords
                ? chordContent
                : hasLyrics
                    ? lyricsContent
                    : "No song content has been added.";

            return;
        }

        if (displayMode === "lyrics") {
            soloSongContent.textContent = hasLyrics
                ? lyricsContent
                : hasChords
                    ? extractLyricsFromChordSheet(chordContent)
                    : "No lyrics have been added for this song.";

            return;
        }

        if (displayMode === "chords") {
            if (!hasChords) {
                soloSongContent.textContent =
                    "No chord content has been added for this song.";
                return;
            }

            // Both Musician and Singer can transpose.
            soloSongContent.textContent = renderTransposedSong();
        }
    }

    // =========================================
    // YOUTUBE SONG VIEWER
    // =========================================

    function renderSongYouTube(song) {
        if (!soloSongContent || !soloSongContent.parentElement) return;

        let videoContainer = getElement("soloSongYouTubeContainer");

        if (!videoContainer) {
            videoContainer = document.createElement("div");
            videoContainer.id = "soloSongYouTubeContainer";
            videoContainer.className = "mb-3";

            soloSongContent.parentElement.insertBefore(
                videoContainer,
                soloSongContent
            );
        }

        videoContainer.innerHTML = "";

        const videoId = getYouTubeVideoId(
            song.youtubeUrl || song.youtubeLink || ""
        );

        if (!videoId) {
            videoContainer.classList.add("d-none");
            return;
        }

        videoContainer.classList.remove("d-none");

        const ratio = document.createElement("div");
        ratio.className = "ratio ratio-16x9";
        ratio.style.maxWidth = "800px";
        ratio.style.margin = "0 auto";

        const iframe = document.createElement("iframe");

        iframe.src =
            "https://www.youtube-nocookie.com/embed/" +
            encodeURIComponent(videoId) +
            "?rel=0";

        iframe.title = "YouTube video player";

        iframe.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";

        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.className = "rounded";

        ratio.appendChild(iframe);
        videoContainer.appendChild(ratio);
    }

    // =========================================
    // DEMO SONGS
    // =========================================

    const demoSongs = [
        ["song-1", "10,000 Reasons (Bless the Lord)", "Matt Redman", "Worship", "G", "73"],
        ["song-2", "Amazing Grace", "John Newton", "Praise", "G", "90"],
        ["song-3", "How Great Is Our God", "Chris Tomlin", "Worship", "C", "78"]
    ].map(([id, title, artist, category, key, tempo]) => ({
        id,
        title,
        artist,
        category,
        key,
        tempo,
        lyrics: "Demo lyrics placeholder. Add the lyrics you are authorized to use.",
        chordContent: "",
        contentFormat: "lyrics-only",
        link: "",
        youtubeUrl: ""
    }));

    // =========================================
    // LOCAL STORAGE
    // =========================================

    function saveSongs(songs) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
    }

    function copyDemoSongs() {
        return demoSongs.map(song => ({ ...song }));
    }

    function getSongs() {
        const savedSongs = localStorage.getItem(STORAGE_KEY);

        if (!savedSongs) {
            saveSongs(demoSongs);
            return copyDemoSongs();
        }

        try {
            const parsedSongs = JSON.parse(savedSongs);

            if (!Array.isArray(parsedSongs)) {
                throw new Error("Saved songs is not an array.");
            }

            return parsedSongs.map(song => {
                let category = song.category || "Worship";

                if (category === "Contemporary Worship") {
                    category = "Worship";
                }

                if (category === "Hymn") {
                    category = "Praise";
                }

                const lyrics = song.lyrics || "";
                const chordContent = song.chordContent || "";

                return {
                    ...song,
                    category,
                    lyrics,
                    chordContent,

                    contentFormat: song.contentFormat ||
                        (chordContent.trim()
                            ? "lyrics-with-chords"
                            : "lyrics-only"),

                    link: song.link || "",
                    youtubeUrl: song.youtubeUrl || song.youtubeLink || ""
                };
            });

        } catch (error) {
            console.error("Unable to read saved songs:", error);

            localStorage.setItem(
                STORAGE_KEY + "_backup",
                savedSongs
            );

            return copyDemoSongs();
        }
    }

    // =========================================
    // ROLE INTERFACE
    // =========================================

    function configureRoleInterface() {
        [
            ["admin-only", isAdmin],
            ["musician-only", isMusician],
            ["singer-only", isSinger]
        ].forEach(([className, allowed]) => {
            document.querySelectorAll("." + className).forEach(element => {
                element.classList.toggle("d-none", !allowed);
            });
        });

        const view = isAdmin
            ? {
                home: "admin-dashboard.html",
                menu: "ADMIN MENU",
                role: "Admin",
                title: "Song Library Management",
                subtitle: "Admin Panel",
                page: "Manage worship songs, lyrics, and chord content.",
                table: "Manage your worship music collection."
            }
            : isSinger
                ? {
                    home: "singer-assignments.html",
                    menu: "SINGER MENU",
                    role: "Singer",
                    title: "Song Library",
                    subtitle: "Singer Workspace",
                    page: "Browse song lyrics for your worship assignments.",
                    table: "View lyrics for songs in the worship music collection."
                }
                : {
                    home: "musician-dashboard.html",
                    menu: "MUSICIAN MENU",
                    role: "Musician",
                    title: "Song Library",
                    subtitle: "Musician Workspace",
                    page: "Browse song content for your worship assignments.",
                    table: "View songs in the worship music collection."
                };

        const dashboardNavLink = getElement("dashboardNavLink");

        if (dashboardNavLink) {
            dashboardNavLink.href = view.home;
        }

        setText("sidebarMenuLabel", view.menu);
        setText("pageTopTitle", view.title);
        setText("pageTopSubtitle", view.subtitle);
        setText("pageDescription", view.page);
        setText("songTableDescription", view.table);

        setText(
            "userName",
            currentUser.name || currentUser.email || "User"
        );

        setText("userRole", view.role);

        document.querySelectorAll(".sidebar-nav .sidebar-link")
            .forEach(link => {
                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === "song-library.html"
                );
            });
    }

    // =========================================
    // PERMISSIONS AND STATISTICS
    // =========================================

    function requireAdmin() {
        if (!isAdmin) {
            showToast("You do not have permission to perform this action.", "warning");
            return false;
        }

        return true;
    }

    function updateStatistics(songs) {
        if (totalSongs) totalSongs.textContent = songs.length;

        if (praiseSongs) {
            praiseSongs.textContent =
                songs.filter(song => song.category === "Praise").length;
        }

        if (worshipSongs) {
            worshipSongs.textContent =
                songs.filter(song => song.category === "Worship").length;
        }
    }

    function getContentLabel(song) {
        const lyrics = getLyricsContent(song);
        const chords = getChordContent(song);

        const hasLyrics = Boolean(lyrics.trim());
        const hasChords = Boolean(chords.trim());

        if (isAdmin) {
            if (hasLyrics && hasChords) return "Lyrics + Chords";
            if (hasLyrics) return "Lyrics Only";
            if (hasChords) return "Chords Only";
            return "No Content";
        }

        if (isMusician) {
            return hasChords ? "Chords Available" : "No Chords";
        }

        if (isSinger) {
            return hasLyrics ? "Lyrics Available" : "No Lyrics";
        }

        return "No Content";
    }

    // =========================================
    // RENDER SONGS
    // =========================================

    function renderSongs() {
        if (!songTableBody) return;

        const songs = getSongs();

        const search = songSearch
            ? songSearch.value.trim().toLowerCase()
            : "";

        const category = categoryFilter
            ? categoryFilter.value
            : "all";

        const filtered = songs.filter(song => {
            const matchesSearch =
                (song.title || "").toLowerCase().includes(search) ||
                (song.artist || "").toLowerCase().includes(search);

            return matchesSearch &&
                (category === "all" || song.category === category);
        });

        updateStatistics(songs);
        songTableBody.innerHTML = "";

        if (emptySongs) {
            emptySongs.classList.toggle("d-none", filtered.length > 0);
        }

        filtered.forEach(song => {
            const id = escapeHTML(song.id);

            const categoryClass = song.category === "Praise"
                ? "bg-danger-subtle text-danger"
                : "bg-success-subtle text-success";

            const actions = isAdmin
                ? `
                    <div class="btn-group btn-group-sm">
                        <button
                            type="button"
                            class="btn btn-outline-primary"
                            data-action="view"
                            data-id="${id}"
                            title="View Song"
                        >
                            <i class="bi bi-eye"></i>
                        </button>

                        <button
                            type="button"
                            class="btn btn-outline-secondary"
                            data-action="edit"
                            data-id="${id}"
                            title="Edit Song"
                        >
                            <i class="bi bi-pencil"></i>
                        </button>

                        <button
                            type="button"
                            class="btn btn-outline-danger"
                            data-action="delete"
                            data-id="${id}"
                            title="Delete Song"
                        >
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                `
                : `
                    <button
                        type="button"
                        class="btn btn-outline-primary btn-sm"
                        data-action="view"
                        data-id="${id}"
                    >
                        <i class="bi bi-eye me-1"></i>
                        View
                    </button>
                `;

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="fw-semibold">
                        ${escapeHTML(song.title)}
                    </div>
                </td>

                <td>${escapeHTML(song.artist)}</td>

                <td>
                    <span class="badge ${categoryClass}">
                        ${escapeHTML(song.category)}
                    </span>
                </td>

                <td>${escapeHTML(song.key || "-")}</td>

                <td>${escapeHTML(song.tempo || "-")} BPM</td>

                <td>
                    <span class="badge bg-light text-dark border">
                        ${escapeHTML(getContentLabel(song))}
                    </span>
                </td>

                <td class="text-end">${actions}</td>
            `;

            songTableBody.appendChild(row);
        });
    }

    // =========================================
    // ADD / EDIT / SAVE SONG
    // =========================================

    function findSong(id) {
        return getSongs().find(song =>
            String(song.id) === String(id)
        );
    }

    function setSaveButton(label) {
        if (saveSongBtn) {
            saveSongBtn.innerHTML =
                `<i class="bi bi-check-lg me-1"></i> ${label}`;
        }
    }

    function resetSongForm() {
        if (!songForm) return;

        songForm.reset();

        if (songId) songId.value = "";

        if (songModalTitle) {
            songModalTitle.textContent = "Add New Song";
        }

        setSaveButton("Save Song");
        updateSongContentHelp();

        youtubeCheckToken++;

        resetYouTubeCheckButton();
        destroyYouTubePreview();

        if (youtubeInput) youtubeInput.value = "";

        setYouTubeStatus(
            "No YouTube link checked yet.",
            "text-secondary"
        );
    }

    function openAddSongModal() {
        if (!requireAdmin() || !songModal) return;

        resetSongForm();
        songModal.show();
    }

    function openEditSongModal(id) {
        if (!requireAdmin() || !songModal) return;

        const song = findSong(id);

        if (!song) {
            showToast("Song not found.", "error");
            return;
        }

        resetSongForm();

        songId.value = song.id;
        songTitle.value = song.title || "";
        songArtist.value = song.artist || "";
        songCategory.value = song.category || "";
        songKey.value = song.key || "";
        songTempo.value = song.tempo || "";

        if (songContent) {
            songContent.value = getSongContentForEditor(song).content;
        }

        if (songLink) {
            songLink.value = song.link || "";
        }

        if (youtubeInput) {
            youtubeInput.value = song.youtubeUrl || song.youtubeLink || "";

            if (youtubeInput.value) {
                setYouTubeStatus(
                    "Saved YouTube link. Click Check Link to verify it again.",
                    "text-secondary"
                );
            }
        }

        songModalTitle.textContent = "Edit Song";
        setSaveButton("Update Song");

        songModal.show();
    }

    function handleSongSubmit(event) {
        event.preventDefault();

        if (!requireAdmin()) return;

        const songs = getSongs();
        const currentId = songId.value;

        const youtubeUrl = youtubeInput
            ? youtubeInput.value.trim()
            : "";

        if (youtubeUrl && !getYouTubeVideoId(youtubeUrl)) {
            showToast(
                "The YouTube URL is invalid. Please correct it or remove the URL before saving."
            , "error");
            return;
        }

        const contentData = getSongContentForSaving();

        const songData = {
            id: currentId || generateSongId(),

            title: songTitle.value.trim(),
            artist: songArtist.value.trim(),
            category: songCategory.value,

            key: songKey.value.trim(),
            tempo: songTempo.value,

            ...contentData,

            link: songLink ? songLink.value.trim() : "",
            youtubeUrl
        };

        if (
            !songData.title ||
            !songData.artist ||
            !songData.category ||
            !songData.key ||
            !songData.tempo
        ) {
            showToast("Please complete all required song information.", "warning");
            return;
        }

        if (!songContent || !songContent.value.trim()) {
            showToast("Please enter the song content.", "warning");

            if (songContent) songContent.focus();

            return;
        }

        if (currentId) {
            const index = songs.findIndex(song =>
                String(song.id) === String(currentId)
            );

            if (index === -1) {
                showToast("The song could not be found.", "error");
                return;
            }

            songs[index] = {
                ...songs[index],
                ...songData
            };

        } else {
            songs.push(songData);
        }

        saveSongs(songs);
        renderSongs();

        songModal.hide();

        showToast(
            currentId
                ? "Song updated successfully."
                : "Song added successfully."
        , "success");
    }

    // =========================================
    // FULL-SCREEN SOLO SONG VIEWER
    // =========================================

    function viewSong(id) {
        if (!soloSongModal) return;

        const song = findSong(id);

        if (!song) {
            showToast("Song not found.", "error");
            return;
        }

        currentViewedSong = song;

        soloSongTitle.textContent = song.title || "Untitled Song";

        soloSongArtist.textContent =
            (song.artist || "Unknown Artist") +
            " | Key: " + (song.key || "-") +
            " | Tempo: " + (song.tempo || "-") + " BPM";

        // Musician defaults to chords.
        // Singer defaults to lyrics.
        displayMode = isMusician ? "chords" : "lyrics";

        if (!isAdmin) {
            createDisplayModeControls();

            // Both roles receive the Change Song Key controls.
            createTranspositionControls();

            if (transposeSelector) {
                transposeSelector.value = toSelectorKey(song.key);
            }
        }

        updateDisplayModeButtons();
        updateTransposeVisibility();

        renderSongYouTube(song);
        renderCurrentSongContent();

        const savedFontSize = Number(
            localStorage.getItem(
                isSinger ? SINGER_FONT_SIZE_KEY : FONT_SIZE_KEY
            )
        );

        soloSongFontSize =
            Number.isFinite(savedFontSize) && savedFontSize >= 0.85
                ? Math.min(savedFontSize, 2.5)
                : 1.15;

        updateSongFontSize();

        soloSongModal.show();
    }

    // =========================================
    // FONT SIZE CONTROLS
    // =========================================

    function updateSongFontSize() {
        if (soloSongContent) {
            soloSongContent.style.fontSize =
                soloSongFontSize + "rem";
        }
    }

    function changeFontSize(step) {
        soloSongFontSize = Math.min(
            2.5,
            Math.max(0.85, soloSongFontSize + step)
        );

        updateSongFontSize();

        const key = isSinger
            ? SINGER_FONT_SIZE_KEY
            : FONT_SIZE_KEY;

        localStorage.setItem(key, String(soloSongFontSize));
    }

    if (decreaseSongFont) {
        decreaseSongFont.addEventListener("click", function () {
            changeFontSize(-0.15);
        });
    }

    if (increaseSongFont) {
        increaseSongFont.addEventListener("click", function () {
            changeFontSize(0.15);
        });
    }

    // =========================================
    // DELETE SONG
    // =========================================

    function openDeleteSongModal(id) {
        if (!requireAdmin() || !deleteSongModal) return;

        const song = findSong(id);

        if (!song) {
            showToast("Song not found.", "error");
            return;
        }

        songToDelete = song.id;

        if (deleteSongName) {
            deleteSongName.textContent = song.title;
        }

        deleteSongModal.show();
    }

    function confirmDeleteSong() {
        if (!requireAdmin() || songToDelete === null) return;

        saveSongs(
            getSongs().filter(song =>
                String(song.id) !== String(songToDelete)
            )
        );

        songToDelete = null;

        deleteSongModal.hide();
        renderSongs();

        showToast("Song deleted successfully.", "success");
    }

    // =========================================
    // EVENT LISTENERS
    // =========================================

    if (songTableBody) {
        songTableBody.addEventListener("click", function (event) {
            const button = event.target.closest("button[data-action]");

            if (!button) return;

            const { action, id } = button.dataset;

            if (action === "view") {
                viewSong(id);

            } else if (action === "edit" && isAdmin) {
                openEditSongModal(id);

            } else if (action === "delete" && isAdmin) {
                openDeleteSongModal(id);
            }
        });
    }

    if (addSongBtn) {
        addSongBtn.addEventListener("click", openAddSongModal);
    }

    if (songForm) {
        songForm.addEventListener("submit", handleSongSubmit);
    }

    if (confirmDeleteSongBtn) {
        confirmDeleteSongBtn.addEventListener(
            "click",
            confirmDeleteSong
        );
    }

    if (songSearch) {
        songSearch.addEventListener("input", renderSongs);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", renderSongs);
    }

    if (songModalElement) {
        songModalElement.addEventListener(
            "hidden.bs.modal",
            resetSongForm
        );
    }

    if (soloSongModalElement) {
        soloSongModalElement.addEventListener(
            "hidden.bs.modal",
            function () {
                currentViewedSong = null;

                if (transposeControls) {
                    transposeControls.classList.add("d-none");
                    transposeControls.style.display = "none";
                }
            }
        );
    }

    if (deleteSongModalElement) {
        deleteSongModalElement.addEventListener(
            "hidden.bs.modal",
            function () {
                songToDelete = null;
            }
        );
    }

    // =========================================
    // INITIALIZATION
    // =========================================

    async function initialize() {
        try {
            if (!window.WorshipHubAuth) {
                window.location.replace("index.html");
                return;
            }

            currentUser = await window.WorshipHubAuth.getIdentity();

            if (!currentUser) {
                window.location.replace("index.html");
                return;
            }

            const userRole = String(currentUser.role || "")
                .trim()
                .toLowerCase();

            if (!["admin", "musician", "singer"].includes(userRole)) {
                showToast(
                    "You are not authorized to access the Song Library."
                , "error");

                window.location.replace("index.html");
                return;
            }

            currentUser.role = userRole;

            isAdmin = userRole === "admin";
            isSinger = userRole === "singer";
            isMusician = userRole === "musician";

            configureRoleInterface();
            updateSongContentHelp();

            if (isAdmin) {
                createYouTubeField();
            }

            // Both Musician and Singer get both viewer controls.
            if (!isAdmin) {
                createDisplayModeControls();
                createTranspositionControls();
            }

            updateDisplayModeButtons();
            updateTransposeVisibility();

            renderSongs();

        } catch (error) {
            console.error(
                "Song Library initialization failed:",
                error
            );

            showToast(
                "Unable to load the Song Library. Please log in again."
            , "error");

            window.location.replace("index.html");
        }
    }

    initialize();

})();
