/* Access the Netflix player API when it is available in the page. */
(() => {
  function player() {
    const api = window.netflix?.appContext?.state?.playerApp?.getAPI?.()?.videoPlayer;
    const ids = api?.getAllPlayerSessionIds?.() || [];
    const players = ids.map(id => api.getVideoPlayerBySessionId(id)).filter(Boolean);
    return players.find(p => p.getDuration?.() > 0) || players[0];
  }
  let audio = [], subtitles = [];
  function reply(value) {
    document.dispatchEvent(new CustomEvent('nxc-response', { detail: JSON.stringify(value) }));
  }
  document.addEventListener('nxc-request', event => {
    try {
      const request = JSON.parse(event.detail);
      const p = player();
      if (!p) return reply({ id: request.id, ok: false });
      if (request.action === 'seek') {
        p.seek(Math.round(request.seconds * 1000));
      } else if (request.action === 'tracks') {
        audio = p.getAudioTrackList?.() || [];
        subtitles = p.getTimedTextTrackList?.() || [];
        const describe = t => ({ name: t.displayName || t.languageDescription || t.language || t.bcp47 || 'Unknown' });
        const currentAudio = p.getAudioTrack?.();
        const currentSub = p.getTimedTextTrack?.();
        const same = (a, b) => a === b || (a && b && (a.trackId || a.id) && (a.trackId || a.id) === (b.trackId || b.id));
        return reply({ id: request.id, ok: true, audio: audio.map(describe), subtitles: subtitles.map(describe),
          audioIndex: audio.findIndex(t => same(t, currentAudio)), subtitleIndex: subtitles.findIndex(t => same(t, currentSub)) });
      } else if (request.action === 'audio') {
        if (!audio[request.index]) throw new Error('Unknown audio track');
        p.setAudioTrack(audio[request.index]);
      } else if (request.action === 'subtitle') {
        if (!subtitles[request.index]) throw new Error('Unknown subtitle track');
        p.setTimedTextTrack(subtitles[request.index]);
      } else throw new Error('Unknown action');
      reply({ id: request.id, ok: true });
    } catch (_) { reply({ ok: false }); }
  });
})();
