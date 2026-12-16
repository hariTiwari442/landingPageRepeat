document.querySelector("form").onsubmit = event => {
  event.preventDefault();
  const fields = new FormData(event.target);
  try {
    const url = new URL(fields.get("video"));
    const host = url.hostname.replace(/^(www|m)\./,"");
    const path = url.pathname.split("/");
    const videoId = host==="youtu.be" ? path[1] : host==="youtube.com" ?
      (path[1]==="shorts" ? path[2] : url.searchParams.get("v")) : null;
    const parts = fields.get("parts").split(",").map(range=>{
      if (!/^\s*\d+(\.\d+)?\s*-\s*\d+(\.\d+)?\s*$/.test(range))
        throw Error("Use ranges like 5-12, 30-38.");
      return range.split("-").map(Number);
    });
    const item = {videoId,parts,speed:Number(fields.get("speed")),count:Number(fields.get("count"))};
    location.href="play.html#"+RepeatlyLinks.encode({name:"Practice loop",items:[item]});
  } catch(e) {
    document.querySelector("[role=status]").textContent=e.message;
  }
};
