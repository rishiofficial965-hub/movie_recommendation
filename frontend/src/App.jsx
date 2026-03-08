import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, Film, X, Play, Info, Plus, ThumbsUp, ChevronDown } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000';

// Generate a stable match % per movie (no re-renders)
const getMatchPct = (title) => {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
  return (Math.abs(hash) % 16) + 82;
};

function App() {
  const [searchTerm, setSearchTerm]       = useState('');
  const [moviesList, setMoviesList]       = useState([]);
  const [filteredMovies, setFilteredMovies] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [heroMetadata, setHeroMetadata]   = useState(null);
  const [loading, setLoading]             = useState(false);
  const [showDropdown, setShowDropdown]   = useState(false);
  const [error, setError]                 = useState(null);
  const [navScrolled, setNavScrolled]     = useState(false);
  const dropdownRef = useRef(null);

  
  useEffect(() => {
    fetchMoviesList();

    const onScroll = () => setNavScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);

    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  
  const fetchMoviesList = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/movies`);
      setMoviesList(res.data);
    } catch {
      setError('Failed to connect to backend. Is the server running?');
    }
  };

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    setError(null);
    if (val.length > 1) {
      setFilteredMovies(moviesList.filter(m => m.toLowerCase().includes(val.toLowerCase())).slice(0, 8));
      setShowDropdown(true);
    } else {
      setFilteredMovies([]);
      setShowDropdown(false);
    }
  };

  const getRecommendations = async (movieName) => {
    setLoading(true);
    setShowDropdown(false);
    setSearchTerm(movieName);
    setError(null);
    try {
      const res = await axios.get(`${API_BASE_URL}/recommend/${encodeURIComponent(movieName)}`);
      setRecommendations(res.data.recommendations);
      setHeroMetadata(res.data.hero_metadata);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Could not get recommendations. Please try another title.');
    } finally {
      setLoading(false);
    }
  };

  
  return (
    <div className="app-wrapper">

      {}
      <nav className={`nav-bar ${navScrolled ? 'scrolled' : ''}`}>
        <div className="logo">MOVIEMIND</div>
        <div className="nav-right">
          <span className="nav-tag">Discover</span>
          <span className="nav-tag">Top Rated</span>
          <span className="nav-tag">My List</span>
        </div>
      </nav>

      {}
      <section className="hero-section">
        <div
          className="hero-bg-image"
          style={{
            backgroundImage: heroMetadata?.backdrop_url
              ? `url(${heroMetadata.backdrop_url})`
              : `url(https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop)`
          }}
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            AI Recommended
          </div>
          <h1 className="hero-title">
            {searchTerm ? searchTerm : 'Discover What\nto Watch Next'}
          </h1>
          <p className="hero-subtitle">
            {recommendations.length > 0
              ? `Based on "${searchTerm}", our engine surfaced ${recommendations.length} tailored picks you'll love.`
              : 'A personalized recommender powered by content-based machine learning. Find your next obsession.'}
          </p>
          <div className="hero-actions">
            <button className="btn btn-play">
              <Play size={20} fill="black" /> Play
            </button>
            <button className="btn btn-info">
              <Info size={20} /> More Info
            </button>
          </div>
        </div>
      </section>

      {}
      <section className="search-section">
        <div className="search-inner">
          <div className="search-heading-row">
            <div className="search-icon-circle">
              <Search size={16} color="var(--red)" strokeWidth={2.5} />
            </div>
            <h2 className="search-heading">Find Your Next Favorite</h2>
          </div>
          <p className="search-subheading">Type a title you've enjoyed and we'll handle the rest</p>
          <div className="search-bar" ref={dropdownRef}>
            <div className="search-input-wrapper">
              <Search size={18} color="var(--text-3)" strokeWidth={2.5} />
              <input
                type="text"
                className="search-input"
                placeholder="e.g. Breaking Bad, Parasite, Inception…"
                value={searchTerm}
                onChange={handleSearch}
              />
              {searchTerm && (
                <X
                  size={16}
                  color="var(--text-3)"
                  style={{ cursor: 'pointer', flexShrink: 0 }}
                  onClick={() => { setSearchTerm(''); setFilteredMovies([]); setShowDropdown(false); }}
                />
              )}
            </div>

            {showDropdown && filteredMovies.length > 0 && (
              <div className="search-results">
                {filteredMovies.map((movie, i) => (
                  <div key={i} className="search-item" onClick={() => getRecommendations(movie)}>
                    <Film size={14} color="var(--text-3)" />
                    {movie}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {}
      {error && <div className="error-bar">{error}</div>}

      {}
      {loading ? (
        <div className="skeleton-grid">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="skeleton-card" style={{ animationDelay: `${i * 0.07}s` }} />
          ))}
        </div>
      ) : recommendations.length > 0 ? (
        <section className="row-section">
          <div className="row-header">
            <span className="row-title">Recommended for You</span>
            <span className="row-subtitle">See All →</span>
          </div>
          <div className="recommendations-grid">
            {recommendations.filter(m => m.poster_url).map((movie, i) => (
              <div key={i} className="movie-card" style={{ animationDelay: `${i * 0.06}s` }}>
                <div className="card-inner">
                  {}
                  <div className="poster-wrapper">
                    {movie.poster_url ? (
                      <img src={movie.poster_url} alt={movie.title} className="movie-poster" />
                    ) : (
                      <div className="poster-placeholder">
                        <Film size={28} strokeWidth={1} />
                        <span>{movie.title?.slice(0, 12)}</span>
                      </div>
                    )}
                  </div>

                  {}
                  <div className="movie-info">
                    <div className="info-action-row">
                      <button className="icon-btn play-btn"><Play size={13} fill="black" /></button>
                      <button className="icon-btn"><Plus size={14} /></button>
                      <button className="icon-btn"><ThumbsUp size={13} /></button>
                      <button className="icon-btn" style={{ marginLeft: 'auto' }}><ChevronDown size={14} /></button>
                    </div>
                    <div className="info-meta">
                      <span className="match-pct">{getMatchPct(movie.title)}% Match</span>
                      <span className="age-tag">13+</span>
                      <span>{movie.year}</span>
                      <span className="hd-tag">HD</span>
                    </div>
                    <div className="info-title">{movie.title}</div>
                    <div className="info-genre">{movie.genre}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : !error && (
        <div className="empty-state">
          <div className="empty-state-icon"><Film size={60} strokeWidth={1} /></div>
          <div className="empty-state-title">Your recommendations will appear here</div>
          <div className="empty-state-sub">Search for a movie or series above to get started</div>
        </div>
      )}

      <footer className="footer">
        <div className="footer-logo">MOVIEMIND</div>
        <div className="footer-links">
          <a href="#">About</a>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Contact</a>
          <a href="#">Help Center</a>
        </div>
        <p>© 2026 MovieMind. Built with AI-powered recommendations.</p>
      </footer>

    </div>
  );
}

export default App;
