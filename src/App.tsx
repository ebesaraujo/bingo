import { HashRouter, Route, Routes } from 'react-router-dom';
import { GameProvider } from './context/GameContext';
import { HomePage } from './pages/HomePage';
import { MesaPage } from './pages/MesaPage';
import { PlayerPage } from './pages/PlayerPage';

export default function App() {
  return (
    <GameProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/mesa" element={<MesaPage />} />
          <Route path="/jogador/:id/:mode/:body" element={<PlayerPage />} />
          <Route path="/jogador/:payload" element={<PlayerPage />} />
          <Route path="/jogador" element={<PlayerPage />} />
        </Routes>
      </HashRouter>
    </GameProvider>
  );
}
