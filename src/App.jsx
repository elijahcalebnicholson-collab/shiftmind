import { useState, useRef, useCallback } from "react";
 
const SECTIONS = ["Front AD Display", "Money Rack", "Berries", "Outside", "Grapes", "Adventure Island", "Organic", "Wetrack", "Salads", "Apples", "Citrus", "Tropical", "Root Vegetables", "Tomatoes/Avocados", "Bananas"];
 
const SYSTEM_PROMPT = `You are ShiftMind — a visual AI assistant for grocery produce department managers.
 
You will receive one or more photos of a produce department section. Analyze what you see and provide a fast, practical shift rundown.
 
The department sections are: Front AD Display, Money Rack, Berries, Outside, Grapes, Adventure Island, Organic, Wetrack, Salads, Apples, Citrus, Tropical, Root Vegetables, Tomatoes/Avocados, Bananas.
 
For each section visible, assess:
- Stock level (full / low / empty)
- Rotation/facing condition (good / needs attention / poor)
- Cleanliness or presentation issues
- Any urgent actions needed
 
Respond ONLY in this exact JSON format, no markdown, no preamble:
{
  "overall": "one sentence overall status of what you see",
  "items": [
    {
      "section": "section name",
      "status": "urgent" | "attention" | "good",
      "note": "one short action-oriented sentence"
    }
  ],
  "topPriority": "the single most urgent thing to do right now"
}
 
Be direct. Write like a seasoned produce manager talking to their crew. No fluff.`;
 
const STATUS_CONFIG = {
  urgent:    { emoji: "🔴", label: "URGENT",    bg: "#2a0f0f", border: "#ff4444", text: "#ff8888" },
  attention: { emoji: "🟡", label: "ATTENTION", bg: "#2a1f00", border: "#ffaa00", text: "#ffcc44" },
  good:      { emoji: "🟢", label: "GOOD",      bg: "#0a2a0a", border: "#44ff66", text: "#88ffaa" },
};
 
