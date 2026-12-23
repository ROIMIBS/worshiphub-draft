
/* =========================================
   WORSHIPHUB - SONG LIBRARY
   Admin, Musician and Singer
   Full-Screen Solo Song Viewer
   Separate Lyrics and Chord Content
   Musician Automatic Chord Transposition
   Admin YouTube Link Checker
========================================= */

(function () {
    "use strict";

    const STORAGE_KEY = "worshiphub_songs";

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
    let isAdmin = false;
    let isSinger = false;
    let isMusician = false;

    let songToDelete = null;
    let soloSongFontSize = 1.15;
    let currentViewedSong = null;

    let transposeSelector = null;
    let displayKeyElement = null;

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
    const songLyrics = document.getElementById("songLyrics");
    const songLink = document.getElementById("songLink");
    const chordContent = document.getElementById("chordContent");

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
    // HELPERS
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    function getElement(id) {
        return document.getElementById(id);
    }

    function generateSongId() {
        return "song-" + Date.now() + "-" + Math.floor(Math.random() * 10000);
    }

    // =========================================
    // YOUTUBE URL HELPERS
    // =========================================

    function getYouTubeVideoId(value) {
        if (!value) return null;

        try {
            const url = new URL(String(value).trim());
            const host = url.hostname.toLowerCase().replace(/^www\./, "");

            const allowedHosts = [
                "youtube.com",
                "m.youtube.com",
                "music.youtube.com",
                "youtube-nocookie.com",
                "youtu.be"
            ];

            if (!allowedHosts.includes(host)) {
                return null;
            }

            let videoId = "";

            if (host === "youtu.be") {
                videoId = url.pathname.split("/").filter(Boolean)[0] || "";
            } else if (url.pathname === "/watch") {
                videoId = url.searchParams.get("v") || "";
            } else {
                const parts = url.pathname.split("/").filter(Boolean);

                const supportedPaths = [
                    "embed",
                    "shorts",
                    "live",
                    "v"
                ];

                if (
                    parts.length >= 2 &&
                    supportedPaths.includes(parts[0])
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

    function loadYouTubeAPI() {
        if (window.YT && window.YT.Player) {
            return Promise.resolve();
        }

        if (youtubeApiPromise) {
            return youtubeApiPromise;
        }

        youtubeApiPromise = new Promise(function (resolve, reject) {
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
                YouTube Video URL
            </label>

            <div class="input-group">
                <input
                    type="url"
                    class="form-control"
                    id="songYoutubeUrl"
                    placeholder="https://www.youtube.com/watch?v=..."
                >

                <button
                    type="button"
                    class="btn btn-outline-danger"
                    id="checkYouTubeBtn"
                >
                    <i class="bi bi-youtube me-1"></i>
                    Check Link
                </button>
            </div>

            <div class="form-text">
                Paste the YouTube link and check whether the video is available
                and can be embedded before saving.
            </div>

            <div
                id="youtubeCheckStatus"
                class="small mt-2"
                role="status"
                aria-live="polite"
            >
                No YouTube link checked yet.
            </div>

            <div
                id="youtubePreviewContainer"
                class="mt-3 d-none"
            >
                <div class="fw-semibold small mb-2">
                    YouTube Preview
                </div>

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

        if (playerContainer) {
            playerContainer.innerHTML = "";
        }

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

        button.disabled = true;
        button.innerHTML = `
            <span class="spinner-border spinner-border-sm me-1"
                aria-hidden="true"></span>
            Checking...
        `;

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
                        rel: 0,
                        enablejsapi: 1
                    },

                    events: {
                        onReady: function (event) {
                            if (token !== youtubeCheckToken) {
                                event.target.destroy();
                                return;
                            }

                            event.target.cueVideoById(videoId);

                            setYouTubeStatus(
                                "Video loaded. Embedding appears to be allowed. You can preview it below.",
                                "text-success"
                            );
                        },

                        onError: function (event) {
                            if (token !== youtubeCheckToken) return;

                            const errorCode = event.data;

                            if (errorCode === 100) {
                                setYouTubeStatus(
                                    "Video unavailable, deleted, or private. Please replace the link.",
                                    "text-danger"
                                );

                            } else if (
                                errorCode === 101 ||
                                errorCode === 150
                            ) {
                                setYouTubeStatus(
                                    "Embedding is not allowed for this video. Please use another YouTube link.",
                                    "text-danger"
                                );

                            } else if (errorCode === 2) {
                                setYouTubeStatus(
                                    "Invalid video ID. Please check the URL.",
                                    "text-danger"
                                );

                            } else {
                                setYouTubeStatus(
                                    "YouTube returned an error. The video could not be verified.",
                                    "text-warning"
                                );
                            }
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
                button.disabled = false;
                button.innerHTML = `
                    <i class="bi bi-youtube me-1"></i>
                    Check Link
                `;
            }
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
    // TRANSPOSITION VIEWER CONTROLS
    // =========================================

    function createTranspositionControls() {
        if (!isMusician || transposeSelector) return;

        const soloSongBody = soloSongContent.closest(".solo-song-body");

        if (!soloSongBody) return;

        const controls = document.createElement("div");

        controls.id = "songLibraryTransposeControls";
        controls.className = "container-fluid px-3 py-3 border-bottom bg-light";

        controls.innerHTML = `
            <div class="row g-2 align-items-end">

                <div class="col-12 col-sm-5 col-md-4">
                    <label for="songLibraryTransposeKey"
                        class="form-label small fw-semibold mb-1">
                        Change Song Key
                    </label>

                    <select class="form-select form-select-sm"
                        id="songLibraryTransposeKey">
                        <option value="C">C</option>
                        <option value="C#">C# / Db</option>
                        <option value="D">D</option>
                        <option value="D#">D# / Eb</option>
                        <option value="E">E</option>
                        <option value="F">F</option>
                        <option value="F#">F# / Gb</option>
                        <option value="G">G</option>
                        <option value="G#">G# / Ab</option>
                        <option value="A">A</option>
                        <option value="A#">A# / Bb</option>
                        <option value="B">B</option>
                    </select>
                </div>

                <div class="col-auto">
                    <button type="button"
                        class="btn btn-sm btn-outline-secondary"
                        id="songLibraryResetKey">
                        <i class="bi bi-arrow-counterclockwise me-1"></i>
                        Original Key
                    </button>
                </div>

                <div class="col-12">
                    <small class="text-muted">
                        Changing the key only changes the displayed chords.
                        The original song arrangement remains unchanged.
                    </small>
                </div>

            </div>
        `;

        soloSongBody.insertBefore(controls, soloSongBody.firstChild);

        transposeSelector = document.getElementById(
            "songLibraryTransposeKey"
        );

        displayKeyElement = document.createElement("span");
        displayKeyElement.id = "songLibraryDisplayKey";
        displayKeyElement.className = "d-block small text-muted mt-2";

        controls.querySelector(".row").appendChild(displayKeyElement);

        transposeSelector.addEventListener("change", renderTransposedSong);

        document.getElementById("songLibraryResetKey").addEventListener(
            "click",
            function () {
                if (!currentViewedSong) return;

                transposeSelector.value = currentViewedSong.key || "C";
                renderTransposedSong();
            }
        );
    }

    function renderTransposedSong() {
        if (!currentViewedSong || !transposeSelector) return;

        const originalKey = currentViewedSong.key || "";
        const selectedKey = transposeSelector.value || originalKey;
        const originalContent = currentViewedSong.chordContent || "";

        if (displayKeyElement) {
            displayKeyElement.textContent =
                "Original key: " + (originalKey || "Not specified") +
                " | Display key: " + (selectedKey || "Not specified");
        }

        if (!originalContent.trim()) {
            soloSongContent.textContent =
                "No chord content has been added for this song.";
            return;
        }

        if (!originalKey || !selectedKey) {
            soloSongContent.textContent = originalContent;
            return;
        }

        soloSongContent.textContent = transposeChordText(
            originalContent,
            originalKey,
            selectedKey
        );
    }

    // =========================================
    // YOUTUBE SONG VIEWER
    // =========================================

    function renderSongYouTube(song) {
        const contentParent = soloSongContent.parentElement;

        if (!contentParent) return;

        let videoContainer = getElement("soloSongYouTubeContainer");

        if (!videoContainer) {
            videoContainer = document.createElement("div");
            videoContainer.id = "soloSongYouTubeContainer";
            videoContainer.className = "mb-3";

            contentParent.insertBefore(
                videoContainer,
                soloSongContent
            );
        }

        videoContainer.innerHTML = "";

        const videoId = getYouTubeVideoId(song.youtubeUrl || "");

        if (!videoId) {
            videoContainer.classList.add("d-none");
            return;
        }

        videoContainer.classList.remove("d-none");

        const ratio = document.createElement("div");
        ratio.className = "ratio ratio-16x9";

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
        {
            id: "song-1",
            title: "10,000 Reasons (Bless the Lord)",
            artist: "Matt Redman",
            category: "Worship",
            key: "G",
            tempo: "73",
            lyrics: "Demo lyrics placeholder. Add the lyrics you are authorized to use.",
            chordContent: "",
            link: "",
            youtubeUrl: ""
        },
        {
            id: "song-2",
            title: "Amazing Grace",
            artist: "John Newton",
            category: "Praise",
            key: "G",
            tempo: "90",
            lyrics: "Demo lyrics placeholder. Add the lyrics you are authorized to use.",
            chordContent: " ",
            link: "",
            youtubeUrl: ""
        },
        {
            id: "song-3",
            title: "How Great Is Our God",
            artist: "Chris Tomlin",
            category: "Worship",
            key: "C",
            tempo: "78",
            lyrics: "Demo lyrics placeholder. Add the lyrics you are authorized to use.",
            chordContent: "",
            link: "",
            youtubeUrl: ""
        }
    ];

    // =========================================
    // LOCAL STORAGE
    // =========================================

    function saveSongs(songs) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
    }

    function getSongs() {
        const savedSongs = localStorage.getItem(STORAGE_KEY);

        if (!savedSongs) {
            saveSongs(demoSongs);
            return demoSongs.map(song => ({ ...song }));
        }

        try {
            const parsedSongs = JSON.parse(savedSongs);

            if (!Array.isArray(parsedSongs)) {
                saveSongs(demoSongs);
                return demoSongs.map(song => ({ ...song }));
            }

            return parsedSongs.map(function (song) {
                let category = song.category || "Worship";

                if (category === "Contemporary Worship") {
                    category = "Worship";
                }

                if (category === "Hymn") {
                    category = "Praise";
                }

                return {
                    ...song,
                    category: category,
                    lyrics: song.lyrics || "",
                    chordContent: song.chordContent || "",
                    link: song.link || "",
                    youtubeUrl: song.youtubeUrl || ""
                };
            });

        } catch (error) {
            console.error("Unable to read saved songs:", error);

            saveSongs(demoSongs);
            return demoSongs.map(song => ({ ...song }));
        }
    }

    // =========================================
    // ROLE INTERFACE
    // =========================================

    function configureRoleInterface() {
        document.querySelectorAll(".admin-only").forEach(function (element) {
            element.classList.toggle("d-none", !isAdmin);
        });

        document.querySelectorAll(".musician-only").forEach(function (element) {
            element.classList.toggle("d-none", !isMusician);
        });

        document.querySelectorAll(".singer-only").forEach(function (element) {
            element.classList.toggle("d-none", !isSinger);
        });

        const dashboardNavLink = getElement("dashboardNavLink");
        const sidebarMenuLabel = getElement("sidebarMenuLabel");

        const userName = getElement("userName");
        const userRole = getElement("userRole");

        const pageTopTitle = getElement("pageTopTitle");
        const pageTopSubtitle = getElement("pageTopSubtitle");
        const pageDescription = getElement("pageDescription");
        const songTableDescription = getElement("songTableDescription");

        if (isAdmin) {
            dashboardNavLink.href = "admin-dashboard.html";
            sidebarMenuLabel.textContent = "ADMIN MENU";

            pageTopTitle.textContent = "Song Library Management";
            pageTopSubtitle.textContent = "Admin Panel";

            pageDescription.textContent =
                "Manage worship songs, lyrics, and chord content.";

            songTableDescription.textContent =
                "Manage your worship music collection.";

        } else if (isSinger) {
            dashboardNavLink.href = "singer-assignments.html";
            sidebarMenuLabel.textContent = "SINGER MENU";

            pageTopTitle.textContent = "Song Library";
            pageTopSubtitle.textContent = "Singer Workspace";

            pageDescription.textContent =
                "Browse song lyrics for your worship assignments.";

            songTableDescription.textContent =
                "View lyrics for songs in the worship music collection.";

        } else {
            dashboardNavLink.href = "musician-dashboard.html";
            sidebarMenuLabel.textContent = "MUSICIAN MENU";

            pageTopTitle.textContent = "Song Library";
            pageTopSubtitle.textContent = "Musician Workspace";

            pageDescription.textContent =
                "Browse chord content for your worship assignments.";

            songTableDescription.textContent =
                "View chord progressions for songs in the worship music collection.";
        }

        userName.textContent =
            currentUser.name || currentUser.email || "User";

        userRole.textContent =
            isAdmin ? "Admin" :
            isSinger ? "Singer" : "Musician";

        document.querySelectorAll(".sidebar-nav .sidebar-link").forEach(function (link) {
            link.classList.remove("active");

            if (link.getAttribute("href") === "song-library.html") {
                link.classList.add("active");
            }
        });
    }

    // =========================================
    // PERMISSIONS
    // =========================================

    function requireAdmin() {
        if (!isAdmin) {
            alert("You do not have permission to perform this action.");
            return false;
        }

        return true;
    }

    // =========================================
    // STATISTICS
    // =========================================

    function updateStatistics(songs) {
        totalSongs.textContent = songs.length;

        praiseSongs.textContent = songs.filter(function (song) {
            return song.category === "Praise";
        }).length;

        worshipSongs.textContent = songs.filter(function (song) {
            return song.category === "Worship";
        }).length;
    }

    // =========================================
    // CONTENT LABEL
    // =========================================

    function getContentLabel(song) {
        const hasLyrics = Boolean(song.lyrics && song.lyrics.trim());
        const hasChords = Boolean(song.chordContent && song.chordContent.trim());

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
        const songs = getSongs();

        const searchValue = songSearch.value.trim().toLowerCase();
        const selectedCategory = categoryFilter.value;

        const filteredSongs = songs.filter(function (song) {
            const matchesSearch =
                (song.title || "").toLowerCase().includes(searchValue) ||
                (song.artist || "").toLowerCase().includes(searchValue);

            const matchesCategory =
                selectedCategory === "all" ||
                song.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });

        updateStatistics(songs);
        songTableBody.innerHTML = "";

        if (filteredSongs.length === 0) {
            emptySongs.classList.remove("d-none");
            return;
        }

        emptySongs.classList.add("d-none");

        filteredSongs.forEach(function (song) {
            const categoryClass =
                song.category === "Praise"
                    ? "bg-danger-subtle text-danger"
                    : "bg-success-subtle text-success";

            const row = document.createElement("tr");

            const actionsHTML = isAdmin
                ? `
                    <td class="text-end">
                        <div class="btn-group btn-group-sm">

                            <button type="button"
                                    class="btn btn-outline-primary"
                                    data-action="view"
                                    data-id="${escapeHTML(song.id)}"
                                    title="View Song">
                                <i class="bi bi-eye"></i>
                            </button>

                            <button type="button"
                                    class="btn btn-outline-secondary"
                                    data-action="edit"
                                    data-id="${escapeHTML(song.id)}"
                                    title="Edit Song">
                                <i class="bi bi-pencil"></i>
                            </button>

                            <button type="button"
                                    class="btn btn-outline-danger"
                                    data-action="delete"
                                    data-id="${escapeHTML(song.id)}"
                                    title="Delete Song">
                                <i class="bi bi-trash"></i>
                            </button>

                        </div>
                    </td>
                `
                : `
                    <td class="text-end">
                        <button type="button"
                                class="btn btn-outline-primary btn-sm"
                                data-action="view"
                                data-id="${escapeHTML(song.id)}">
                            <i class="bi bi-eye me-1"></i>
                            View
                        </button>
                    </td>
                `;

            row.innerHTML = `
                <td>
                    <div class="fw-semibold">${escapeHTML(song.title)}</div>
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

                ${actionsHTML}
            `;

            songTableBody.appendChild(row);
        });
    }

    // =========================================
    // RESET FORM
    // =========================================

    function resetSongForm() {
        songForm.reset();

        songId.value = "";
        songModalTitle.textContent = "Add New Song";
        saveSongBtn.textContent = "Save Song";

        songLyrics.value = "";
        chordContent.value = "";

        youtubeCheckToken++;
        destroyYouTubePreview();

        if (youtubeInput) {
            youtubeInput.value = "";
        }

        setYouTubeStatus(
            "No YouTube link checked yet.",
            "text-secondary"
        );
    }

    // =========================================
    // ADD SONG
    // =========================================

    function openAddSongModal() {
        if (!requireAdmin()) return;

        resetSongForm();
        songModal.show();
    }

    // =========================================
    // EDIT SONG
    // =========================================

    function openEditSongModal(id) {
        if (!requireAdmin()) return;

        const songs = getSongs();

        const song = songs.find(function (item) {
            return String(item.id) === String(id);
        });

        if (!song) {
            alert("Song not found.");
            return;
        }

        resetSongForm();

        songId.value = song.id;
        songTitle.value = song.title || "";
        songArtist.value = song.artist || "";
        songCategory.value = song.category || "";
        songKey.value = song.key || "";
        songTempo.value = song.tempo || "";

        songLyrics.value = song.lyrics || "";
        chordContent.value = song.chordContent || "";
        songLink.value = song.link || "";

        if (youtubeInput) {
            youtubeInput.value = song.youtubeUrl || "";

            if (song.youtubeUrl) {
                setYouTubeStatus(
                    "Saved YouTube link. Click Check Link to verify it again.",
                    "text-secondary"
                );
            }
        }

        songModalTitle.textContent = "Edit Song";
        saveSongBtn.textContent = "Update Song";

        songModal.show();
    }

    // =========================================
    // SAVE SONG
    // =========================================

    function handleSongSubmit(event) {
        event.preventDefault();

        if (!requireAdmin()) return;

        const songs = getSongs();
        const currentId = songId.value;

        const youtubeUrl = youtubeInput
            ? youtubeInput.value.trim()
            : "";

        if (youtubeUrl && !getYouTubeVideoId(youtubeUrl)) {
            alert(
                "The YouTube URL is invalid. Please correct it or remove the URL before saving."
            );
            return;
        }

        const songData = {
            id: currentId || generateSongId(),
            title: songTitle.value.trim(),
            artist: songArtist.value.trim(),
            category: songCategory.value,
            key: songKey.value.trim(),
            tempo: songTempo.value,
            lyrics: songLyrics.value.trim(),
            chordContent: chordContent.value.trim(),
            link: songLink.value.trim(),
            youtubeUrl: youtubeUrl
        };

        if (
            !songData.title ||
            !songData.artist ||
            !songData.category ||
            !songData.key ||
            !songData.tempo
        ) {
            alert("Please complete all required song information.");
            return;
        }

        if (!songData.lyrics && !songData.chordContent) {
            alert("Please enter either song lyrics or chord content.");
            return;
        }

        if (currentId) {
            const songIndex = songs.findIndex(function (song) {
                return String(song.id) === String(currentId);
            });

            if (songIndex === -1) {
                alert("The song could not be found.");
                return;
            }

            songs[songIndex] = songData;

        } else {
            songs.push(songData);
        }

        saveSongs(songs);
        renderSongs();
        songModal.hide();

        alert(currentId
            ? "Song updated successfully."
            : "Song added successfully.");
    }

    // =========================================
    // FULL-SCREEN SOLO SONG VIEWER
    // =========================================

    function viewSong(id) {
        const songs = getSongs();

        const song = songs.find(function (item) {
            return String(item.id) === String(id);
        });

        if (!song) {
            alert("Song not found.");
            return;
        }

        currentViewedSong = song;

        const hasLyrics = Boolean(song.lyrics && song.lyrics.trim());
        const hasChords = Boolean(song.chordContent && song.chordContent.trim());

        soloSongTitle.textContent = song.title || "Untitled Song";

        soloSongArtist.textContent =
            (song.artist || "Unknown Artist") +
            " | Key: " + (song.key || "-") +
            " | Tempo: " + (song.tempo || "-") + " BPM";

        let content = "";

        if (isAdmin) {
            if (hasLyrics) {
                content += "SONG LYRICS\n\n";
                content += song.lyrics + "\n\n";
            }

            if (hasChords) {
                content += "CHORD CONTENT\n\n";
                content += song.chordContent;
            }

        } else if (isSinger) {
            content = hasLyrics
                ? song.lyrics
                : "No lyrics have been added for this song.";

        } else if (isMusician) {
            content = hasChords
                ? song.chordContent
                : "No chord content has been added for this song.";
        }

        soloSongContent.textContent = content;

        renderSongYouTube(song);

        soloSongFontSize = 1.15;
        updateSongFontSize();

        if (isMusician) {
            createTranspositionControls();

            if (transposeSelector) {
                transposeSelector.value = song.key || "C";
            }

            renderTransposedSong();
        }

        soloSongModal.show();
    }

    // =========================================
    // FONT SIZE CONTROLS
    // =========================================

    function updateSongFontSize() {
        if (!soloSongContent) return;

        soloSongContent.style.fontSize = soloSongFontSize + "rem";
    }

    if (decreaseSongFont) {
        decreaseSongFont.addEventListener("click", function (event) {
            event.preventDefault();

            soloSongFontSize = Math.max(0.85, soloSongFontSize - 0.15);

            updateSongFontSize();
        });
    }

    if (increaseSongFont) {
        increaseSongFont.addEventListener("click", function (event) {
            event.preventDefault();

            soloSongFontSize = Math.min(2.5, soloSongFontSize + 0.15);

            updateSongFontSize();
        });
    }

    // =========================================
    // DELETE SONG
    // =========================================

    function openDeleteSongModal(id) {
        if (!requireAdmin()) return;

        const songs = getSongs();

        const song = songs.find(function (item) {
            return String(item.id) === String(id);
        });

        if (!song) {
            alert("Song not found.");
            return;
        }

        songToDelete = song.id;
        deleteSongName.textContent = song.title;

        deleteSongModal.show();
    }

    function confirmDeleteSong() {
        if (!requireAdmin() || songToDelete === null) return;

        const songs = getSongs();

        const updatedSongs = songs.filter(function (song) {
            return String(song.id) !== String(songToDelete);
        });

        saveSongs(updatedSongs);

        songToDelete = null;

        deleteSongModal.hide();
        renderSongs();

        alert("Song deleted successfully.");
    }

    // =========================================
    // TABLE ACTIONS
    // =========================================

    songTableBody.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "view") {
            viewSong(id);

        } else if (action === "edit" && isAdmin) {
            openEditSongModal(id);

        } else if (action === "delete" && isAdmin) {
            openDeleteSongModal(id);
        }
    });

    // =========================================
    // EVENT LISTENERS
    // =========================================

    addSongBtn.addEventListener("click", openAddSongModal);

    songForm.addEventListener("submit", handleSongSubmit);

    confirmDeleteSongBtn.addEventListener("click", confirmDeleteSong);

    songSearch.addEventListener("input", renderSongs);

    categoryFilter.addEventListener("change", renderSongs);

    songModalElement.addEventListener("hidden.bs.modal", resetSongForm);

    soloSongModalElement.addEventListener("hidden.bs.modal", function () {
        currentViewedSong = null;
    });

    deleteSongModalElement.addEventListener("hidden.bs.modal", function () {
        songToDelete = null;
    });

    // =========================================
    // INITIALIZE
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

            if (!["admin", "musician", "singer"].includes(currentUser.role)) {
                alert("You are not authorized to access the Song Library.");
                window.location.replace("index.html");
                return;
            }

            isAdmin = currentUser.role === "admin";
            isSinger = currentUser.role === "singer";
            isMusician = currentUser.role === "musician";

            configureRoleInterface();

            if (isAdmin) {
                createYouTubeField();
            }

            renderSongs();

            if (isMusician) {
                createTranspositionControls();
            }

            console.log(
                "WorshipHub Song Library loaded for:",
                currentUser.role
            );

        } catch (error) {
            console.error("Song Library initialization failed:", error);

            alert("Unable to load the Song Library. Please log in again.");
            window.location.replace("index.html");
        }
    }

    initialize();

})();
