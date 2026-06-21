'use client';

import { useState } from 'react';
import { Sparkles, Copy, Loader2, PlayCircle, Check } from 'lucide-react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    
    setLoading(true);
    setError('');
    setSummary('');
    setCopied(false);
    
    const loadingTexts = [
      'Fetching YouTube transcript...',
      'Analyzing scientific mechanisms...',
      'Extracting actionable protocols...',
      'Formatting for Obsidian...'
    ];
    
    let step = 0;
    setLoadingText(loadingTexts[0]);
    const interval = setInterval(() => {
      step = (step + 1) % loadingTexts.length;
      setLoadingText(loadingTexts[step]);
    }, 3000);

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, apiKey }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }
      
      setSummary(data.summary);
    } catch (err: any) {
      setError(err.message);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main style={{ padding: '4rem 2rem', maxWidth: '900px', margin: '0 auto' }} className="animate-in">
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
          <Sparkles color="#3b82f6" /> Podcast to Obsidian
        </h1>
        <p>Extract scientific mechanisms and actionable protocols from Huberman Lab & other long-form podcasts.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <form onSubmit={handleSummarize} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#e2e8f0' }}>YouTube Video URL</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>
                <PlayCircle size={20} />
              </div>
              <input 
                type="text" 
                placeholder="https://www.youtube.com/watch?v=..." 
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                style={{ paddingLeft: '3.5rem' }}
                required
              />
            </div>
          </div>
          
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#e2e8f0' }}>
              Gemini API Key <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 'normal' }}>(Optional if set in server env)</span>
            </label>
            <input 
              type="password" 
              placeholder="AIzaSy..." 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>

          <button type="submit" disabled={loading || !url} style={{ marginTop: '0.5rem' }}>
            {loading ? (
              <>
                <Loader2 size={20} className="spin" /> 
                {loadingText}
              </>
            ) : (
              'Generate Summary'
            )}
          </button>
        </form>
        
        {error && (
          <div className="animate-in" style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error-color)', borderRadius: '8px', color: '#fca5a5' }}>
            <strong>Error:</strong> {error}
          </div>
        )}
      </div>

      {summary && (
        <div className="glass-panel animate-in" style={{ padding: '2rem', animationDelay: '0.2s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Summary</h2>
            <button 
              onClick={handleCopy} 
              style={{ padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.1)', fontSize: '0.9rem' }}
            >
              {copied ? <><Check size={16} /> Copied!</> : <><Copy size={16} /> Copy to Obsidian</>}
            </button>
          </div>
          
          <div className="markdown-content">
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>
              {summary}
            </pre>
          </div>
        </div>
      )}
    </main>
  );
}
