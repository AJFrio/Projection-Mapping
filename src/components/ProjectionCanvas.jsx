import { useRef, useEffect, useCallback, useState } from 'react'

const ProjectionCanvas = ({
  squares,
  selectedSquareId,
  onSquareSelect,
  onSquareUpdate
}) => {
  const canvasRef = useRef(null)
  const animationFrameRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragMode, setDragMode] = useState(null) // 'corner' or 'square'
  const [draggedCorner, setDraggedCorner] = useState(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [showUI, setShowUI] = useState(true)

  const CORNER_SIZE = 8
  const CORNER_COLOR = '#ffffff'

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'c' || e.key === 'C') {
        setShowUI(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [])

  // Get mouse position relative to canvas
  const getMousePos = useCallback((e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }, [])

  // Check if mouse is over a corner
  const getCornerUnderMouse = useCallback((mousePos, square) => {
    for (let i = 0; i < square.points.length; i++) {
      const point = square.points[i]
      const dx = mousePos.x - point.x
      const dy = mousePos.y - point.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance <= CORNER_SIZE) {
        return { cornerIndex: i, point }
      }
    }
    return null
  }, [])

  // Handle mouse down
  const handleMouseDown = useCallback((e) => {
    const mousePos = getMousePos(e)

    // Check if clicking on a corner of selected square
    if (selectedSquareId) {
      const selectedSquare = squares.find(s => s.id === selectedSquareId)
      if (selectedSquare) {
        const cornerInfo = getCornerUnderMouse(mousePos, selectedSquare)
        if (cornerInfo) {
          setIsDragging(true)
          setDragMode('corner')
          setDraggedCorner(cornerInfo.cornerIndex)
          setDragOffset({
            x: mousePos.x - cornerInfo.point.x,
            y: mousePos.y - cornerInfo.point.y
          })
          return
        }

        // Check if clicking inside the square (but not on corner) for whole square dragging
        if (isPointInPolygon(mousePos, selectedSquare.points)) {
          setIsDragging(true)
          setDragMode('square')
          setDraggedCorner(null)
          // Calculate offset from center of square for smooth dragging
          const centerX = selectedSquare.points.reduce((sum, p) => sum + p.x, 0) / selectedSquare.points.length
          const centerY = selectedSquare.points.reduce((sum, p) => sum + p.y, 0) / selectedSquare.points.length
          setDragOffset({
            x: mousePos.x - centerX,
            y: mousePos.y - centerY
          })
          return
        }
      }
    }

    // Check if clicking inside any square to select it
    for (const square of squares) {
      if (isPointInPolygon(mousePos, square.points)) {
        onSquareSelect(square.id)
        return
      }
    }

    // Deselect if clicking empty space
    onSquareSelect(null)
  }, [squares, selectedSquareId, getMousePos, getCornerUnderMouse, onSquareSelect])

  // Handle mouse move
  const handleMouseMove = useCallback((e) => {
    if (!isDragging || !selectedSquareId) return

    const mousePos = getMousePos(e)
    const selectedSquare = squares.find(s => s.id === selectedSquareId)

    if (selectedSquare) {
      if (dragMode === 'corner' && draggedCorner !== null) {
        // Move only the specific corner
      const newPoints = [...selectedSquare.points]
      newPoints[draggedCorner] = {
        x: mousePos.x - dragOffset.x,
        y: mousePos.y - dragOffset.y
      }
        onSquareUpdate(selectedSquareId, { points: newPoints })
      } else if (dragMode === 'square') {
        // Move the entire square
        const centerX = selectedSquare.points.reduce((sum, p) => sum + p.x, 0) / selectedSquare.points.length
        const centerY = selectedSquare.points.reduce((sum, p) => sum + p.y, 0) / selectedSquare.points.length

        const deltaX = (mousePos.x - dragOffset.x) - centerX
        const deltaY = (mousePos.y - dragOffset.y) - centerY

        const newPoints = selectedSquare.points.map(point => ({
          x: point.x + deltaX,
          y: point.y + deltaY
        }))

      onSquareUpdate(selectedSquareId, { points: newPoints })
    }
    }
  }, [isDragging, selectedSquareId, squares, getMousePos, dragOffset, dragMode, draggedCorner, onSquareUpdate])

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setDraggedCorner(null)
    setDragMode(null)
  }, [])

  // Check if point is inside polygon using ray casting algorithm
  const isPointInPolygon = (point, polygon) => {
    let inside = false
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      if (((polygon[i].y > point.y) !== (polygon[j].y > point.y)) &&
          (point.x < (polygon[j].x - polygon[i].x) * (point.y - polygon[i].y) / (polygon[j].y - polygon[i].y) + polygon[i].x)) {
        inside = !inside
      }
    }
    return inside
  }

  // Draw square with corners
  const drawSquare = (ctx, square) => {
    const { points, effect } = square
    const isSelected = square.id === selectedSquareId

    // Draw the main shape
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y)
    }
    ctx.closePath()

    // Fill with effect
    drawEffect(ctx, points, effect)

    // Draw outline and corners only if UI is visible
    if (showUI) {
    // Draw outline
    ctx.strokeStyle = isSelected ? '#00ff00' : '#ffffff'
    ctx.lineWidth = isSelected ? 3 : 2
    ctx.stroke()

    // Draw corners
    ctx.fillStyle = CORNER_COLOR
      points.forEach((point) => {
      ctx.beginPath()
      ctx.arc(point.x, point.y, CORNER_SIZE, 0, 2 * Math.PI)
      ctx.fill()
      })
    }
  }

  // Draw animated effects within square bounds
  const drawEffect = (ctx, points, effect) => {
    // Clip to square bounds for all effects
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y)
    }
    ctx.closePath()
    ctx.clip()

    const width = Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x))
    const height = Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))
    const minX = Math.min(...points.map(p => p.x))
    const minY = Math.min(...points.map(p => p.y))

    switch (effect) {
      case 'rainbow':
        drawRainbowEffect(ctx, points, minX, minY, width, height)
        break
      case 'waves':
        drawWavesEffect(ctx, points, width, height, minX, minY)
        break
      case 'particles':
        drawParticlesEffect(ctx, points, width, height, minX, minY)
        break
      case 'bouncing':
        drawBouncingEffect(ctx, points, width, height, minX, minY)
        break
      case 'audioWaves':
        drawAudioWavesEffect(ctx, points, width, height, minX, minY)
        break
      case 'plasma':
        drawPlasmaEffect(ctx, points, width, height, minX, minY)
        break
      case 'starfield':
        drawStarfieldEffect(ctx, points, width, height, minX, minY)
        break
      case 'circuit':
        drawCircuitEffect(ctx, points, width, height, minX, minY)
        break
      case 'gradient':
        drawGradientEffect(ctx, points, minX, minY, width, height)
        break
      default:
        ctx.fillStyle = 'rgba(100, 150, 255, 0.3)'
        ctx.fill()
    }

    ctx.restore()
  }

  const drawRainbowEffect = (ctx, points, minX, minY, width, height) => {
    const time = Date.now() / 1000
    const colors = [
      `hsl(${(time * 50) % 360}, 70%, 50%)`,
      `hsl(${(time * 50 + 60) % 360}, 70%, 50%)`,
      `hsl(${(time * 50 + 120) % 360}, 70%, 50%)`,
      `hsl(${(time * 50 + 180) % 360}, 70%, 50%)`,
      `hsl(${(time * 50 + 240) % 360}, 70%, 50%)`,
      `hsl(${(time * 50 + 300) % 360}, 70%, 50%)`
    ]

    // Create triangles within the bounds
    for (let i = 0; i < points.length; i++) {
      const x1 = points[i].x
      const y1 = points[i].y
      const x2 = points[(i + 1) % points.length].x
      const y2 = points[(i + 1) % points.length].y
      const x3 = points[(i + 2) % points.length].x
      const y3 = points[(i + 2) % points.length].y

      // Calculate triangle center and ensure it's within bounds
      const centerX = (x1 + x2 + x3) / 3
      const centerY = (y1 + y2 + y3) / 3

      if (centerX >= minX && centerX <= minX + width &&
          centerY >= minY && centerY <= minY + height) {
      ctx.fillStyle = colors[i % colors.length]
      ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.lineTo(x3, y3)
      ctx.closePath()
      ctx.fill()
      }
    }
  }

  const drawWavesEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const centerX = points.reduce((sum, p) => sum + p.x, 0) / points.length
    const centerY = points.reduce((sum, p) => sum + p.y, 0) / points.length

    // Calculate max radius that fits within bounds
    const maxRadius = Math.min(width, height) / 2

    for (let r = 0; r < maxRadius; r += 3) {
      const alpha = Math.max(0, 0.7 - r / maxRadius)
      const hue = (time * 100 + r * 5) % 360

      ctx.strokeStyle = `hsla(${hue}, 70%, 50%, ${alpha})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(centerX, centerY, r, 0, 2 * Math.PI)
      ctx.stroke()
    }
  }

  const drawParticlesEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const particleCount = 60  // Increased from 15 to 60 (4x more)

    for (let i = 0; i < particleCount; i++) {
      // Create particles within bounds using sine/cosine for movement
      const baseX = minX + width / 2
      const baseY = minY + height / 2

      const alpha = (Math.sin(time * 2 + i) * 0.5 + 0.5) * 0.8
      const size = 2 + Math.sin(time * 3 + i) * 1.5

      // Calculate movement range accounting for particle size
      const maxMovementX = Math.max(0, (width - size * 2) / 2)
      const maxMovementY = Math.max(0, (height - size * 2) / 2)

      const x = baseX + Math.sin(time * 1.5 + i * 0.5) * maxMovementX
      const y = baseY + Math.cos(time * 1.2 + i * 0.7) * maxMovementY

      // Check if particle (including its size) is within bounds
      if (x - size >= minX && x + size <= minX + width &&
          y - size >= minY && y + size <= minY + height) {
        ctx.fillStyle = `hsla(${(time * 120 + i * 25) % 360}, 80%, 60%, ${alpha})`
        ctx.beginPath()
        ctx.arc(x, y, size, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
  }

  const drawBouncingEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const particleCount = 25

    // Initialize particle system if it doesn't exist
    if (!drawBouncingEffect.particles) {
      drawBouncingEffect.particles = []
      for (let i = 0; i < particleCount; i++) {
        const size = 2 + Math.random() * 3
        drawBouncingEffect.particles.push({
          x: minX + size + Math.random() * (width - 2 * size), // Ensure particles start within bounds considering size
          y: minY + size + Math.random() * (height - 2 * size),
          vx: (Math.random() - 0.5) * 2, // Random velocity between -1 and 1
          vy: (Math.random() - 0.5) * 2,
          hue: Math.random() * 360,
          size: size
        })
      }
    }

    const particles = drawBouncingEffect.particles
    const dt = Math.min(time - (drawBouncingEffect.lastTime || time), 0.016) // Cap at 60fps
    drawBouncingEffect.lastTime = time

    // Update particle positions and handle bouncing
    particles.forEach(particle => {
      // Update position based on velocity
      particle.x += particle.vx * dt * 60 // Scale for consistent speed
      particle.y += particle.vy * dt * 60

      // Bounce off boundaries (accounting for particle size)
      if (particle.x - particle.size <= minX || particle.x + particle.size >= minX + width) {
        particle.vx *= -1 // Reverse horizontal velocity
        // Clamp position to ensure particle stays within bounds
        particle.x = Math.max(minX + particle.size, Math.min(minX + width - particle.size, particle.x))
      }
      if (particle.y - particle.size <= minY || particle.y + particle.size >= minY + height) {
        particle.vy *= -1 // Reverse vertical velocity
        // Clamp position to ensure particle stays within bounds
        particle.y = Math.max(minY + particle.size, Math.min(minY + height - particle.size, particle.y))
      }

      // Update hue for color animation
      particle.hue += dt * 30
      if (particle.hue > 360) particle.hue -= 360
    })

    // Draw particles
    particles.forEach(particle => {
      const alpha = 0.7 + Math.sin(time * 3 + particle.hue / 60) * 0.3
      ctx.fillStyle = `hsla(${particle.hue % 360}, 80%, 60%, ${alpha})`
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size, 0, 2 * Math.PI)
      ctx.fill()
    })
  }

  const drawAudioWavesEffect = (ctx, points, width, height, minX, minY) => {
    // Initialize audio context if it doesn't exist
    if (!drawAudioWavesEffect.audioContext) {
      try {
        drawAudioWavesEffect.audioContext = new (window.AudioContext || window.webkitAudioContext)()
        drawAudioWavesEffect.analyser = drawAudioWavesEffect.audioContext.createAnalyser()
        drawAudioWavesEffect.analyser.fftSize = 256
        drawAudioWavesEffect.microphone = null
        drawAudioWavesEffect.isInitialized = false
        drawAudioWavesEffect.frequencyData = new Uint8Array(drawAudioWavesEffect.analyser.frequencyBinCount)
      } catch (error) {
        console.warn('Microphone access not available:', error)
        // Fallback to time-based animation if microphone isn't available
        drawTimeBasedWaves(ctx, points, width, height, minX, minY)
        return
      }
    }

    // Request microphone access if not already initialized
    if (!drawAudioWavesEffect.isInitialized && !drawAudioWavesEffect.isRequesting) {
      drawAudioWavesEffect.isRequesting = true
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          drawAudioWavesEffect.microphone = drawAudioWavesEffect.audioContext.createMediaStreamSource(stream)
          drawAudioWavesEffect.microphone.connect(drawAudioWavesEffect.analyser)
          drawAudioWavesEffect.isInitialized = true
          drawAudioWavesEffect.isRequesting = false
        })
        .catch(error => {
          console.warn('Microphone access denied:', error)
          drawAudioWavesEffect.isRequesting = false
          // Fallback to time-based animation
          drawTimeBasedWaves(ctx, points, width, height, minX, minY)
        })
    }

    // If microphone is available, use real audio data
    if (drawAudioWavesEffect.isInitialized && drawAudioWavesEffect.microphone) {
      drawAudioWavesEffect.analyser.getByteFrequencyData(drawAudioWavesEffect.frequencyData)

      // Calculate average frequency for wave speed
      let sum = 0
      for (let i = 0; i < drawAudioWavesEffect.frequencyData.length; i++) {
        sum += drawAudioWavesEffect.frequencyData[i]
      }
      const averageFrequency = sum / drawAudioWavesEffect.frequencyData.length
      const normalizedFrequency = averageFrequency / 255 // Normalize to 0-1

      drawLinearWaves(ctx, points, width, height, minX, minY, normalizedFrequency)
    } else {
      // Fallback to time-based animation
      drawTimeBasedWaves(ctx, points, width, height, minX, minY)
    }
  }

  const drawLinearWaves = (ctx, points, width, height, minX, minY, frequency) => {
    const time = Date.now() / 1000
    const waveSpeed = (1 + frequency * 4) * 0.2 // Speed varies based on audio frequency (0.2x to 1x speed)
    const waveAmplitude = Math.min(width, height) * 0.15 // Reduced amplitude to stay within bounds
    const centerY = minY + height / 2

    ctx.strokeStyle = `hsla(${(time * 60) % 360}, 80%, 65%, 0.9)`
    ctx.lineWidth = 3 // Slightly thinner for more detail
    ctx.beginPath()

    // Draw a single sine wave that travels left to right
    for (let x = minX; x <= minX + width; x += 1) {
      // Create a traveling sine wave that moves from left to right
      const normalizedX = (x - minX) / width
      // Increased frequency multiplier from 2 to 8 for more peaks and troughs
      const wavePhase = time * waveSpeed + normalizedX * 8
      const y = centerY + Math.sin(wavePhase) * waveAmplitude * (0.5 + frequency * 0.5)

      if (x === minX) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()
  }

  const drawTimeBasedWaves = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const waveSpeed = 1.5 * 0.2 // Fixed speed for fallback (20% of original)
    const waveAmplitude = Math.min(width, height) * 0.15 // Reduced amplitude to stay within bounds
    const centerY = minY + height / 2

    ctx.strokeStyle = `hsla(${(time * 60) % 360}, 80%, 65%, 0.7)`
    ctx.lineWidth = 2 // Thinner for fallback version
    ctx.beginPath()

    // Draw a single sine wave that travels left to right (fallback version)
    for (let x = minX; x <= minX + width; x += 1) {
      const normalizedX = (x - minX) / width
      // Increased frequency multiplier from 2 to 8 for more peaks and troughs
      const wavePhase = time * waveSpeed + normalizedX * 8
      const y = centerY + Math.sin(wavePhase) * waveAmplitude

      if (x === minX) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()
  }

  const drawGradientEffect = (ctx, points, minX, minY, width, height) => {
    // Create gradient that stays within bounds
    const centerX = minX + width / 2
    const centerY = minY + height / 2

    const gradient = ctx.createRadialGradient(
      centerX, centerY, 0,
      centerX, centerY, Math.min(width, height) / 2
    )

    const time = Date.now() / 1000
    const hue1 = (time * 30) % 360
    const hue2 = (time * 30 + 180) % 360

    gradient.addColorStop(0, `hsla(${hue1}, 80%, 60%, 0.9)`)
    gradient.addColorStop(0.7, `hsla(${hue2}, 70%, 50%, 0.6)`)
    gradient.addColorStop(1, `hsla(${(hue1 + 60) % 360}, 60%, 40%, 0.3)`)

    ctx.fillStyle = gradient
    ctx.fill()
  }

  const drawPlasmaEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const resolution = 8 // Lower resolution for performance

    for (let x = minX; x < minX + width; x += resolution) {
      for (let y = minY; y < minY + height; y += resolution) {
        // Create plasma-like patterns using multiple sine waves
        const normalizedX = (x - minX) / width
        const normalizedY = (y - minY) / height

        const value1 = Math.sin(normalizedX * 4 + time * 0.5) * 0.5 + 0.5
        const value2 = Math.sin(normalizedY * 6 + time * 0.3) * 0.5 + 0.5
        const value3 = Math.sin((normalizedX + normalizedY) * 3 + time * 0.7) * 0.5 + 0.5

        // Combine values for plasma effect
        const combined = (value1 + value2 + value3) / 3

        // Create flowing colors
        const hue = (time * 20 + combined * 60) % 360
        const saturation = 70 + combined * 30
        const lightness = 40 + combined * 40

        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`
        ctx.fillRect(x, y, resolution, resolution)
      }
    }
  }

  const drawStarfieldEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000
    const starCount = 50

    // Initialize starfield if it doesn't exist
    if (!drawStarfieldEffect.stars) {
      drawStarfieldEffect.stars = []
      for (let i = 0; i < starCount; i++) {
        const z = Math.random() * 100 + 10
        const size = Math.max(1, (100 - z) / 20)

        drawStarfieldEffect.stars.push({
          x: minX + size + Math.random() * (width - 2 * size),
          y: minY + size + Math.random() * (height - 2 * size),
          z: z,
          brightness: Math.random() * 0.8 + 0.2,
          twinkle: Math.random() * Math.PI * 2
        })
      }
    }

    const stars = drawStarfieldEffect.stars

    // Update and draw stars
    stars.forEach(star => {
      // Move stars forward (towards viewer)
      star.z -= 0.5

      // Reset stars that have moved too close
      if (star.z <= 1) {
        star.z = 100
        // Calculate potential star size for reset position
        const potentialSize = Math.max(1, (100 - star.z) / 20)
        star.x = minX + potentialSize + Math.random() * (width - 2 * potentialSize)
        star.y = minY + potentialSize + Math.random() * (height - 2 * potentialSize)
      }

      // Calculate screen position (perspective projection)
      const screenX = minX + (star.x - minX) * (100 / star.z)
      const screenY = minY + (star.y - minY) * (100 / star.z)

      // Calculate star size based on distance
      const size = Math.max(1, (100 - star.z) / 20)

      // Only draw stars within bounds (including star size)
      if (screenX - size >= minX && screenX + size <= minX + width &&
          screenY - size >= minY && screenY + size <= minY + height) {

        // Twinkling effect
        const twinkleBrightness = star.brightness * (0.5 + Math.sin(time * 2 + star.twinkle) * 0.5)

        // Color based on distance (farther = bluer)
        const blue = Math.min(255, 200 + star.z)
        ctx.fillStyle = `rgba(255, 255, ${blue}, ${twinkleBrightness})`
        ctx.beginPath()
        ctx.arc(screenX, screenY, size, 0, 2 * Math.PI)
        ctx.fill()
      }
    })
  }

  const drawCircuitEffect = (ctx, points, width, height, minX, minY) => {
    const time = Date.now() / 1000

    // Draw circuit board background
    ctx.fillStyle = '#1a4f1a'
    ctx.fillRect(minX, minY, width, height)

    // Draw circuit traces
    ctx.strokeStyle = '#00ff41'
    ctx.lineWidth = 2

    const traceCount = 8
    for (let i = 0; i < traceCount; i++) {
      ctx.beginPath()

      const startX = minX + (i / traceCount) * width
      const startY = minY + Math.sin(time * 0.5 + i) * height * 0.3 + height * 0.35

      // Create zigzag circuit traces
      let currentX = startX
      let currentY = startY

      ctx.moveTo(currentX, currentY)

      for (let segment = 0; segment < 5; segment++) {
        const segmentLength = width / (traceCount * 6)
        currentX += segmentLength
        currentY += Math.sin(time * 0.8 + i + segment) * 20

        // Keep within bounds
        currentY = Math.max(minY, Math.min(minY + height, currentY))

        ctx.lineTo(currentX, currentY)
      }

      // Add some horizontal connectors
      if (i < traceCount - 1) {
        const connectorY = minY + height * 0.2 + Math.sin(time * 0.3 + i) * 10
        ctx.moveTo(currentX, currentY)
        ctx.lineTo(currentX + width / traceCount, connectorY)
      }

      ctx.stroke()
    }

    // Draw glowing components
    const componentCount = 12
    for (let i = 0; i < componentCount; i++) {
      const x = minX + (i / componentCount) * width + Math.sin(time * 0.4 + i) * 20
      const y = minY + height * 0.4 + Math.sin(time * 0.6 + i) * height * 0.2

      if (x >= minX && x <= minX + width && y >= minY && y <= minY + height) {
        // Pulsing glow effect
        const pulse = (Math.sin(time * 2 + i) + 1) * 0.5
        const alpha = 0.3 + pulse * 0.7

        ctx.fillStyle = `rgba(0, 255, 65, ${alpha})`
        ctx.beginPath()
        ctx.arc(x, y, 4 + pulse * 3, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
  }

  // Animation loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    // Set canvas size
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw all squares with continuous animation
    squares.forEach(square => drawSquare(ctx, square))

    animationFrameRef.current = requestAnimationFrame(animate)
  }, [squares, selectedSquareId])

  // Start animation loop
  useEffect(() => {
    animate()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }

      // Clean up audio context
      if (drawAudioWavesEffect.audioContext && drawAudioWavesEffect.audioContext.state !== 'closed') {
        drawAudioWavesEffect.audioContext.close()
        drawAudioWavesEffect.audioContext = null
      }
    }
  }, [animate])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full cursor-crosshair"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{ background: 'black' }}
    />
  )
}

export default ProjectionCanvas
