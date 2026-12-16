// Deliberately omit link fragments, video data, messages and collection names.
const growthEvent = (() => {
  const sessionId = crypto.randomUUID();
  return (eventName, props = {}) => {
    const appVersion = globalThis.chrome?.runtime?.getManifest?.().version || "web";
    fetch("https://eu.aptabase.com/api/v0/event", {
      method:"POST", keepalive:true, credentials:"omit", referrerPolicy:"no-referrer",
      headers:{"Content-Type":"application/json","App-Key":"A-EU-6867625719"},
      body:JSON.stringify({eventName, props, timestamp:new Date().toISOString(),sessionId,
        systemProps:{osName:"Repeatly",osVersion:"",locale:navigator.language,
          appVersion,appBuildNumber:appVersion,sdkVersion:"aptabase-repeatly@1.0"}})
    }).catch(()=>{});
  };
})();
