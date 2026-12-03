import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import GiftIntro from '../components/GiftIntro';
import LivingCinemaBackground from '../components/LivingCinemaBackground';
import FloatingPetals from '../components/FloatingPetals';
import Navbar from '../components/Navbar';
import HeroIntro from '../components/HeroIntro';
import DistanceBridgeCard from '../components/DistanceBridgeCard';
import WiamMediaCarousel from '../components/WiamMediaCarousel';
import MemoryGallery from '../components/MemoryGallery';
import CoupleCorner from '../components/CoupleCorner';
import InsideJokesBoard from '../components/InsideJokesBoard';
import PlaylistSection from '../components/PlaylistSection';
import GamesHub from '../components/GamesHub';
import FinalLetter from '../components/FinalLetter';
import FooterAndSecret from '../components/FooterAndSecret';
import KawaiiMascot from '../components/KawaiiMascot';
import SecretChatPanel from '../components/SecretChatPanel';
import CuteCursor from '../components/CuteCursor';

export default function HomePage() {
  const [showIntro, setShowIntro] = useState(true);
  const [bgMode, setBgMode] = useState('digital');
  const [openSecretChat, setOpenSecretChat] = useState(false);
  const [cuteCursor, setCuteCursor] = useState(true);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <CuteCursor enabled={cuteCursor} />

      <AnimatePresence>
        {showIntro && <GiftIntro key="gift-intro" onFinish={() => setShowIntro(false)} />}
      </AnimatePresence>

      <LivingCinemaBackground mode={bgMode} />
      <FloatingPetals />

      <Navbar
        bgMode={bgMode}
        onToggleBgMode={() => setBgMode((m) => (m === 'digital' ? 'calm' : 'digital'))}
        onOpenSecretChat={() => setOpenSecretChat(true)}
        cuteCursor={cuteCursor}
        onToggleCuteCursor={() => setCuteCursor((c) => !c)}
      />

      <main className="relative z-10">
        <HeroIntro />
        <DistanceBridgeCard />
        <WiamMediaCarousel />
        <MemoryGallery />
        <CoupleCorner />
        <InsideJokesBoard />
        <PlaylistSection />
        <GamesHub />
        <FinalLetter />
      </main>

      <div className="relative z-10">
        <FooterAndSecret
          onReplayIntro={() => {
            window.scrollTo({ top: 0 });
            setShowIntro(true);
          }}
        />
      </div>

      <SecretChatPanel
        externalOpen={openSecretChat}
        onCloseExternal={() => setOpenSecretChat(false)}
      />

      <KawaiiMascot />
    </div>
  );
}
