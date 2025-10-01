import { useState } from 'react'

const Sidebar = ({
  visible,
  onAddSquare,
  onRemoveSquare,
  selectedSquareId,
  currentEffect,
  onEffectChange
}) => {
  const effects = [
    { id: 'rainbow', name: 'Rainbow', description: 'Colorful animated rainbow effect' },
    { id: 'waves', name: 'Waves', description: 'Concentric wave animations' },
    { id: 'particles', name: 'Particles', description: '60 floating particles with smooth movement' },
    { id: 'bouncing', name: 'Bouncing', description: '25 particles that bounce off square borders' },
    { id: 'audioWaves', name: 'Audio Waves', description: 'Sine wave traveling left to right, speed responds to audio frequency' },
    { id: 'plasma', name: 'Plasma', description: 'Flowing organic color patterns like liquid plasma' },
    { id: 'starfield', name: 'Starfield', description: '3D star field with twinkling stars moving toward you' },
    { id: 'circuit', name: 'Circuit', description: 'Animated circuit board with glowing components and traces' },
    { id: 'gradient', name: 'Gradient', description: 'Animated color gradient' }
  ]

  if (!visible) return null

  return (
    <div className="absolute right-0 top-0 h-full w-80 bg-gray-900 text-white shadow-lg z-10 transform transition-transform duration-300">
      {/* Fixed Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Projection Controls</h2>
          <div className="text-sm text-gray-400">
            'N' to toggle • 'C' to hide UI
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 max-h-[calc(100vh-80px)]">
        {/* Square Controls */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Square Management</h3>
          <div className="space-y-3">
            <button
              onClick={onAddSquare}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Add Square (Default: 200x100px)
            </button>

            <button
              onClick={onRemoveSquare}
              disabled={!selectedSquareId}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Remove Selected Square
            </button>
          </div>

          {selectedSquareId && (
            <div className="mt-3 p-3 bg-gray-800 rounded-lg">
              <p className="text-sm text-green-400">✓ Square selected</p>
              <p className="text-xs text-gray-400 mt-1">
                Drag corners to reshape • Click middle to move whole square
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Press 'C' to hide outlines and see only animations
              </p>
              <p className="text-xs text-yellow-400 mt-1">
                Audio Waves effect requires microphone permission
              </p>
            </div>
          )}
        </div>

        {/* Effect Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Visual Effects</h3>
          <div className="space-y-2">
            {effects.map(effect => (
              <label
                key={effect.id}
                className={`flex items-start p-3 rounded-lg cursor-pointer transition-colors duration-200 ${
                  currentEffect === effect.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <input
                  type="radio"
                  name="effect"
                  value={effect.id}
                  checked={currentEffect === effect.id}
                  onChange={(e) => onEffectChange(e.target.value)}
                  className="mt-1 mr-3"
                />
                <div>
                  <div className="font-medium">{effect.name}</div>
                  <div className="text-sm opacity-75">{effect.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Sidebar
