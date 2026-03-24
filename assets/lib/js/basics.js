
//DOM functions
function YottaElementDim(element,dim){
    /*calculates and returns the specified dimension of an element or both
    if no valid dimension is specified*/
    var dimension = element.getBoundingClientRect()
	var fulldimension
	if(!("width" in dimension)){
		fulldimension = {w:dimension.right - dimension.left,h:dimension.bottom - dimension.top}
	}
	else{fulldimension = {w:dimension.width,h:dimension.height}}
    return (dim in fulldimension)? fulldimension[dim] : fulldimension;
}

function YottaGetAttribute(element,attribute){
	return element.getAttribute(attribute)
}
function YottaStopPropagation(e){
	try{
		e.stopPropagation()
	}
	catch(err){
		e.cancelBubble = true
	}
}
function YottaInContact(e1,e2,boundary){
	if(boundary == undefined){boundary = true}
	c1 = e1.getBoundingClientRect(); c2 = e2.getBoundingClientRect()
	return YottaIntercession(c1,c2,boundary) || YottaIntercession(c2,c1,boundary)
}
function YottaIntercession(c1,c2,boundary){
	var horzI = YottaInRange(c1.right,c1.left,c2.left,boundary) || YottaInRange(c1.right,c1.left,c2.right,boundary)
	var vertI = YottaInRange(c1.top,c1.bottom,c2.bottom,boundary) || YottaInRange(c1.top,c1.bottom,c2.top,boundary)
	return horzI && vertI
}
function YottaInRange(n1,n2,x,includen){
	var min = Math.min(n1,n2)
	var max = Math.max(n1,n2)
	return (includen)? (x >= min && x <= max) : (x > min && x < max); 
}
function YottaWindowDim(dim){
    /*calculates and returns the specified dimension of the screen of the users 
    device or both if no valid dimension is specified*/
	if(window.innerHeight == undefined || window.innerWidth == undefined){
		var html = document.getElementsByTagName("html")[0]
		var dimension = YottaElementDim(html)
	}
	else{var dimension ={w:window.innerWidth,h:window.innerHeight}}
    return (dim in dimension)? dimension[dim] : dimension
}

function YottaStopDefault(e){
    try{e.preventDefault()}
    catch(err){e.returnValue=false}
}

function YottaChangeClass(element,oldClass,newClass){
    //changes the css class of an element
	if(newClass instanceof Array){
		for(var i=0; i < newClass.length; i++){YottaChangeClass(element,oldClass,newClass[i])}
		return
	}
	if(oldClass instanceof Array){
		for(var c=0; c < oldClass.length; c++){YottaChangeClass(element,oldClass[c],newClass)}
	}
	var classes=single(element.className," ").split(" ")
	var numClasses=classes.length
	for(var i=0; i < numClasses; i++){
		if(classes[i] == oldClass || classes[i] == newClass){classes.splice(i,1); i--}
	}
	classes.push(newClass)
	element.className=classes.join(" ")
}

function YottaHasClass(element,className){
	//returns whether an element has a class
	var classes = single(element.className," ").split(" ")
	for(var i=0; i < classes.length; i++){
		if(classes[i] == className){return true}
	}
	return false
}
function YottaAddEvent(element,event,cb, bubble){
	bubble = bubble? bubble: true;
    try{element.addEventListener(event,cb);}
    catch(err){
        try{element.attachEvent("on"+event.toString(), cb)}
        catch(err){element["on"+event.toString()] = cb;}
    }
}
function YottaRemoveEvent(element,event,cb){
	try{element.removeEventListener(event,cb)}
	catch(err){
		try{element.detachEvent("on"+event.toString(),cb)}
		catch(err){}
	}
}
function YottaScrollable(element,direction){
	/*returns whether an element has a scroll bar*/
	return (equalString(direction,"y"))? 
	(element.scrollHeight > element.clientHeight) :
	(element.scrollWidth > element.clientWidth);
}
function YottaRemove(element){
	/*removes an element from its container*/
	try{element.remove()}
	catch(err){
		try{element.parentElement.removeChild(element)}
		catch(err){}
	}
}
function YottaRemoveChildren(element){
	/*removes all element nodes of an element*/
	var children = element.children
	for(var i = 0; i < children.length;){
		YottaRemove(children[i])
	}
}
function YottaAppend(parent,elements){
	if(elements instanceof Array){
		for(var i=0; i < elements.length; i++){
			YottaAppend(parent,elements[i])
		}
		return
	}
	parent.appendChild(elements)
}
function YottaPrepend(parent,elements){
	if(elements instanceof Array){
		for(var i = 0; i < elements.length; i++){YottaAppend(parent,elements[i])}
		return
	}
	if("prepend" in parent){parent.prepend(elements)}
	else{
		if(parent.children.length > 0){parent.insertBefore(parent.firstElementChild,elements)}
		else{parent.appendChild(elements)}
	}
}
function YottaInsertAfter(element,newSibling){
	if(element.nextElementSibling){
		element.parentElement.insertBefore(newSibling,element.nextElementSibling)
	}
	else{element.parentElement.appendChild(newSibling)}
}
function YottaCustomAlert(msg, alertTime = 5000, bg = "#000", color = "#fff"){
	var container = document.createElement("div"); 
	container.className = "yotta-center-text yotta-fixed yotta-left yotta-full-width yotta-custom-alert"
	container.style.bottom = "5%"
	if(msg instanceof Element){
		msgBox = msg
	}
	else{
		var msgBox = document.createElement("span"); msgBox.innerHTML = msg; 
		msgBox.className = "yotta-curved yotta-small-text"; msgBox.style.padding = "1rem"
		msgBox.style.backgroundColor = bg
		msgBox.style.color = color
	}
	container.appendChild(msgBox)
	document.body.appendChild(container)
	new YottaCustomFade(container, alertTime);
}

