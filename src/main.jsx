import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = 'https://url36-api.onrender.com';

function App() {
  const [memes, setMemes] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState('');
  const [showAdmin, setShowAdmin] = React.useState(false);
  const [accessCode, setAccessCode] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [caption, setCaption] = React.useState('');
  const [keywords, setKeywords] = React.useState('');
  const [tags, setTags] = React.useState('');
  const [file, setFile] = React.useState(null);
  const [message, setMessage] = React.useState('');

  async function loadMemes() {
    try {
      const response = await fetch(`${API}/api/memes`);
      if (!response.ok) throw new Error('Memes load नहीं हो पाए।');
      setMemes(await response.json());
    } catch (error) {
      setMessage(error.message || 'Server से संपर्क नहीं हो पाया।');
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { loadMemes(); }, []);

  const visibleMemes = memes.filter(m => {
    const text = [
      m.title, m.caption,
      ...(m.keywords || []),
      ...(m.tags || [])
    ].join(' ').toLowerCase();

    return text.includes(search.trim().toLowerCase());
  });

  async function uploadMeme(e) {
    e.preventDefault();

    if (!file || !accessCode.trim()) {
      setMessage('Admin Access Code और Meme image जरूरी हैं।');
      return;
    }

    setMessage('Upload हो रहा है...');

    const form = new FormData();
    form.append('image', file);
    form.append('title', title);
    form.append('caption', caption);
    form.append('keywords', keywords);
    form.append('tags', tags);

    try {
      const response = await fetch(`${API}/api/admin/memes`, {
        method: 'POST',
        headers: { 'x-admin-code': accessCode },
        body: form
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload नहीं हो पाया।');

      setMessage('Meme सफलतापूर्वक Upload हो गया!');
      setTitle('');
      setCaption('');
      setKeywords('');
      setTags('');
      setFile(null);
      document.getElementById('meme-file').value = '';
      await loadMemes();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function shareMeme(meme) {
    const url = `${location.origin}/meme/${meme.slug || meme.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: meme.title,
          text: meme.caption || meme.title,
          url
        });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      setMessage('Meme link copy हो गया!');
    }
  }

  return (
    <div>
      <header className="topbar">
        <a className="brand" href="/">URL<span>36</span></a>
        <nav><a href="#memes">Memes</a></nav>
        <button className="admin-btn" onClick={() => setShowAdmin(!showAdmin)}>
          Admin Upload
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-tag">😂 YOUR DAILY DOSE OF FUN</div>
          <h1>हँसी का असली <span>ठिकाना!</span></h1>
          <p>मजेदार Memes, Hindi Jokes और Golden Sheru की दुनिया।</p>
          <a className="primary-btn" href="#memes">Memes देखो ↓</a>
        </section>

        {showAdmin && (
          <section className="admin-panel">
            <div className="panel-heading">
              <div><small>PRIVATE ADMIN AREA</small><h2>Meme Upload</h2></div>
              <button className="close-btn" onClick={() => setShowAdmin(false)}>✕</button>
            </div>

            <form onSubmit={uploadMeme}>
              <label>Admin Access Code</label>
              <input
                type="password"
                value={accessCode}
                onChange={e => setAccessCode(e.target.value)}
                placeholder="अपना गुप्त Access Code"
                required
              />

              <label>Meme का Title (Optional)</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="जैसे: जब दोस्त उधार मांगे..."
              />

              <label>Caption (Optional)</label>
              <textarea
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="Meme के बारे में लिखें..."
              />

              <label>Keywords (comma से अलग करें)</label>
              <input
                value={keywords}
                onChange={e => setKeywords(e.target.value)}
                placeholder="funny, sheru, hindi comedy"
              />

              <label>Tags (Optional)</label>
              <input
                value={tags}
                onChange={e => setTags(e.target.value)}
                placeholder="comedy, viral, animal meme"
              />

              <label>Meme Image</label>
              <input
                id="meme-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={e => setFile(e.target.files?.[0] || null)}
                required
              />

              <button className="primary-btn upload-btn" type="submit">
                Upload Meme
              </button>
              {message && <p className="status">{message}</p>}
            </form>
          </section>
        )}

        <section id="memes" className="memes-section">
          <div className="section-title">
            <div><small>FRESH & FUNNY</small><h2>Latest Memes</h2></div>
            <span>{visibleMemes.length} Memes</span>
          </div>

          <div className="search-box">
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="🔍 Meme को Keyword, Title या Caption से खोजें..."
            />
          </div>

          {loading ? (
            <p className="empty">Memes लोड हो रहे हैं...</p>
          ) : visibleMemes.length === 0 ? (
            <div className="empty">
              <div>🤣</div>
              <h3>{search ? 'कोई Meme नहीं मिला!' : 'अभी Memes नहीं हैं!'}</h3>
              <p>{search ? 'दूसरा Keyword डालकर खोजें।' : 'जल्द ही यहाँ मजेदार Memes दिखाई देंगे।'}</p>
            </div>
          ) : (
            <div className="meme-grid">
              {visibleMemes.map(m => (
                <article className="meme-card" key={m.id}>
                  <img src={m.image_url} alt={m.title} loading="lazy" />
                  <div className="meme-info">
                    <h3>{m.title}</h3>
                    <p>{m.caption}</p>
                    <div className="meme-actions">
                      <button onClick={() => shareMeme(m)}>↗ Share</button>
                      <a href={m.image_url} download target="_blank" rel="noreferrer">
                        ↓ Download
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        <a className="brand" href="/">URL<span>36</span></a>
        <p>Memes बांटो, हँसी फैलाओ ❤️</p>
        <div className="social-links">
          <a href="https://www.instagram.com/golden.sheru.stories?hvrq=YjR2ejkyYjd0bno5" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://www.facebook.com/share/1Vaknt8oAi/" target="_blank" rel="noreferrer">Facebook</a>
          <a href="https://youtube.com/@golden.sheru.stories?si=yLDFsM-b_vTDW1FN" target="_blank" rel="noreferrer">YouTube</a>
        </div>
        <small>© {new Date().getFullYear()} URL36. All rights reserved.</small>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
