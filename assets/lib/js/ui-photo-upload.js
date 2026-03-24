/*
returns a picture object
iniitator is a button that opens the interface
*/
function Picture(initiator,endpoint,startedCb,endCb,payLoad,cropWidth,cropHeight){
    var self = this;
    this.z = 20
    cropWidth = (cropWidth)? cropWidth : 300
    cropHeight = (cropHeight)? cropHeight : cropWidth
    payLoad = (payLoad)? payLoad : {}
    this.getPicture = function(fileInput){
        var file = fileInput.files
        //check if a file was selected, if  none was selected return
        if(file.length > 0){file = file[0]}
        else{return}
        if(!self.reader){
            //the file reader
            self.reader = new FileReader()
            //an interface for the reader
            self.root = document.createElement("div"); 
            self.root.className = "flex full-width full-height fixed top left vcenter hcenter"
            self.root.style.zIndex = self.z
            var curtain = document.createElement("div"); 
            curtain.className = "full-width full-height fixed top left"
            curtain.style.zIndex = 1
            self.tab = document.createElement("div"); self.tab.style.width = "100%";
            self.tab.style.maxWidth = "400px"; self.tab.style.height = "95%"
            self.tab.className = "picture-tab relative"; self.tab.style.background = "#fff"
            self.tab.style.zIndex = 2; self.tab.style.borderRadius = "25px"
            var container = document.createElement("div")
            container.style.height = "100%"
            var cropperContainer = document.createElement("div")
            cropperContainer.style.height = "100%"; cropperContainer.style.padding = "3%"
            cropperContainer.className = "relative center-text cropper-container flex vcenter hcenter"
            var imageEl = document.createElement("img")
            imageEl.style.filter = "grayscale(5) blur(4px)"
            var cropper = document.createElement("div"); 
            cropper.className = "absolute top full-width full-height left flex vcenter hcenter curved"
            var croppedIn = document.createElement("div");
            croppedIn.style.border = "2px solid #444"
            croppedIn.style.margin = "auto"
            croppedIn.style.width = cropWidth.toString() + "px"; 
            croppedIn.style.height = cropHeight.toString() + "px"
            croppedIn.style.overflow = "hidden"
            croppedIn.style.cursor = "all-scroll"
            var croppedInImage = imageEl.cloneNode(true)
            croppedInImage.style.filter = ""
            addEvent(croppedInImage,"touchstart",function(e){self.touchHandle(e,"start")})
            addEvent(croppedInImage,"touchend",function(e){self.touchHandle(e,"end")})
            addEvent(croppedInImage,"touchmove",function(e){self.touchHandle(e,"move")})
            //for desktops(things with a mouse or cursor)
            addEvent(croppedInImage,"mousedown",function(e){self.touchHandle(e,"mousedown")})
            addEvent(croppedInImage,"mousemove",function(e){self.touchHandle(e,"mousemove")})
            addEvent(croppedInImage,"mouseup",function(e){self.touchHandle(e,"mouseup")})

            var actionBar = document.createElement("div"); 
            actionBar.className = "absolute bottom left flex full-width apart vcenter curved"
            actionBar.style.padding = "0% 4%"
            actionBar.style.background = "rgba(200,200,200,0.5)"
            var cancelBtn = document.createElement("span"); cancelBtn.innerHTML = "Cancel"
            cancelBtn.style.color = "#000"; cancelBtn.style.padding = "2%"
            cancelBtn.style.display = "block"; cancelBtn.style.cursor = "pointer"
            cancelBtn.style.fontSize = "14px"; cancelBtn.style.fontWeight = "bold"
            var uploadBtn = cancelBtn.cloneNode(true); uploadBtn.innerHTML = "Done"
            addEvent(cancelBtn,"click",self.cancel)
            addEvent(uploadBtn,"click",self.upload)

            append(actionBar,[cancelBtn,uploadBtn])
            append(croppedIn,croppedInImage)
            append(cropper,croppedIn)
            append(cropperContainer,[imageEl,cropper,actionBar])
            append(container,cropperContainer)
            append(self.tab,container)
            append(self.root,[self.tab,curtain])
            var loader, startedLoading
            self.reader.onprogress = function(e){
                if(!loader){
                    loader = new progress(cropperContainer,"Loading Picture",e.total,e.loaded)
                }
                if(!startedLoading){loader.start(); startedLoading = true}
                else{loader.makeProgress(e.loaded)}
            }
            self.reader.onloadend = function(e){
                var imgData = self.reader.result
                self.base64img = imgData
                imageEl.style.display = "none"
                imageEl.onload = function(){
                    self.adjustImage()
                    addEvent(window,"resize",self.adjustImage)
                    imageEl.style.display = ""
                    croppedInImage.src = imgData
                    startedLoading = undefined; 
                    loader.stop(); loader = undefined
                }
                croppedInImage.onload = function(){
                    self.adjustCropper()
                    addEvent(window,"resize",self.adjustCropper)
                }
                imageEl.src = imgData
            }
            self.imageEl = imageEl; self.cropperContainer = cropperContainer;
            self.cropper = cropper; self.croppedIn = croppedIn; self.croppedInImage = croppedInImage
        }
        if(self.imageEl){self.imageEl.src = ""; self.croppedInImage.src = ""}
        document.body.appendChild(self.root)
        self.reader.readAsDataURL(file)
    }
    this.cancel = function(){
        remove(self.root)
        removeEvent(window,"resize",self.adjustImage)
        removeEvent(window,"resize",self.adjustCropper)
    }
    this.upload = function(){
        //get the coordinates of the image and the cropper
        var imgCoord = self.imageEl.getBoundingClientRect()
        var cropCoord = self.croppedIn.getBoundingClientRect()
        var corner1y = (cropCoord.top - imgCoord.top) / (imgCoord.bottom - imgCoord.top)
        var corner1x = (cropCoord.left - imgCoord.left) / (imgCoord.right - imgCoord.left)
        var corner2y = (cropCoord.bottom - imgCoord.top) / (imgCoord.bottom - imgCoord.top)
        var corner2x = (cropCoord.right - imgCoord.left) / (imgCoord.right - imgCoord.left)
        if(self.customUpload && isFunction(self.customUpload)){
            self.customUpload({
                base64: self.base64img, image: self.imageEl, 
                edge1: {x: corner1x, y: corner1y},
                edge2: {x: corner2x, y: corner2y}
            })
        }
        else{
            var ajax = new Req(endpoint,"POST")
            ajax.onreadystatechange = function(){
                if(ajax.object.readyState == 4 && isFunction(endCb)){
                    endCb(ajax)
                }
            }
            ajax.message = {
                image: self.base64img,
                edge1: {x:corner1x,y:corner1y},
                edge2: {x:corner2x,y:corner2y}
            }
            for(key in payLoad){ajax.message[key] = payLoad[key]}
            if(isFunction(startedCb)){startedCb()}
            ajax.send()
        }
        self.cancel()
    }
    this.adjustImage = function(){
        var imageHeight = self.imageEl.naturalHeight; var imageWidth = self.imageEl.naturalWidth
        var aspectRatio = imageWidth / imageHeight
        sizeUsingAspectRatio(self.imageEl,aspectRatio,self.cropperContainer)
    }
    this.adjustCropper = function(){
        var croppedIn = self.croppedIn
        var containerDim = elementDim(self.imageEl) 
        var aspectRatio = cropWidth / cropHeight
        if(containerDim.w < cropWidth || containerDim.h < cropHeight){
            var widthThen = containerDim.h * aspectRatio
            if(widthThen <= containerDim.w){
                croppedIn.style.height = containerDim.h.toString() + "px"
                croppedIn.style.width = widthThen.toString() + "px"
            }
            else{
                var heightThen = containerDim.w / aspectRatio
                croppedIn.style.width = containerDim.w.toString() + "px"
                croppedIn.style.height = heightThen.toString() + "px"
            }
        }
        else{
            self.croppedIn.style.width = cropWidth.toString() + "px";
            self.croppedIn.style.height = cropHeight.toString() + "px"
        }
        var coord = self.imageEl.getBoundingClientRect()
        self.croppedInImage.style.width = (coord.right - coord.left).toString() + "px"
        moveTo(self.croppedInImage,coord.left,coord.top); 
    }
    this.touchHandle = function(e,type){
        if(this.dontMove){return}
        stopDefault(e)
        switch(type){
            case("mousemove"):
                x = e.x; y = e.y; type = "move"; break;
            case("mousedown"):
                x = e.x; y = e.y; type = "start"; break;
            case("mouseup"):
                x = e.x; y = e.y; type = "end"; break;
            default:
                var touch = (type == "move")? e.touches : e.changedTouches
                var focusedTouch = touch.length - 1
                var x = touch[focusedTouch].screenX; var y = touch[focusedTouch].screenY
        }
        if(this.formalX == undefined || this.formalY == undefined){this.formalX = x; this.formalY = y}
        var dx = x - this.formalX; var dy = y - this.formalY
        this.formalX = x; this.formalY = y
        if(type == "start"){
            this.touchstart = true
            return
        }
        if(type == "end"){this.touchstart = false; return}
        if(!this.touchstart){return}
        //get boundaries
        var boundary = this.imageEl.getBoundingClientRect()
        //set boundaries
        var coord = this.croppedIn.getBoundingClientRect()
        if(dx + coord.left < boundary.left){dx = boundary.left - coord.left}
        else if(dx + coord.right > boundary.right){dx = boundary.right - coord.right}

        if(dy + coord.top < boundary.top){dy = boundary.top - coord.top}
        else if(dy + coord.bottom > boundary.bottom){dy = boundary.bottom - coord.bottom}
        moveBy(self.croppedIn,dx,dy)
        //get the coordinates of the under image
        var coord = this.imageEl.getBoundingClientRect()
        moveTo(self.croppedInImage,coord.left,coord.top); 
    }
    this.setZ = function(z){
        this.z = z
    }
    fetchPicture(initiator,this.getPicture)
}
function FileAsIs(element,startedCb,endCb){
    var self = this;
    var fr,loader,startedLoading
    this.startedCb = startedCb;
    this.endCb = endCb
    this.getPicture = function(fileInput){
        var files = fileInput.files
        if(files.length < 1){
            return
        }
        var file = files[0]
        if(!fr){
            fr = new FileReader();
            fr.onprogress = function(e){
                if(!loader){
                    loader = new progress(element,"Loading file",e.total,e.loaded)
                }
                if(!startedLoading){loader.start(); startedLoading = true}
                else{loader.makeProgress(e.loaded)}
            }
            fr.onloadend = function(){
                startedLoading = undefined;
                loader.stop()
                loader = undefined;
                self.file = fr.result
                if(isFunction(self.endCb)){
                    self.endCb()
                }
            }
        }
        if(isFunction(self.startedCb)){
            self.startedCb()
        }
        fr.readAsDataURL(file)
    }
    fetchPicture(element,this.getPicture)
}
function fetchPicture(element,cb){
    var fileInput = document.createElement("input"); fileInput.type = "file"
    fileInput.accept = "image/*"
    fileInput.style.display = "none"
    element.onclick = function(){
        document.body.appendChild(fileInput)
        fileInput.click()
        remove(fileInput)
    }
    fileInput.oninput = function(e){cb(fileInput)}
}
function sizeUsingAspectRatio(element,aspectRatio,container){
    /*if you set the height of the element to the height of the container, will
    the width enter the available width
    */
    var containerDim = elementDim(container)
    var widthThen = containerDim.h * aspectRatio;
    if(widthThen <= containerDim.w){
        element.style.height = "100%"; 
        if(element.tagName == "IMG"){element.style.width = ""}
        else{element.style.width = widthThen.toString() + "px"; console.log(containerDim)}
    }
    else{
        /*reverse above scenario with width*/
        var heightThen = containerDim.w/aspectRatio
        element.style.width = "100%"; 
        if(element.tagName == "IMG"){element.style.height = ""}
        else{element.style.height = heightThen.toString() + "px"}
    }
}