function YottaCustomFade(element,fadeTime,fadeRate,afterFade){
	var opacity = 1
	var self = this
	fadeTime = (!fadeTime)? 5000 : fadeTime
	fadeRate = (!fadeRate)? 100 : fadeRate
	YottaAddEvent(element,"click",function(){self.resetFade()})
	this.resetFade = function(){
		clearTimeout(this.timeout)
		clearInterval(this.interval)
		opacity = 1
		this.start()
	}
	this.stop = function(){clearInterval(this.interval); YottaRemove(element); if(isFunction(afterFade)){afterFade()}}
	this.start = function(){
		this.interval = setInterval(function(){opacity -= fadeRate/fadeTime; element.style.opacity = opacity},fadeRate)
		this.timeout = setTimeout(function(){self.stop()},fadeTime)
	}
	this.start()
}

function YottaCopy(text,cb){
	if(!isFunction(cb)){cb = defaultCb}
	try{
		navigator.clipboard.writeText(text)
		.then(cb)
	}
	catch(err){
		document.execCommand("copy",false,text)
		console.log(document.execCommand)
	}
	function defaultCb(){
		YottaCustomAlert("Item copied to clipboard")
	}
}
function YottaInView(element){
	/*checks if an element is in the visible view port*/
	var coord = element.getBoundingClientRect()
	var winDim = YottaWindowDim()
	var yInViewPort = coord.bottom >= 0 && coord.top <= winDim.h 
	var xInViewPort = coord.right >= 0 && coord.left <= winDim.w;
	return xInViewPort && yInViewPort; 
}
function YottaScrollNShow(nodes, repeat, doc = document, scrollEl = document, appearAll = false){
	var defaultClass = "yotta-scroll-n-view" //default class to make visible on scroll
	var visibleClass = "yotta-visible" // the class to add to visible elements
	var invisibleClass = "yotta-invisible" //the class invisible elements have
	var viewed = "data-yotta-basic-viewed" // an attribute that elements which have been viewed have
	var run = true //for scroll throttle
	var allViewed // if all the elements have been viewed
	var throttleDuration = 500 //in milliseconds
	nodes = (nodes)? nodes : doc.getElementsByClassName(defaultClass) //the elements
	for(var i = 0; i < nodes.length; i++){
		if(appearAll){
			appear(nodes[i])
		}
		else{
			decide(nodes[i])
		}
	}
	if(appearAll){
		return
	}

	function appear(node){
		if(node.hasAttribute("data-src")){
			node.src = node.getAttribute("data-src")
		}
		if(YottaHasClass(node, "yotta-timeline-based")){
			setTimeout(visible, node.getAttribute("data-yotta-playtime"))
		}
		else{
			visible()
		}
		function visible(){
			YottaChangeClass(node, invisibleClass,visibleClass)
			node.setAttribute(viewed,true)
		}
	}
	function disappear(node){
		/*
		if the element has a data-dont-dissapear attribute then it wont be made invisible, this was added
		because sometimes you dont want the element to be invisible to begin with, especially when lazy loading images
		*/
		if(!node.hasAttribute("data-yotta-dont-disappear")){
			YottaChangeClass(node,visibleClass,invisibleClass)
		}
	}
	function handleScroll(){
		allViewed = true
		for(var i = 0; i < nodes.length; i++){
			var node = nodes[i]
			if(node.getAttribute(viewed) && allViewed){
				allViewed = true
			}
			else{
				allViewed = false
			}
			decide(node)
		}
		if(allViewed && !repeat){
			YottaRemoveEvent(doc, "scroll", scrollThrottle)
		}
	}
	function decide(node){
		if(node.getAttribute(viewed) && !repeat){return}
		if(YottaInView(node)){
			appear(node)
		}
		else{disappear(node)}
	}
	function scrollThrottle(){
		if(!run){return}
		run = false
		setTimeout(function(){run = true; handleScroll()},throttleDuration)
	}
	YottaAddEvent(scrollEl, "scroll", scrollThrottle)
	return function(){
		YottaRemoveEvent(scrollEl, "scroll", scrollThrottle)
	}
}
function YottaGetCookie(name){
	//gets the cookie "name"
	return YottaGetCookies()[name]
}
function YottaGetCookies(){
	//gets all the cookies
	var cookies = document.cookie.split("; ")
	var cookieObjects = {}
	for(var i = 0; i < cookies.length; i++){
		var thisCookie = cookies[i].split("=")
		if(thisCookie.length != 2){continue}
		cookieObjects[thisCookie[0]] = thisCookie[1]
	}
	return cookieObjects
}
function YottaSetCookie(name,value,expires,path){
	if(isNumeric(expires)){
		var now = new Date(); now.setTime(now.getTime() + expires); expires = ";expires=" + now.toUTCString()
	}
	else{expires = ""}
	path = (path)? ";path="+path.toString() : ""
	document.cookie = name.toString()+"="+value.toString()+expires+path
}
function YottaGetQueryParams(){
	//returns all query parameters as an object
	var queryParam = location.search.substring(1).split("&")
	var queryObj = {}
	for(var i = 0; i < queryParam.length; i++){
		var query = queryParam[i].split("=")
		if(query.length != 2){continue}
		queryObj[query[0]] = query[1]
	}
	return queryObj
}
//handles movement
function moveTo(element,x,y){
	var coord = orgCoord(element)
	var moveX = x - coord.left; var moveY= y - coord.top
	move(element,moveX,moveY)	
}
function moveBy(element,x,y){
	var currentCoord = element.getBoundingClientRect()
	var moveX = currentCoord.left + x; var moveY = currentCoord.top + y
	moveTo(element,moveX,moveY)
}
function move(element,x,y){
    xinPx = x.toString() + "px"; yinPx = y.toString() + "px"
	if("transform" in element.style){
		var style = "translate(" + xinPx + "," + yinPx + ")"
		var transform = element.style.transform
		if(transform && transform.search(/translate\(/) != -1){
			//the element has a translate function 
			var i = transform.search(/translate\(/)
			var c = i + 9
			var end = 0
			//find where the translate function ends
			while(c < transform.length){
				var char = index(transform,c)
				if(char == "("){end += 1}
				else if(char == ")"){
					end -= 1
					if(end < 1){
						break;
					}
				}
				c++
			}
			var a = transform.split("")
			a.splice(i,c + 1 - i)
			style = a.join("") + " " + style
		}
		else if(transform){
			style = transform + " " + style
		}
		element.style.transform = style
	}
	else if("translate" in element.style){
		element.style.translate = xinPx + " " + yinPx
	}
	else{element.style.left = xinPx; element.style.top = yinPx}
}
function orgPos(element){
	move(element,0,0)
}
function orgCoord(element){
	orgPos(element)
	return element.getBoundingClientRect()
}
//data manipulation
function single(word,target){
	/*searches "word" and makes sure that there are no more than 2 consecutive
	"target"s by making each occurence a single "target"
	*/
	var targetExp = new RegExp(target+"+","g")
	return word.replace(targetExp,target)
}
function reverse(string){
	//reverses a string
	return string.split("").reverse().join("")
}
function trim(string){
	if("trim" in string.constructor.prototype){return string.trim()}
	var firstNonSpace = string.search(/\S/)
	if(firstNonSpace > 0){string = string.slice(firstNonSpace)}
	string = reverse(string)
	var lastNonSpace = string.search(/\S/)
	if(lastNonSpace > 0){string = string.slice(lastNonSpace)}
	return reverse(string)
}
function isNumeric(number){
	//returns whether or not a variable is a number
	numberString=String(number); number=Number(number)
	return equalString(typeof number,"number") && !(numberString.match(/\D/));
}

function isFunction(f){
	//returns whether or not an entity is a function
	return equalString(typeof f,"function")
}

function equalString(string1,string2){
	/*compares two strings and returns if they are equal or not
	any non string value is taken as ""
	*/
	if(typeof string1 != "string"){string1 = ""}
	if(typeof string2 != "string"){string2 = ""}
	return string1.toLowerCase() == string2.toLowerCase()
}

function inarray(array,word,cs){
	/*searchs an array and returns whether or not "word" is in the array
		# the parameter "cs" specifies whether or not this search is case
		sensitive, true means that it is not while false means that it is
	*/
	for(var i=0; i < array.length; i++){
		if(cs){if(equalString(word,array[i])){return i}}
		else{if(word == array[i]){return i}}
	}
	return false
}
function index(string,pos){
	//returns the element at position 'pos" of string 'string'
	return string.split("")[pos] 
}
function isEmpty(str,includeSpace){
	/*returns whether or not a string is empty, if the variable isn't a string
	then it is treated as non empty,
	the second parameter specifies if a string with just space characters
	counts as empty, defaults to false
	*/
	if(equalString(typeof str,"string")){
		str = (includeSpace)? str.replace(/\s/g,"") : str
		return str.length < 1
	}
	return false
}
function anyFileExt(file){
	return file.split(".").length > 1
}
function isSameUrl(url1,url2,indexName){
	var pathSperators = ["/","\\"]
	indexName = (indexName)? indexName : ""
	url1 = trim(url1);
	url2 = trim(url2);
	url1 = addIndex(url1); url2 = addIndex(url2)
	return equalString(url1,url2)
	function addIndex(url){
		url = reverse(url)
		var filename = ""
		var lastChar = index(url,0); lastChar = (inarray(pathSperators,lastChar))? "" : pathSperators[0] 
		var lastSlash = url.search(/(\\|\/)/)
		if(lastSlash > 0){filename = url.slice(0,lastSlash)}
		url = reverse(url)
		if(!anyFileExt(filename)){return url + lastChar + indexName}
		else{return url}
	}
}
function resolveURI(url){
	var contextEnd = url.indexOf(":")
	if(contextEnd == -1){
		return false;
	}
	var context = url.slice(0,contextEnd)
	//get the domain name, after the context there should be a //
	var domainNameStart = contextEnd + 3;
	if(domainNameStart > url.length || url.slice(contextEnd,3 + contextEnd) != "://"){
		return false
	}
	var domainNameEnd = url.slice(domainNameStart).indexOf("/")
	domainNameEnd = domainNameEnd != -1? domainNameEnd : url.length;
	var domain = url.slice(domainNameStart,domainNameEnd + domainNameStart)
	if(domain && context){ 
		return {domainName:domain,context:context,url:url};
	}
}
function approx(num, precision = 100){
    return Number(Math.floor(num).toString() + "." + ( Math.round( ( num - Math.floor( num) ) * precision ) ).toString())
}
//task indicators
(function(){
	var loaderInstance = new loader()
	progress.prototype = loaderInstance
})()

function loader(){
	//constructor for all tasks indicators
    var container = document.createElement("div"); container.className = "absolute top left full-width full-height"
	container.style.transition = "none"
	this.construct = function(object){
		object.window = container
		object.stop = function(){
			YottaRemove(this.window)
		}
	}
}
function progress(element,taskName,max,stat){
	//constructor for the progress indicators
	var self = this
	var defaultMax = 100
	this.element = element
	this.taskName = (taskName)? taskName : "Loading..."
	this.max = (isNumeric(max))? max : defaultMax
	this.stat = (stat === undefined)? 0 : stat
	this.start = function(){
		if(!this.loadElement){
			this.loadElement = document.createElement("div"); 
			this.loadElement.className = "center-text full-width progress-loader"
			this.label = document.createElement("label"); this.label.innerHTML = this.taskName
			this.label.style.padding = "3%"
			this.label.className = "block auto-margin"
			this.progress = document.createElement("div"); this.progress.className = "progress"
			this.progressIndicator = document.createElement("div"); this.progressIndicator.className = "indicator"
			YottaAppend(this.progress,this.progressIndicator)
			YottaAppend(this.loadElement,[this.label,this.progress])
		}
		this.makeProgress(this.stat)
		this.element.appendChild(this.loadElement)
	}
	this.stop = function(){YottaRemove(this.loadElement)}
	this.makeProgress = function(to){
		//increases the progress of a task to "to"
		this.progressIndicator.style.width = ((to / this.max) * 100).toString() + "%"
		console.log(this.progressIndicator.style.width)
	}
}