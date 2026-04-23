import { useState, useEffect } from "react";
import { Search, MapPin, Users, GitBranch, Wifi, WifiOff, Star, GitFork, BookOpen, ExternalLink } from "lucide-react";

export default function GhostExplorer() {
  const [username, setUsername] = useState("");
  const [user, setUser] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showOnlineToast, setShowOnlineToast] = useState(false);
  const [repos, setRepos] = useState([]);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("gh_history") || "[]");
    } catch { return []; }
  });

  // EFFECT 1: Connectivity Monitor — dep: [] → cleanup wajib
  useEffect(() => {
    const handleStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (online) setShowOnlineToast(true);
    };
    window.addEventListener("online", handleStatus);
    window.addEventListener("offline", handleStatus);
    return () => {
      window.removeEventListener("online", handleStatus);
      window.removeEventListener("offline", handleStatus);
    };
  }, []);

  // EFFECT 2: Notification Timer — dep: [isOnline] → setTimeout + clearTimeout
  useEffect(() => {
    if (!showOnlineToast) return;
    const timer = setTimeout(() => setShowOnlineToast(false), 3000);
    return () => clearTimeout(timer);
  }, [showOnlineToast]);

  // EFFECT 3: Auto-Fetch on Type — dep: [username] → AbortController (race condition prevention)
  useEffect(() => {
    if (!username.trim()) {
      setUser(null);
      setRepos([]);
      setError(null);
      document.title = "GitHub Explorer";
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`https://api.github.com/users/${username}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(res.status === 404 ? "User not found" : "API error");
        const data = await res.json();
        if (!cancelled) {
          setUser(data);
          if (data.name) document.title = `Viewing: ${data.name}`;
          // Save to history
          setHistory(prev => {
            const filtered = prev.filter(h => h.login !== data.login);
            const next = [{ login: data.login, avatar: data.avatar_url, name: data.name }, ...filtered].slice(0, 5);
            localStorage.setItem("gh_history", JSON.stringify(next));
            return next;
          });

          // Fetch repos too
          const repoRes = await fetch(
            `https://api.github.com/users/${username}/repos?sort=stars&per_page=6`,
            { signal: controller.signal }
          );
          const repoData = await repoRes.json();
          if (!cancelled) setRepos(repoData);
        }
      } catch (err) {
        if (err.name !== "AbortError" && !cancelled) {
          setError(err.message);
          setUser(null);
          setRepos([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    // Debounce 500ms
    const debounce = setTimeout(fetchData, 500);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(debounce);
      document.title = "GitHub Explorer";
    };
  }, [username]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #020617 0%, #0f172a 40%, #1e1b4b 100%)",
        fontFamily: "'Segoe UI', system-ui, sans-serif",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      {/* Animated background orbs */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0,
      }}>
        <div style={{
          position: "absolute", top: "10%", left: "15%", width: 400, height: 400,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)",
          animation: "pulse 6s ease-in-out infinite",
        }} />
        <div style={{
          position: "absolute", bottom: "20%", right: "10%", width: 300, height: 300,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)",
          animation: "pulse 8s ease-in-out infinite 2s",
        }} />
      </div>

      {/* CSS Keyframes */}
      <style>{`
        @keyframes pulse { 0%,100%{transform:scale(1);opacity:0.5} 50%{transform:scale(1.1);opacity:1} }
        @keyframes pulseDot { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.5);opacity:0.5} }
        @keyframes slideDown { from{transform:translateY(-100%)} to{transform:translateY(0)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeOut { 0%,70%{opacity:1} 100%{opacity:0} }
        .card-hover:hover { transform: translateY(-2px); transition: transform 0.2s ease; }
        .input-glow:focus {
          outline: none;
          box-shadow: 0 0 15px rgba(34,197,94,0.3), 0 0 0 1px rgba(34,197,94,0.5);
        }
      `}</style>

      {/* PULSE BAR — connectivity indicator at top */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        height: 4,
        background: isOnline
          ? "linear-gradient(90deg, #22c55e, #4ade80, #22c55e)"
          : "linear-gradient(90deg, #ef4444, #f87171, #ef4444)",
        backgroundSize: "200% 100%",
        animation: isOnline
          ? "none"
          : "pulse 1s linear infinite",
        transition: "background 0.5s ease",
      }} />

      {/* Online toast */}
      {showOnlineToast && (
        <div style={{
          position: "fixed", top: 12, left: "50%", transform: "translateX(-50%)",
          zIndex: 200,
          background: "rgba(34,197,94,0.2)",
          border: "1px solid rgba(34,197,94,0.4)",
          backdropFilter: "blur(12px)",
          borderRadius: 12,
          padding: "8px 20px",
          color: "#4ade80",
          fontSize: 14,
          fontWeight: 600,
          display: "flex", alignItems: "center", gap: 8,
          animation: "slideDown 0.3s ease",
        }}>
          <Wifi size={14} /> Back Online!
        </div>
      )}

      {/* Offline banner */}
      {!isOnline && (
        <div style={{
          position: "fixed", top: 4, left: 0, right: 0, zIndex: 99,
          background: "rgba(239,68,68,0.15)",
          backdropFilter: "blur(8px)",
          borderBottom: "1px solid rgba(239,68,68,0.3)",
          padding: "8px 16px",
          textAlign: "center",
          color: "#fca5a5",
          fontSize: 13,
          fontWeight: 500,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}>
          <WifiOff size={14} />
          Kamu sedang offline. Periksa koneksi internetmu.
        </div>
      )}

      {/* Main content */}
      <div style={{
        position: "relative", zIndex: 10,
        maxWidth: 680,
        margin: "0 auto",
        padding: "80px 16px 40px",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeIn 0.6s ease" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <div style={{
              padding: 16, borderRadius: "50%",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              backdropFilter: "blur(12px)",
            }}>
              <GitBranch size={32} color="#818cf8" />
            </div>
          </div>
          <h1 style={{
            fontSize: "clamp(28px, 5vw, 42px)",
            fontWeight: 800,
            background: "linear-gradient(135deg, #818cf8 0%, #a78bfa 50%, #22d3ee 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            margin: "0 0 8px",
            letterSpacing: "-1px",
          }}>
            Ghost Explorer
          </h1>
          <p style={{ color: "#64748b", fontSize: 15, margin: 0 }}>
            Real-time GitHub profile finder
          </p>
        </div>

        {/* Connectivity status pill */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "6px 16px",
            borderRadius: 20,
            background: isOnline ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
            border: `1px solid ${isOnline ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
          }}>
            <div style={{
              width: 7, height: 7, borderRadius: "50%",
              background: isOnline ? "#22c55e" : "#ef4444",
              animation: "pulseDot 1.5s ease-in-out infinite",
            }} />
            <span style={{
              fontSize: 12, fontWeight: 600,
              color: isOnline ? "#4ade80" : "#f87171",
            }}>
              {isOnline ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
        </div>

        {/* GLASS CARD — Search */}
        <div style={{
          background: "rgba(255,255,255,0.04)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20,
          padding: 28,
          boxShadow: "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)",
          marginBottom: 24,
          animation: "fadeIn 0.7s ease 0.1s both",
        }}>
          <div style={{ position: "relative" }}>
            <Search
              size={18}
              style={{
                position: "absolute", left: 14, top: "50%",
                transform: "translateY(-50%)",
                color: "#475569", pointerEvents: "none",
              }}
            />
            <input
              type="text"
              className="input-glow"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ketik username GitHub..."
              style={{
                width: "100%",
                padding: "14px 16px 14px 44px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                color: "#e2e8f0",
                fontSize: 15,
                transition: "box-shadow 0.2s ease",
                boxSizing: "border-box",
              }}
            />
            {loading && (
              <div style={{
                position: "absolute", right: 14, top: "50%",
                transform: "translateY(-50%)",
                width: 18, height: 18,
                border: "2px solid rgba(129,140,248,0.3)",
                borderTop: "2px solid #818cf8",
                borderRadius: "50%",
                animation: "spin 0.8s linear infinite",
              }} />
            )}
          </div>
        </div>

        {/* Search History */}
        {history.length > 0 && !loading && (
          <div style={{ marginBottom: 24, animation: "fadeIn 0.4s ease" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ color: "#475569", fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Riwayat Pencarian
              </span>
              <button
                onClick={() => { setHistory([]); localStorage.removeItem("gh_history"); }}
                style={{ background: "none", border: "none", color: "#475569", fontSize: 11, cursor: "pointer", padding: "2px 6px" }}
              >
                Hapus semua
              </button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {history.map((h) => (
                <div
                  key={h.login}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 20,
                    padding: "5px 12px 5px 6px",
                    cursor: "pointer",
                    transition: "border-color 0.2s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(129,140,248,0.4)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"}
                >
                  <img
                    src={h.avatar}
                    alt={h.login}
                    style={{ width: 22, height: 22, borderRadius: "50%", cursor: "pointer" }}
                    onClick={() => setUsername(h.login)}
                  />
                  <span
                    style={{ color: "#94a3b8", fontSize: 13, cursor: "pointer" }}
                    onClick={() => setUsername(h.login)}
                  >
                    {h.login}
                  </span>
                  <span
                    onClick={() => {
                      const next = history.filter(x => x.login !== h.login);
                      setHistory(next);
                      localStorage.setItem("gh_history", JSON.stringify(next));
                    }}
                    style={{ color: "#334155", fontSize: 14, cursor: "pointer", lineHeight: 1, marginLeft: 2 }}
                  >
                    ×
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.2)",
            borderRadius: 14,
            padding: "14px 20px",
            color: "#fca5a5",
            textAlign: "center",
            fontSize: 14,
            marginBottom: 24,
            animation: "fadeIn 0.3s ease",
          }}>
            ⚠️ {error === "User not found" ? "Username tidak ditemukan." : "Terjadi kesalahan. Coba lagi."}
          </div>
        )}

        {/* USER PROFILE CARD */}
        {user && !error && (
          <div style={{ animation: "fadeIn 0.5s ease" }}>
            {/* Main glass card */}
            <div style={{
              background: "rgba(255,255,255,0.04)",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 20,
              padding: 28,
              boxShadow: "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)",
              marginBottom: 16,
            }}>
              {/* Profile header */}
              <div style={{ display: "flex", gap: 20, alignItems: "flex-start", marginBottom: 24 }}>
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <img
                    src={user.avatar_url}
                    alt={user.login}
                    style={{
                      width: 80, height: 80, borderRadius: "50%",
                      border: "2px solid rgba(129,140,248,0.4)",
                      boxShadow: "0 0 20px rgba(129,140,248,0.2)",
                    }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2 style={{
                    margin: "0 0 4px",
                    fontSize: 22, fontWeight: 700,
                    color: "#f1f5f9",
                  }}>
                    {user.name || user.login}
                  </h2>
                  <a
                    href={user.html_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      color: "#818cf8", fontSize: 14, textDecoration: "none",
                      display: "flex", alignItems: "center", gap: 4,
                    }}
                  >
                    @{user.login} <ExternalLink size={12} />
                  </a>
                  {user.bio && (
                    <p style={{
                      margin: "10px 0 0",
                      color: "#94a3b8", fontSize: 13, lineHeight: 1.5,
                    }}>
                      {user.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Meta info */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
                {user.location && (
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#64748b", fontSize: 13 }}>
                    <MapPin size={14} color="#818cf8" /> {user.location}
                  </span>
                )}
                <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#64748b", fontSize: 13 }}>
                  <Users size={14} color="#818cf8" />
                  <strong style={{ color: "#cbd5e1" }}>{user.followers}</strong> followers ·{" "}
                  <strong style={{ color: "#cbd5e1" }}>{user.following}</strong> following
                </span>
              </div>

              {/* Stats grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                {[
                  { label: "Repositories", value: user.public_repos, icon: <BookOpen size={16} color="#818cf8" /> },
                  { label: "Followers", value: user.followers, icon: <Users size={16} color="#a78bfa" /> },
                  { label: "Following", value: user.following, icon: <Users size={16} color="#22d3ee" /> },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.07)",
                      borderRadius: 12,
                      padding: "14px 12px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>{stat.icon}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9" }}>{stat.value}</div>
                    <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Repos */}
            {repos.length > 0 && (
              <div>
                <h3 style={{
                  color: "#64748b", fontSize: 12, fontWeight: 600,
                  letterSpacing: "0.1em", textTransform: "uppercase",
                  margin: "0 0 12px 4px",
                }}>
                  Top Repositories
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
                  {repos.map((repo) => (
                    <a
                      key={repo.id}
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="card-hover"
                      style={{
                        display: "block", textDecoration: "none",
                        background: "rgba(255,255,255,0.03)",
                        backdropFilter: "blur(12px)",
                        border: "1px solid rgba(255,255,255,0.07)",
                        borderRadius: 14,
                        padding: "16px",
                        transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "rgba(129,140,248,0.3)";
                        e.currentTarget.style.boxShadow = "0 4px 20px rgba(129,140,248,0.1)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      <div style={{ fontWeight: 600, color: "#818cf8", fontSize: 14, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                        <BookOpen size={13} /> {repo.name}
                      </div>
                      {repo.description && (
                        <p style={{
                          color: "#64748b", fontSize: 12, margin: "0 0 10px",
                          lineHeight: 1.5,
                          overflow: "hidden",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}>
                          {repo.description}
                        </p>
                      )}
                      <div style={{ display: "flex", gap: 12 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#475569", fontSize: 12 }}>
                          <Star size={11} color="#eab308" /> {repo.stargazers_count}
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#475569", fontSize: 12 }}>
                          <GitFork size={11} /> {repo.forks_count}
                        </span>
                        {repo.language && (
                          <span style={{ color: "#475569", fontSize: 12 }}>
                            {repo.language}
                          </span>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!user && !loading && !error && (
          <div style={{
            textAlign: "center", padding: "40px 20px",
            color: "#334155",
            animation: "fadeIn 0.5s ease",
          }}>
            <GitBranch size={48} style={{ margin: "0 auto 16px", display: "block", opacity: 0.3 }} />
            <p style={{ margin: 0, fontSize: 15 }}>Ketik username GitHub untuk memulai</p>
          </div>
        )}
      </div>
    </div>
  );
}
