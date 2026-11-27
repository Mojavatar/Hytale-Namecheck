import { useEffect, useState, type FormEvent } from "react";
import AvatarViewer from "./AvatarViewer";

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;

type ProfilePanelProps = {
  username: string;
};

export default function ProfilePanel({ username: initialUsername }: ProfilePanelProps) {
  const [input, setInput] = useState(initialUsername);
  const [username, setUsername] = useState(initialUsername);
  const [error, setError] = useState("");

  useEffect(() => {
    setInput(initialUsername);
    setUsername(initialUsername);
    setError("");
  }, [initialUsername]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const next = input.trim().replace(/^@/, "");
    if (!USERNAME_PATTERN.test(next)) {
      setError("Use 3–16 letters, numbers or underscores.");
      return;
    }

    setError("");
    setUsername(next);
  }

  const encoded = encodeURIComponent(username);
  const pngUrl = `https://api.hytl.skin/fullbody/${encoded}?size=256&rotation=-30`;

  return (
    <section
      id="panel-profile"
      className="panel profile-panel tab-panel"
      role="tabpanel"
      aria-labelledby="tab-profile"
    >
      <span className="panel__vertical" aria-hidden="true">
        PROFILE
      </span>

      <div className="profile-panel__head">
        <div>
          <h2>Profile viewer</h2>
          <p className="muted">プロフィール / look up a Hytale character skin.</p>
        </div>
        <span className="profile-panel__status">3D / LIVE</span>
      </div>

      <form className="profile-search" onSubmit={handleSubmit}>
        <label htmlFor="profile-name">
          Username <span>3–16 letters, numbers or underscores</span>
        </label>
        <div className="profile-search__row">
          <input
            id="profile-name"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Melonfr"
            spellCheck={false}
            autoComplete="off"
          />
          <button type="submit" className="primary-button">
            View →
          </button>
        </div>
        {error && <p className="notice notice--error">{error}</p>}
      </form>

      <div className="profile-grid">
        <div className="profile-viewer-card">
          <div className="profile-viewer-card__bar">
            <span>{username}</span>
            <span>3D / SKIN</span>
          </div>

          <AvatarViewer key={username} username={username} />
        </div>

        <aside className="profile-side">
          <img
            className="profile-render"
            src={pngUrl}
            alt={`Full-body render of ${username}`}
            loading="lazy"
          />
        </aside>
      </div>
    </section>
  );
}
