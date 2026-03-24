<?php
namespace Yotta;
class Api{
    public $response = [];
    public $append, $prepend;
    public static $development = true;
    public function __construct($csrfCookieKey, $csrfKey, array $essential_load = []){
        set_error_handler("Yotta\\error_handler");
        set_exception_handler("Yotta\\exception_handler");
        if($csrfKey && (!isset($_REQUEST[$csrfKey]) || !isset($_COOKIE[$csrfCookieKey]) || $_REQUEST[$csrfKey] != $_COOKIE[$csrfCookieKey])){
           $this->send_response(["status"=>false, "error"=>"invalid request, cannot handle"], 400);
        }
        $this->response = array_merge($this->response, $essential_load);
    }
    public function send_response($response = [], $http_code = 200, $die = true){
        $append = $this->append;
        $prepend = $this->prepend;
        $this->response = array_merge($this->response, $response);
        if(!headers_sent()){
            http_response_code($http_code);
        }
        $response = json_encode($this->response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_NUMERIC_CHECK | JSON_THROW_ON_ERROR);
        echo $prepend . $response . $append;
        if($die){
            exit;
        }
    }
}

function error_handler($no,$msg,$file,$line){
    http_response_code(500);
    die(json_encode([
        "error"=> (Api::$development)? "$msg at line : $line on file $file, error no : $no" : "Something went wrong on our server"
    ]));
}
function exception_handler($msg){
    http_response_code(500);
    die(json_encode([
        "error"=> (Api::$development)? "$msg" : "Something went terribly wrong on our server"
    ]));
}
?>