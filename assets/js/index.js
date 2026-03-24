"use strict";
var YottaEvents = {};
var YottaFilters = {};
(function () {
    var downloads = iniDownload();
    var oldDownloads = iniOldDownloads();
    function iniDownload() {
        var btn = document.getElementById("download-start");
        var input, downloadsList;
        YottaAddEvent(btn, "click", beforeStartDownload);

        function beforeStartDownload() {
            defineInputEl();
            var url = input.value;
            if (url.length < 1) {
                return;
            }
            if (URL.canParse(url)) {
                startDownload(url);
            } else {
                showError("Please input a valid url");
            }
        }
        function startDownload(url) {
            var obj = new DownloadItem({ url: url });
            putDownloadInList(obj);
            obj.download();
        }
        function defineInputEl() {
            if (!input) {
                input = document.getElementById("urlInput");
            }
        }
        function putDownloadInList(obj) {
            defineDownloadsList();
            YottaPrepend(downloadsList, obj.element);
            openHistoryTab();
        }
        function defineDownloadsList() {
            if (!downloadsList) {
                downloadsList = document.getElementById("downloads-list");
            }
            return downloadsList;
        }
        return {
            putDownloadInList: putDownloadInList,
            startDownload: startDownload,
            defineDownloadsList: defineDownloadsList,
            downloadBtn: btn,
        };
    }
    function iniOldDownloads() {
        var ep = YottaAbsPath + "/ep/download.php";
        var index = 0;
        var historyOpened, loader, autoFetcher;
        YottaHookTo("historyTabOpened", getOldDownloads, true);
        function downloadsFetched(response) {
            var downloadsList = response.downloads;
            index += downloadsList.length;
            for (var i = 0; i < downloadsList.length; i++) {
                var download = downloadsList[i];
                download.total = download.totalSize;
                console.log(download)
                downloads.putDownloadInList(
                    new DownloadItem({
                        url: download.url,
                        fileName: download.fileName,
                        total: download.totalSize,
                        downloaded: download.downloadedSize,
                        error: download.error,
                        id: download.id,
                        time: download.time,
                        speed: download.speed,
                        complete: download.complete,
                        paused: true
                    }),
                );
            }
        }
        function errorDuringFetch(error) {
            showError(error);
        }
        function stopLoading() {
            if (loader) {
                loader();
                loader = null;
            }
        }
        function fetchDownloads() {
            YottaAjax(
                ep,
                "POST",
                { request: "getDownloads", index: index },
                downloadsFetched,
                errorDuringFetch,
                stopLoading,
            );
        }
        function getOldDownloads() {
            if (!historyOpened) {
                loader = YottaSpinnerLoader(downloads.defineDownloadsList());
                fetchDownloads();
            }
            historyOpened = true;
        }
        function defineAutoLoader() {
            if (!autoFetcher) {
                autoFetcher = new autoFetch(
                    downloads.defineDownloadsList(),
                    fetchDownloads,
                );
            }
            return autoFetcher;
        }
    }
})();

/*
 * hook a call back to run when an event occurs
 */
function YottaHookTo(eventName, cb, runIfLate) {
    if (YottaEvents[eventName]) {
        if (YottaEvents[eventName].performed && runIfLate) {
            cb(...YottaEvents[eventName].parameters);
        }
        YottaEvents[eventName].hooks.push(cb);
    } else {
        YottaEvents[eventName] = {
            hooks: [cb],
        };
    }
}
/*
 * peform an event
 */
function YottaPerform(eventName, ...parameters) {
    if (YottaEvents[eventName]) {
        var event = YottaEvents[eventName];
        var hooks = event.hooks;
        for (var i = 0; i < hooks.length; i++) {
            var evt = hooks[i];
            evt(...parameters);
        }
        event.performed = true;
        event.parameters = [...parameters];
    } else {
        YottaEvents[eventName] = {
            hooks: [],
            performed: true,
            parameters: [...parameters],
        };
    }
}
/*
 * add a filter
 */
function YottaSetFilter(name, cb) {
    if (YottaFilters[name]) {
        YottaFilters[name].hooks.push(cb);
    } else {
        YottaFilters[name] = {
            hooks: [cb],
        };
    }
}
/*
 * use filters
 */
