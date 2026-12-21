import Home from './components/Home';
import RoomPage from './components/RoomPage';
import { useHashRoute } from './hooks/useHashRoute';

export default function App() {
  const route = useHashRoute();
  return (
    <main className="app">
      {route.name === 'room' ? <RoomPage key={route.code} code={route.code} /> : <Home />}
      <footer className="footer">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </main>
  );
}
