'use strict';

// Suggested seven-day publishing plan. Times are IST (the merchant's market).
// The plan is a suggestion for manual publishing; nothing is posted automatically.
const SLOTS = [
  {day: 1, time: '19:00', platform: 'instagram-reel'},
  {day: 2, time: '12:30', platform: 'instagram-carousel'},
  {day: 3, time: '20:00', platform: 'pinterest-pin'},
  {day: 4, time: '18:00', platform: 'facebook-product-post'},
  {day: 5, time: '10:00', platform: 'instagram-story'},
  {day: 6, time: '18:30', platform: 'youtube-short'},
  {day: 7, time: '11:00', platform: 'whatsapp-campaign'},
  {day: 1, time: '19:30', platform: 'facebook-reel'},
  {day: 1, time: '20:30', platform: 'shoppable-video'},
  {day: 2, time: '18:00', platform: 'instagram-post'},
  {day: 7, time: '17:00', platform: 'seo-shopping-blog'},
];

// Places each asset's platform in a slot. Assets not in the plan are listed as "optional".
function buildSchedule(assets, {startDate = new Date('2026-12-14')} = {}) {
  const byPlatform = Object.fromEntries(assets.map((a) => [a.platform, a]));
  const plan = SLOTS.filter((s) => byPlatform[s.platform]).map((s) => {
    const d = new Date(startDate);
    d.setUTCDate(d.getUTCDate() + s.day - 1);
    return {
      day: s.day,
      date: d.toISOString().slice(0, 10),
      time: `${s.time} IST`,
      platform: s.platform,
      assetId: byPlatform[s.platform].id,
      status: byPlatform[s.platform].status,
    };
  });
  const scheduled = new Set(plan.map((p) => p.platform));
  const optional = assets.filter((a) => !scheduled.has(a.platform)).map((a) => ({platform: a.platform, assetId: a.id}));
  return {plan, optional};
}

module.exports = {buildSchedule, SLOTS};
