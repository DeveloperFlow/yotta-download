<?php
namespace Yotta\Downloader;

class Download{
    /*logs file path*/
    const log = __DIR__."/../../var/logs";
    /*download file path*/
    const downloadsFolder = __DIR__."/../../var/downloads";
    /*ongoing download file extension*/
    const ongoingDownloadExtension = "yotta-download";
    /*default download file extension*/
    const downloadExtension = "yotta-finished-download";
    
    public $responseHeader = [];
    public $responseBody = "";
    public $serverIP, $url, $host, $context, $encoding, $curl, $curlHeaders, $error, $contentLength, $requesterIP, $certificate, $timeout,
    $connectTimeout, $lastChunkTime, $downloadSpeed;

    protected $downloadInfo, $id, $fileName, $fileExt, $fileResource;
    protected $fileSizeBeforeFetch = 0;
    protected $chunkDownloadCB;
    protected $fileTypes = [
        "video" => [
            "x-matroska" => "mkv",
            "the-default" => "mp4"
        ]
    ];

    public function __construct(string $url, string $ongoingDownload = "", int $timeout = 300, int $connectTimeout = 60){
        if($ongoingDownload){
            $downloadInfo = self::ongoingDownload($ongoingDownload);
            if($downloadInfo){
                $this->downloadInfo = $downloadInfo["header"];
                $this->fileSizeBeforeFetch = $downloadInfo["downloadSize"];
                $url = $this->downloadInfo["url"];
                $this->unpackDownloadInfo();
            }
            else{
                throw new Exception\OngoingDownloadNotFound("on going download not found");
            }
        }
        $this->downloadSpeed = 0;
        $this->timeout = $timeout;
        $this->connectTimeout = $connectTimeout;
        $this->url = $url;
        //get the context of the url, domain name while validating url
        list("host" => $this->host, "scheme" => $this->context) = \Yotta\Data::resolveURL($url);
        //get the server ipa and ipa of the requester
        $this->serverIP = gethostbyname(gethostname());
        $this->requesterIP = $_SERVER["REMOTE_ADDR"];
        if(!is_callable("curl_init")){
            throw new Exception\NoCurl("curl is not installed");
        }
        $ch = curl_init($url); $this->curl = $ch;
    }
    /*
        * returns an array containing the http headers sent by the requester, (which should be a decent browser) to the server, then
            uses those same headers for the download, ofcourse the personal headers such as cookies are left out
    */
    protected function getRecommendedHeaders(){
        //use the exact headers the browser used for this request, so as to directly imitate real browsers
        $requestHeaders = [];
        foreach($_SERVER as $key=>$value){
            if(preg_match("/^HTTP_/",$key)){
                $key = str_replace("HTTP_","",$key);
                $key = str_replace("_","-",$key);
                $key = ucwords($key);
                $key = str_replace(" ","-",$key);
                $key = strtolower($key);
                $requestHeaders[$key] = $value;
            }
        }
        $headers = [ "Host"=>$this->host ];
        $headers = $this->getRangeHeader($headers);
        foreach($requestHeaders as $key=>$value){
            if($key == "cookie"){
                continue;
            }
            $key = strtolower($key);
            $key = str_replace("-"," ",$key);
            $key = ucwords($key);
            $key = str_replace(" ","-",$key);
            $key = str_ireplace("http-","",$key);
            if(!isset($headers[$key])){
                $headers[$key] = $value;
            }
        }
        ksort($headers);
        return $headers;
    }
    /*
        * includes the range header, so as to ensure the download continues from where it left off
    */
    protected function getRangeHeader(array $headers) :array{
        $bytes = $this->fileSizeBeforeFetch? $this->fileSizeBeforeFetch : 0;
        $headers["Range"] = " bytes=$bytes-";
        return $headers;
    }
    /*
        * stores the response headers
    */
    function getResponseHeaders($curl,$header){
        $header_split = explode(":",$header);
        if(count($header_split) == 2){
          $header_split[0] = strtolower($header_split[0]); $header_split[1] = strtolower($header_split[1]);
          $this->responseHeader[$header_split[0]] = $header_split[1];
        }
        elseif(count($header_split) > 1){
            $key = strtolower($header_split[0]);
            unset($header_split[0]);
            $this->responseHeader[$key] = implode(":", $header_split);
        }
        elseif(!\Yotta\Data::isEmpty($header, true)){
            $this->responseHeader[] = $header;
        }
        return strlen($header);
    }
    /*
        * saves the data as it comes
    */
    public function getResponseBody($ch, $chunk){
        $this->saveDownload($chunk);
        $chunkSize = strlen($chunk);
        $this->fileSizeBeforeFetch += $chunkSize;
        $now = microtime(true);
        $sinceLastChunk = $now - $this->lastChunkTime;
        $this->downloadSpeed = $sinceLastChunk? ($chunkSize / $sinceLastChunk) : 0;
        $this->lastChunkTime = $now;
        if(!$this->contentLength){
            $this->defineContentLength();
        }
        if(is_callable($this->chunkDownloadCB)){
            call_user_func($this->chunkDownloadCB, $this, $chunkSize);
        }
        return $chunkSize;
    }
    /*
        * sets the headers to use for the request
    */
    public function setHeaders(){
        $recommendedHeaders = $this->getRecommendedHeaders(); 
        $curlHeaders = [];
        foreach($recommendedHeaders as $key=>$value){
          $curlHeaders[] = "$key: $value";
        }
        $this->curlHeaders = $curlHeaders;
        curl_setopt($this->curl, CURLOPT_HTTPHEADER, $curlHeaders);
    }
    /*
        * begins the download
    */
    public function download($chunkDownloadCB = ""){
        ini_set("max_execution_time", max($this->timeout, $this->connectTimeout) + 10);
        register_shutdown_function([$this, "shutDown"]);
        $this->readyOB();
        $this->chunkDownloadCB = $chunkDownloadCB;
        $ch = $this->curl;
        $timeout = $this->timeout;
        $this->setHeaders();
        $this->lastChunkTime = microtime(true);
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, [$this, "getResponseBody"]);
        curl_setopt($ch,CURLOPT_HEADERFUNCTION,[$this,"getResponseHeaders"]);
        curl_setopt($ch,CURLOPT_TIMEOUT,$timeout);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, $this->connectTimeout);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_exec($this->curl);
        $status = $this->getDownloadStatus(true);
        if($status->complete){
            $this->downloadComplete();
        }
        return $status;
    }
    public function downloadComplete(){
        $saveWith = self::downloadsFolder . "/$this->fileName.$this->fileExt";
        $downloadFile = self::downloadsFolder . "/$this->fileName." . self::ongoingDownloadExtension;
        $h1 = fopen($downloadFile, "r");
        $h2 = fopen($saveWith, "w");
        fgets($h1); //skip first line
        while(!feof($h1)){
            fwrite($h2, fread($h1, 1024 * 1024 * 10));
        }
        fclose($h1);
        fclose($h2);
        unlink($downloadFile);
    }
    /*
        * returns a DownloadStatus object for the current state of the download
    */
    public function getDownloadStatus(bool $requestComplete = false) :DownloadStatus{
        $status = new DownloadStatus();
        $error = curl_error($this->curl);
        $status->timedout = curl_errno($this->curl) == CURLE_OPERATION_TIMEDOUT;
        if($error){
            $status->error = $error;
        }
        $status->fileName = "$this->fileName.$this->fileExt";
        $status->downloadedSize = $this->fileSizeBeforeFetch;
        $status->id = $this->id;
        $status->time = $this->downloadInfo["time"];
        $status->totalSize = $this->contentLength;
        $status->complete = $this->isDownloadComplete($requestComplete);
        $status->speed = $this->downloadSpeed;
        return $status;
    }
    /*
        * sanitizes a string so it can be used as a file name
    */
    public function sanitizeAsFileName($c){
        $c = str_replace("\"", "", $c);
        return $c;
    }
    /*
        * returns whether or not the download has completed
    */
    public function isDownloadComplete(bool $requestComplete = false){
        $error = curl_error($this->curl);
        $requestCompletedNoError = !$error && $requestComplete;
        return $requestCompletedNoError;
    }
    /*
        * sets certificate to use for request, (https support)
    */
    function setCertificateFile($file){
        curl_setopt($this->curl,CURLOPT_CAINFO,$file);
        curl_setopt($this->curl,CURLOPT_SSL_VERIFYPEER,false);
        curl_setopt($this->curl,CURLOPT_SSL_VERIFYHOST,0);
        $this->certificate = $file;
    }

    /*
        * defines the content length from the content range response header
    */
    public function defineContentLength(){
        if(isset($this->responseHeader["content-range"])){
            $range = $this->responseHeader["content-range"];
            $len = explode("/", $range);
            $len = count($len) > 1? $len[1] : 0;
            if(is_numeric($len) && $len > 0){
                $this->contentLength = $len;
            }
        }
    }
    /*
        * stores the chunks as they come
    */
    public function saveDownload($chunk){
        if(!$this->downloadInfo){
            $this->iniDownloadFile($chunk);
        }
        else{
            $this->openDownloadFileStream();
            $this->writeFile($this->fileResource, $chunk, false);
        }
    }
    /*
        * opens the download file and stores its resource object in the $fileResource property
    */
    public function openDownloadFileStream(){
        if(!self::isFile($this->fileResource)){
            $this->fileResource = fopen(self::downloadsFolder . "/$this->fileName." . self::ongoingDownloadExtension, "a");
        }
    }
    /*
        * forms a file name and extension for the download
    */
    public function formDownloadFileName(){
        $this->fileNameFromDisposition();
        if(!$this->fileName){
            $this->generateRandomFileName();
        }
        if(!$this->fileExt){
            $this->formDownloadFileExtension();
        }
        return "$this->fileName.$this->fileExt";
    }
    /*
        * forms a file extension for the download file, first from the content type header and lastly resorts to the defaults
    */
    public function formDownloadFileExtension(){
        $fileType = array_merge( ["content-type" => ""], $this->responseHeader )["content-type"];
        $this->fileExt = self::downloadExtension;
        if(!$fileType){
            return;
        }
        $fileType = explode("/", $fileType);
        if( !is_array($fileType) || count($fileType) != 2 ){
            return;
        }
        list($generalType, $specificType) = $fileType;
        $generalType = trim($generalType);
        $specificType = trim($specificType);
        if(isset($this->fileTypes[$generalType])){
            $specifications = $this->fileTypes[$generalType];
            if(isset($specifications[$specificType])){
                $ext = $specifications[$specificType];
            }
            else{
                $ext = $specifications["the-default"];
            }
            $this->fileExt = $ext;
        }
        return;
    }
    /*
        * gets the file name and extension specified in the content-disposition header, if none could be found nothing happens
    */
    public function fileNameFromDisposition(){
        $c = isset($this->responseHeader["content-disposition"])? $this->responseHeader["content-disposition"] : null;
        if($c){
            $c = explode(";", $c);
            if(count($c) == 2){
                $i = strpos($c[1], "=");
                if($i !== false){
                    $c = substr($c[1], $i + 1);
                    $c = trim($c);
                    $c = $this->sanitizeAsFileName($c);
                    $fileExt = pathinfo($c, PATHINFO_EXTENSION);
                    $c = pathinfo($c, PATHINFO_FILENAME);;
                    $this->fileExt = $fileExt;
                    $this->fileName = $c;
                }
            }
        }
    }
    /*
        * generates a random file name
    */
    public function generateRandomFileName(){
        $this->fileName = "download-" . \Yotta\Data::randomString(5) . "-" . date("Ymdis");
    }
    /*
        * checks and returns if the file name can be used to save the download
    */
    public function fileNameAvailable(){
        $ongoingName = self::downloadsFolder . "/$this->fileName." . self::ongoingDownloadExtension;
        $finishedName = self::downloadsFolder . "/$this->fileName.$this->fileExt";
        return !(file_exists($ongoingName) && is_file($ongoingName)) && !(file_exists($finishedName) && is_file($finishedName));
    } 
    /*
        * prevents name clashes in download file names by modifying the download file name
    */
    public function ensureNoDuplicate(){
        $i = 0; 
        while(!$this->fileNameAvailable()){
            $i++;
            $this->fileName = "$this->fileName($i)";
        }
    }
    /*
        * opens and writes into a download file for the first time, it includes the file header
    */
    public function iniDownloadFile(string $chunk = ""){
        $file = $this->formDownloadFileName();
        $this->ensureNoDuplicate();
        $header = [
            "url" => $this->url,
            "time" => time(),
            "fileName" => $this->fileName,
            "fileExt" => $this->fileExt,
            "id" => \Yotta\Data::randomString(10),
            "totalSize" => $this->contentLength
        ];
        $content = json_encode($header) . PHP_EOL . $chunk;
        $this->openDownloadFileStream();
        $this->writeFile($this->fileResource, $content, false);
        $this->downloadInfo = $header;
        $this->unpackDownloadInfo();
    }
    /*
        * unpacks the information in the $this->downloadInfo array into the object properties
    */
    public function unpackDownloadInfo(){
        list("fileName" => $this->fileName, "fileExt" => $this->fileExt, "url" => $this->url, "id" => $this->id) = $this->downloadInfo;
    }
    /*
        * appends $chunk to the contents of the file $fileName
    */
    public function writeFile($fileName, $chunk, $close = true){
        if(self::isFile($fileName)){
            $handle = $fileName;
        }
        else{  
            $handle = fopen($fileName, "a");
        }
        fwrite($handle, $chunk);
        if($close){
            fclose($handle);
        }
        else{
            return $handle;
        }
    }
    /*
        * readys the output buffer so each output is sent out immediately
    */
    public function readyOB(){
        ob_end_flush();
        ob_implicit_flush();
    }
    /*
        * logs an error in the error log files
    */
    public function logError($error){
        $date = date("Y-m-d"); 
        $time = date("h:i:s a");
        $stream = fopen(self::log . "/$date.log", "a");
        $error = $time. PHP_EOL. $error. PHP_EOL.PHP_EOL;
        fwrite($stream, $error);
        fclose($stream);
    }
    /*
        * shut down function closes the download file handle and the curl connection
    */
    public function shutDown(){
        curl_close($this->curl);
        if(self::isFile($this->fileResource)){
            fclose($this->fileResource);
        }
    }
    /*
        * returns whether or not a variable is a file resource handle
    */
    public static function isFile($file){
        return is_resource($file) && in_array(get_resource_type($file), ["stream", "file"]);
    }
    /*
        * returns an array containing information about an ongoing download with base name as $fileName or null if the download was not found
    */
    public static function ongoingDownload(string $fileName){
        $baseFile = pathinfo($fileName, PATHINFO_FILENAME);
        $file = self::downloadsFolder . "/$baseFile." . self::ongoingDownloadExtension;
        $header = null;
        if(file_exists($file) && is_file($file)){
            $header = self::getOngoingDownloadInfoFromFile($file);
        }
        return $header;
    }
    /*
        * returns an array containing information about an ongoing download saved explicitly as $fileName or null if the download was not found
    */
    public static function getOngoingDownloadInfoFromFile(string $file){
        $header = null;
        if(file_exists($file) && is_file($file)){
            $handle = fopen($file, "r");
            $header = fgets($handle);
            $header = self::parseDownloadFileInfo($header);
            if($header){
                $fileSize = self::getFileSize(null, $handle);
                $header = ["downloadSize" => $fileSize, "header" => $header];
            }
            else{
                fclose($handle);
            }
        }
        return $header;
    }
    /*
        * parses the download file header
    */
    public static function parseDownloadFileInfo(string $header){
        $header = \Yotta\Data::jsonDecode($header, true);
        if(is_array($header)){
            return $header;
        }
        return null;
    }
    /*
        * returns the size of a file
        @param $file, specifies the file
        @param stream $handle, specifies a handle to use, if this is specified then the $file parameter can be set to an empty string or nu
    */
    public static function getFileSize($file, $handle = null){
        $handle = $handle? $handle : fopen($file, "r");
        $size = 0;
        while(!feof($handle)){
            $size += strlen(fread($handle, 1024 * 1024));
        }
        fclose($handle);
        return $size;
    }
    /*
        * fetches the downloads in the downloads folder
    */
    public static function getDownloads($index = 0, $count = 10) :array{
        $dir = new \DirectoryIterator(self::downloadsFolder);
        $index += 2;
        $dir->seek($index);
        $current = $dir->current();
        $downloads = [];
        $i = 0;
        while( ($current && $current->valid()) ){
            $current = $dir->current();
            if($current->isDot()){
                $dir->next();
                continue;
            }
            $i++;
            $downloads[] = self::getDownload(self::downloadsFolder . "/" . $current->getFilename());
            $dir->next();
            if($i >= $count){
                break;
            }
        }
        return $downloads;
    }
    /*
        * get the download info for a file with $fileName
    */
    public static function getDownload($fileName) :DownloadStatus{
        $status = new DownloadStatus();
        $ongoingDownload = self::ongoingDownload($fileName);
        if(!$ongoingDownload){
            $fileBaseName = pathinfo($fileName, PATHINFO_FILENAME);
            $extension = pathinfo($fileName, PATHINFO_EXTENSION);
            $status->fileName = "$fileBaseName.$extension";
            $status->downloadedSize = self::getFileSize($fileName);
            $status->complete = true;
        }
        else{
            $header = $ongoingDownload["header"];
            $status->downloadedSize = $ongoingDownload["downloadSize"];
            $status->fileName = $header["fileName"] . "." . $header["fileExt"];
            $status->id = $header["id"];
            $status->time = $header["time"];
            $status->totalSize = $header["totalSize"];
            $status->url = $header["url"];
        }
        return $status;
    }
}
?>