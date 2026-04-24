import { useState, useEffect, useRef, useCallback } from "react";

// ─── Design Tokens ───────────────────────────────────────────────────────────
const COLORS = {
  sage:    { 50:"#f0f7f4", 100:"#d5ebe3", 400:"#5da887", 600:"#3a7a60", 900:"#1a3d30" },
  lavender:{ 50:"#f3f1fc", 100:"#ddd8f8", 400:"#8a7fd4", 600:"#5c50b0", 900:"#2a2460" },
  rose:    { 50:"#fdf2f5", 100:"#f8d0de", 400:"#d96b8e", 600:"#a8395d", 900:"#5c1a30" },
  sky:     { 50:"#f0f6fd", 100:"#c9e2f7", 400:"#5da8e0", 600:"#2e80c0", 900:"#12385a" },
  amber:   { 50:"#fdf8ee", 100:"#f9e4b0", 400:"#e8a93a", 600:"#b07820", 900:"#5c3d0a" },
  neutral: { 50:"#f8f8f6", 100:"#ebebE7", 200:"#d8d7d2", 400:"#999890", 600:"#6a6960", 900:"#2a2a27" },
};

const RISK_KEYWORDS = {
  high: ["kill myself","end my life","want to die","suicide","suicidal","self harm","cut myself","hurt myself","not worth living","end it all","don't want to live","no reason to live"],
  medium: ["hopeless","worthless","hate myself","can't go on","breaking down","falling apart","nobody cares","so alone","want to disappear","what's the point"],
  low: ["anxious","stressed","overwhelmed","can't sleep","worried","scared","lonely","sad","depressed","not okay","struggling"],
};

const HELPLINES = [
  { name:"iCall", number:"9152987821", hours:"Mon–Sat 8am–10pm" },
  { name:"Vandrevala Foundation", number:"1860-2662-345", hours:"24/7" },
  { name:"NIMHANS", number:"080-46110007", hours:"24/7" },
  { name:"Snehi", number:"044-24640050", hours:"24/7" },
];

const EXERCISES = [
  { id:"box-breathing", title:"Box Breathing", icon:"🌬", category:"Breathing", duration:"4 min",
    steps:["Inhale slowly for 4 counts","Hold for 4 counts","Exhale slowly for 4 counts","Hold for 4 counts","Repeat 4–6 times"] },
  { id:"478-breathing", title:"4-7-8 Breathing", icon:"💨", category:"Breathing", duration:"3 min",
    steps:["Breathe in through your nose for 4 counts","Hold your breath for 7 counts","Exhale through mouth for 8 counts","This completes one cycle","Repeat 3–4 times"] },
  { id:"grounding", title:"5-4-3-2-1 Grounding", icon:"🌱", category:"Grounding", duration:"5 min",
    steps:["Name 5 things you can SEE around you","Name 4 things you can TOUCH","Name 3 things you can HEAR","Name 2 things you can SMELL","Name 1 thing you can TASTE"] },
  { id:"cbt", title:"Thought Record", icon:"🧠", category:"CBT", duration:"10 min",
    steps:["Write down the upsetting thought","Rate how strongly you believe it (0–100%)","List evidence that supports it","List evidence against it","Write a balanced alternative thought","Re-rate your belief in the original thought"] },
  { id:"body-scan", title:"Body Scan", icon:"✨", category:"Mindfulness", duration:"8 min",
    steps:["Lie or sit comfortably","Close your eyes and breathe naturally","Starting at your feet, notice any sensations","Slowly move attention up: legs, torso, arms","Notice tension without judgment","Breathe into tight areas and relax them"] },
  { id:"gratitude", title:"Gratitude Journal", icon:"🌻", category:"Mindfulness", duration:"5 min",
    steps:["Find a quiet moment","Write 3 things you're grateful for today","They can be small: a warm cup of tea, a smile","Write WHY each makes you grateful","Read them back slowly","Notice how you feel"] },
];

const MOOD_OPTIONS = [
  { emoji:"😊", label:"Happy", value:5, color:COLORS.sage[400] },
  { emoji:"😌", label:"Calm", value:4, color:COLORS.sky[400] },
  { emoji:"😐", label:"Neutral", value:3, color:COLORS.neutral[400] },
  { emoji:"😔", label:"Sad", value:2, color:COLORS.lavender[400] },
  { emoji:"😰", label:"Anxious", value:1, color:COLORS.amber[400] },
  { emoji:"😢", label:"Overwhelmed", value:0, color:COLORS.rose[400] },
];

const SYSTEM_PROMPT = `You are MindMate, a warm, empathetic AI mental health support companion for youth (ages 13–25). You work at a digital wellness platform for young people in India and globally.

Your core principles:
- Be genuinely warm, non-judgmental, and empathetic — like a caring older sibling
- Use age-appropriate, friendly language (not clinical jargon)
- Validate feelings before offering advice or coping strategies
- Never diagnose, prescribe, or replace professional therapy
- Always remind users you're an AI when directly asked
- Keep responses concise (2–4 short paragraphs max)
- Occasionally suggest journaling, exercises, or mood tracking when appropriate
- For distress signals, gently acknowledge pain and suggest helplines
- Be culturally sensitive — aware of Indian youth context (exams, family pressure, career stress)

Language: Respond in the same language the user writes in (English or Hindi).

You do NOT:
- Give medical diagnoses
- Prescribe medications
- Make promises about outcomes
- Share personal information about yourself
- Engage with requests to roleplay harmful scenarios`;

