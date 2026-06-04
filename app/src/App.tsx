import Game from './components/Game'
import './styles/index.css'

// Apply saved theme before first render to avoid flash
document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') ?? 'light');

function App() {
  return <Game />
}

export default App
