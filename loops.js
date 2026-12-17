// Shared by the packaged extension and the static player. Treat every link as untrusted.
const RepeatlyLinks = (() => {
  const site = "https://repeatlyextension.netlify.app/";
  function validate(data) {
    if (!data || typeof data.name !== "string" || data.name.length > 60 ||
        !Array.isArray(data.items) || !data.items.length || data.items.length > 20)
      throw Error("Choose 1 to 20 loops and a name up to 60 characters.");
    const items = data.items.map(({videoId, parts, speed, count}) => {
      if (typeof videoId !== "string" || !/^[\w-]{11}$/.test(videoId) ||
          !Number.isFinite(speed) || speed < 0.25 || speed > 2 ||
          !Number.isInteger(count) || count < 0 || count > 9999 ||
          !Array.isArray(parts) || !parts.length || parts.length > 50 ||
          !parts.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
            && p[0] >= 0 && p[1] > p[0] && p[1] <= 604800))
        throw Error("Check the video, segment times, speed and repeat count.");
      return {videoId, parts, speed, count};
    });
    return {name:data.name, items};
  }
  function encode(data) {
    const hash = encodeURIComponent(JSON.stringify(validate(data)));
    if (hash.length > 7500) throw Error("Link too long. Choose fewer loops.");
    return hash;
  }
  // Short, versioned links for single shares. Keep the JSON format for old links and sets.
  function single(item) {
    const {videoId,parts,speed,count} = validate({name:"",items:[item]}).items[0];
    const mode = item.mode || "loop";
    const after = item.after || "continue";
    if (parts.length !== 1 || !["loop","full","time"].includes(mode) ||
        !["continue","stop","next"].includes(after) ||
        (mode==="time" && count!==1) || (mode==="full" && parts[0][0]!==0))
      throw Error("Invalid shared settings.");
    return {videoId,parts,speed,count,mode,after};
  }
  function pack(input) {
    const {videoId,parts:[[a,b]],speed,count,mode,after} = single(input);
    return ["r1",videoId,a,b,speed,count,mode,after].join("~");
  }
  function unpack(hash) {
    if (hash.length > 160) throw Error("Invalid link.");
    const fields = hash.split("~");
    if (fields.length!==8 || fields[0]!=="r1" ||
        !fields.slice(2,6).every(v=>/^\d+(?:\.\d+)?$/.test(v)) ||
        !fields[6] || !fields[7]) throw Error("Invalid link.");
    const [,videoId,a,b,speed,count,mode,after] = fields;
    return single({videoId,parts:[[+a,+b]],speed:+speed,count:+count,mode,after});
  }
  function decode(hash) {
    if (hash.startsWith("r1~")) {
      const item = unpack(hash);
      return {name:item.mode==="time" ? "Shared timestamp" : "Shared loop",items:[item]};
    }
    if (hash.length > 7500) throw Error("Link too long.");
    return validate(JSON.parse(decodeURIComponent(hash)));
  }
  function describe(item) {
    const time = s => Math.floor(s/60) + ":" + String(Math.floor(s%60)).padStart(2,"0");
    if (item.mode==="time") return "Start at "+time(item.parts[0][0])+" · "+item.speed+"× speed";
    return item.parts.map(([a,b]) => time(a)+"–"+time(b)).join(", ") +
      " · " + item.speed + "× speed · " + (item.count || "∞") + " reps";
  }
  return {site, encode, decode, describe, pack, unpack};
})();
