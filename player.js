const $ = sel => document.querySelector(sel);
const statusLine = $("[role=status]");
const select = $("select");
const start = $("#start");
const track = $("#loop-track");
const range = $("#loop-range");
const position = $("#loop-position");
let data, item, player, segment, passes, timer, pending, finished;
try { data = RepeatlyLinks.decode(location.hash.slice(1)); } catch {}
if (data) {
  growthEvent("shared_visit",{collection:data.items.length>1});
  $("h1").textContent=data.name || "Shared loop";
  data.items.forEach((entry,i)=>select.add(new Option((i+1)+". "+RepeatlyLinks.describe(entry),i)));
  select.hidden=data.items.length===1;
  select.onchange=choose;
  choose();
}
$("#install").onclick=()=>growthEvent("shared_install_click");
window.onhashchange=()=>location.reload();

// Use the full video duration so both boundaries line up with YouTube's timeline.
function updateRange(time, duration) {
  if (item.mode==="time" || !Number.isFinite(duration) || duration<=0) {
    track.hidden=true;
    return;
  }
  const [a,b]=item.parts[segment];
  const percent = seconds => Math.min(100,Math.max(0,seconds/duration*100))+"%";
  range.style.left=percent(a);
  range.style.width=percent(Math.min(duration,b)-a);
  position.style.left=percent(time);
  track.hidden=a>=duration;
}

function choose() {
  track.hidden=true;
  clearInterval(timer);
  player?.destroy();
  player=null;
  item=data.items[select.selectedIndex];
  $("#details").textContent=RepeatlyLinks.describe(item);
  $("#fallback").href="https://www.youtube.com/watch?v="+item.videoId+"&t="+Math.floor(item.parts[0][0])+"s";
  $("#fallback").hidden=false;
  statusLine.textContent="";
  start.hidden=false;
  start.textContent=item.mode==="time" ? "Play from timestamp" : "Play loop";
  start.onclick=()=>{
    start.hidden=true;
    statusLine.textContent="Loading YouTube…";
    if (window.YT?.Player) return mount();
    const script=document.createElement("script");
    script.src="https://www.youtube.com/iframe_api";
    script.onerror=failed;
    document.head.append(script);
  };
}
function failed() {
  track.hidden=true;
  clearInterval(timer);
  statusLine.textContent="Unable to play here. Try again or open on YouTube.";
  start.hidden=false;
  start.textContent="Retry";
  start.onclick=()=>{ choose(); start.click(); };
}
window.onYouTubeIframeAPIReady=()=>{ if (start.hidden) mount(); };

function mount() {
  const div=document.createElement("div");
  $("#frame").replaceChildren(div);
  player=new YT.Player(div,{
    width:"100%",height:"100%",videoId:item.videoId,
    playerVars:{start:Math.floor(item.parts[0][0]),playsinline:1},
    events:{
      onReady:({target})=>{
        if (player!==target) return;
        start.hidden=false;
        start.textContent=item.mode==="time" ? "Play from timestamp" : "Start loop";
        start.onclick=()=>{ reset(); player.playVideo(); };
        start.onclick();
      },
      onAutoplayBlocked:({target})=>{
        if (target===player) statusLine.textContent="Tap Play to start the video.";
      },
      onError:({target})=>{ if (target===player) failed(); },
      onStateChange:({target,data:state})=>{
        if (player!==target || finished) return;
        if (state===1) {
          start.textContent=item.mode==="time" ? "Replay from timestamp" : "Restart loop";
          statusLine.textContent=item.mode==="time" ? "Playing from timestamp" : "Pass "+(passes+1);
          if (target.getPlaybackRate()!==item.speed) target.setPlaybackRate(item.speed);
          clearInterval(timer);
          if (item.mode!=="time") timer=setInterval(tick,80);
        } else {
          clearInterval(timer);
          if (state===0 && item.mode!=="time" && !pending) advance();
        }
      }
    }
  });
}
function reset() {
  clearInterval(timer);
  finished=false;
  segment=passes=0;
  player.setPlaybackRate(item.speed);
  seek();
}
function seek() {
  pending=Date.now();
  player.seekTo(item.parts[segment][0],true);
  updateRange(item.parts[segment][0],player.getDuration());
  statusLine.textContent=item.mode==="time" ? "Starting video…" : "Pass "+(passes+1);
}
function tick() {
  const t=player.getCurrentTime();
  const [a,b]=item.parts[segment];
  const duration=player.getDuration();
  if (duration && a>=duration) {
    player.pauseVideo();
    failed();
    return;
  }
  if (pending && (t<a-0.25 || t>=b) && Date.now()-pending<1000) return;
  pending=0;
  updateRange(t,duration);
  if (t>=b) advance();
  else if (t<a-0.25) seek();
}
function advance() {
  if (++segment===item.parts.length) {
    segment=0;
    if (++passes===item.count) {
      finished=true;
      track.hidden=true;
      clearInterval(timer);
      // A shared URL does not include the sender's YouTube queue.
      if (item.after!=="continue") player.pauseVideo();
      statusLine.textContent="Complete · "+passes+(passes===1 ? " pass" : " passes");
      return;
    }
  }
  seek();
  player.playVideo();
}
