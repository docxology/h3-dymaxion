import { useState } from 'react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { Map } from './components/Map'
import { MapControls } from './components/MapControls'
import { MapState, DEFAULT_MAP_STATE } from './types'

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
  },
})

function App() {
  const [mapState, setMapState] = useState<MapState>(DEFAULT_MAP_STATE)

  const handleMapStateChange = (newState: Partial<MapState>) => {
    setMapState(prevState => ({
      ...prevState,
      ...newState
    }))
  }

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <div style={{ width: '100vw', height: '100vh' }}>
        <Map
          initialState={mapState}
          onStateChange={handleMapStateChange}
        />
      </div>
    </ThemeProvider>
  )
}

export default App
