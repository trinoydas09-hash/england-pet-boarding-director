"use client";

import { useEffect, useRef } from "react";

const VIDEO_URL = "https://www.pexels.com/download/video/11920071/";
const POSTER_URL = "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2000&q=85";

export default function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;

    const syncPlayback = () => {
      if (disposed) return;
      if (reduceMotion.matches || document.visibilityState === "hidden") {
        video.pause();
        return;
      }

      // Set these as DOM properties as well as JSX attributes for stricter mobile browsers.
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      const playback = video.play();
      if (playback) void playback.catch(() => {
        // Some mobile browsers or Low Power Mode block autoplay. The poster remains visible.
      });
    };

    video.addEventListener("canplay", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    reduceMotion.addEventListener("change", syncPlayback);
    syncPlayback();

    return () => {
      disposed = true;
      video.removeEventListener("canplay", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      reduceMotion.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, []);

  return (
    <div className="hero-video-layer" aria-hidden="true">
      <div
        className="hero-video-poster"
        style={{ backgroundImage: `url(${POSTER_URL})` }}
      />
      <video
        ref={videoRef}
        src={VIDEO_URL}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        poster={POSTER_URL}
        aria-hidden="true"
        disablePictureInPicture
      />
    </div>
  );
}
