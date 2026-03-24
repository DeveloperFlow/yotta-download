/*library for managing user interfaces*/
var YOTTATABINSTANCE
(function(){
    var tabInstance = new YottaTab(); YOTTATABINSTANCE = tabInstance
    YottaMiniTab.prototype  = tabInstance
    YottaOptions.prototype = tabInstance
})()
function YottaTab(){
    /*the constructor for tabs*/
    var container = document.createElement("div"); 
    container.className = "yotta-window yotta-top yotta-left";
    var curtain = document.createElement("div"); 
    curtain.className = "yotta-fixed yotta-top yotta-left yotta-full-width yotta-full-height yotta-curtain";
    this.screenThreshold = 700;
    this.construct = function(object){
        object.window = container.cloneNode(true)
        object.curtain = curtain.cloneNode(true)
        object.window.appendChild(object.curtain)
    }
}
function YottaOptions(args){
    /*constructor for options
    the on parameter specifies what element the option is for, or more explicitly what element opens the
    option

    #the cb parameter is a callback that is called whenever the option is opened (optional)

    #the type parameter is an event atatched to the  on parameter (optional and defaults to click)

    #the boundBy parameter is an element that the option should stay within (optional and defaults
    to the browser window)

    #differentForMobile is boolean and specifies if a different kind of option is used for mobile (optional)
    */
   var on, cb, type, boundBy, differentForMobile, scrollEvtEl, scrollEl, scrollTop, scrollLeft
   if(!args){
        args = {}
   }
   on = args.on
   type = args.type
   cb = args.cb
   boundBy = args.boundBy
   differentForMobile = args.differentForMobile
   scrollEvtEl = args.scrollEl
   this.construct(this)
   type = (type == undefined)? "click" : type; 
   var self = this;
   this.element = on
   this.cb = cb
   this.screenThreshold = 700
   boundBy = boundBy === window? undefined : boundBy;
   differentForMobile = differentForMobile !== undefined? differentForMobile : true
   scrollEvtEl = scrollEvtEl? scrollEvtEl : document
   scrollEl = scrollEl? scrollEl : document
   if(scrollEvtEl == document){
        scrollEl = window
        scrollTop = "scrollY"
        scrollLeft = "scrollX"
   }
   else{
        scrollEl = scrollEvtEl
        scrollTop = "scrollTop"
        scrollLeft = "scrollLeft"
   }
   this.optionWidthBs = 30 //the percentage of the screen that the option element takes up in big screens
   var option = document.createElement("div"); option.className = "yotta-scroll"
   var optionWrapper = document.createElement("div");
   this.optionWrapper = optionWrapper
   this.optionElement = option;
   optionWrapper.appendChild(option)
   YottaAppend(this.window, [this.optionWrapper, this.curtain])

    //methods
    this.setOn = function(el){
        on = el
    }
    this.preventOption = function(e){
        //prevents futher propagation of events
        try{e.stopPropagation()}catch(err){}
    }
    this.open = function(e){
        /*opens the options*/
        //stopDefault(e); this.preventOption(e)
        if(this.disabled){return}
        if(YottaWindowDim("w") < this.screenThreshold && differentForMobile){this.smallScreen(e)}
        else{this.bigScreen(e)}
        YottaAddEvent(window,"resize",adjust)
        if(isFunction(this.cb)){this.cb(this)}
    }
    this.close = function(){
        /*closes the options*/
        YottaRemove(self.window)
        YottaRemoveEvent(window,"resize",adjust)
        self.removeScrollEvt()
    }
    this.smallScreen = function(){
        /*opens the options for small screens*/
        document.body.appendChild(self.window)
        var optionWrapper = self.optionWrapper; orgPos(optionWrapper); 
        optionWrapper.style.width = ""; optionWrapper.style.top = ""
        optionWrapper.className = "yotta-fixed yotta-bottom yotta-left yotta-full-width yotta-minor-pad yotta-option-elem-ss yotta-shadow"
        self.removeScrollEvt()
    }
    this.bigScreen = function(e){
        /*opens the options for big screens*/
        var optionWrapper =  this.optionWrapper; 
        optionWrapper.className = "yotta-option-elem yotta-minor-pad yotta-shadow"
        
        document.body.appendChild(this.window)
        if(scrollEvtEl){
            this.addScrollEvt()
        }
        this.updatePos(e)
    }
    this.addScrollEvt = function(){
        YottaAddEvent(scrollEvtEl, "scroll", self.scrollEvt)
    }
    this.removeScrollEvt = function(){
        YottaRemoveEvent(scrollEvtEl, "scroll", self.scrollEvt)
    }
    this.scrollEvt = function(e){
        if(!YottaInView(on)){
            self.close()
            return
        }
        self.updatePos()
    }
    this.updatePos = function(e){
        var optionWrapper =  this.optionWrapper; 
        var wd = YottaWindowDim()
        var p = (wd.w < this.screenThreshold)? 40 : this.optionWidthBs
        var dim = boundBy? YottaElementDim(boundBy) : wd; 
        if(boundBy){
            var scrollWidth = boundBy.scrollWidth; var scrollHeight = boundBy.scrollHeight
            var bounds = boundBy.getBoundingClientRect()
        }
        else{
            var scrollWidth = undefined; var scrollHeight = undefined
            var bounds = {left: 0, top: 0, right: wd.w, bottom: wd.h}
        }
        var optionWidth = (p/100) * wd.w
        if(optionWidth >= dim.w){optionWidth = 0.9 * dim.w}
        optionWrapper.style.width = optionWidth.toString() + "px";
        var optionDim = YottaElementDim(optionWrapper)
        if(optionDim.h > dim.h){
            optionWrapper.style.height = (0.9 * dim.h).toString() + "px"
            optionDim.h = 0.9 * dim.h
        }
        //decide on the point the option should appear
        //the initial emerging point for option of type contextmenu is the point clicked
        //while the same for click is the mid point of the bottom of the  on element
        if(type == "contextmenu" && e){
            var x = e.clientX; var y = e.clientY
        }
        else{
            var onCoord = on.getBoundingClientRect()
            var onDim = YottaElementDim(on)
            var x = ((onDim.w / 2) + onCoord.left) - (optionWidth / 2);
            var y = onCoord.bottom
        }
        //now the option might not be able to appear at where it wishes due to other constraints such as
        //the option should never cross its boundary
        //but while meeting this requirements the option should endevour to compromise in the least
        //possible way
        var optionDim = YottaElementDim(optionWrapper);
        if(x + optionDim.w > bounds.right){
            if(boundBy){
                x = bounds.left + boundBy.clientWidth - optionDim.w
            }
            else{
                x = bounds.right - optionDim.w
            }
        }
        else if(x < bounds.left){x = bounds.left}
        if(y + optionDim.h > bounds.bottom){
            if(boundBy){
                y = bounds.top + boundBy.clientHeight - optionDim.h
            }
            else{
                y = bounds.bottom - optionDim.h
            }
        }
        else if(y < bounds.top){y = bounds.top}
        moveTo(optionWrapper,x,y)

    }
    this.add = function(icon,option,click){
        /*adds a new option*/
        if(icon instanceof Array){
            for(var i=0; i < icon.length; i++){
                this.add(icon[i][0],icon[i][1],icon[i][2])
            }
            return
        }
        var entry = document.createElement("div");
        entry.className = "yotta-minor-pad yotta-option yotta-flex yotta-vcenter yotta-list-item pointer"
        entry.style.gap = "2%"
        if(icon){
            var image = document.createElement("img"); image.src = icon;
            image.className = "icon"
            entry.appendChild(image)
        }
        var optionEntry = document.createElement("span")
        optionEntry.innerHTML = option
        entry.appendChild(optionEntry)
        if(isFunction(click)){
            YottaAddEvent(entry,"click",function(){click(self, entry)})
        } 
        this.optionElement.appendChild(entry)
        YottaAddEvent(entry,"click",function(e){self.preventOption(e)})
    }
    this.addElement = function(el){
        if(el instanceof Array){
            for(var i = 0; i < el.length; i++){this.addElement(el[i])}
            return
        }
        this.optionElement.appendChild(el)
        YottaAddEvent(el,"click",function(e){self.preventOption(e)})
    }
    if(on){
        YottaAddEvent(on,type,function(e){self.open(e)})
    }
    YottaAddEvent(this.curtain, "click", self.close)
    function adjust(){self.close()}
}
function YottaConfirm(message,onconfirm,ondecline,confirmText,declineText,heading){
    var maxWidth = "500px"
    var width = "90%"
    var maxHeight = "80%"
    var window = {}; YOTTATABINSTANCE.construct(window); window = window.window
    window.className += " yotta-flex yotta-vcenter yotta-hcenter"
    var element = document.createElement("div"); element.style.width = width;
    element.style.maxWidth = maxWidth; element.style.maxHeight = maxHeight; 
    element.className = "yotta-confirm-tab yotta-auto-margin"
    var headingEl = document.createElement("div"); headingEl.innerHTML = (heading)? heading : "Confirm Action"
    headingEl.className = "yotta-heading"
    var messageBox = document.createElement("div"); messageBox.style.overflow = "auto"
    messageBox.className = "yotta-message-box"
    var action = document.createElement("div"); action.className = "yotta-actions"
    var confirmBtn = document.createElement("button"); confirmBtn.className = "pointer"
    var declineBtn = confirmBtn.cloneNode(true); declineBtn.className += " yotta-decline"
    confirmBtn.className += " yotta-confirm"
    confirmBtn.innerHTML = (confirmText)? confirmText : "Ok"
    declineBtn.innerHTML = (declineText)? declineText : "Cancel"
    messageBox.innerHTML = (message)? message : ""
    YottaAppend(element,[headingEl,messageBox,action])
    YottaAppend(action,[confirmBtn,declineBtn])
    onconfirm = (isFunction(onconfirm))? onconfirm : function(){}
    ondecline = (isFunction(ondecline))? ondecline : function(){}
    YottaAddEvent(confirmBtn,"click",function(){close(); onconfirm()})
    YottaAddEvent(declineBtn,"click",function(){close(); ondecline()})
    open()
    function open(){
        window.appendChild(element)
        document.body.appendChild(window)
    }
    function close(){
        YottaRemove(window)
    }
}
function YottaSemiTab(cb,opener,closeCB){
    this.tabObject= new YottaMiniTab(cb,opener,closeCB); this.tabObject.tab.className = "yotta-semitab"
    this.tabObject.smallScreen = function(){
    }
    this.tabObject.bigScreen = function(){
    }
    this.tab = this.tabObject.tab
}
function YottaMiniTab(cb,opener,closeCB){
    /*constructor for minitabs
     the cb parameter is a callback to call each time the tab is opened
      the opener parameter is an element that opens the tab onclick
      the closeCB parameter is a callback to call when the tab is closed
    */
    var self = this
    var windowBSClass = "yotta-bs-window";
    var windowSSClass = "yotta-ss-window";
    var element = document.createElement("div");
    var mainTab = document.createElement("div")
    mainTab.style.flexGrow = 1
    this.mainTab = mainTab
    this.construct(this); mainTab.style.overflow = "auto"
    YottaChangeClass(this.window,"",["yotta-flex","yotta-vcenter","yotta-hcenter"])
    this.window.appendChild(element)
    this.tab = element; element.className = "yotta-minitab"
    this.cb = cb
    this.closeCB = closeCB
    this.bigScreenClass = ["yotta-bigscreen-minitab"]
    this.smallScreenClass = ["yotta-smallscreen-minitab","yotta-absolute","yotta-bottom","yotta-left","yotta-full-width","yotta-minor-pad"]
    var head = document.createElement("div"); 
    head.className = "yotta-flex yotta-vcenter";
    head.style.gap = "5%"
    head.style.flexShrink = 0
    var closeBtn = document.createElement("button"); closeBtn.innerHTML = String.fromCharCode(10006); 
    closeBtn.className = "yotta-cancel-btn pointer yotta-no-border"
    closeBtn.style.flexShrink = 0
    closeBtn.style.backgroundColor = "transparent"
    closeBtn.style.fontSize = "1.2rem"
    var headingEl = document.createElement("h3")
    headingEl.style.margin = 0
    this.headingElement = headingEl
    /*small screen handle thing
    var smallScreenHandleContainer = document.createElement("div")
    smallScreenHandleContainer.className = "yotta-flex yotta-vcenter yotta-hcenter yotta-ss-handle"
    var smallScreenHandle = document.createElement("div")
    smallScreenHandle.className = "yotta-handle"
    YottaAppend(smallScreenHandleContainer, smallScreenHandle)
    */
    YottaAppend(head,[closeBtn,headingEl])
    YottaAppend(element,[head,mainTab])
    element.style.overflow = "auto"
    this.head = head
    this.closeBtn = closeBtn

    this.open = function(){
        document.body.appendChild(this.window); this.adjust()
        YottaAddEvent(window,"resize",resize); if(isFunction(this.cb)){this.cb()}
        document.body.style.overflow = "hidden"
    }
    this.adjust = function(){
        var wdim = YottaWindowDim(); 
        if(this.screenThreshold > wdim.w){
            this.smallScreen(wdim)
        }
        else{this.bigScreen(wdim)}
    }
    this.close = function(){
        YottaRemoveEvent(window,"resize",resize)
        YottaRemove(this.window)
        if(isFunction(this.closeCB)){this.closeCB()}
        document.body.style.overflow = ""
    }
    this.smallScreen = function(){
        YottaChangeClass(this.tab,this.bigScreenClass,this.smallScreenClass)
    }
    this.bigScreen = function(wdim){
        YottaChangeClass(this.tab,this.smallScreenClass,this.bigScreenClass)
        YottaChangeClass(this.window, windowSSClass, windowBSClass)
    }
    this.addOpener = function(opener){
        if(opener instanceof Array){
            for(var i=0; i < opener.length; i++){this.addOpener(opener[i])}
            return
        }
        if(opener){YottaAddEvent(opener,"click",function(){self.open()})}
    }
    this.addInterface = function(element){
        mainTab.appendChild(element)
    }
    this.addHead = function(element){
        headingEl.appendChild(element)
    }
    this.setHeading = function(heading){
        headingEl.innerHTML = heading
    }
    closeBtn.onclick = function(){self.close()}
    var resize = function(){self.adjust()}
    this.addOpener(opener)
}
function YottaNotification(message,bg,color,closeBtnColor,showTime,icon){
    if(!bg){bg = null}
    if(!color){color = null}
    if(!closeBtnColor){closeBtnColor = null}
    if(!showTime){showTime = 10000}
    var ss = 700
    var open = false
    var self = this
    var notificationContainer = document.createElement("div")
    notificationContainer.className = "yotta-notification"
    notificationContainer.style.backgroundColor = bg

    var notificationTop = document.createElement("div")
    notificationTop.className = "yotta-notification-top"
    var notificationClose = document.createElement("span"); notificationClose.style.color = closeBtnColor
    notificationClose.innerHTML = String.fromCharCode(10006); notificationClose.className = "yotta-notification-close"
    YottaAddEvent(notificationClose,"click",function(){self.close()})
    notificationTop.appendChild(notificationClose)

    var notificationMessage = document.createElement("div")
    notificationMessage.className = "yotta-notification-message flex vcenter"
    notificationMessage.style.color = color
    notificationMessage.innerHTML = message
    if(icon){
        var iconElement = document.createElement("img")
        iconElement.src = icon
        iconElement.className = "icon space-right"
        prepend(notificationMessage,iconElement)
    }
    YottaAppend(notificationContainer,[notificationMessage, notificationTop])

    this.display = function(){
        document.body.appendChild(notificationContainer)
        open = true
        this.adjust()
        YottaAddEvent(window,"resize",adjust)
        if(!this.fader){this.fader = new YottaCustomFade(notificationContainer,showTime)}
    }
    this.close = function(){
        YottaRemoveEvent(window,"resize",adjust)
        this.fader.stop()
        open = false
    }
    this.adjust = function(){
        if(!open){return}
        var wd = YottaWindowDim()
        var cd = YottaElementDim(notificationContainer)
        var cCoord = notificationContainer.getBoundingClientRect()
        if(wd.w > cd.w){
            var x = ((wd.w - cd.w) / 2)
        }
        else{x = 0}
        moveTo(notificationContainer,x,cCoord.top)
    }
    function adjust(){
        self.adjust()
    }
    this.display()
}
function write(node,parent,finishCB,delay,cursorColor,cursorChar){
    var cursor = document.createElement("span"); 
    cursorChar = (cursorChar)? cursorChar : "|"
    cursor.innerHTML = cursorChar; cursor.className = "blink"
    delay = (delay == undefined)? 100 : delay // in milliseconds
    var nodeMap = []
    try{
        cursor.style.fontSize = "inherit"
        cursor.style.fontWeight = "bold"
        cursor.style.color = (cursorColor == undefined)? "#555" : cursorColor
    }
    catch(err){}
    writeProcess(node,parent)
    function next(){
        if(nodeMap.length < 1){
            if(finishCB){finishCB()}
            return
        }
        var newestIndex = nodeMap.length - 1
        var newest = nodeMap[newestIndex]
        var children = newest.children
        var parent = newest.parent
        var newestNode = children[0]
        newestNode = parseNode(newestNode)
        newest.children = children.slice(1)
        if(newest.children.length < 1){nodeMap.length = newestIndex}
        writeProcess(newestNode,parent)
    }
    function parseNode(currentNode){
        if(currentNode.nodeName == "#text"){
            currentNode = currentNode.nodeValue
            currentNode = currentNode.replace(/\n/g,"")
            currentNode = single(currentNode," ")
        }
        return currentNode
    }
    function writeProcess(node,parent){
        if(typeof node == "string"){
            var i = 0; node = node.split("")
            if(node.length < 1){next(); return}
            parent.appendChild(cursor)
            function writeString(){
                YottaRemove(cursor)
                if(i in node){
                    parent.innerHTML += node[i]
                    parent.appendChild(cursor); i++; setTimeout(writeString,delay)
                }
                else{next()}
            }
            setTimeout(writeString,delay); return 
        }
        var childNodes = node.childNodes
        var nodeCopy = node.cloneNode(true)
        nodeCopy.innerHTML = "";
        parent.appendChild(nodeCopy);
        if(childNodes.length > 0){
            var currentNode = parseNode(childNodes[0])
            var children = []
            for(var i = 1; i < childNodes.length; i++){
                children.push(childNodes[i])
            }
            if(children.length > 0){nodeMap.push({parent:nodeCopy,children:children})}
            writeProcess(currentNode,nodeCopy)
        }
        else{next()}
    }
}

