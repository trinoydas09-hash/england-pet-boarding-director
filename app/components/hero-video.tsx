"use client";

import { useEffect, useRef } from "react";

const VIDEO_URL = "https://res.cloudinary.com/demo/video/upload/dog.mp4";

export default function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;

    const startPlayback = async () => {
      if (reduceMotion.matches || disposed) return;
      try {
        if (video.src !== VIDEO_URL) {
          video.src = VIDEO_URL;
          video.load();
        }
        await video.play();
      } catch {
        // The poster remains visible if autoplay is restricted.
      }
    };

    void startPlayback();
    reduceMotion.addEventListener("change", startPlayback);

    return () => {
      disposed = true;
      reduceMotion.removeEventListener("change", startPlayback);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, []);

  return (
    <div className="hero-video-layer" aria-hidden="true">
      <div
        className="hero-video-poster"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2000&q=85)",
        }}
      />
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        poster="https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2000&q=85"
        aria-hidden="true"
      />
    </div>
  );
}
