/*library for developing single page apps*/

function SinglePage(data,title,cb){
    if(!history.pushState || !history.replaceState){
        console.warn("Browser doesn't support history object pushState and replaceState methods")
        this.use = false
        return
    }
    this.use = true
    if(!history.state){history.replaceState({cb:cb,title:title,data:data},"","")}
    this.changeState = function(newUrl, newTitle, cb){
        if(!this.use){location.href = newUrl}
        window[cb](newUrl)
        document.title = newTitle
        history.pushState({cb:cb,title:newTitle,data:newUrl},"",newUrl)
    }
    onpopstate = function(e){
        var state = e.state
        if(!state){location.href = location.href}
        var cb = state.cb
        window[cb](state.data)
        this.document.title = state.title
    }
}