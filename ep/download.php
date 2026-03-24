<?php
namespace Yotta;
require_once __DIR__."/../vendor/autoload.php";
$api = new Api(Site::$csrfCookie, Site::$csrfKey);
$request = array_merge(["request" => ""], $_REQUEST)["request"];
$requests = [
    "download" => "Yotta\download",
    "getDownloads" => "Yotta\getDownloads"
];
if(isset($requests[$request])){
    call_user_func($requests[$request]);
}
$api->send_response(["status" => false, "error" => "unrecognized request"]);

function download(){
    global $api;
    global $lastUpdateTime;
    $lastUpdateTime = 0;
    $api->prepend = PHP_EOL;
    list("url" => $url, "existingDownload" => $existingDownload) = array_merge(["url" => "", "existingDownload" => ""], $_REQUEST);
    $error = "";
    $status = false;
    $downloadStatus = [];
    try{
        if( is_string($existingDownload) && !Data::isEmpty($existingDownload, true) ){
            $download = new Downloader\Download(trim($url), $existingDownload);
        }
        else{
            $download = new Downloader\Download(trim($url));
        }
        $downloadStatus = $download->download("Yotta\statusUpdate");
        $status = !$downloadStatus->error || $download->responseBody;
    }
    catch(NotAUrl){
        $error = "This is not a valid url";
    }
    catch(Exception\OngoingDownloadNotFound $err){
        $error = $err;
    }
    $api->send_response(["status" => $status, "error" => $error, "downloadStatus" => $downloadStatus]);
}
function statusUpdate($download){
    global $api;
    global $lastUpdateTime;
    $now = microtime(true);
    if($now - $lastUpdateTime >= .1){
        $downloadStatus = $download->getDownloadStatus();
        $api->send_response(["status" => true, "error" => "", "downloadStatus" => $downloadStatus], 206, false);
        flush();
        $lastUpdateTime = $now;
    }
}
function getDownloads(){
    global $api;
    $status = false;
    $error = "";
    list("index" => $index) = array_merge(["index" => ""], $_REQUEST);
    $index = (int) $index;
    $status = true;
    $downloads = Downloader\Download::getDownloads($index);
    $api->send_response(["status" => $status, "error" => $error, "downloads" => $downloads]);
}
?>