function YottaFilter(name, prop, ...parameters) {
    if (YottaFilters[name]) {
        var filter = YottaFilters[name];
        var hooks = filter.hooks;
        for (var i = 0; i < hooks.length; i++) {
            var evt = hooks[i];
            prop = evt(...parameters);
        }
        hooks.performed = true;
    } else {
        YottaFilters[name] = {
            hooks: [],
            performed: true,
        };
    }
    return prop;
}
function showError(msg) {
    new YottaNotification(msg, "#f00");
}
function YottaAjax(
    endPoint,
    method,
    payLoad,
    success,
    fail,
    final,
    progressCB,
    timeoutCB,
    responseType,
    offLineError = "Looks like you are offline",
    genericError = "Something went wrong",
) {
    var ajax = new XMLHttpRequest();
    responseType = responseType ? responseType : "json";
    ajax.onreadystatechange = function () {
        var req = ajax;
        if (req.readyState != 4) {
            return;
        }
        var response = req.response;
        var responseObject, error;
        if (responseType == "json") {
            try {
                responseObject = JSON.parse(response);
            } catch (err) {
                console.error(
                    "response type is supposed to be json, ",
                    response,
                    "isn't valid json",
                );
            }
        } else {
            responseObject = response;
        }
        if (
            responseObject ||
            (responseType != "json" && req.status >= 200 && req.status < 300)
        ) {
            if (
                req.status >= 200 &&
                req.status < 300 &&
                (responseObject.status || responseType != "json")
            ) {
                //successful
                if (success) {
                    success(responseObject);
                }
            } else {
                error =
                    responseType == "json"
                        ? responseObject.error
                        : genericError;
                error = error ? error : genericError;
            }
        } else if (navigator.onLine) {
            error = genericError;
        } else {
            error = offLineError;
        }
        if (error) {
            if (fail) {
                fail(error, responseObject, response);
            }
        }
        if (final) {
            final(responseObject, response);
        }
    };
    ajax.onerror = function () {
        fail(genericError);
    };
    ajax.ontimeout = function () {
        timeoutCB();
    };
    ajax.onprogress = function () {
        if (isFunction(progressCB)) {
            progressCB(ajax);
        }
    };
    payLoad[YottaCsrfKey] = YottaGetCookie(YottaCsrfCookieKey);
    if (equalString(method, "get")) {
        var payLoadString = setMessage(payLoad);
        payLoad = undefined;
        endPoint += "?" + payLoadString;
    }
    ajax.open(method.toUpperCase(), endPoint);
    if (equalString(method, "post") && payLoad) {
        ajax.setRequestHeader(
            "Content-Type",
            "application/x-www-form-urlencoded",
        );
    }
    ajax.send(setMessage(payLoad));
    return ajax;
    function setMessage(message) {
        if (!payLoad) return;
        var messageList = [];
        for (var key in message) {
            var value = message[key];
            if (value === null || value === undefined || value === false) {
                value = "";
            } else if (value instanceof Object) {
                value = JSON.stringify(value);
            }
            messageList.push(
                key.toString() + "=" + encodeURIComponent(value.toString()),
            );
        }
        return messageList.join("&");
    }
}
function DownloadItem(options) {
    options = options || {};

    /* root */
    var self = this;
    this.options = options;

    this.element = document.createElement("div");
    this.element.className = "download";
    if (options.url) {
        this.element.setAttribute("data-url", options.url);
    }

    /* file name */

    this.fileNameElement = document.createElement("div");
    this.fileNameElement.className = "file-name";

    /* progress container */

    this.progressElement = document.createElement("div");
    this.progressElement.className = "progress";

    /* progress bar */

    this.progressBarElement = document.createElement("div");
    this.progressBarElement.className = "progress-bar";

    /* meta */

    this.metaElement = document.createElement("div");
    this.metaElement.className = "meta";

    this.sizeElement = document.createElement("span");

    this.speedElement = document.createElement("span");
    this.speedElement.textContent = "";

    /* actions */

    this.actionsElement = document.createElement("div");
    this.actionsElement.className = "actions";
    this.actionsElement.style.justifyContent = "flex-end";

    this.pauseButton = document.createElement("button");
    this.pauseButton.className = "action-btn";
    this.pauseButton.textContent = "Pause";
    YottaAddEvent(this.pauseButton, "click", downloadAction);

    /* assemble */

    this.progressElement.appendChild(this.progressBarElement);

    this.metaElement.appendChild(this.sizeElement);
    this.metaElement.appendChild(this.speedElement);

    this.actionsElement.appendChild(this.pauseButton);

    this.element.appendChild(this.fileNameElement);
    this.element.appendChild(this.progressElement);
    this.element.appendChild(this.metaElement);
    this.element.appendChild(this.actionsElement);

    this.download = function () {
        if (this.ongoingBatch) {
            return;
        }
        if (this.complete) {
            return;
        }
        this.ongoingBatch = true;
        var url = this.options.url;
        this.downloader = YottaAjax(
            YottaAbsPath + "/ep/download.php",
            "GET",
            { url: url, request: "download", existingDownload: this.options.fileName},
            undefined,
            batchFailure,
            requestFinish,
            fetching,
            undefined,
            "text",
        );
    };
    this.completed = function () {
        this.sizeElement.textContent = "Download Complete";
        this.progressBarElement.style.width = "100%";
        this.actionsElement.style.display = "none";
        this.speedElement.textContent = "";
    };
    this.errorOccured = function (error) {
        this.pauseDownload();
        defineErrorElement();
        this.errorElement.textContent = error;
    };
    this.setProgress = function () {
        var options = this.options;
        if ( (isNumeric(options.total) && options.downloaded >= options.total) || options.complete) {
            this.completed();
            return;
        }
        this.progressBarElement.style.width = options.total
            ? ((100 * (options.downloaded || 0)) / options.total).toString() +
              "%"
            : "0%";
        var inMb = options.downloaded / 1024 ** 2;
        inMb = inMb ? inMb : 0;
        inMb = approx(inMb, 100)
        inMb = `${inMb}mb`
        if(isNumeric(options.total)){
            var totalMb = options.total / 1024 ** 2;
            totalMb = approx(totalMb, 100)
            totalMb = `${totalMb}mb`
        }
        else{
            var totalMb = "?"
        }
        this.sizeElement.textContent = `${inMb} / ${totalMb}`;
    };
    this.setSpeed = function () {
        this.speedElement.textContent = `${approx(this.options.speed / 1024 ** 2, 100) || 0}mb/s`;
    };
    this.setName = function () {
        this.fileNameElement.textContent = this.options.fileName || "";
    };
    this.setId = function () {
        if (this.options.id) {
            this.element.id = this.options.id;
        }
    };
    this.pauseDownload = function () {
        this.paused = true;
        this.options.speed = 0
        this.setSpeed()
        this.pauseButton.textContent = "Resume";
        YottaChangeClass(this.pauseButton, "", "resume");
        if(this.downloader){
            this.downloader.abort();
        }
        if (isFunction(this.pauseDownloadAction)) {
            this.pauseDownloadAction(this);
        }
    };
    this.resumeDownload = function () {
        this.paused = false;
        this.pauseButton.textContent = "Pause";
        YottaChangeClass(this.pauseButton, "resume", "");
        removeErrorElement();
        this.download();
        if (isFunction(this.resumeDownloadAction)) {
            this.resumeDownloadAction(this);
        }
    };
    function defineErrorElement() {
        if (!self.errorElement) {
            self.errorElement = document.createElement("div");
            self.errorElement.className = "error-element";
        }
        YottaPrepend(self.element, self.errorElement);
    }
    function removeErrorElement() {
        if (self.errorElement) {
            YottaRemove(self.errorElement);
        }
    }
    function downloadAction() {
        if (self.paused) {
            self.resumeDownload();
        } else {
            self.pauseDownload();
        }
    }
    function batchFailure(error, response) {
        if(self.paused){
            return
        }
        var download = response.downloadStatus;
        if (error) {
            showError(error);
            self.pauseDownload();
        }
        if (download) {
            if (download.error) {
                self.errorOccured(download.error);
            }
        }
    }
    function batchDownloaded(response) {
        var download = response.downloadStatus;
        var options = {
            url: self.options.url,
            fileName: download.fileName,
            total: download.totalSize,
            downloaded: download.downloadedSize,
            error: download.error,
            id: download.id,
            time: download.time,
            speed: download.speed,
        };
        self.complete = download.complete;
        self.options = options;
        self.setName();
        self.setProgress();
        self.setSpeed();
    }
    function fetching(ajax) {
        if (isEmpty(ajax.response, true)) {
            return;
        }
        var partialResponses = ajax.response.split("\n");
        var currentResponse = partialResponses[partialResponses.length - 1];
        currentResponse = currentResponse.trim();
        try {
            currentResponse = JSON.parse(currentResponse);
        } catch (err) {
            console.error(
                "bad response from server, unable to get meaningful data from this batch",
                currentResponse,
            );
            return;
        }
        batchDownloaded(currentResponse);
    }
    function requestFinish(response) {
        var download = response ? response.downloadStatus : null;
        self.ongoingBatch = false;
        if (download) {
            self.complete = download.complete;
        }
        if (self.complete) {
            self.completed();
        }
        if (isFunction(self.afterBatchDownload)) {
            self.afterBatchDownload(self);
        }
        if (response && response.status) {
            self.download();
        }
    }
    this.setProgress();
    this.setName();
    if(options.paused){
        this.pauseDownload()
    }
}

/*loaders*/
function YottaSpinnerLoader(container, bg, styles, spinnerStyles) {
    var wrapper = document.createElement("div");
    wrapper.className =
        "yotta-absolute yotta-top yotta-left yotta-full-width yotta-full-height yotta-flex yotta-vcenter yotta-hcenter yotta-slw";
    if (bg) {
        wrapper.style.background = bg;
    }
    if (styles) {
        for (var style in styles) {
            wrapper.style[style] = styles[style];
        }
    }
    var computedStyle = getComputedStyle(container);
    if (!inarray(["absolute", "fixed", "relative"], computedStyle.position)) {
        container.style.position = "relative";
    }
    var spinner = document.createElement("div");
    spinner.className = "yotta-spinner";
    if (spinnerStyles) {
        for (var style in spinnerStyles) {
            spinner.style[style] = spinnerStyles[style];
        }
    }
    YottaAppend(wrapper, spinner);
    YottaAppend(container, wrapper);
    function stop() {
        YottaRemove(wrapper);
    }
    return stop;
}
