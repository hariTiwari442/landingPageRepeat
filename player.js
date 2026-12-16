const $ = sel => document.querySelector(sel);
const statusLine = $("[role=status]");
const select = $("select");
const start = $("#start");
let data, item, player, segment, passes, timer, pending, finished;
try { data = RepeatlyLinks.decode(location.hash.slice(1)); } catch {}
if (data) {
  growthEvent("shared_visit",{collection:data.items.length>1});
  $("#title").textContent=data.name;
  data.items.forEach((entry,i)=>select.add(new Option((i+1)+". "+RepeatlyLinks.describe(entry),i)));
  select.hidden=data.items.length===1;
  select.onchange=choose;
  choose();
}
$("#install").onclick=()=>growthEvent("shared_install_click");
window.onhashchange=()=>location.reload();

function choose() {
  clearInterval(timer);
  player?.destroy();
  player=null;
  item=data.items[select.selectedIndex];
  $("#details").textContent=RepeatlyLinks.describe(item);
  $("#fallback").href="https://www.youtube.com/watch?v="+item.videoId+"&t="+Math.floor(item.parts[0][0])+"s";
  $("#fallback").hidden=false;
  statusLine.textContent="Load the video here to practice this loop.";
  start.hidden=false;
  start.textContent="Load YouTube player";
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
  clearInterval(timer);
  statusLine.textContent="Unable to play this loop here. Try the YouTube link below.";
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
        start.textContent="Start loop";
        start.onclick=()=>{ reset(); player.playVideo(); };
        reset();
      },
      onError:failed,
      onStateChange:({target,data:state})=>{
        if (player!==target || finished) return;
        if (state===1) {
          start.textContent="Restart loop";
          if (target.getPlaybackRate()!==item.speed) target.setPlaybackRate(item.speed);
          clearInterval(timer);
          timer=setInterval(tick,80);
        } else {
          clearInterval(timer);
          if (state===0 && !pending) advance();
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
  statusLine.textContent="Pass "+(passes+1)+" · Segment "+(segment+1)+" of "+item.parts.length;
}
function tick() {
  const t=player.getCurrentTime();
  const [a,b]=item.parts[segment];
  if (player.getDuration() && a>=player.getDuration()) {
    player.pauseVideo();
    failed();
    return;
  }
  if (pending && (t<a-0.25 || t>=b) && Date.now()-pending<1000) return;
  pending=0;
  if (t>=b) advance();
  else if (t<a-0.25) seek();
}
function advance() {
  if (++segment===item.parts.length) {
    segment=0;
    if (++passes===item.count) {
      finished=true;
      clearInterval(timer);
      player.pauseVideo();
      statusLine.textContent="Complete · "+passes+" passes";
      return;
    }
  }
  seek();
  player.playVideo();
}
