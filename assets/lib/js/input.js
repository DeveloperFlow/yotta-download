//constructor for password verification
function verifyPassword(passwordInput,errorBox){
    /*the first parameter is the password INPUT to use
     #the second is the box where errors are displayed
    */
    var self = this
    this.input = passwordInput
    this.errorBox = errorBox
    this.verify = function(){
        var input = this.input
        this.symbol = (isNumeric(this.symbol))? this.symbol : 0
        this.number = (isNumeric(this.number))? this.number : 0
        var password = input.value
        var error
        var symbols = password.replace(/\w/g,"")
        symbols = symbols.replace(/\w/g,"")
        var numbers = password.match(/\d/g)
        if(numbers){numbers = numbers.length}else{numbers = 0}
        console.log(this.minLength)
        if(isNumeric(this.minLength) && password.length < this.minLength){
            error = "Password should not be shorter than "+this.minLength.toString()+" characters"
        }
        else if(isNumeric(this.maxLength) && password.length > this.maxLength){
            error = "Password should not be longer than "+this.maxLength.toString()+" characters"
        }
        else if(symbols < this.symbol){
            error = singleOrPlural(this.symbol,"symbol")
            error = "Password must contain at least " +error 
        }
        else if(numbers < this.number){
            error = singleOrPlural(this.number,"number")
            error = "Password must contain at least "+error
        }
        else{error = ""}
        if(isEmpty(error)){this.okay()}
        else{this.error(error)}
    }
    this.okay = function(){
        this.errorBox.style.display = "none"
        changeClass(this.input,"error","")
        this.good = true
    }
    this.error = function(error){
        this.errorBox.innerHTML = error
        this.errorBox.style.display = "block"
        this.errorBox.style.fontSize = "14px"
        this.good = false
        changeClass(this.errorBox,"okay","error")
        changeClass(this.input,"okay","error")
    }
    addEvent(passwordInput,"input",function(){self.verify()})
}
function isEmail(email){
    if(email.length < 1){return false}
    var hostNname = email.split("@")
    if(hostNname.length < 2){return false;}
    var name = hostNname[0];
    var host = hostNname[1];
    if(name.length < 1 || host.length < 1){return false}
    var domainNExt = host.split(".")
    if(domainNExt.length < 2){return false;}
    if(domainNExt[0].length < 1 || domainNExt[1].length < 1){return false}
    return true
}