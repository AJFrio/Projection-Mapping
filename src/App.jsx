import { useState, useEffect, useRef, useCallback } from 'react'
import ProjectionCanvas from './components/ProjectionCanvas'
import Sidebar from './components/Sidebar'
import './App.css'

function App() {
  const [sidebarVisible, setSidebarVisible] = useState(false)
  const [squares, setSquares] = useState([])
  const [selectedSquareId, setSelectedSquareId] = useState(null)
  const [currentEffect, setCurrentEffect] = useState('rainbow')

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'n' || e.key === 'N') {
        setSidebarVisible(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [])

  const addSquare = useCallback(() => {
    const newSquare = {
      id: Date.now().toString(),
      points: [
        { x: 200, y: 150 },
        { x: 300, y: 150 },
        { x: 300, y: 250 },
        { x: 200, y: 250 }
      ],
      effect: currentEffect
    }
    setSquares(prev => [...prev, newSquare])
    setSelectedSquareId(newSquare.id)
  }, [currentEffect])

  const removeSelectedSquare = useCallback(() => {
    if (selectedSquareId) {
      setSquares(prev => prev.filter(square => square.id !== selectedSquareId))
      setSelectedSquareId(null)
    }
  }, [selectedSquareId])

  const updateSquare = useCallback((id, updates) => {
    setSquares(prev => prev.map(square =>
      square.id === id ? { ...square, ...updates } : square
    ))
  }, [])

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      <ProjectionCanvas
        squares={squares}
        selectedSquareId={selectedSquareId}
        onSquareSelect={setSelectedSquareId}
        onSquareUpdate={updateSquare}
      />

      <Sidebar
        visible={sidebarVisible}
        onAddSquare={addSquare}
        onRemoveSquare={removeSelectedSquare}
        selectedSquareId={selectedSquareId}
        currentEffect={currentEffect}
        onEffectChange={setCurrentEffect}
      />
    </div>
  )
}

export default App