/*
    * constructor for swipers
    * @param slider, specifies an already existing slider to use, the markup structure should be like:
    * <div class='yotta-slider-container'>
    *   <div class='yotta-slider'>
    *       ...slider children
    *   </div>
    * </div>
    * what is passed in is the element with class='yotta-slider'
    * @param slideBy, specifies how much to swipe by, it can take percentage values, or absolute values, as well as key words such as nextElementAtEdge
    * @param swipeThreshold, specifies how much to swipe before sliding to the next, if this value isn't reached then the slider recoils
*/
function YottaSwiper(slider, slideBy = "nextElementAtEdge", swipeThreshold = "20%", readySlider = false){
    var self = this
    var container
    var formalX
    var DX
    var currentIndicator
    //slider indicators
    var indicatorsWrapper = document.createElement("div"); indicatorsWrapper.className = "yotta-slider-indicator-wrapper"
    var indicators
    var indicatorItemProto = document.createElement("button"); 
    indicatorItemProto.className = "yotta-round yotta-item";
    indicatorItemProto.style.padding = "0"
    //assign values to object properties
    if(slider){
        container = slider.parentElement
        this.container = container
    }

    YottaAppend(container, indicatorsWrapper);
    this.container = container
    var currentItem = 0
    this.slider = slider
    this.currentItem = currentItem
    this.indicators = indicators
    this.indicationThrottle = 200
    this.indicatorsOnlyIfScrollable = true

    this.readySlider = function(){
        YottaAddEvent(slider, "touchstart", function(e){self.touchHandle(e, "start")})
        YottaAddEvent(slider, "touchend", function(e){self.touchHandle(e, "end")})
        YottaAddEvent(slider, "touchmove", function(e){self.touchHandle(e, "move")})
        YottaAddEvent(slider, "scrollend", function(e){
            setTimeout(()=>{
                self.scrollInProgress = false
                self.indicateCurrent()
            }, 200)
        })
        YottaScrollNShow(null, false, document, slider)
        this.readyIndicators()
        this.indicateCurrent(-1)
        if(this.indicatorsOnlyIfScrollable && !YottaScrollable(slider, "x")){
            indicatorsWrapper.style.display = "none"
        }
    }
    this.readyIndicators = function(){
        var items = slider.children
        if(indicators){
            YottaRemove(indicators)
        }
        indicators = document.createElement("div"); indicators.className = "yotta-slider-indicator"
        YottaAppend(indicatorsWrapper, indicators)
        for(var i = 0; i < items.length; i++){
            var indicator = indicatorItemProto.cloneNode(true)
            indicators.appendChild(indicator)
        }
    }
    this.indicateCurrent = function(defaultDX){
        indicatorsWrapper.style.display = ""
        var x = slider.scrollLeft;
        var x0 = formalX !== undefined? formalX : 0;
        formalX = x
        var dx = x - x0
        if(dx != 0){
            DX = dx;
        }
        else if(DX === undefined && defaultDX !== undefined){
            DX = defaultDX
        }
        else{
            return
        }
        var current = this.getCurrentItem()
        var items = indicators.children
        currentItem = items[current]
        if(currentItem){
            if(currentIndicator){
                YottaChangeClass(currentIndicator, "yotta-current", "")
            }
            currentIndicator = currentItem
            YottaChangeClass(currentIndicator, "", "yotta-current")
            var indicatorsCoord = indicators.getBoundingClientRect()
            var currentCoord = currentIndicator.getBoundingClientRect()
            if(!itemInView(indicatorsCoord, currentCoord)){
                //when out of view the current indicator should be brought to the middle if possible
                var midX = ((indicatorsCoord.right - indicatorsCoord.left) / 2)
                var xFromLeft = (currentCoord.left - indicatorsCoord.left);
                var x = xFromLeft < 0? xFromLeft - midX : xFromLeft + midX;
                console.log(xFromLeft + midX);
                indicators.scrollBy({left: x, behavior: "smooth"})
            }
        }
    }
    this.getCurrentItem = function(){
        var items = slider.children
        var len = items.length
        var dx = DX
        var i = dx > 0? len : -1;
        var count = 0;
        var itemInSemiView
        var sliderCoord = slider.getBoundingClientRect()
        while(count < len){
            count++;
            i = dx > 0? i - 1 : i + 1;
            var item = items[i]
            var itemCoord = item.getBoundingClientRect()
            if(itemInView(sliderCoord, itemCoord)){
                return i;
            }
            else if(inSemiView(sliderCoord, itemCoord)){
                itemInSemiView = i;
            }
        }
        return itemInSemiView;
    }
    this.itemInView = function(item){
        var sliderCoord = slider.getBoundingClientRect()
        var itemCoord = item.getBoundingClientRect()
        return itemInView(sliderCoord, itemCoord)
    }
    this.touchHandle = function(e, type){
        /*handles touch events so users can slide the slider*/
        if(this.scrollInProgress){
            YottaStopDefault(e)
            return
        }
        //get position variables, how much they swiped, etc...
        var touch = (type == "move")? e.touches : e.changedTouches
        var focusedTouch = touch.length - 1
        var x = touch[focusedTouch].screenX
        var y = touch[focusedTouch].screenY
        if(this.formalX == undefined){this.formalX = x}
        if(this.formalY == undefined){this.formalY = y}
        var dx = x - this.formalX
        var dy = y - this.formalY
        this.formalX = x
        this.formalY = y
        var preventDefault = true
        var degree = (dx != 0)? ((Math.atan(dy / dx) * 180) / Math.PI) : 90;
        if(Math.abs(degree) > 70){
            preventDefault = false
        }
        if(preventDefault && !this.touching){
            YottaStopDefault(e)
        }

        //get the current slider child
        var items = this.slider.children
        var currentElem = items[this.currentItem]
        var sliderX = slider.scrollLeft
        if(!currentElem){
            console.error("Slider  error current slider element couldn't be found")
            return
        }
        if(type == "start"){
            if(!this.touching){
                this.touching = {
                    x: sliderX
                }
                return
            }
        }
        
        if(type == "move"){
            slider.scrollBy(-dx, 0)
        }
        if(type == "end"){
            var touching = this.touching
            this.touching = false
            this.formalX = undefined
            this.formalY = undefined
            var displacementX = sliderX - touching.x
            var nextItem
            var nextElem
            if(displacementX == 0){
                return
            }
            else if(displacementX > 0){
                nextItem = this.currentItem + 1;
            }
            else{
                nextItem = this.currentItem - 1;
            }
            if(nextItem in items){
                nextElem = items[nextItem]
            }
            var threshold = this.getSwipeThreshold()
            if(Math.abs(displacementX) < threshold){
                this.touchRecoil(displacementX)
                return
            }
            if(nextElem){
                var slideBy = this.getSlideBy(nextElem)
                this.scrollBy(slideBy)
                this.currentItem = nextItem
            }
        }

    }
    this.scrollBy = function(x){
        this.scrollInProgress = true
        this.slider.scrollBy({left: x, behavior: "smooth"})
    }
    this.touchRecoil = function(displacementX){
        this.scrollBy(-displacementX)
    }
    this.setSlideBy = function(slideBy){
        if(slideBy == "nextElementAtEdge"){
            this.slideBy = slideBy
        }
        else{
            setNumericProp("slideByPercentage", "slideBy", slideBy)
        }
    }
    this.getSlideBy = function(nextElem){
        if(this.slideBy == "nextElementAtEdge"){
            var nextElemCoord = nextElem.getBoundingClientRect()
            var sliderCoord = this.slider.getBoundingClientRect()
            var slideBy = nextElemCoord.left - sliderCoord.left
            return slideBy
        }
        return getNumericProp("slideByPercentage", "slideBy", YottaElementDim(this.slider).w)
    }
    this.setSwipeThreshold = function(threshold){
        setNumericProp("swipeThresholdPercentage", "swipeThreshold", threshold)
    }
    this.getSwipeThreshold = function(){
        return getNumericProp("swipeThresholdPercentage", "swipeThreshold", YottaElementDim(this.slider).w)
    }
    function setNumericProp(percAttr, numericAttr, value){
        if(isNumeric(value)){
            //fixed numeric value
            self[numericAttr] = value
            self[percAttr] = value
        }
        else{
            value = value.replace("%", "")
            if(isNumeric(value)){
                self[numericAttr] = undefined
                self[percAttr] = value
            }
            else{
                throw("Invalid value for supposed numeric or percentage property")
            }
        }
    }
    function getNumericProp(percAttr, numericAttr, percOf){
        if(self[numericAttr]){
            return self[numericAttr]
        }
        else if(self[percAttr]){
            return (self[percAttr] / 100) * percOf
        }
        else{
            throw(percAttr + " Numeric property not defined");
        }
    }
    function itemInView(sliderCoord, itemCoord){
        return (itemCoord.left >= sliderCoord.left && itemCoord.right <= sliderCoord.right)
    }
    function inSemiView(sliderCoord, itemCoord){
        return (
            (itemCoord.left >= sliderCoord.left && itemCoord.left <= sliderCoord.right) ||
            (itemCoord.right <= sliderCoord.right && itemCoord.right >= sliderCoord.left)
        );
    }
    this.setSlideBy(slideBy)
    this.setSwipeThreshold(swipeThreshold)
    if(readySlider){
        this.readySlider()
    }
}