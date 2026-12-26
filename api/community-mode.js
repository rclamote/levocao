'use strict';
// Preview never touches the production database. Live activation requires both
// an explicit deployment flag and the separately approved database migration.
module.exports = (_req,res) => {
  res.setHeader('Cache-Control','no-store');
  const preview=process.env.VERCEL_ENV==='preview';
  if(preview) return res.status(200).json({mode:'demo'});
  if(process.env.COMMUNITY_REQUESTS_ENABLED!=='true') return res.status(200).json({mode:'disabled'});
  return res.status(200).json({mode:'live'});
};
