'use strict';
// The existing homepage remains unchanged unless the feature is enabled or
// this is the isolated Vercel Preview. No request data is loaded on homepage.
(async()=>{
 if(location.pathname.startsWith('/en'))return;
 try {
  const r=await fetch('/api/community-mode',{cache:'no-store'});
  if(!r.ok)return;const {mode}=await r.json();if(!['demo','live'].includes(mode))return;
  document.body.classList.add('community-enabled');
 } catch {}
})();
