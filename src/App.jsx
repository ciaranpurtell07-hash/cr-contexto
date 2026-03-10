import React, { useState, useEffect, useRef } from 'react';
import rawData from './data.json';
import { HelpCircle, ChevronDown } from 'lucide-react';
import confetti from 'canvas-confetti';

const TOTAL_CARDS = rawData.cards.length;

function App() {
    const [targetId, setTargetId] = useState(null);
    const [guesses, setGuesses] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const [gameId, setGameId] = useState(1);
    const [isWon, setIsWon] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const inputRef = useRef(null);
    const audioRef = useRef(null);

    useEffect(() => {
        // Pick a random target on mount
        startNewGame();
    }, []);

    const showToast = (message) => {
        setToastMessage(message);
        setTimeout(() => setToastMessage(''), 2500);
    };

    const startNewGame = () => {
        const randomCard = rawData.cards[Math.floor(Math.random() * rawData.cards.length)];
        setTargetId(randomCard.id);
        setGuesses([]);
        setSearchQuery('');
        setShowDropdown(false);
        setIsWon(false);
        setGameId(prev => prev + 1);
    };

    const getRank = (guessId) => {
        if (String(guessId) === String(targetId)) return 1;
        const targetRankings = rawData.rankings[targetId];

        // Ensure both are strings when comparing since Object.keys turns numbers to strings
        const index = targetRankings.findIndex(id => String(id) === String(guessId));

        // If not found in rankings (shouldn't happen), return max rank
        if (index === -1) return TOTAL_CARDS;

        return index + 2; // index 0 is rank 2
    };

    const handleGuess = (card) => {
        if (guesses.find(g => g.id === card.id)) {
            setSearchQuery('');
            setShowDropdown(false);
            showToast(`You already guessed ${card.name}!`);
            return; // already guessed
        }

        // Play the satisfying clacky sound on a fresh guess via the DOM element
        if (audioRef.current) {
            audioRef.current.volume = 0.5;
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(err => console.log('Audio playback blocked:', err));
        }

        const rank = getRank(card.id);
        const newGuess = { ...card, rank };

        // Sort guesses by rank (lowest rank first)
        const newGuesses = [...guesses, newGuess].sort((a, b) => a.rank - b.rank);
        setGuesses(newGuesses);
        setSearchQuery('');
        setShowDropdown(false);
        inputRef.current?.focus();

        if (rank === 1) {
            setIsWon(true);
            triggerWinConfetti();
        }
    };

    const triggerWinConfetti = () => {
        const duration = 3000;
        const end = Date.now() + duration;

        const frame = () => {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#ff3b3b', '#1fa5ff', '#ffd700'],
                zIndex: -10
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#ff3b3b', '#1fa5ff', '#ffd700'],
                zIndex: -10
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        };
        frame();
    };

    const filteredCards = rawData.cards
        .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => {
            const query = searchQuery.toLowerCase();
            const aStarts = a.name.toLowerCase().startsWith(query);
            const bStarts = b.name.toLowerCase().startsWith(query);

            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return a.name.localeCompare(b.name);
        })
        .slice(0, 10);

    const getRankClass = (rank) => {
        if (rank === 1) return 'rank-target';
        if (rank <= TOTAL_CARDS * 0.1) return 'rank-near';
        if (rank <= TOTAL_CARDS * 0.4) return 'rank-mid';
        return 'rank-far';
    };

    return (
        <div className="app-container">
            {/* Audio element mounted to DOM to appease browser policies */}
            <audio ref={audioRef} src="/click.mp3" preload="auto" />

            <header className="header">
                <h1 className="title">Contexto Royale</h1>
                <div className="stats-bar">
                    <span>GAME: #{gameId}</span>
                    <span>GUESSES: {guesses.length}</span>
                </div>
            </header>

            <div className="search-section">
                {!isWon ? (
                    <div className="search-input-wrapper">
                        <input
                            ref={inputRef}
                            type="text"
                            name="card-search"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck="false"
                            className="search-input"
                            placeholder="type a card name"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setShowDropdown(true);
                            }}
                            onFocus={() => setShowDropdown(true)}
                        />
                        {showDropdown && searchQuery && (
                            <div className="autocomplete-dropdown">
                                {filteredCards.map((card) => (
                                    <div
                                        key={card.id}
                                        className="autocomplete-item"
                                        onClick={() => handleGuess(card)}
                                    >
                                        {card.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: 'var(--secondary)', borderRadius: '6px' }}>
                        <h2 style={{ color: '#2ecc71', marginBottom: '1rem' }}>You found it!</h2>
                        <button
                            onClick={startNewGame}
                            style={{
                                padding: '0.75rem 1.5rem',
                                backgroundColor: 'var(--accent)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                            }}
                        >
                            Play Again
                        </button>
                    </div>
                )}
            </div>

            <div className="guesses-section">
                {guesses.length === 0 && !isWon && (
                    <div className="info-panel">
                        <h3><HelpCircle size={20} /> How to play</h3>
                        <p>Find the secret Clash Royale card. You have unlimited guesses.</p>
                        <p>Cards are sorted by a similarity algorithm based on attributes like Elixir Cost, Rarity, and Type.</p>
                        <p>After submitting a card, you will see its position. The secret card is number 1.</p>
                    </div>
                )}

                {guesses.map((guess) => (
                    <div key={guess.id} className={`guess-card ${getRankClass(guess.rank)}`}>
                        <span className="guess-name">{guess.name}</span>
                        <span className="guess-rank">{guess.rank}</span>
                    </div>
                ))}
            </div>

            {/* Toast Notification for duplicate guesses */}
            <div className={`toast-message ${toastMessage ? 'show' : ''}`}>
                {toastMessage}
            </div>
        </div>
    );
}

export default App;
