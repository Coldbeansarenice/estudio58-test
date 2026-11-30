// The real video player (Phase 6), loaded only when a Mux video plays (keeps the main bundle small).
// Signed playback: it needs the short-lived tokens from api/playback.ts.
// Viewer analytics are off (disableTracking / disableCookies): HANDOFF.md asks for consent before any
// non-essential tracking.
import MuxPlayer from '@mux/mux-player-react';

export interface MuxVideoProps {
  playbackId: string;
  tokens: { playback: string; thumbnail: string; storyboard: string };
  title: string;
  startTime?: number;
  onTime: (seconds: number, duration: number) => void;
  onEnded: () => void;
}

export default function MuxVideo({ playbackId, tokens, title, startTime, onTime, onEnded }: MuxVideoProps) {
  return (
    <MuxPlayer
      playbackId={playbackId}
      tokens={tokens}
      streamType="on-demand"
      title={title}
      startTime={startTime}
      accentColor="#F2B90F"
      playbackRates={[0.5, 0.75, 1, 1.25, 1.5, 2]}
      disableTracking
      disableCookies
      onTimeUpdate={(e) => {
        const el = e.target as HTMLMediaElement;
        onTime(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0);
      }}
      onEnded={onEnded}
      style={{ aspectRatio: '16 / 9', width: '100%', borderRadius: 6, overflow: 'hidden', background: '#000' }}
    />
  );
}
