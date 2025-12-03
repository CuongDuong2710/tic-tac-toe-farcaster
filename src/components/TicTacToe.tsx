'use client';

import { useState, useEffect, useCallback } from 'react';
import { Trophy, RotateCcw, Share2, Wallet } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sdk } from '@farcaster/miniapp-sdk';

type Player = 'X' | 'O';
type Difficulty = 'easy' | 'medium' | 'hard';
type GameState = 'playing' | 'won' | 'draw';

interface TicTacToeProps {
    onGameEnd?: (winner: Player | 'draw') => void;
}

export default function TicTacToe({ onGameEnd }: TicTacToeProps) {
    const [board, setBoard] = useState<(Player | null)[]>(Array(9).fill(null));
    const [isXNext, setIsXNext] = useState(true); // Player is always X
    const [gameState, setGameState] = useState<GameState>('playing');
    const [winner, setWinner] = useState<Player | null>(null);
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [isComputerTurn, setIsComputerTurn] = useState(false);
    const [scores, setScores] = useState({ player: 0, computer: 0, draws: 0 });

    const checkWinner = useCallback((squares: (Player | null)[]) => {
        const lines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
            [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
            [0, 4, 8], [2, 4, 6]             // Diagonals
        ];

        for (const [a, b, c] of lines) {
            if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
                return squares[a];
            }
        }
        return null;
    }, []);

    const getBestMove = useCallback((squares: (Player | null)[], depth: number, isMaximizing: boolean): number => {
        const result = checkWinner(squares);
        if (result === 'O') return 10 - depth;
        if (result === 'X') return depth - 10;
        if (!squares.includes(null)) return 0;

        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (!squares[i]) {
                    squares[i] = 'O';
                    const score = getBestMove(squares, depth + 1, false);
                    squares[i] = null;
                    bestScore = Math.max(score, bestScore);
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 9; i++) {
                if (!squares[i]) {
                    squares[i] = 'X';
                    const score = getBestMove(squares, depth + 1, true);
                    squares[i] = null;
                    bestScore = Math.min(score, bestScore);
                }
            }
            return bestScore;
        }
    }, [checkWinner]);

    const makeComputerMove = useCallback(() => {
        if (gameState !== 'playing') return;

        const availableMoves = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null) as number[];

        if (availableMoves.length === 0) return;

        let moveIndex: number;

        if (difficulty === 'easy') {
            // Random move
            moveIndex = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        } else if (difficulty === 'medium') {
            // 50% chance of best move, 50% random
            if (Math.random() > 0.5) {
                moveIndex = availableMoves[Math.floor(Math.random() * availableMoves.length)];
            } else {
                // Find best move
                let bestScore = -Infinity;
                moveIndex = availableMoves[0];
                for (const move of availableMoves) {
                    const newBoard = [...board];
                    newBoard[move] = 'O';
                    const score = getBestMove(newBoard, 0, false);
                    if (score > bestScore) {
                        bestScore = score;
                        moveIndex = move;
                    }
                }
            }
        } else {
            // Hard - Minimax (Unbeatable)
            let bestScore = -Infinity;
            moveIndex = availableMoves[0];
            for (const move of availableMoves) {
                const newBoard = [...board];
                newBoard[move] = 'O';
                const score = getBestMove(newBoard, 0, false);
                if (score > bestScore) {
                    bestScore = score;
                    moveIndex = move;
                }
            }
        }

        const newBoard = [...board];
        newBoard[moveIndex] = 'O';
        setBoard(newBoard);
        setIsXNext(true);
        setIsComputerTurn(false);

        const gameWinner = checkWinner(newBoard);
        if (gameWinner) {
            setGameState('won');
            setWinner(gameWinner);
            setScores(prev => ({ ...prev, computer: prev.computer + 1 }));
            if (onGameEnd) onGameEnd(gameWinner);
        } else if (!newBoard.includes(null)) {
            setGameState('draw');
            setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
            if (onGameEnd) onGameEnd('draw');
        }
    }, [board, difficulty, gameState, checkWinner, getBestMove, onGameEnd]);

    useEffect(() => {
        if (!isXNext && gameState === 'playing') {
            setIsComputerTurn(true);
            const timer = setTimeout(makeComputerMove, 500); // Delay for better UX
            return () => clearTimeout(timer);
        }
    }, [isXNext, gameState, makeComputerMove]);

    const handleClick = (index: number) => {
        if (board[index] || gameState !== 'playing' || isComputerTurn) return;

        const newBoard = [...board];
        newBoard[index] = 'X';
        setBoard(newBoard);
        setIsXNext(false);

        const gameWinner = checkWinner(newBoard);
        if (gameWinner) {
            setGameState('won');
            setWinner(gameWinner);
            setScores(prev => ({ ...prev, player: prev.player + 1 }));
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            });
            if (onGameEnd) onGameEnd(gameWinner);
        } else if (!newBoard.includes(null)) {
            setGameState('draw');
            setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
            if (onGameEnd) onGameEnd('draw');
        }
    };

    const resetGame = () => {
        setBoard(Array(9).fill(null));
        setIsXNext(true);
        setGameState('playing');
        setWinner(null);
        setIsComputerTurn(false);
    };

    const shareOnFarcaster = () => {
        const text = `I just beat the AI on ${difficulty} mode in Tic Tac Toe! 🎮\n\nScore: ${scores.player}-${scores.computer}\n\nCan you beat me?`;
        const url = `https://warpcast.com/~/compose?text=${encodeURIComponent(text)}&embeds[]=${encodeURIComponent(window.location.origin)}`;
        window.open(url, '_blank');
    };

    const handleMintNFT = async () => {
        try {
            const provider = await sdk.wallet.getEthereumProvider();
            if (!provider) {
                alert('Please connect your Farcaster wallet first');
                return;
            }

            const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[];
            if (!accounts || accounts.length === 0) {
                alert('No wallet account found');
                return;
            }

            // Switch to Base network (8453)
            try {
                await provider.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: '0x2105' }],
                });
            } catch (error) {
                console.log('Network switch error:', error);
            }

            // Use the same contract address as Flappy Bird for now, or a new one if provided
            const contractAddress = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS;
            if (!contractAddress) {
                alert('NFT Contract address not configured');
                return;
            }

            // Generate session ID and other params
            const sessionId = `0x${Date.now().toString(16)}${Math.floor(Math.random() * 1000000).toString(16).padStart(8, '0')}`;
            const score = 1; // 1 win
            const gameTime = Math.floor(Date.now() / 1000);
            const jumps = 0; // Not applicable for Tic Tac Toe, but keeping for compatibility if reusing contract

            // mintFlappyBirdNFT(bytes32,uint256,uint256,uint256) - reusing same function signature for simplicity if reusing contract
            // Or we can assume a generic mint function. Let's stick to the raw transaction for now as requested.
            const functionSelector = '0x3559e625';
            const encodedData = `${functionSelector}${sessionId.slice(2).padStart(64, '0')}${score.toString(16).padStart(64, '0')}${gameTime.toString(16).padStart(64, '0')}${jumps.toString(16).padStart(64, '0')}`;

            const txHash = await provider.request({
                method: 'eth_sendTransaction',
                params: [{
                    to: contractAddress,
                    from: accounts[0],
                    value: '0x5AF3107A4000', // 0.0001 ETH
                    data: encodedData,
                }],
            });

            alert(`Transaction submitted! Hash: ${txHash}`);
        } catch (error: any) {
            console.error('Minting error:', error);
            alert(`Minting failed: ${error.message}`);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-4">
            {/* Header & Score */}
            <div className="w-full mb-8">
                <div className="flex justify-between items-center mb-4">
                    <div className="text-center">
                        <p className="text-sm text-gray-500">You (X)</p>
                        <p className="text-2xl font-bold text-blue-600">{scores.player}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500">Draws</p>
                        <p className="text-xl font-bold text-gray-600">{scores.draws}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500">AI (O)</p>
                        <p className="text-2xl font-bold text-red-600">{scores.computer}</p>
                    </div>
                </div>

                {/* Difficulty Selector */}
                <div className="flex justify-center space-x-2 mb-6">
                    {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => (
                        <button
                            key={level}
                            onClick={() => { setDifficulty(level); resetGame(); }}
                            className={`px-4 py-1 rounded-full text-sm font-medium transition-colors ${difficulty === level
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                        >
                            {level.charAt(0).toUpperCase() + level.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Game Board */}
            <div className="grid grid-cols-3 gap-3 mb-8 bg-gray-200 p-3 rounded-xl">
                {board.map((cell, index) => (
                    <button
                        key={index}
                        onClick={() => handleClick(index)}
                        disabled={!!cell || gameState !== 'playing' || isComputerTurn}
                        className={`w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-lg flex items-center justify-center text-4xl font-bold shadow-sm transition-all ${!cell && gameState === 'playing' && !isComputerTurn ? 'hover:bg-gray-50' : ''
                            } ${cell === 'X' ? 'text-blue-500' : 'text-red-500'
                            }`}
                    >
                        {cell}
                    </button>
                ))}
            </div>

            {/* Game Over State */}
            {gameState !== 'playing' && (
                <div className="text-center animate-fade-in">
                    <h2 className="text-2xl font-bold mb-4 text-gray-800">
                        {gameState === 'draw' ? "It's a Draw!" : winner === 'X' ? "You Won! 🎉" : "AI Won! 🤖"}
                    </h2>

                    <div className="flex flex-col space-y-3 w-full max-w-xs mx-auto">
                        <button
                            onClick={resetGame}
                            className="flex items-center justify-center space-x-2 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors"
                        >
                            <RotateCcw size={20} />
                            <span>Play Again</span>
                        </button>

                        {winner === 'X' && (
                            <>
                                <button
                                    onClick={shareOnFarcaster}
                                    className="flex items-center justify-center space-x-2 w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors"
                                >
                                    <Share2 size={20} />
                                    <span>Share Victory</span>
                                </button>

                                <button
                                    onClick={handleMintNFT}
                                    className="flex items-center justify-center space-x-2 w-full py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-xl font-bold transition-colors"
                                >
                                    <Wallet size={20} />
                                    <span>Mint Victory NFT</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Status Message */}
            {gameState === 'playing' && (
                <div className="text-gray-600 font-medium animate-pulse">
                    {isComputerTurn ? "AI is thinking..." : "Your turn"}
                </div>
            )}
        </div>
    );
}
