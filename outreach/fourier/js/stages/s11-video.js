/* Stage 11 · the video.
   index.html holds the YouTube ID of the video in <div id="video" data-youtube="…">.
   While the ID is empty, the "video coming soon" text of index.html stays;
   with an ID, the player replaces it. */
import { byId } from '../dom.js';

export default function setup() {
  const frame = byId('video');
  const youtubeId = (frame.dataset.youtube || '').trim();

  if (youtubeId) {
    const player = document.createElement('iframe');
    // youtube-nocookie.com is YouTube's player that sets no cookies until the video is played
    player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}`;
    player.title = 'YouTube';
    player.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.loading = 'lazy';   // the player is fetched only when the reader gets near this stage
    frame.innerHTML = '';
    frame.appendChild(player);
  }

  return {};   // nothing to draw, nothing to translate
}