export default function ShiftMind() {
  const [phase, setPhase] = useState("home"); // home | apikey | scanning | analyzing | results
  const [apiKey, setApiKey] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [selectedSection, setSelectedSection] = useState(null);
  const [captures, setCaptures] = useState([]); // { section, dataUrl, base64 }
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [scanProgress, setScanProgress] = useState(0);
  const fileInputRef = useRef(null);
  const sectionInputRefs = useRef({});
 
  const toBase64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
 
  const handleCapture = async (e, section) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const file = files[0];
    const dataUrl = URL.createObjectURL(file);
    const base64 = await toBase64(file);
    setCaptures(prev => {
      const filtered = prev.filter(c => c.section !== section);
      return [...filtered, { section, dataUrl, base64, mediaType: file.type || "image/jpeg" }];
    });
    e.target.value = "";
  };
 
  const removeCapture = (section) => {
    setCaptures(prev => prev.filter(c => c.section !== section));
  };
 
  const analyze = async () => {
    if (!captures.length) return;
    setPhase("analyzing");
    setError(null);
    setScanProgress(0);
 
    const interval = setInterval(() => {
      setScanProgress(p => Math.min(p + Math.random() * 15, 90));
    }, 300);
 
    try {
      const content = [
        ...captures.map(c => ({
          type: "image",
          source: { type: "base64", media_type: c.mediaType, data: c.base64 }
        })),
        {
          type: "text",
          text: `Sections captured: ${captures.map(c => c.section).join(", ")}. Analyze the produce department and give me a shift rundown.`
        }
      ];
 
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content }]
        })
      });
 
      const data = await response.json();
      const raw = data.content?.map(b => b.text || "").join("") || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
 
      clearInterval(interval);
      setScanProgress(100);
      setTimeout(() => {
        setResults(parsed);
        setPhase("results");
      }, 400);
    } catch (err) {
      clearInterval(interval);
      setError("Analysis failed. Check your images and try again.");
      setPhase("scanning");
    }
  };
 
  const reset = () => {
    setPhase("home");
    setCaptures([]);
    setResults(null);
    setError(null);
    setScanProgress(0);
    setSelectedSection(null);
  };
 
  return (
    <div style={{
      minHeight: "100vh",
      background: "#080c08",
      fontFamily: "'Azeret Mono', 'Courier New', monospace",
      color: "#d0e8d0",
      display: "flex",
      flexDirection: "column",
      maxWidth: 480,
      margin: "0 auto",
      position: "relative"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@300;400;500;600&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #2a4a2a; }
 
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes scanLine {
          0%   { top: 0%; opacity: 1; }
          90%  { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes pulseRing {
          0%   { transform: scale(1);   opacity: 0.6; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .fade-up { animation: fadeUp 0.4s ease forwards; }
        .fade-up-2 { animation: fadeUp 0.4s 0.1s ease both; }
        .fade-up-3 { animation: fadeUp 0.4s 0.2s ease both; }
        .fade-up-4 { animation: fadeUp 0.4s 0.3s ease both; }
 
        .section-btn {
          transition: all 0.15s;
          cursor: pointer;
        }
        .section-btn:hover {
          border-color: #4aff6a !important;
          background: #0f2a0f !important;
        }
        .section-btn:active {
          transform: scale(0.97);
        }
        .cta-btn {
          transition: all 0.2s;
          cursor: pointer;
        }
        .cta-btn:hover {
          filter: brightness(1.15);
          transform: translateY(-1px);
        }
        .cta-btn:active {
          transform: scale(0.97) translateY(0);
        }
        .result-card {
          animation: fadeUp 0.35s ease both;
        }
      `}</style>
 
 
 
      {/* ── HOME ── */}
      {phase === "home" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 28 }}>
          <div className="fade-up" style={{ marginTop: 48, marginBottom: 40 }}>
            <div style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "3.8rem",
              lineHeight: 0.9,
              color: "#4aff6a",
              letterSpacing: "0.04em"
            }}>SHIFT<br />MIND</div>
            <div style={{
              marginTop: 10,
              fontSize: "0.65rem",
              color: "#3a5a3a",
              letterSpacing: "0.2em"
            }}>PRODUCE DEPT · VISUAL AI SCANNER</div>
          </div>
 
          <div className="fade-up-2" style={{
            background: "#0d1a0d",
            border: "1px solid #1a3a1a",
            borderRadius: 16,
            padding: 24,
            marginBottom: 32
          }}>
            <div style={{ fontSize: "0.7rem", color: "#4aff6a", letterSpacing: "0.15em", marginBottom: 12 }}>HOW IT WORKS</div>
            {[
              ["01", "Snap photos of each section"],
              ["02", "AI analyzes stock & rotation"],
              ["03", "Get your shift rundown instantly"],
            ].map(([n, t]) => (
              <div key={n} style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 10 }}>
                <div style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: "1.4rem",
                  color: "#2a4a2a",
                  minWidth: 32
                }}>{n}</div>
                <div style={{ fontSize: "0.82rem", color: "#7a9a7a" }}>{t}</div>
              </div>
            ))}
          </div>
 
          <button
            className="cta-btn fade-up-3"
            onClick={() => apiKey ? setPhase("scanning") : setPhase("apikey")}
            style={{
              background: "linear-gradient(135deg, #1a5a1a, #2a7a2a)",
              border: "1px solid #4aff6a",
              borderRadius: 14,
              color: "#4aff6a",
              padding: "18px 0",
              fontSize: "0.85rem",
              fontFamily: "inherit",
              letterSpacing: "0.15em",
              fontWeight: 600,
              width: "100%"
            }}
          >
            START SHIFT SCAN
          </button>
        </div>
      )}
 
      {/* ── API KEY ── */}
      {phase === "apikey" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 28, justifyContent: "center", gap: 24 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "2rem", color: "#4aff6a", letterSpacing: "0.06em" }}>
              ONE-TIME SETUP
            </div>
            <div style={{ fontSize: "0.7rem", color: "#4a6a4a", letterSpacing: "0.12em", marginTop: 6 }}>
              ENTER YOUR ANTHROPIC API KEY
            </div>
          </div>
 
          <div style={{ background: "#0d150d", border: "1px solid #1a3a1a", borderRadius: 12, padding: 16, fontSize: "0.75rem", color: "#6a8a6a", lineHeight: 1.6 }}>
            Get your key at <span style={{ color: "#4aff6a" }}>console.anthropic.com</span> → API Keys → Create new key
          </div>
 
          <input
            type="password"
            placeholder="sk-ant-..."
            value={apiKeyInput}
            onChange={e => setApiKeyInput(e.target.value)}
            style={{
              background: "#111a11",
              border: "1px solid #2a4a2a",
              borderRadius: 10,
              padding: "14px 16px",
              color: "#c8e8c8",
              fontSize: "0.85rem",
              fontFamily: "inherit",
              outline: "none",
              width: "100%"
            }}
          />
 
          <button
            className="cta-btn"
            onClick={() => {
              if (apiKeyInput.trim()) {
                setApiKey(apiKeyInput.trim());
                setPhase("scanning");
              }
            }}
            style={{
              background: apiKeyInput.trim() ? "linear-gradient(135deg, #1a5a1a, #2a7a2a)" : "#0d150d",
              border: `1px solid ${apiKeyInput.trim() ? "#4aff6a" : "#2a4a2a"}`,
              borderRadius: 14,
              color: apiKeyInput.trim() ? "#4aff6a" : "#3a5a3a",
              padding: "16px 0",
              fontSize: "0.82rem",
              fontFamily: "inherit",
              letterSpacing: "0.15em",
              fontWeight: 600,
              width: "100%",
              cursor: apiKeyInput.trim() ? "pointer" : "default"
            }}
          >
            SAVE & CONTINUE →
          </button>
 
          <button onClick={() => setPhase("home")} style={{
            background: "transparent", border: "none", color: "#3a5a3a",
            fontSize: "0.7rem", letterSpacing: "0.1em", cursor: "pointer", fontFamily: "inherit"
          }}>← BACK</button>
        </div>
      )}
 
      {/* ── SCANNING ── */}
      {phase === "scanning" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 24 }}>
 
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
            <button onClick={reset} style={{
              background: "transparent", border: "none", color: "#4a6a4a",
              fontSize: "0.7rem", letterSpacing: "0.1em", cursor: "pointer", fontFamily: "inherit"
            }}>← BACK</button>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "1.2rem", color: "#4aff6a", letterSpacing: "0.1em" }}>
              SCAN DEPARTMENT
            </div>
            <div style={{ fontSize: "0.65rem", color: "#3a5a3a" }}>{captures.length} captured</div>
          </div>
 
          {error && (
            <div style={{
              background: "#2a0f0f", border: "1px solid #ff4444", borderRadius: 8,
              padding: "10px 14px", fontSize: "0.75rem", color: "#ff8888", marginBottom: 16
            }}>{error}</div>
          )}
 
          {/* Sections grid */}
          <div style={{ fontSize: "0.6rem", color: "#3a5a3a", letterSpacing: "0.15em", marginBottom: 12 }}>
            TAP A SECTION TO PHOTOGRAPH
          </div>
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24
          }}>
            {SECTIONS.map(section => {
              const cap = captures.find(c => c.section === section);
              const inputId = `input-${section.replace(/\s+/g, "-")}`;
              return (
                <div key={section} style={{ position: "relative", aspectRatio: "4/3" }}>
                  {/* Hidden file input per section */}
                  <input
                    id={inputId}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => handleCapture(e, section)}
                  />
 
                  {cap ? (
                    // Captured state — show preview, no label needed
                    <div style={{
                      width: "100%", height: "100%",
                      background: "#0a2a0a",
                      border: "1px solid #4aff6a",
                      borderRadius: 12, overflow: "hidden", position: "relative"
                    }}>
                      <img src={cap.dataUrl} alt={section} style={{
                        width: "100%", height: "100%", objectFit: "cover", opacity: 0.8
                      }} />
                      <div style={{
                        position: "absolute", inset: 0,
                        background: "linear-gradient(to top, #000a00cc, transparent)",
                        display: "flex", flexDirection: "column",
                        justifyContent: "space-between", padding: 8
                      }}>
                        <button
                          onClick={() => removeCapture(section)}
                          style={{
                            alignSelf: "flex-end", background: "#00000088",
                            border: "none", borderRadius: "50%", width: 22, height: 22,
                            color: "#ff8888", fontSize: 12, cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center"
                          }}
                        >✕</button>
                        {/* Tap to retake */}
                        <label htmlFor={inputId} style={{ cursor: "pointer" }}>
                          <div style={{ fontSize: "0.62rem", color: "#4aff6a", letterSpacing: "0.1em" }}>
                            ✓ {section.toUpperCase()}
                          </div>
                        </label>
                      </div>
                    </div>
                  ) : (
                    // Empty state — full label is the tap target
                    <label htmlFor={inputId} className="section-btn" style={{
                      display: "flex", flexDirection: "column",
                      alignItems: "center", justifyContent: "center", gap: 6,
                      width: "100%", height: "100%",
                      background: "#0d150d",
                      border: "1px solid #1a2e1a",
                      borderRadius: 12, cursor: "pointer"
                    }}>
                      <div style={{ fontSize: 22, opacity: 0.3 }}>📷</div>
                      <div style={{ fontSize: "0.65rem", color: "#4a6a4a", letterSpacing: "0.05em" }}>
                        {section}
                      </div>
                    </label>
                  )}
                </div>
              );
            })}
          </div>
 
          {/* Captured thumbnails row + analyze */}
          {captures.length > 0 && (
            <button
              className="cta-btn"
              onClick={analyze}
              style={{
                background: "linear-gradient(135deg, #1a5a1a, #2a7a2a)",
                border: "1px solid #4aff6a",
                borderRadius: 14,
                color: "#4aff6a",
                padding: "16px 0",
                fontSize: "0.82rem",
                fontFamily: "inherit",
                letterSpacing: "0.15em",
                fontWeight: 600,
                width: "100%",
                marginTop: "auto"
              }}
            >
              ANALYZE {captures.length} PHOTO{captures.length > 1 ? "S" : ""} →
            </button>
          )}
 
          {captures.length === 0 && (
            <div style={{
              textAlign: "center", color: "#2a4a2a",
              fontSize: "0.72rem", letterSpacing: "0.08em", marginTop: "auto", paddingBottom: 8
            }}>
              Photograph at least one section to continue
            </div>
          )}
        </div>
      )}
 
      {/* ── ANALYZING ── */}
      {phase === "analyzing" && (
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", padding: 40, gap: 32
        }}>
          {/* Animated scanner visual */}
          <div style={{ position: "relative", width: 140, height: 140 }}>
            <div style={{
              position: "absolute", inset: 0, borderRadius: "50%",
              border: "1px solid #4aff6a22"
            }} />
            <div style={{
              position: "absolute", inset: 8, borderRadius: "50%",
              border: "1px solid #4aff6a44"
            }} />
            <div style={{
              position: "absolute", inset: 16, borderRadius: "50%",
              border: "2px solid #4aff6a",
              animation: "spin 1.2s linear infinite"
            }} />
            <div style={{
              position: "absolute", inset: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "2.2rem"
            }}>🥬</div>
            {/* Pulse rings */}
            {[0, 0.4, 0.8].map((delay, i) => (
              <div key={i} style={{
                position: "absolute", inset: -10 - i * 8, borderRadius: "50%",
                border: "1px solid #4aff6a44",
                animation: `pulseRing 1.6s ${delay}s ease-out infinite`
              }} />
            ))}
          </div>
 
          <div style={{ textAlign: "center" }}>
            <div style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "1.6rem", color: "#4aff6a", letterSpacing: "0.1em"
            }}>ANALYZING DEPARTMENT</div>
            <div style={{ fontSize: "0.68rem", color: "#4a6a4a", letterSpacing: "0.15em", marginTop: 6 }}>
              READING STOCK LEVELS & ROTATION
            </div>
          </div>
 
          {/* Progress bar */}
          <div style={{ width: "100%", maxWidth: 280 }}>
            <div style={{
              background: "#0d150d", border: "1px solid #1a3a1a",
              borderRadius: 100, height: 6, overflow: "hidden"
            }}>
              <div style={{
                height: "100%", borderRadius: 100,
                background: "linear-gradient(90deg, #2aaa2a, #4aff6a)",
                width: `${scanProgress}%`,
                transition: "width 0.3s ease",
                backgroundSize: "200% auto",
                animation: "shimmer 1.5s linear infinite"
              }} />
            </div>
            <div style={{
              textAlign: "center", marginTop: 8,
              fontSize: "0.65rem", color: "#3a5a3a", letterSpacing: "0.1em"
            }}>
              {Math.round(scanProgress)}%
            </div>
          </div>
        </div>
      )}
 
      {/* ── RESULTS ── */}
      {phase === "results" && results && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: 24, gap: 16 }}>
 
          {/* Header */}
          <div className="fade-up" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: "1.8rem", color: "#4aff6a", letterSpacing: "0.06em"
              }}>SHIFT RUNDOWN</div>
              <div style={{ fontSize: "0.6rem", color: "#3a5a3a", letterSpacing: "0.15em" }}>
                {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {captures.length} SECTION{captures.length > 1 ? "S" : ""} SCANNED
              </div>
            </div>
            <button onClick={() => setPhase("scanning")} style={{
              background: "#0d150d", border: "1px solid #2a4a2a", borderRadius: 8,
              color: "#6a8a6a", padding: "6px 12px", fontSize: "0.65rem",
              letterSpacing: "0.1em", cursor: "pointer", fontFamily: "inherit"
            }}>RESCAN</button>
          </div>
 
          {/* Top priority */}
          <div className="fade-up-2" style={{
            background: "#1a0a00", border: "1px solid #ff8800",
            borderRadius: 14, padding: 18
          }}>
            <div style={{ fontSize: "0.6rem", color: "#ff8800", letterSpacing: "0.2em", marginBottom: 8 }}>
              ⚡ TOP PRIORITY
            </div>
            <div style={{ fontSize: "0.9rem", color: "#ffcc88", lineHeight: 1.5 }}>
              {results.topPriority}
            </div>
          </div>
 
          {/* Overall */}
          <div className="fade-up-3" style={{
            background: "#0d150d", border: "1px solid #1a3a1a",
            borderRadius: 12, padding: 16
          }}>
            <div style={{ fontSize: "0.6rem", color: "#3a6a3a", letterSpacing: "0.15em", marginBottom: 6 }}>
              OVERALL STATUS
            </div>
            <div style={{ fontSize: "0.82rem", color: "#8aaa8a", lineHeight: 1.5 }}>
              {results.overall}
            </div>
          </div>
 
          {/* Section items */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {results.items?.map((item, i) => {
              const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.good;
              return (
                <div key={i} className="result-card" style={{
                  background: cfg.bg,
                  border: `1px solid ${cfg.border}44`,
                  borderLeft: `3px solid ${cfg.border}`,
                  borderRadius: 10,
                  padding: "12px 16px",
                  display: "flex", gap: 12, alignItems: "flex-start",
                  animationDelay: `${i * 0.07}s`
                }}>
                  <div style={{ fontSize: 16, marginTop: 1 }}>{cfg.emoji}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: "0.65rem", color: cfg.text,
                      letterSpacing: "0.12em", marginBottom: 3, fontWeight: 600
                    }}>
                      {item.section?.toUpperCase()} · {cfg.label}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#8a9a8a", lineHeight: 1.5 }}>
                      {item.note}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
 
          {/* New scan */}
          <button
            className="cta-btn fade-up-4"
            onClick={reset}
            style={{
              background: "transparent",
              border: "1px solid #2a4a2a",
              borderRadius: 14, color: "#4a7a4a",
              padding: "14px 0", fontSize: "0.75rem",
              fontFamily: "inherit", letterSpacing: "0.15em",
              width: "100%", marginTop: 8
            }}
          >
            NEW SHIFT SCAN
          </button>
        </div>
      )}
    </div>
  );
}
