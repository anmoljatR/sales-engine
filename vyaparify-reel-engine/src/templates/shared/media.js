'use strict';

// Returns the URL of the n-th image, wrapping around, or null when none exist.
// Templates use this so they never crash on a short image list.
function imageAt(images = [], index = 0) {
  if (!images.length) return null;
  return images[index % images.length].url;
}

function videoAt(videos = [], index = 0) {
  if (!videos.length) return null;
  return videos[index % videos.length].url;
}

module.exports = { imageAt, videoAt };
