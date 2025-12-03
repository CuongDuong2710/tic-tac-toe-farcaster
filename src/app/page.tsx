'use client';

import { useEffect, useState } from 'react';
import TicTacToe from '@/components/TicTacToe';
import { sdk } from '@farcaster/miniapp-sdk';

export default function Home() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initSdk = async () => {
      try {
        await sdk.actions.ready();
        setIsReady(true);
      } catch (error) {
        console.error('Failed to initialize SDK:', error);
        setIsReady(true); // Still show app even if SDK fails (e.g. in browser)
      }
    };
    initSdk();
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Tic Tac Toe</h1>
          <p className="text-gray-600">Play against AI & Mint NFT on Win!</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <TicTacToe />
        </div>

        <div className="text-center text-sm text-gray-500">
          <p>Built on Base 🔵</p>
        </div>
      </div>
    </main>
  );
}
