import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Square, ExternalLink, Save, Cpu, CheckCircle } from 'lucide-react';
import GlobeBackground from './Globe';
import './index.css';

const API_BASE = window.location.port === '5173' ? 'http://127.0.0.1:5000' : '';

// Stagger variants for cinematic reveal
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.2, delayChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 50, damping: 15 } }
};

// Magnetic Button Component (Cursor hiding removed)
const MagneticButton = ({ children, onClick, style, disabled }) => {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouse = (e) => {
    if (!ref.current || disabled) return;
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * 0.2, y: middleY * 0.2 });
  };

  const reset = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      style={style}
      disabled={disabled}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 150, damping: 15, mass: 0.1 }}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      onClick={onClick}
    >
      {children}
    </motion.button>
  );
};

function App() {
  const [offer, setOffer] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [agentActivity, setAgentActivity] = useState('Agent is resting');
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState('');
  const isRunningRef = useRef(false);

  // Audio References
  const audioRefs = useRef({
    dispatch: typeof Audio !== 'undefined' ? new Audio('/dispatch.mp3') : null,
    success: typeof Audio !== 'undefined' ? new Audio('/success.mp3') : null,
    fail: typeof Audio !== 'undefined' ? new Audio('/fail.mp3') : null,
    save: typeof Audio !== 'undefined' ? new Audio('/save.mp3') : null
  });

  const playAudio = useCallback((type) => {
    // Stop all currently playing audio to prevent overlap
    Object.values(audioRefs.current).forEach(audio => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });

    const audio = audioRefs.current[type];
    if (audio) {
      audio.play().catch(e => console.log('Audio playback blocked by browser:', e));
    }
  }, []);

  // Keyboard Listener for God Mode Terminal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === '\\') {
        setShowTerminal(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Poll terminal logs when open
  useEffect(() => {
    if (!showTerminal) return;
    const interval = setInterval(() => {
      fetch(`${API_BASE}/api/logs`)
        .then(r => r.json())
        .then(d => setTerminalLogs(d.logs));
    }, 500);
    return () => clearInterval(interval);
  }, [showTerminal]);


  // Load initial data
  useEffect(() => {
    fetch(`${API_BASE}/api/offer`)
      .then(r => r.json())
      .then(d => setOffer(d.content || ''));
  }, []);

  // Poll status
  useEffect(() => {
    const interval = setInterval(() => {
      fetch(`${API_BASE}/api/status`)
        .then(r => r.json())
        .then(d => {
          setIsRunning(d.is_running);
          if (isRunningRef.current && !d.is_running) {
            // Just finished
            fetch(`${API_BASE}/api/logs`)
              .then(r => r.json())
              .then(logData => {
                 const logs = logData.logs.toLowerCase();
                 if (logs.includes('fatal error') || logs.includes('error:')) {
                   setAgentActivity('Agent has failed');
                   playAudio('fail');
                 } else {
                   setAgentActivity('Agent is resting');
                   playAudio('success');
                 }
              });
          }
          isRunningRef.current = d.is_running;
        });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSave = async (content, silent = false) => {
    setAgentActivity('Saving...');
    await fetch(`${API_BASE}/api/offer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    setAgentActivity('Draft saved successfully');
    if (!silent) playAudio('save');
    setTimeout(() => setAgentActivity('Agent is resting'), 3000);
  };

  const handleDispatch = async () => {
    playAudio('dispatch');
    await handleSave(offer, true); // silent save
    await fetch(`${API_BASE}/api/start`, { method: 'POST' });
    setIsRunning(true);
  };

  const handleStop = async () => {
    await fetch(`${API_BASE}/api/stop`, { method: 'POST' });
    setIsRunning(false);
  };



  return (
    <>
      {/* God Mode Terminal */}
      <AnimatePresence>
        {showTerminal && (
          <motion.div
            key="terminal"
            initial={{ y: '-100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
            style={styles.terminalOverlay}
          >
            <div style={styles.terminalHeader}>
              <span style={{ color: '#00ff00' }}>[GOD MODE] NEURAL LINK ESTABLISHED</span>
              <span style={{ color: '#ff3333', cursor: 'pointer' }} onClick={() => setShowTerminal(false)}>[CLOSE]</span>
            </div>
            <pre style={styles.terminalBody}>{terminalLogs}</pre>
          </motion.div>
        )}
      </AnimatePresence>

      <GlobeBackground isRunning={isRunning} />

      <motion.div 
        style={styles.container}
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {/* Header */}
        <motion.header variants={itemVariants} style={styles.header}>
            <div>
              <h1 style={styles.title}>EMAIL AGENT</h1>
            </div>
          <div style={styles.headerRight}>
            <motion.div 
              style={styles.statusBadge(isRunning)}
              animate={{ 
                borderColor: isRunning ? 'rgba(212, 175, 55, 0.4)' : 'rgba(255, 255, 255, 0.1)',
                backgroundColor: isRunning ? 'rgba(212, 175, 55, 0.05)' : 'transparent'
              }}
              transition={{ duration: 0.5 }}
            >
              <Cpu size={14} style={{ animation: isRunning ? 'pulse 2s infinite' : 'none' }} />
              {isRunning ? 'ACTIVE OPERATION' : 'STANDBY'}
            </motion.div>
            <motion.a 
              href="https://docs.google.com/spreadsheets/d/1Zeo1nhZeJDW8tl-PTXkQLXU9T5WkU_ZXzKGzO5r9ds0/edit?usp=sharing" 
              target="_blank" 
              rel="noreferrer"
              style={styles.btnSecondary}
              whileHover={{ color: '#fff' }}
            >
              <ExternalLink size={14} />
              Database
            </motion.a>
          </div>
        </motion.header>

        {/* Main Content */}
        <main style={styles.grid}>
          {/* Editor Panel Wrapper */}
          <motion.div variants={itemVariants} style={{ position: 'relative', marginTop: 'auto' }}>
            
            {/* Activity Popup */}
            <div style={{
              position: 'absolute',
              top: '-35px',
              left: '30px',
              background: 'rgba(15, 15, 15, 0.8)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              padding: '0.4rem 1rem',
              borderRadius: '20px',
              backdropFilter: 'blur(10px)',
              color: 'var(--text-secondary)',
              fontSize: '0.75rem',
              letterSpacing: '0.05em',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              textTransform: 'uppercase'
            }}>
               <div style={{
                 width: '6px', 
                 height: '6px', 
                 borderRadius: '50%', 
                 background: isRunning ? '#3b82f6' : (agentActivity.includes('failed') ? '#ff3333' : 'var(--gold)'),
                 animation: isRunning ? 'pulse 1s infinite' : 'none'
               }}></div>
               {agentActivity}
            </div>

            <div style={styles.panel}>
              <textarea
              style={styles.textarea}
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              placeholder="Describe your exclusive offer..."
              spellCheck="false"
            />
            <div style={styles.actionsRow}>
              <MagneticButton style={styles.btnOutline} onClick={() => handleSave(offer)}>
                <Save size={14} /> Save Draft
              </MagneticButton>
              
              <MagneticButton 
                style={isRunning ? styles.btnDanger : styles.btnPrimary}
                onClick={isRunning ? handleStop : handleDispatch}
              >
                {isRunning ? <><Square size={14} /> Abort Campaign</> : <><Play size={14} /> Dispatch</>}
              </MagneticButton>
            </div>
          </div>
          </motion.div>

        </main>
      </motion.div>

      <style>{`
        @keyframes pulse {
          0% { opacity: 0.5; }
          50% { opacity: 1; }
          100% { opacity: 0.5; }
        }
      `}</style>
    </>
  );
}

const styles = {
  container: {
    maxWidth: '1300px',
    margin: '0 auto',
    padding: '4rem 2rem',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    zIndex: 1,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '1rem',
    marginBottom: '2rem',
  },
  title: {
    fontSize: '2.5rem',
    fontFamily: "'Cormorant Garamond', serif",
    color: 'var(--text-primary)',
    letterSpacing: '0.15em',
    fontWeight: '300',
    textTransform: 'uppercase',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '2rem',
  },
  statusBadge: (isRunning) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.75rem',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: isRunning ? 'var(--gold)' : 'var(--text-secondary)',
    padding: '0.5rem 1rem',
    borderRadius: '20px',
    border: `1px solid rgba(255, 255, 255, 0.1)`,
  }),
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '3rem',
    flexGrow: 1,
    maxWidth: '800px',
    margin: '0 auto',
    width: '100%',
  },
  panel: {
    background: 'rgba(10, 10, 10, 0.4)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    borderRadius: '24px',
    display: 'flex',
    flexDirection: 'column',
    backdropFilter: 'blur(30px)',
    WebkitBackdropFilter: 'blur(30px)',
    boxShadow: '0 30px 60px rgba(0,0,0,0.4)',
    overflow: 'hidden',
  },
  textarea: {
    width: '100%',
    flexGrow: 1,
    background: 'transparent',
    border: 'none',
    padding: '1.5rem 2rem',
    color: 'var(--text-primary)',
    fontSize: '1.1rem',
    fontWeight: '300',
    fontFamily: 'var(--font-sans)',
    resize: 'none',
    outline: 'none',
    minHeight: '60px',
    boxSizing: 'border-box',
    lineHeight: '1.5',
    letterSpacing: '0.02em',
  },
  terminal: {
    flexGrow: 1,
    padding: '2rem',
    background: 'rgba(0,0,0,0.5)',
    color: 'var(--text-secondary)',
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    lineHeight: '2',
    overflowY: 'auto',
    minHeight: '350px',
    whiteSpace: 'pre-wrap',
  },
  terminalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '50vh',
    background: 'rgba(5, 5, 5, 0.95)',
    borderBottom: '2px solid #00ff00',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 10px 50px rgba(0, 255, 0, 0.15)',
    backdropFilter: 'blur(15px)',
  },
  terminalHeader: {
    padding: '1rem',
    borderBottom: '1px solid rgba(0, 255, 0, 0.2)',
    fontFamily: 'monospace',
    fontSize: '0.8rem',
    display: 'flex',
    justifyContent: 'space-between',
    letterSpacing: '0.1em',
  },
  terminalBody: {
    padding: '1.5rem',
    color: '#00ff00',
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    overflowY: 'auto',
    flexGrow: 1,
    whiteSpace: 'pre-wrap',
    margin: 0,
    textShadow: '0 0 5px rgba(0, 255, 0, 0.5)',
    lineHeight: '1.5',
  },
  actionsRow: {
    padding: '0.75rem 1.5rem',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: '1rem',
    borderTop: '1px solid rgba(255,255,255,0.03)',
    background: 'rgba(0,0,0,0.2)',
  },
  saveStatus: {
    marginRight: 'auto',
    color: 'var(--gold)',
    fontSize: '0.8rem',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  btnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 2rem',
    background: '#ffffff',
    color: '#000000',
    border: 'none',
    borderRadius: '2px',
    fontSize: '0.8rem',
    fontWeight: '600',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    boxShadow: '0 10px 30px -10px rgba(255,255,255,0.3)',
  },
  btnDanger: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 2rem',
    background: 'transparent',
    color: '#ff3333',
    border: '1px solid #ff3333',
    borderRadius: '2px',
    fontSize: '0.8rem',
    fontWeight: '600',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    boxShadow: '0 10px 30px -10px rgba(255,51,51,0.2)',
  },
  btnOutline: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 2rem',
    background: 'transparent',
    color: 'var(--text-primary)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '2px',
    fontSize: '0.8rem',
    fontWeight: '500',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  btnSecondary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0',
    background: 'transparent',
    color: 'var(--text-secondary)',
    border: 'none',
    fontSize: '0.75rem',
    fontWeight: '500',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    textDecoration: 'none',
  },
};

export default App;
