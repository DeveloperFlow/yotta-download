<?php
require_once __DIR__."/vendor/autoload.php";
Yotta\Site::setCsrfIfExpired();
?>
<!doctype html>
<html lang="en">
    <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Yotta Persistent Downloader</title>
        <link rel="icon" href="/assets/img/logo.png">
        <link rel="stylesheet" href="/assets/lib/css/literal.css" />
        <link rel="stylesheet" href="/assets/lib/css/ui.css"/>
        <script>
            YottaCsrfKey = "<?php echo Yotta\Site::$csrfKey;?>"
            YottaCsrfCookieKey = "<?php echo Yotta\Site::$csrfCookie;?>"
            YottaAbsPath = "<?php echo Yotta\Site::ABSPATH;?>"
        </script>
        <script defer src="assets/lib/js/basics.js"></script>
        <script defer src="assets/lib/js/ui.js"></script>
        <script defer src="assets/lib/js/ui-2.js"></script>
        <style>
            * {
                box-sizing: border-box;
                font-family: arial, sans-serif;
            }

            h1 {
                font-size: clamp(2rem, 7vw, 4rem);
            }
            h1.yotta-heading {
                margin-top: 0;
                margin-bottom: 1rem;
            }

            body {
                color: white;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0;
                background: linear-gradient(
                    135deg,
                    #0f172a,
                    #020617 40%,
                    #020617
                );
            }

            .container {
                width: 800px;
                max-width: 100%;
                padding-top: 0;
            }

            .input-container {
                background: #4a6899;
                color: white;
                padding: 0rem 1rem;
                border-radius: 25px;
            }
            input {
                flex: 1 1 320px;
                padding: 1rem;
                border-radius: 10px;
                background: transparent;
                border: none;
                font-size: 15px;
                min-width: 0;
                color: #fff;
            }
            input::placeholder {
                color: #fff;
            }

            button {
                padding: 14px 18px;
                border: none;
                border-radius: 25px;
                cursor: pointer;
                font-weight: 600;
                white-space: nowrap;
            }

            .download-btn {
                background: #2563eb;
                color: white;
            }

            .history-btn {
                background: #1e293b;
                color: white;
            }

            .download-panel {
                background: #020611;
                height: 100%;
                overflow-y: auto;
                position: fixed;
                top: 0;
                width: 30%;
                right: -30%;
                transition: right .5s;
                display: flex;
                flex-direction: column;
            }
            .download-panel.yotta-open{
                right: 0;
            }
            .download-panel h2{
                padding: 1rem;
                margin: 0;
            }
            .download-panel #downloads-list{
                padding: 0rem 1rem;
                flex-grow: 1;
                overflow: auto;
            }

            .download {
                padding: 14px;
                border-bottom: 1px solid #1e293b;
            }

            .download:last-child {
                border-bottom: none;
            }

            .file-name {
                font-size: 14px;
                margin-bottom: 8px;
                color: #e2e8f0;
                word-break: break-word;
            }

            .progress {
                height: 7px;
                background: #1e293b;
                border-radius: 10px;
                overflow: hidden;
            }

            .progress-bar {
                height: 100%;
                width: 45%;
                background: #22c55e;
                max-width: 100%;
            }

            .meta {
                margin-top: 6px;
                font-size: 12px;
                color: #94a3b8;
                display: flex;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 6px;
            }

            .actions {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                margin-top: 5px;
            }

            .action-btn {
                background: #fff;
                font-size: 12px;
                padding: 6px 10px;
            }
            .action-btn.resume{
                background: #2563eb;
            }

            .error-element{
                color: #f00;
                font-size: .8rem;
            }

            .yotta-spinner{
                border-radius: 50%;
                width: 25px;
                height: 25px;
                border: 2px solid #fff;
                border-top: none;
                border-bottom: none;
                animation-name: spinning;
                animation-duration: 1s;
                animation-iteration-count: infinite;
                animation-timing-function: linear;
            }

            /* MOBILE */
            @media (max-width: 600px) {
                .input-row {
                    flex-direction: column;
                }

                input {
                    flex: 1 1 auto;
                    width: 100%;
                }

                button {
                    width: 100%;
                }

                .download-panel{
                    width: 100%;
                    right: -100%;
                }
                .meta {
                    flex-direction: column;
                    align-items: flex-start;
                }
            }
            @keyframes spinning{
                100%{
                    transform: rotate(360deg);
                }
            }
        </style>
        <script defer src="assets/js/index.js"></script>
    </head>

    <body>
        <div class="container yotta-pad">
            <h1 class="yotta-normal-text yotta-heading yotta-center-text">
                Persistent Downloader
            </h1>

            <div>
                <div
                    class="input-container yotta-flex yotta-vcenter"
                >
                    <img class="yotta-icon" src="/assets/img/web.png" />
                    <input
                        id="urlInput"
                        placeholder="Paste download URL here"
                        class="yotta-no-hover-outline yotta-full-width"
                    />
                </div>
                <div
                    class="action-btns yotta-flex yotta-vcenter yotta-hcenter yotta-flex-gap yotta-space-up"
                >
                    <button class="download-btn" id="download-start">Download</button>
                    <button class="history-btn" id="toggleHistory">
                        Downloads History
                    </button>
                </div>
            </div>

            <div class="download-panel" id="downloads">
                <h2 class="yotta-normal-text yotta-flex yotta-vcenter yotta-flex-gap">
                    <a class="pointer" id="close-history">&larr;</a>
                    <span>Downloads History</span>
                </h2>
                <div id="downloads-list"></div>
            </div>
        </div>

        <script>
            const toggleBtn = document.getElementById("toggleHistory");
            const closeHistory = document.getElementById("close-history")
            const panel = document.getElementById("downloads");

            toggleBtn.addEventListener("click", openHistoryTab)
            closeHistory.addEventListener("click", closeHistoryTab)
            function openHistoryTab(){
                panel.classList.add("yotta-open")
                YottaPerform("historyTabOpened")
            }
            function closeHistoryTab(){
                panel.classList.remove("yotta-open")
            }
        </script>
    </body>
</html>
