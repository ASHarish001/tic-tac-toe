import { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CssBaseline,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  ThemeProvider,
  Typography,
  createTheme,
} from '@mui/material'
import { loginWithGoogle } from './firebase'

const BOARD_SIZE = 9
const SESSION_STORAGE_KEY = 'ttt-user-session'
const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function getWinner(cells) {
  for (const [a, b, c] of WINNING_LINES) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return cells[a]
    }
  }
  return null
}

function Square({ value, onClick, isDisabled }) {
  return (
    <Button
      onClick={onClick}
      disabled={isDisabled}
      variant="outlined"
      sx={{
        minWidth: 0,
        width: { xs: 84, sm: 96, md: 110 },
        height: { xs: 84, sm: 96, md: 110 },
        borderRadius: 2.5,
        fontSize: { xs: '1.9rem', sm: '2.2rem' },
        fontWeight: 700,
        color: 'text.primary',
      }}
    >
      {value}
    </Button>
  )
}

function LoginPage({ onLogin, isLoading }) {
  const [error, setError] = useState('')

  async function handleGoogleSignIn() {
    setError('')
    try {
      const user = await loginWithGoogle()
      onLogin({ name: user.displayName || user.email, email: user.email, uid: user.uid })
    } catch (err) {
      setError('Google sign-in failed: ' + err.message)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100svh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
      }}
    >
      <Paper elevation={4} sx={{ width: 'min(420px, 100%)', borderRadius: 3, p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h4" fontWeight={700}>
            Tic-Tac-Toe
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Sign in with Google to play online with friends and family.
          </Typography>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Button
            variant="contained"
            size="large"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={20} /> : null}
          >
            {isLoading ? 'Signing in...' : 'Sign in with Google'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

function MatchSetupPage({ playerXName, onStartMatch, onLogout }) {
  const [playerOName, setPlayerOName] = useState('')
  const [error, setError] = useState('')

  function handleStart() {
    const name = playerOName.trim()

    if (!name) {
      setError('Please enter opponent name.')
      return
    }

    if (name.toLowerCase() === playerXName.toLowerCase()) {
      setError('Opponent name should be different.')
      return
    }

    setError('')
    onStartMatch({ X: playerXName, O: name })
  }

  return (
    <Box sx={{ minHeight: '100svh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper elevation={4} sx={{ width: 'min(420px, 100%)', borderRadius: 3, p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h4" fontWeight={700}>
            Quick Match
          </Typography>
          <Typography color="text.secondary">
            Player X: {playerXName}
          </Typography>

          <TextField
            label="Opponent Name"
            value={playerOName}
            onChange={(e) => setPlayerOName(e.target.value)}
            placeholder="e.g. Sam"
            fullWidth
          />

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Button variant="contained" size="large" onClick={handleStart} fullWidth>
            Start Game
          </Button>

          <Button variant="text" onClick={onLogout} fullWidth>
            Log Out
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

function GamePage({ players, onLogout }) {
  const [cells, setCells] = useState(Array(BOARD_SIZE).fill(null))
  const [nextTurn, setNextTurn] = useState('X')
  const [winner, setWinner] = useState(null)

  const statusText = useMemo(() => {
    if (winner === 'draw') {
      return 'Draw game'
    }
    if (winner) {
      return `Winner: ${players[winner]} (${winner})`
    }
    if (cells.every(Boolean)) {
      return 'Draw game'
    }
    return `Next turn: ${players[nextTurn]} (${nextTurn})`
  }, [cells, winner, nextTurn, players])

  const isBoardFull = cells.every(Boolean)

  function handleSquareClick(index) {
    if (cells[index] || winner) {
      return
    }

    const newCells = [...cells]
    newCells[index] = nextTurn

    const newWinner = getWinner(newCells)
    const isFull = newCells.every(Boolean)

    setCells(newCells)

    if (newWinner) {
      setWinner(newWinner)
    } else if (isFull) {
      setWinner('draw')
    } else {
      setNextTurn(nextTurn === 'X' ? 'O' : 'X')
    }
  }

  function handleRestart() {
    setCells(Array(BOARD_SIZE).fill(null))
    setNextTurn('X')
    setWinner(null)
  }

  return (
    <Box
      sx={{
        minHeight: '100svh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        p: 2,
      }}
    >
      <Paper elevation={4} sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: 3 }}>
        <Stack spacing={2.5} alignItems="center">
          <Typography variant="h4" fontWeight={700}>
            Tic-Tac-Toe
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center">
            <Typography variant="body1" color="text.primary" fontWeight={500}>
              {players.X} (X) vs {players.O} (O)
            </Typography>
            <Button variant="outlined" onClick={onLogout}>
              Log Out
            </Button>
          </Stack>

          <Typography variant="h6" color="text.primary" fontWeight={600}>
            {statusText}
          </Typography>

          <Box
            role="grid"
            aria-label="Tic-Tac-Toe board"
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, auto)',
              gap: 1.2,
            }}
          >
            {cells.map((cell, index) => (
              <Square
                key={index}
                value={cell}
                isDisabled={Boolean(cell) || Boolean(winner)}
                onClick={() => handleSquareClick(index)}
              />
            ))}
          </Box>

          <Button variant="contained" onClick={handleRestart} fullWidth>
            {winner || isBoardFull ? 'Play Again' : 'Restart Game'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#4285F4',
    },
    secondary: {
      main: '#34A853',
    },
    background: {
      default: '#F8F9FA',
      paper: '#FFFFFF',
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: 'Google Sans, Product Sans, Segoe UI, Roboto, sans-serif',
  },
})

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!saved) return null
    try {
      return JSON.parse(saved)
    } catch {
      return null
    }
  })
  const [players, setPlayers] = useState(null)

  const loading = false
  const error = ''

  async function handleLogin(nextUser) {
    setUser(nextUser)
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser))
  }

  function handleStartMatch(nextPlayers) {
    setPlayers(nextPlayers)
  }

  async function handleLogout() {
    setUser(null)
    setPlayers(null)
    localStorage.removeItem(SESSION_STORAGE_KEY)
  }

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ minHeight: '100svh', display: 'grid', placeItems: 'center' }}>
          <CircularProgress />
        </Box>
      </ThemeProvider>
    )
  }

  if (error) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ minHeight: '100svh', display: 'grid', placeItems: 'center', p: 2 }}>
          <Alert severity="error">{error}</Alert>
        </Box>
      </ThemeProvider>
    )
  }

  if (!user) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LoginPage onLogin={handleLogin} isLoading={loading} />
      </ThemeProvider>
    )
  }

  if (!players) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <MatchSetupPage
          playerXName={user.name}
          onStartMatch={handleStartMatch}
          onLogout={handleLogout}
        />
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GamePage players={players} onLogout={handleLogout} />
    </ThemeProvider>
  )
}

export default App