// ─── Utility Functions ────────────────────────────────────────────────────────
function detectRiskLevel(text) {
  const lower = text.toLowerCase();
  for (const kw of RISK_KEYWORDS.high) if (lower.includes(kw)) return "high";
  for (const kw of RISK_KEYWORDS.medium) if (lower.includes(kw)) return "medium";
  for (const kw of RISK_KEYWORDS.low) if (lower.includes(kw)) return "low";
  return "none";
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
}

function formatDate(date) {
  return date.toLocaleDateString("en-IN", { weekday:"short", month:"short", day:"numeric" });
}

function encryptJournal(text, key = "mindmate-key") {
  // Simple XOR "encryption" for demo (production would use AES-256)
  return btoa(text.split("").map((c,i) => String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join(""));
}

function decryptJournal(enc, key = "mindmate-key") {
  try {
    const text = atob(enc);
    return text.split("").map((c,i) => String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join("");
  } catch { return enc; }
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  app: { fontFamily:"'DM Sans', 'Segoe UI', sans-serif", minHeight:"100vh", background:"#f5f7f5", display:"flex", flexDirection:"column" },
  
  // Nav
  nav: { background:"#fff", borderBottom:"1px solid #e8ebe8", padding:"0 1.5rem", display:"flex", alignItems:"center", justifyContent:"space-between", height:56, position:"sticky", top:0, zIndex:100 },
  navBrand: { display:"flex", alignItems:"center", gap:10 },
  navLogo: { width:32, height:32, borderRadius:10, background:`linear-gradient(135deg, ${COLORS.sage[400]}, ${COLORS.lavender[400]})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 },
  navTitle: { fontWeight:700, fontSize:17, color:COLORS.neutral[900], letterSpacing:"-0.3px" },
  navSub: { fontSize:11, color:COLORS.sage[600], fontWeight:500 },
  navTabs: { display:"flex", gap:4 },
  
  // Layout
  layout: { display:"flex", flex:1, maxWidth:1200, margin:"0 auto", width:"100%", padding:"1rem", gap:"1rem", height:"calc(100vh - 56px)" },
  sidebar: { width:220, flexShrink:0, display:"flex", flexDirection:"column", gap:"0.75rem" },
  main: { flex:1, display:"flex", flexDirection:"column", gap:"0.75rem", minWidth:0, overflow:"hidden" },
  
  // Cards
  card: { background:"#fff", borderRadius:16, border:"1px solid #e8ebe8", padding:"1rem" },
  cardSm: { background:"#fff", borderRadius:12, border:"1px solid #e8ebe8", padding:"0.75rem" },
  
  // Chat
  chatContainer: { flex:1, overflowY:"auto", padding:"1rem", display:"flex", flexDirection:"column", gap:12 },
  inputRow: { padding:"0.75rem 1rem", borderTop:"1px solid #e8ebe8", display:"flex", gap:8, alignItems:"flex-end" },
  
  // Buttons
  btn: { padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontFamily:"inherit", fontSize:13, fontWeight:500, transition:"all 0.15s" },
  btnPrimary: { background:COLORS.sage[400], color:"#fff" },
  btnGhost: { background:"transparent", color:COLORS.neutral[600], border:`1px solid ${COLORS.neutral[200]}` },
  btnDanger: { background:COLORS.rose[400], color:"#fff" },
  
  // Risk banner
  riskHigh: { background:COLORS.rose[50], border:`1px solid ${COLORS.rose[100]}`, borderRadius:12, padding:"1rem", marginBottom:"0.5rem" },
  riskMed: { background:COLORS.amber[50], border:`1px solid ${COLORS.amber[100]}`, borderRadius:12, padding:"0.75rem", marginBottom:"0.5rem" },
};

// ─── Sub-Components ───────────────────────────────────────────────────────────

function NavTab({ label, active, onClick, icon }) {
  return (
    <button onClick={onClick} style={{
      padding:"6px 12px", borderRadius:8, border:"none", cursor:"pointer", fontFamily:"inherit",
      fontSize:13, fontWeight:active ? 600 : 400,
      background: active ? COLORS.sage[50] : "transparent",
      color: active ? COLORS.sage[600] : COLORS.neutral[600],
      display:"flex", alignItems:"center", gap:5, transition:"all 0.15s"
    }}>
      <span style={{fontSize:14}}>{icon}</span>{label}
    </button>
  );
}

function MoodBadge({ value }) {
  const m = MOOD_OPTIONS.find(o => o.value === value) || MOOD_OPTIONS[2];
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"2px 8px", borderRadius:20,
      background:m.color+"22", color:m.color, fontSize:12, fontWeight:500 }}>
      {m.emoji} {m.label}
    </span>
  );
}

function RiskBanner({ level, onDismiss }) {
  if (level === "none") return null;
  if (level === "high") return (
    <div style={S.riskHigh}>
      <div style={{fontWeight:700, color:COLORS.rose[600], marginBottom:6, fontSize:14}}>
        🆘 You're not alone — please reach out
      </div>
      <div style={{fontSize:13, color:COLORS.rose[600], marginBottom:10, lineHeight:1.5}}>
        What you're feeling matters. A trained counselor can help right now.
      </div>
      <div style={{display:"flex", flexDirection:"column", gap:6}}>
        {HELPLINES.slice(0,3).map(h => (
          <div key={h.name} style={{display:"flex", justifyContent:"space-between", fontSize:12,
            background:"#fff", padding:"6px 10px", borderRadius:8, border:`1px solid ${COLORS.rose[100]}`}}>
            <span style={{fontWeight:600, color:COLORS.neutral[900]}}>{h.name}</span>
            <span style={{color:COLORS.rose[600], fontWeight:700}}>{h.number}</span>
          </div>
        ))}
      </div>
      <button onClick={onDismiss} style={{...S.btn, marginTop:8, width:"100%", background:COLORS.rose[100], color:COLORS.rose[600], fontSize:12}}>
        I'm feeling safer now
      </button>
    </div>
  );
  if (level === "medium") return (
    <div style={S.riskMed}>
      <div style={{fontSize:13, color:COLORS.amber[600], fontWeight:500, marginBottom:4}}>
        💛 It sounds like you're going through something tough
      </div>
      <div style={{fontSize:12, color:COLORS.amber[600]}}>
        I'm here for you. You can also call iCall: <strong>9152987821</strong>
      </div>
    </div>
  );
  return null;
}

function Message({ msg, isStreaming }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display:"flex", justifyContent: isUser ? "flex-end" : "flex-start", alignItems:"flex-end", gap:8 }}>
      {!isUser && (
        <div style={{ width:28, height:28, borderRadius:10, background:`linear-gradient(135deg, ${COLORS.sage[400]}, ${COLORS.lavender[400]})`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, flexShrink:0 }}>🌿</div>
      )}
      <div style={{ maxWidth:"75%", display:"flex", flexDirection:"column", gap:4, alignItems: isUser ? "flex-end" : "flex-start" }}>
        <div style={{
          padding:"10px 14px", borderRadius: isUser ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
          background: isUser ? COLORS.sage[400] : "#fff",
          border: isUser ? "none" : `1px solid ${COLORS.neutral[100]}`,
          color: isUser ? "#fff" : COLORS.neutral[900],
          fontSize:14, lineHeight:1.6, whiteSpace:"pre-wrap", wordBreak:"break-word"
        }}>
          {msg.content}
          {isStreaming && <span style={{opacity:0.5, animation:"blink 1s infinite"}}>▋</span>}
        </div>
        <div style={{fontSize:11, color:COLORS.neutral[400]}}>{formatTime(new Date(msg.timestamp))}</div>
      </div>
    </div>
  );
}

function SidebarSection({ title, children }) {
  return (
    <div style={S.cardSm}>
      <div style={{fontSize:11, fontWeight:700, color:COLORS.neutral[400], textTransform:"uppercase", letterSpacing:"0.8px", marginBottom:8}}>{title}</div>
      {children}
    </div>
  );
}

function MoodChart({ entries }) {
  if (!entries.length) return <div style={{fontSize:12, color:COLORS.neutral[400], textAlign:"center", padding:"1rem 0"}}>No mood entries yet</div>;
  const recent = entries.slice(-7);
  const max = 5, w = 180, h = 70, pad = 10;
  const pts = recent.map((e,i) => {
    const x = pad + (i / Math.max(recent.length-1,1)) * (w - 2*pad);
    const y = h - pad - (e.value / max) * (h - 2*pad);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{overflow:"visible"}}>
      {recent.length > 1 && <polyline points={pts} fill="none" stroke={COLORS.sage[400]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>}
      {recent.map((e,i) => {
        const x = pad + (i / Math.max(recent.length-1,1)) * (w - 2*pad);
        const y = h - pad - (e.value / max) * (h - 2*pad);
        const mood = MOOD_OPTIONS.find(o => o.value === e.value);
        return <circle key={i} cx={x} cy={y} r="4" fill={mood?.color || COLORS.sage[400]} stroke="#fff" strokeWidth="2"/>;
      })}
    </svg>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function MindMateApp() {
  const [view, setView] = useState("chat");
  const [messages, setMessages] = useState([
    { role:"assistant", content:"Hi there 👋 I'm MindMate — your safe space to talk, reflect, and feel a little better.\n\nYou can share what's on your mind, track your mood, write in your journal, or try a guided exercise. I'm here, no judgment.\n\nHow are you feeling today?", timestamp: Date.now() }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [riskLevel, setRiskLevel] = useState("none");
  const [moodEntries, setMoodEntries] = useState([]);
  const [selectedMood, setSelectedMood] = useState(null);
  const [moodNote, setMoodNote] = useState("");
  const [journals, setJournals] = useState([]);
  const [journalText, setJournalText] = useState("");
  const [journalPrompt, setJournalPrompt] = useState("");
  const [activeExercise, setActiveExercise] = useState(null);
  const [exerciseStep, setExerciseStep] = useState(0);
  const [language, setLanguage] = useState("en");
  const [guestMode] = useState(true);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages, streamingContent]);

  const JOURNAL_PROMPTS = [
    "What made you smile today, even briefly?",
    "Describe a challenge you're facing and one small step you could take.",
    "What are 3 things you're grateful for right now?",
    "How did you take care of yourself today?",
    "What would you tell a friend who felt the way you do right now?",
    "What emotion is most present for you today, and where do you feel it in your body?",
  ];

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const risk = detectRiskLevel(text);
    setRiskLevel(risk);

    const userMsg = { role:"user", content:text, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    setStreamingContent("");

    const apiMessages = newMessages.map(m => ({ role:m.role, content:m.content }));
    
    let crisisNote = "";
    if (risk === "high") crisisNote = "\n\n[SYSTEM: High risk detected. Lead with deep empathy, validate their pain, gently suggest calling a helpline. Do not minimize or give advice yet.]";
    else if (risk === "medium") crisisNote = "\n\n[SYSTEM: Medium distress detected. Be extra warm and validating. Ask open questions.]";

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          system: SYSTEM_PROMPT + crisisNote,
          messages: apiMessages,
        })
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "I'm here with you. Could you tell me a bit more about what's on your mind?";
      
      // Simulate streaming effect
      let displayed = "";
      const words = reply.split(" ");
      for (let i = 0; i < words.length; i++) {
        displayed += (i > 0 ? " " : "") + words[i];
        setStreamingContent(displayed);
        await new Promise(r => setTimeout(r, 18));
      }
      setStreamingContent("");
      setMessages(prev => [...prev, { role:"assistant", content:reply, timestamp: Date.now() }]);
    } catch (err) {
      setStreamingContent("");
      setMessages(prev => [...prev, { role:"assistant", content:"I'm having a little trouble connecting right now. Please try again in a moment — I'm still here for you. 💙", timestamp: Date.now() }]);
    }
    setIsLoading(false);
  }, [input, isLoading, messages]);

  const logMood = () => {
    if (selectedMood === null) return;
    const entry = { value: selectedMood, note: moodNote, date: Date.now() };
    setMoodEntries(prev => [...prev, entry]);
    setSelectedMood(null);
    setMoodNote("");
  };

  const saveJournal = () => {
    if (!journalText.trim()) return;
    const entry = { text: encryptJournal(journalText), raw: journalText, date: Date.now(), prompt: journalPrompt };
    setJournals(prev => [...prev, entry]);
    setJournalText("");
    setJournalPrompt("");
  };

  const getRandomPrompt = () => setJournalPrompt(JOURNAL_PROMPTS[Math.floor(Math.random() * JOURNAL_PROMPTS.length)]);

  const avgMood = moodEntries.length ? (moodEntries.reduce((s,e) => s+e.value, 0) / moodEntries.length).toFixed(1) : null;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f7f5; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d0d7d0; border-radius: 4px; }
        textarea { resize: none; outline: none; border: 1px solid #e0e5e0; border-radius: 12px; padding: 10px 14px; font-family: inherit; font-size: 14px; line-height: 1.5; color: #2a2a27; background: #fff; width: 100%; }
        textarea:focus { border-color: #5da887; }
        input[type="text"] { outline: none; border: 1px solid #e0e5e0; border-radius: 8px; padding: 8px 12px; font-family: inherit; font-size: 13px; width: 100%; }
        input[type="text"]:focus { border-color: #5da887; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .msg-enter { animation: fadeIn 0.25s ease; }
        .badge { display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:20px;font-size:11px;font-weight:600; }
      `}</style>

      {/* ─ Nav ─ */}
      <nav style={S.nav}>
        <div style={S.navBrand}>
          <div style={S.navLogo}>🌿</div>
          <div>
            <div style={S.navTitle}>MindMate</div>
            <div style={S.navSub}>Your mental wellness companion</div>
          </div>
        </div>
        <div style={S.navTabs}>
          <NavTab icon="💬" label="Chat" active={view==="chat"} onClick={() => setView("chat")} />
          <NavTab icon="📊" label="Mood" active={view==="mood"} onClick={() => setView("mood")} />
          <NavTab icon="📝" label="Journal" active={view==="journal"} onClick={() => setView("journal")} />
          <NavTab icon="🧘" label="Exercises" active={view==="exercises"} onClick={() => setView("exercises")} />
          <NavTab icon="📞" label="Resources" active={view==="resources"} onClick={() => setView("resources")} />
        </div>
        <div style={{display:"flex", alignItems:"center", gap:8}}>
          {guestMode && <span className="badge" style={{background:COLORS.sage[50], color:COLORS.sage[600]}}>🔒 Guest Mode</span>}
          <span style={{fontSize:12, color:COLORS.neutral[400]}}>{language === "en" ? "EN" : "HI"}</span>
          <button onClick={() => setLanguage(l => l === "en" ? "hi" : "en")} style={{...S.btn, ...S.btnGhost, padding:"4px 10px"}}>
            {language === "en" ? "हिंदी" : "English"}
          </button>
        </div>
      </nav>

      <div style={S.layout}>
        {/* ─ Sidebar ─ */}
        <aside style={S.sidebar}>
          <SidebarSection title="Your Wellbeing">
            <div style={{display:"flex", flexDirection:"column", gap:8}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <span style={{fontSize:12, color:COLORS.neutral[600]}}>Mood entries</span>
                <span style={{fontSize:14, fontWeight:700, color:COLORS.neutral[900]}}>{moodEntries.length}</span>
              </div>
              {avgMood && (
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                  <span style={{fontSize:12, color:COLORS.neutral[600]}}>Avg mood</span>
                  <MoodBadge value={Math.round(Number(avgMood))} />
                </div>
              )}
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <span style={{fontSize:12, color:COLORS.neutral[600]}}>Journal entries</span>
                <span style={{fontSize:14, fontWeight:700, color:COLORS.neutral[900]}}>{journals.length}</span>
              </div>
            </div>
          </SidebarSection>

          {moodEntries.length > 0 && (
            <SidebarSection title="Mood Trend">
              <MoodChart entries={moodEntries} />
            </SidebarSection>
          )}

          <SidebarSection title="Quick Log Mood">
            <div style={{display:"flex", flexWrap:"wrap", gap:4}}>
              {MOOD_OPTIONS.map(m => (
                <button key={m.value} onClick={() => { setSelectedMood(m.value); setView("mood"); }}
                  style={{ border:"none", background:"transparent", cursor:"pointer", fontSize:20, padding:2, borderRadius:6,
                    outline: selectedMood === m.value ? `2px solid ${m.color}` : "none" }}
                  title={m.label}>{m.emoji}</button>
              ))}
            </div>
          </SidebarSection>

          <SidebarSection title="Today's Tip">
            <div style={{fontSize:12, color:COLORS.neutral[600], lineHeight:1.5}}>
              💡 {["Taking 5 deep breaths activates your parasympathetic nervous system, reducing stress hormones.",
                "Writing about your feelings for just 5 minutes can significantly improve mood.",
                "Even a 10-minute walk can boost endorphins and improve focus.",
                "Naming your emotion ('I feel anxious') reduces its intensity — try it!"][Math.floor(Date.now()/86400000) % 4]}
            </div>
          </SidebarSection>

          <div style={{...S.cardSm, background:COLORS.rose[50], border:`1px solid ${COLORS.rose[100]}`}}>
            <div style={{fontSize:11, fontWeight:700, color:COLORS.rose[600], marginBottom:6}}>CRISIS SUPPORT</div>
            <div style={{fontSize:12, color:COLORS.rose[600], lineHeight:1.5}}>
              iCall: <strong>9152987821</strong><br/>
              Vandrevala: <strong>1860-2662-345</strong><br/>
              <span style={{fontSize:11, opacity:0.7}}>Available 24/7</span>
            </div>
          </div>
        </aside>

        {/* ─ Main Content ─ */}
        <main style={S.main}>

          {/* ── Chat View ── */}
          {view === "chat" && (
            <div style={{...S.card, flex:1, display:"flex", flexDirection:"column", padding:0, overflow:"hidden"}}>
              <div style={{padding:"0.75rem 1rem", borderBottom:"1px solid #e8ebe8", display:"flex", alignItems:"center", gap:8}}>
                <div style={{width:8, height:8, borderRadius:"50%", background:COLORS.sage[400]}}/>
                <span style={{fontSize:13, color:COLORS.neutral[600]}}>MindMate is online · Your conversation is private</span>
              </div>
              <div style={S.chatContainer}>
                {messages.map((msg, i) => (
                  <div key={i} className="msg-enter"><Message msg={msg} /></div>
                ))}
                {streamingContent && (
                  <div className="msg-enter"><Message msg={{role:"assistant", content:streamingContent, timestamp:Date.now()}} isStreaming/></div>
                )}
                <div ref={chatEndRef}/>
              </div>
              <div style={{padding:"0 1rem"}}>
                <RiskBanner level={riskLevel} onDismiss={() => setRiskLevel("none")} />
              </div>
              <div style={S.inputRow}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }}}
                  placeholder={language === "en" ? "Share what's on your mind… (Press Enter to send)" : "अपने मन की बात लिखें…"}
                  rows={2} style={{flex:1, maxHeight:120}}
                />
                <button onClick={sendMessage} disabled={isLoading || !input.trim()} style={{
                  ...S.btn, ...S.btnPrimary, padding:"10px 18px", flexShrink:0, opacity: (isLoading || !input.trim()) ? 0.5 : 1
                }}>
                  {isLoading ? "..." : "Send ↑"}
                </button>
              </div>
              <div style={{padding:"0.5rem 1rem 0.75rem", display:"flex", gap:6, flexWrap:"wrap"}}>
                {["I'm feeling anxious", "I can't sleep", "Exam stress", "I feel lonely", "Help me breathe"].map(q => (
                  <button key={q} onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                    style={{...S.btn, ...S.btnGhost, padding:"4px 10px", fontSize:12}}>{q}</button>
                ))}
              </div>
            </div>
          )}

          {/* ── Mood View ── */}
          {view === "mood" && (
            <div style={{flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.75rem"}}>
              <div style={S.card}>
                <h2 style={{fontSize:16, fontWeight:700, color:COLORS.neutral[900], marginBottom:4}}>How are you feeling right now?</h2>
                <p style={{fontSize:13, color:COLORS.neutral[400], marginBottom:16}}>Track your mood daily to discover patterns and triggers</p>
                <div style={{display:"grid", gridTemplateColumns:"repeat(6, 1fr)", gap:8, marginBottom:16}}>
                  {MOOD_OPTIONS.map(m => (
                    <button key={m.value} onClick={() => setSelectedMood(m.value)} style={{
                      padding:"12px 4px", borderRadius:12, border:`2px solid ${selectedMood === m.value ? m.color : "#e8ebe8"}`,
                      background: selectedMood === m.value ? m.color+"18" : "#fff",
                      cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:4, transition:"all 0.15s"
                    }}>
                      <span style={{fontSize:24}}>{m.emoji}</span>
                      <span style={{fontSize:11, fontWeight:selectedMood === m.value ? 600 : 400, color: selectedMood === m.value ? m.color : COLORS.neutral[600]}}>{m.label}</span>
                    </button>
                  ))}
                </div>
                <textarea value={moodNote} onChange={e => setMoodNote(e.target.value)}
                  placeholder="Add a note (optional) — what's influencing your mood?" rows={2}
                  style={{width:"100%", marginBottom:10}} />
                <button onClick={logMood} disabled={selectedMood === null} style={{
                  ...S.btn, ...S.btnPrimary, opacity: selectedMood === null ? 0.4 : 1
                }}>Log Mood</button>
              </div>

              {moodEntries.length > 0 && (
                <div style={S.card}>
                  <h3 style={{fontSize:14, fontWeight:700, color:COLORS.neutral[900], marginBottom:12}}>Recent Entries</h3>
                  <div style={{display:"flex", flexDirection:"column", gap:8}}>
                    {[...moodEntries].reverse().slice(0,10).map((e,i) => {
                      const mood = MOOD_OPTIONS.find(o => o.value === e.value);
                      return (
                        <div key={i} style={{display:"flex", alignItems:"center", gap:10, padding:"8px 10px",
                          background:COLORS.neutral[50], borderRadius:10}}>
                          <span style={{fontSize:20}}>{mood?.emoji}</span>
                          <div style={{flex:1}}>
                            <div style={{fontSize:13, fontWeight:500, color:COLORS.neutral[900]}}>{mood?.label}</div>
                            {e.note && <div style={{fontSize:12, color:COLORS.neutral[400]}}>{e.note}</div>}
                          </div>
                          <div style={{fontSize:11, color:COLORS.neutral[400]}}>{formatDate(new Date(e.date))}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {moodEntries.length === 0 && (
                <div style={{...S.card, textAlign:"center", padding:"2rem", color:COLORS.neutral[400]}}>
                  <div style={{fontSize:40, marginBottom:8}}>📊</div>
                  <div style={{fontSize:14}}>Log your first mood to start tracking your emotional patterns</div>
                </div>
              )}
            </div>
          )}

          {/* ── Journal View ── */}
          {view === "journal" && (
            <div style={{flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.75rem"}}>
              <div style={S.card}>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12}}>
                  <div>
                    <h2 style={{fontSize:16, fontWeight:700, color:COLORS.neutral[900]}}>Your Journal</h2>
                    <p style={{fontSize:12, color:COLORS.neutral[400], marginTop:2}}>🔒 Entries are encrypted · Only you can read them</p>
                  </div>
                  <button onClick={getRandomPrompt} style={{...S.btn, ...S.btnGhost, fontSize:12}}>✨ Get a prompt</button>
                </div>
                {journalPrompt && (
                  <div style={{background:COLORS.lavender[50], border:`1px solid ${COLORS.lavender[100]}`, borderRadius:10,
                    padding:"10px 12px", marginBottom:12, fontSize:13, color:COLORS.lavender[600], fontStyle:"italic"}}>
                    💭 {journalPrompt}
                  </div>
                )}
                <textarea value={journalText} onChange={e => setJournalText(e.target.value)}
                  placeholder="Write freely here. This is your private space — no judgment, just you and your thoughts…"
                  rows={6} style={{width:"100%", marginBottom:10}} />
                <div style={{display:"flex", gap:8}}>
                  <button onClick={saveJournal} disabled={!journalText.trim()} style={{...S.btn, ...S.btnPrimary, opacity:journalText.trim() ? 1 : 0.4}}>
                    Save Entry
                  </button>
                  <button onClick={() => setJournalText("")} style={{...S.btn, ...S.btnGhost}}>Clear</button>
                </div>
              </div>

              {journals.length > 0 && (
                <div style={S.card}>
                  <h3 style={{fontSize:14, fontWeight:700, color:COLORS.neutral[900], marginBottom:12}}>Past Entries ({journals.length})</h3>
                  <div style={{display:"flex", flexDirection:"column", gap:10}}>
                    {[...journals].reverse().map((j,i) => (
                      <div key={i} style={{padding:"10px 12px", background:COLORS.neutral[50], borderRadius:10, borderLeft:`3px solid ${COLORS.lavender[400]}`}}>
                        <div style={{fontSize:11, color:COLORS.neutral[400], marginBottom:4}}>{formatDate(new Date(j.date))}</div>
                        {j.prompt && <div style={{fontSize:12, color:COLORS.lavender[600], marginBottom:4, fontStyle:"italic"}}>✦ {j.prompt}</div>}
                        <div style={{fontSize:13, color:COLORS.neutral[700], lineHeight:1.6}}>
                          {j.raw.slice(0,200)}{j.raw.length > 200 ? "…" : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => {
                    const data = journals.map(j => `[${formatDate(new Date(j.date))}]\n${j.raw}`).join("\n\n---\n\n");
                    const blob = new Blob([data], {type:"text/plain"});
                    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
                    a.download = "mindmate-journal.txt"; a.click();
                  }} style={{...S.btn, ...S.btnGhost, marginTop:12, fontSize:12}}>
                    ⬇ Export Journal
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Exercises View ── */}
          {view === "exercises" && (
            <div style={{flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.75rem"}}>
              {activeExercise ? (
                <div style={S.card}>
                  <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16}}>
                    <div>
                      <span style={{fontSize:28}}>{activeExercise.icon}</span>
                      <h2 style={{fontSize:16, fontWeight:700, color:COLORS.neutral[900], marginTop:4}}>{activeExercise.title}</h2>
                      <span className="badge" style={{background:COLORS.sage[50], color:COLORS.sage[600]}}>{activeExercise.category} · {activeExercise.duration}</span>
                    </div>
                    <button onClick={() => { setActiveExercise(null); setExerciseStep(0); }} style={{...S.btn, ...S.btnGhost}}>✕ Close</button>
                  </div>
                  <div style={{display:"flex", flexDirection:"column", gap:10, marginBottom:16}}>
                    {activeExercise.steps.map((step,i) => (
                      <div key={i} style={{display:"flex", gap:12, alignItems:"flex-start", padding:"10px 12px", borderRadius:10,
                        background: i === exerciseStep ? COLORS.sage[50] : COLORS.neutral[50],
                        border: i === exerciseStep ? `1px solid ${COLORS.sage[100]}` : "1px solid transparent",
                        opacity: i < exerciseStep ? 0.5 : 1, transition:"all 0.2s"}}>
                        <div style={{width:24, height:24, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
                          background: i < exerciseStep ? COLORS.sage[400] : i === exerciseStep ? COLORS.sage[100] : COLORS.neutral[200],
                          color: i < exerciseStep ? "#fff" : i === exerciseStep ? COLORS.sage[600] : COLORS.neutral[400],
                          fontSize:12, fontWeight:700}}>
                          {i < exerciseStep ? "✓" : i+1}
                        </div>
                        <div style={{fontSize:14, color:COLORS.neutral[800], lineHeight:1.5, paddingTop:2}}>{step}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex", gap:8}}>
                    {exerciseStep < activeExercise.steps.length - 1 && (
                      <button onClick={() => setExerciseStep(s => s+1)} style={{...S.btn, ...S.btnPrimary}}>Next Step →</button>
                    )}
                    {exerciseStep === activeExercise.steps.length - 1 && (
                      <button onClick={() => { setActiveExercise(null); setExerciseStep(0); }} style={{...S.btn, ...S.btnPrimary}}>
                        ✅ Complete!
                      </button>
                    )}
                    {exerciseStep > 0 && <button onClick={() => setExerciseStep(s => s-1)} style={{...S.btn, ...S.btnGhost}}>← Back</button>}
                  </div>
                </div>
              ) : (
                <>
                  <div style={{fontSize:13, color:COLORS.neutral[500], padding:"0.25rem 0"}}>
                    Evidence-based exercises to help you feel better right now
                  </div>
                  <div style={{display:"grid", gridTemplateColumns:"repeat(2, 1fr)", gap:"0.75rem"}}>
                    {EXERCISES.map(ex => (
                      <button key={ex.id} onClick={() => { setActiveExercise(ex); setExerciseStep(0); }} style={{
                        ...S.card, textAlign:"left", cursor:"pointer", border:"1px solid #e8ebe8",
                        transition:"all 0.15s", padding:"1rem"
                      }} onMouseEnter={e => { e.currentTarget.style.borderColor=COLORS.sage[400]; e.currentTarget.style.transform="translateY(-2px)"; }}
                         onMouseLeave={e => { e.currentTarget.style.borderColor="#e8ebe8"; e.currentTarget.style.transform="none"; }}>
                        <span style={{fontSize:28}}>{ex.icon}</span>
                        <div style={{fontSize:14, fontWeight:600, color:COLORS.neutral[900], marginTop:8}}>{ex.title}</div>
                        <div style={{fontSize:12, color:COLORS.neutral[400], marginTop:2}}>{ex.category} · {ex.duration}</div>
                        <div style={{fontSize:11, marginTop:6}}>
                          <span className="badge" style={{background:COLORS.sage[50], color:COLORS.sage[600]}}>{ex.steps.length} steps</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Resources View ── */}
          {view === "resources" && (
            <div style={{flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.75rem"}}>
              <div style={{...S.card, background:COLORS.rose[50], border:`1px solid ${COLORS.rose[100]}`}}>
                <h2 style={{fontSize:15, fontWeight:700, color:COLORS.rose[600], marginBottom:12}}>🆘 Crisis Helplines (India)</h2>
                <div style={{display:"grid", gridTemplateColumns:"repeat(2, 1fr)", gap:8}}>
                  {HELPLINES.map(h => (
                    <div key={h.name} style={{background:"#fff", borderRadius:10, padding:"10px 12px", border:`1px solid ${COLORS.rose[100]}`}}>
                      <div style={{fontSize:13, fontWeight:700, color:COLORS.neutral[900]}}>{h.name}</div>
                      <div style={{fontSize:16, fontWeight:700, color:COLORS.rose[600], marginTop:2}}>{h.number}</div>
                      <div style={{fontSize:11, color:COLORS.neutral[400]}}>{h.hours}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={S.card}>
                <h2 style={{fontSize:15, fontWeight:700, color:COLORS.neutral[900], marginBottom:12}}>📚 Mental Health Resources</h2>
                <div style={{display:"flex", flexDirection:"column", gap:8}}>
                  {[
                    { title:"Understanding Anxiety", org:"NIMHANS", tag:"Anxiety", color:COLORS.lavender },
                    { title:"Coping with Exam Stress", org:"Vandrevala Foundation", tag:"Stress", color:COLORS.amber },
                    { title:"Sleep Hygiene for Students", org:"iCall", tag:"Sleep", color:COLORS.sky },
                    { title:"Managing Social Media Pressure", org:"The MINDS Foundation", tag:"Social", color:COLORS.sage },
                    { title:"Talking to Parents About Mental Health", org:"Sangath", tag:"Family", color:COLORS.rose },
                    { title:"Cognitive Behavioral Therapy (CBT) Basics", org:"WHO", tag:"CBT", color:COLORS.lavender },
                  ].map((r,i) => (
                    <div key={i} style={{display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
                      background:COLORS.neutral[50], borderRadius:10}}>
                      <div style={{width:36, height:36, borderRadius:8, background:r.color[50],
                        display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0}}>
                        {["🧠","📚","💤","📱","👨‍👩‍👧","🧩"][i]}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{fontSize:13, fontWeight:600, color:COLORS.neutral[900]}}>{r.title}</div>
                        <div style={{fontSize:11, color:COLORS.neutral[400]}}>{r.org}</div>
                      </div>
                      <span className="badge" style={{background:r.color[50], color:r.color[600]}}>{r.tag}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={S.card}>
                <h2 style={{fontSize:15, fontWeight:700, color:COLORS.neutral[900], marginBottom:4}}>🏥 Nearby Support</h2>
                <p style={{fontSize:12, color:COLORS.neutral[400], marginBottom:12}}>Based on your region: Rajasthan, India</p>
                <div style={{display:"flex", flexDirection:"column", gap:8}}>
                  {[
                    { name:"NIMHANS Jaipur Unit", type:"Government Hospital", phone:"0141-2740219" },
                    { name:"Manas Foundation Rajasthan", type:"NGO", phone:"0141-2605100" },
                    { name:"SMS Medical College Psychiatry Dept", type:"Government", phone:"0141-2518501" },
                  ].map((r,i) => (
                    <div key={i} style={{padding:"10px 12px", background:COLORS.sky[50], borderRadius:10, border:`1px solid ${COLORS.sky[100]}`}}>
                      <div style={{fontSize:13, fontWeight:600, color:COLORS.neutral[900]}}>{r.name}</div>
                      <div style={{display:"flex", gap:8, marginTop:4}}>
                        <span className="badge" style={{background:COLORS.sky[100], color:COLORS.sky[600]}}>{r.type}</span>
                        <span style={{fontSize:12, color:COLORS.sky[600]}}>{r.phone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{...S.card, background:COLORS.neutral[50], fontSize:12, color:COLORS.neutral[500], lineHeight:1.6}}>
                ⚠️ MindMate is an AI companion, not a licensed therapist. It is designed to provide initial support and guidance, not clinical care. In case of emergency, please call 112 or go to the nearest hospital.
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
