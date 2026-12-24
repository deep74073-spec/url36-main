import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = 'https://url36-api.onrender.com';

function setSEO(title, description, image, url) {
  document.title = title;

  const setMeta = (selector, attribute, value) => {
    let element = document.querySelector(selector);
    if (!element) {
      element = document.createElement('meta');
      const [key, name] = attribute;
      element.setAttribute(key, name);
      document.head.appendChild(element);
    }
    element.setAttribute('content', value);
  };

  setMeta('meta[name="description"]', ['name', 'description'], description);
  setMeta('meta[property="og:title"]', ['property', 'og:title'], title);
  setMeta('meta[property="og:description"]', ['property', 'og:description'], description);
  setMeta('meta[property="og:image"]', ['property', 'og:image'], image || '');
  setMeta('meta[property="og:url"]', ['property', 'og:url'], url);
  setMeta('meta[name="twitter:card"]', ['name', 'twitter:card'], 'summary_large_image');
  setMeta('meta[name="twitter:title"]', ['name', 'twitter:title'], title);
  setMeta('meta[name="twitter:description"]', ['name', 'twitter:description'], description);
  setMeta('meta[name="twitter:image"]', ['name', 'twitter:image'], image || '');

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = url;
}

function MemeDetail({ slug }) {
  const [meme, setMeme] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;

    async function loadMeme() {
      try {
        const response = await fetch(`${API}/api/memes`);
        if (!response.ok) throw new Error('Meme load नहीं हो पाया।');

        const memes = await response.json();
        const found = memes.find(
          item => String(item.slug || item.id) === slug
        );

        if (!found) throw new Error('यह Meme नहीं मिला।');
        if (active) setMeme(found);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMeme();
    return () => { active = false; };
  }, [slug]);

  React.useEffect(() => {
    if (!meme) return;

    const description = meme.caption ||
      `${meme.title} - URL36 पर मजेदार Hindi Memes और Animal Comedy देखें।`;
    const url = `${location.origin}/meme/${encodeURIComponent(meme.slug || meme.id)}`;

    setSEO(
      `${meme.title} | Funny Hindi Meme | URL36`,
      description.slice(0, 160),
      meme.image_url,
      url
    );
  }, [meme]);

  async function share() {
    const url = location.href;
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
      alert('Meme link copy हो गया!');
    }
  }

  if (loading) return <p className="empty">Meme लोड हो रहा है...</p>;

  if (error || !meme) {
    return (
      <main className="meme-detail">
        <h1>{error || 'Meme नहीं मिला'}</h1>
        <a className="primary-btn" href="/">होम पेज पर जाएँ</a>
      </main>
    );
  }

  return (
    <div>
      <header className="topbar">
        <a className="brand" href="/">URL<span>36</span></a>
        <a href="/">← सभी Memes</a>
      </header>

      <main className="meme-detail">
        <article>
          <small>URL36 MEMES</small>
          <h1>{meme.title}</h1>
          <p>{meme.caption}</p>
          <img
            className="detail-image"
            src={meme.image_url}
            alt={meme.title}
          />
          <div className="meme-actions">
            <button onClick={share}>↗ Share Meme</button>
            <a href={meme.image_url} download target="_blank" rel="noreferrer">
              ↓ Download
            </a>
          </div>
          <p className="detail-description">
            URL36 पर और मजेदार Hindi Memes, Funny Jokes और Animal Comedy देखें।
          </p>
          <a className="primary-btn" href="/">और Memes देखें</a>
        </article>
      </main>

      <footer>
        <a className="brand" href="/">URL<span>36</span></a>
        <p>Memes बांटो, हँसी फैलाओ ❤️</p>
      </footer>
    </div>
  );
}

function HomePage() {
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
  const [selectedMeme, setSelectedMeme] = React.useState(null);

  React.useEffect(() => {
    setSEO(
      'URL36 Memes – Funny Hindi Memes, Sheru Memes & Animal Comedy',
      'Enjoy funny Hindi memes, Sheru Bhai memes, Golden Sheru comedy, entertaining animal stories and viral jokes on URL36.',
      '',
      `${location.origin}/`
    );
  }, []);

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
      m.title,
      m.caption,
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

              <label>Meme का Title</label>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="जैसे: जब दोस्त उधार मांगे..."
                required
              />

              <label>Meme Caption (Optional)</label>
              <textarea
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="इस Meme के बारे में छोटा विवरण"
              />

              <label>Keywords (Comma से अलग करें)</label>
              <input
                value={keywords}
                onChange={e => setKeywords(e.target.value)}
                placeholder="Hindi funny meme, दोस्ती, comedy"
              />

              <label>Tags (Comma से अलग करें)</label>
              <input
                value={tags}
                onChange={e => setTags(e.target.value)}
                placeholder="Hindi, Funny, Animal"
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
                  <button
                    className="meme-image-btn"
                    type="button"
                    onClick={() => setSelectedMeme(m)}
                    aria-label={`पूरी फोटो देखें: ${m.title}`}
                  >
                    <img src={m.image_url} alt={m.title} loading="lazy" />
                  </button>

                  <div className="meme-info">
                    <h3>
                      <a href={`/meme/${m.slug || m.id}`}>{m.title}</a>
                    </h3>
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

        {selectedMeme && (
          <div className="image-lightbox" onClick={() => setSelectedMeme(null)}>
            <button
              className="lightbox-close"
              type="button"
              onClick={() => setSelectedMeme(null)}
            >✕</button>
            <img
              src={selectedMeme.image_url}
              alt={selectedMeme.title}
              onClick={e => e.stopPropagation()}
            />
            <p>{selectedMeme.title}</p>
          </div>
        )}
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

function App() {
  const match = location.pathname.match(/^\/meme\/([^/]+)\/?$/);

  if (match) {
    return <MemeDetail slug={decodeURIComponent(match[1])} />;
  }

  return <HomePage />;
}

createRoot(document.getElementById('root')).render(<App />);
