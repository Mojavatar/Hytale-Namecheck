import { useEffect, useRef } from "react";
import { useSkinViewer } from "@hytale-tools/skin-viewer/react";
import { Idle, Wave } from "@hytale-tools/skin-viewer/emotes";

type AvatarViewerProps = {
  username: string;
};

export default function AvatarViewer({ username }: AvatarViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { viewer, status, error } = useSkinViewer(containerRef, {
    username,
    autoRotate: true,
    autoRotateSpeed: 0.35,
    enableZoom: true,
  });

  useEffect(() => {
    if (status !== "ready" || !viewer) return;

    const playIdle = () => {
      void viewer.playEmote(Idle, { loop: true }).catch(() => undefined);
    };
    const handleFinished = () => playIdle();

    viewer.addEventListener("finished", handleFinished);

    void viewer
      .playEmote(Wave, { loop: false })
      .then((action) => {
        if (!action) playIdle();
      })
      .catch(playIdle);

    return () => {
      viewer.removeEventListener("finished", handleFinished);
    };
  }, [viewer, status, username]);

  return (
    <div className="avatar-viewer">
      <div
        ref={containerRef}
        className="avatar-viewer__canvas"
        role="img"
        aria-label={`3D Hytale avatar for ${username}`}
      />

      {status === "loading" && (
        <div className="avatar-viewer__overlay" aria-live="polite">
          <span>LOADING MODEL</span>
          <small>{username}</small>
        </div>
      )}

      {status === "error" && (
        <div className="avatar-viewer__overlay avatar-viewer__overlay--error" role="alert">
          <span>MODEL UNAVAILABLE</span>
          <small>{error?.message ?? "Try another username"}</small>
        </div>
      )}

      <span className="avatar-viewer__corner avatar-viewer__corner--tl" aria-hidden="true" />
      <span className="avatar-viewer__corner avatar-viewer__corner--tr" aria-hidden="true" />
      <span className="avatar-viewer__corner avatar-viewer__corner--bl" aria-hidden="true" />
      <span className="avatar-viewer__corner avatar-viewer__corner--br" aria-hidden="true" />

      <p className="avatar-viewer__hint">DRAG TO ROTATE / SCROLL TO ZOOM</p>
    </div>
  );
}
