"use client";

import { useEffect, useRef } from "react";

const VIDEO_URL = "https://www.pexels.com/download/video/11920071/";

export default function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 761px)");

    const syncPlayback = () => {
      if (reduceMotion.matches || !desktop.matches) {
        video.pause();
        video.removeAttribute("src");
        video.load();
        return;
      }
      if (video.getAttribute("src") !== VIDEO_URL) {
        video.src = VIDEO_URL;
        video.load();
      }
      void video.play().catch(() => {
        // Poster remains visible when autoplay is unavailable.
      });
    };

    syncPlayback();
    reduceMotion.addEventListener("change", syncPlayback);
    desktop.addEventListener("change", syncPlayback);
    return () => {
      reduceMotion.removeEventListener("change", syncPlayback);
      desktop.removeEventListener("change", syncPlayback);
      video.pause();
      video.removeAttribute("src");
    };
  }, []);

  return (
    <div className="hero-video-layer" aria-hidden="true">
      <div className="hero-video-poster" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2000&q=85)" }} />
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        autoPlay
        preload="none"
        poster="https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2000&q=85"
        aria-hidden="true"
      />
    </div>
  );
}
