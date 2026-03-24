<?php
namespace Yotta;

/*module for primitive data mannagement*/
class Data{
    const alphabets = ["a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z"];

    /*
        returns whether or not a sting is empty
        @ $data : the string to verify if it is empty, this should be a string and the function may behave unpredictably with non strings
        @ $space_as_empty : sets whether a string with only space or new line is regarded as empty
    */
    public static function isEmpty($data, bool $space_as_empty = false) :bool{
        $data = (string) $data;
        $no_space_data = preg_replace("/\s/","",$data);
        $no_space_data = preg_replace("/\n/","",$no_space_data);
        return ($space_as_empty)? strlen($no_space_data) < 1 : strlen($data) < 1;
    }
    /* 
        * generates a random string $length characters long that only contains letter of the alphabet
    */
    public static function randomPhrase(int $length){
        $i = 0;
        $string = "";
        while($i < $length){$string .= self::alphabets[array_rand(self::alphabets)]; $i++;}
        return $string;
    }
    /*
        * generates a random string $length characters long that consists of alpha-numeric characters
    */
    public static function randomString(int $length){
        $i = 0;
        $string = "";
        while($i < $length){
            //decide wheter the current character should be a number or an alphabet
            $ct = random_int(2,41) % 2;
            if($ct == 0){$current = array_rand(self::alphabets); $current = self::alphabets[$current];}
            else{$current = random_int(0,9);}
            $string .= (string) $current;
            $i++;
        }
        return $string;
    }
    /*
        * generates a random number $length characters long
    */
    public static function randomNumber(int $length){
        $i = 0;
        $string = "";
        while($i < $length){
            $i++;
            $string .= (string) random_int(0, 9);
        }
        return $string;
    }
    /*
        * performs a redirect and kills the script
    */
    public static function redirect(string $url){
        header("location:$url");
        die("If you have not yet been redirected, go to this page, <a href='$url'>$url</a>");
    }
    /*
        starts a session if none has been started
    */
    public static function startSession(){
        if(!session_id()){session_start();}
    }
    /*
        * deletes the $key entry from the $_SESSION array if it exists
    */
    public static function delSession($key){
        if(isset($_SESSION[$key])){unset($_SESSION[$key]);}
        if(count($_SESSION) < 1){
            session_unset();
        }
    }
    /*
        * destroys the session if it exists
    */
    public static function destroySession(){
        if(session_id()){session_destroy();}
    }
    /*
        * returns the url for the file at $file_location on the server
    */
    public static function getURI($file_location){
        $doc_root = $_SERVER["DOCUMENT_ROOT"];
        $doc_root_len = mb_strlen($doc_root);
        $file_location = substr($file_location,$doc_root_len);
        $file_location = str_replace("\\","/",$file_location);
        return $file_location;
    }
    /*
        * resolves a url and returns it's compnents
    */
    public static function resolveUrl(string $url){
        if(!filter_var($url,FILTER_VALIDATE_URL)){
            throw new NotAURL("this is not a url");
        }
        $url = parse_url($url);
        return array_merge( ["path" => "", "query" => ""], $url );
    }
    /*
        * resolves the query parameters in a url
    */
    public static function resolveParams(string $url){
        //parameters start from the first ?
        $i = strpos($url,"?");
        if($i === false || $i+1 > mb_strlen($url)){return [];}
        $params = substr($url,$i + 1);
        if(!$params){return [];}
        $params = explode("&",$params); $params_array = [];
        foreach($params as $i=>$param){
            $split = explode("=",$param);
            if(count($split) > 1){$params_array[$split[0]] = $split[1];}
        }
        return $params_array;
    }
    /*
        * gets a query parameter from a string or false if it doesn't exist
    */
    public static function getQueryParam(string $url, $param){
        $params = self::resolveParams($url);
        return (isset($params[$param])? $params[$param] : false);
    }
    /*
        * checks if a string is a url
    */
    public static function isURL($url){
        if(!filter_var($url,FILTER_VALIDATE_URL)){
            return false;
        }
        return true;
    }
    public static function saveUTF8(string $data){
        $data = mb_convert_encoding($data,"UTF-8","UTF-8");
        return $data;
    }
    /*
        * returns an array with only specified keys present, useful for designing graphql apis
    */
    public static function packFromTo($src, $spec){
        if(!is_array($spec)) return $src;
        $result = [];
        foreach($src as $key=>$item){
            if(array_key_exists($key, $spec) || array_key_exists("%#%", $spec)){
                $this_spec = array_key_exists($key, $spec)? $spec[$key] : $spec["%#%"];
                if($this_spec instanceof CB){
                    $result[$key] = $this_spec->call($item);
                }
                elseif( ( is_object($item) || is_array($item) ) && is_array($this_spec) ){
                    $result[$key] = self::packFromTo($item, $this_spec);
                }
                else{
                    $result[$key] = $item;
                }
            }
        }
        return $result;
    }
    /*
        * json decode, but throws no errors
    */
    public static function jsonDecode($data, $assoc = true){
        try{
            $obj = @json_decode($data, $assoc);
        }
        catch(Exception){
            $obj = null;
        }
        return $obj;
    }
}
?>