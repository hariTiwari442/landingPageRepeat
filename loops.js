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
  function decode(hash) {
    if (hash.length > 7500) throw Error("Link too long.");
    return validate(JSON.parse(decodeURIComponent(hash)));
  }
  function describe(item) {
    const time = s => Math.floor(s/60) + ":" + String(Math.floor(s%60)).padStart(2,"0");
    return item.parts.map(([a,b]) => time(a)+"–"+time(b)).join(", ") +
      " · " + item.speed + "× speed · " + (item.count || "∞") + " reps";
  }
  return {site, encode, decode, describe};
})();
