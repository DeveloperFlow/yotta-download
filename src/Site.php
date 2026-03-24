<?php
namespace Yotta;
class Site{
    /*config variables*/
    const ABSPATH = "";
    /*csrf variables*/
    public static $csrfKey = "csrf";
    public static $csrfCookie = "csrf";
    public static $csrfExpiration = 86400 * 7;
    public static $csrfPath = "/";

    public static function setCsrf(){
        setcookie(self::$csrfCookie, Data::randomString(50), self::$csrfExpiration + time(), self::$csrfPath);
    }
    public static function setCsrfIfExpired(){
        if(!isset($_COOKIE[self::$csrfCookie])){
            self::setCsrf();
        }
    }
}
?>