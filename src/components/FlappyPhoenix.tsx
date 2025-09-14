import React, { useRef, useEffect, useState, useCallback } from 'react';

interface Bird {
  x: number;
  y: number;
  velocity: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  bottomHeight: number;
  passed: boolean;
}

// Linear interpolation utility
const lerp = (start: number, end: number, factor: number): number => {
  return start + (end - start) * factor;
};

const FlappyPhoenix: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'playing' | 'gameOver'>('playing');
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useState<number[]>([]);
  const pillarImageRef = useRef<HTMLImageElement | null>(null);
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const backgroundOffsetRef = useRef(0);
  const phoenixSpriteRef = useRef<HTMLImageElement | null>(null);
  const animationFrameRef = useRef(0);
  const animationCounterRef = useRef(0);

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const BIRD_SIZE = 60; // Increased from 40 to make 50% bigger
  const PIPE_WIDTH = 120; // Increased from 80 to make wider
  const PIPE_GAP = 180; // Decreased from 200 to make more challenging
  const GRAVITY = 0.4;
  const JUMP_FORCE = -8;
  const PIPE_SPEED = 3;

  const bird = useRef<Bird>({ x: 100, y: CANVAS_HEIGHT / 2, velocity: 0 });
  const pipes = useRef<Pipe[]>([]);
  const gameLoop = useRef<number | undefined>(undefined);

  // High score management
  const getHighScores = (): number[] => {
    return (window as any).flappyPhoenixHighScores || [];
  };

  const saveHighScores = (scores: number[]) => {
    (window as any).flappyPhoenixHighScores = scores;
    setHighScores(scores);
  };

  const addHighScore = (newScore: number) => {
    const currentHighScores = getHighScores();
    const updatedScores = [...currentHighScores, newScore]
      .sort((a, b) => b - a) // Sort descending
      .slice(0, 5); // Keep only top 5
    saveHighScores(updatedScores);
  };

  const resetGame = () => {
    bird.current = { x: 100, y: CANVAS_HEIGHT / 2, velocity: 0 };
    pipes.current = [];
    backgroundOffsetRef.current = 0;
    animationFrameRef.current = 0;
    animationCounterRef.current = 0;
    setScore(0);
    setGameState('playing');
  };

  const jump = useCallback(() => {
    if (gameState === 'playing') {
      bird.current.velocity = JUMP_FORCE;
    } else if (gameState === 'gameOver') {
      if (score > 0) {
        addHighScore(score);
      }
      resetGame();
    }
  }, [gameState, score]);

  // Load pillar and background images
  useEffect(() => {
    const pillarImg = new Image();
    pillarImg.onload = () => {
      pillarImageRef.current = pillarImg;
    };
    pillarImg.src = '/sprites/pillars/pillar-bottom-style-1.png';

    const bgImg = new Image();
    bgImg.onload = () => {
      backgroundImageRef.current = bgImg;
    };
    bgImg.src = '/sprites/background/background-style-1.png';

    const phoenixImg = new Image();
    phoenixImg.onload = () => {
      phoenixSpriteRef.current = phoenixImg;
    };
    phoenixImg.src = '/sprites/bird/phoenix-sprite-sheet-style-1.png?' + Date.now(); // Cache bust to reload cropped sprite
  }, []);

  // Initialize high scores on mount
  useEffect(() => {
    setHighScores(getHighScores());
  }, []);

  const checkCollision = (bird: Bird, pipes: Pipe[]): boolean => {
    for (const pipe of pipes) {
      if (
        bird.x < pipe.x + PIPE_WIDTH &&
        bird.x + BIRD_SIZE > pipe.x &&
        (bird.y < pipe.topHeight || bird.y + BIRD_SIZE > CANVAS_HEIGHT - pipe.bottomHeight)
      ) {
        return true;
      }
    }
    return false;
  };

  const drawPhoenix = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    if (!phoenixSpriteRef.current) {
      // Fallback to simple circle if sprite not loaded
      ctx.fillStyle = '#FF6B35';
      ctx.beginPath();
      ctx.arc(x + BIRD_SIZE/2, y + BIRD_SIZE/2, BIRD_SIZE/2, 0, 2 * Math.PI);
      ctx.fill();
      return;
    }

    const spriteSheet = phoenixSpriteRef.current;
    const frameWidth = spriteSheet.width / 6; // 6 frames in the sprite sheet
    const frameHeight = spriteSheet.height;

    // Update animation (change frame every 8 game frames for smooth animation)
    animationCounterRef.current++;
    if (animationCounterRef.current >= 8) {
      animationFrameRef.current = (animationFrameRef.current + 1) % 6;
      animationCounterRef.current = 0;
    }

    // Draw the current frame of the phoenix sprite
    ctx.drawImage(
      spriteSheet,
      animationFrameRef.current * frameWidth, 0, // Source position
      frameWidth, frameHeight, // Source dimensions
      x, y, // Destination position
      BIRD_SIZE, BIRD_SIZE // Destination dimensions (scaled to match BIRD_SIZE)
    );
  };

  const drawRepeatingBackground = (ctx: CanvasRenderingContext2D) => {
    if (!backgroundImageRef.current) {
      // Fallback to solid color if image not loaded
      ctx.fillStyle = '#87CEEB';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return;
    }

    const bgImg = backgroundImageRef.current;
    const bgWidth = bgImg.width;
    const bgHeight = bgImg.height;

    // Calculate scale to fit canvas height
    const scale = CANVAS_HEIGHT / bgHeight;
    const scaledWidth = bgWidth * scale;

    // Update background scroll offset
    backgroundOffsetRef.current -= 1; // Scroll speed
    if (backgroundOffsetRef.current <= -scaledWidth) {
      backgroundOffsetRef.current = 0;
    }

    // Draw repeating background
    for (let i = Math.floor(backgroundOffsetRef.current / scaledWidth); i * scaledWidth < CANVAS_WIDTH + scaledWidth; i++) {
      ctx.drawImage(
        bgImg,
        i * scaledWidth + backgroundOffsetRef.current,
        0,
        scaledWidth,
        CANVAS_HEIGHT
      );
    }
  };

  const drawHarryPotterPipe = (ctx: CanvasRenderingContext2D, x: number, topHeight: number, bottomHeight: number) => {
    if (!pillarImageRef.current) return;

    const img = pillarImageRef.current;
    const imgWidth = img.width;
    const imgHeight = img.height;

    // Calculate scaling to fit PIPE_WIDTH
    const scale = PIPE_WIDTH / imgWidth;

    // Draw top pillar (crop from bottom of image, show as-is hanging down)
    if (topHeight > 0) {
      ctx.drawImage(
        img,
        0, imgHeight - (topHeight / scale), // Source: crop from bottom of image
        imgWidth, topHeight / scale, // Source dimensions
        x, 0, // Destination: start from top of canvas
        PIPE_WIDTH, topHeight // Destination dimensions
      );
    }

    // Draw bottom pillar (cropped from top of image)
    if (bottomHeight > 0) {
      ctx.drawImage(
        img,
        0, 0, // Source: start from top of image
        imgWidth, bottomHeight / scale, // Source dimensions (crop height based on needed height)
        x, CANVAS_HEIGHT - bottomHeight, // Destination
        PIPE_WIDTH, bottomHeight // Destination dimensions
      );
    }
  };

  const gameLoopFunction = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    bird.current.velocity += GRAVITY;
    // Apply air resistance for smoother motion
    bird.current.velocity *= 0.98;

    // Limit maximum velocity for smoother motion
    if (bird.current.velocity > 8) bird.current.velocity = 8;
    if (bird.current.velocity < -8) bird.current.velocity = -8;

    bird.current.y += bird.current.velocity;

    // Keep bird within screen bounds but don't die
    if (bird.current.y < 0) {
      bird.current.y = 0;
      bird.current.velocity = Math.max(0, bird.current.velocity);
    }
    if (bird.current.y + BIRD_SIZE > CANVAS_HEIGHT) {
      bird.current.y = CANVAS_HEIGHT - BIRD_SIZE;
      bird.current.velocity = Math.min(0, bird.current.velocity);
    }

    pipes.current = pipes.current.filter(pipe => pipe.x > -PIPE_WIDTH);

    for (const pipe of pipes.current) {
      pipe.x -= PIPE_SPEED;

      if (!pipe.passed && bird.current.x > pipe.x + PIPE_WIDTH) {
        pipe.passed = true;
        setScore(prev => prev + 1);
      }
    }

    if (pipes.current.length === 0 || pipes.current[pipes.current.length - 1].x < CANVAS_WIDTH - 300) {
      // Progressive difficulty with more randomness
      const difficultyFactor = Math.min(score / 15, 1); // 0 to 1 over first 15 points
      const minPipeHeight = 140; // Start with even higher difficulty (taller pillars)
      const maxPipeHeight = lerp(minPipeHeight, CANVAS_HEIGHT * 0.5, difficultyFactor); // Up to 50% of screen height

      // Calculate gap offset variation (+/- 100px)
      const gapOffset = (Math.random() - 0.5) * 200; // Random value between -100 and +100

      // Calculate the centered gap position first
      const centerGapY = CANVAS_HEIGHT / 2 + gapOffset;

      // Ensure the gap stays within bounds so pillars don't disappear
      const minGapTop = PIPE_GAP / 2 + 20; // Minimum 20px top pillar
      const maxGapTop = CANVAS_HEIGHT - PIPE_GAP / 2 - 20; // Minimum 20px bottom pillar
      const clampedGapY = Math.max(minGapTop, Math.min(maxGapTop, centerGapY));

      // Calculate pillar heights based on gap position
      const topHeight = clampedGapY - PIPE_GAP / 2;
      const bottomHeight = CANVAS_HEIGHT - (clampedGapY + PIPE_GAP / 2);

      pipes.current.push({
        x: CANVAS_WIDTH,
        topHeight: Math.max(20, topHeight), // Ensure minimum 20px height
        bottomHeight: Math.max(20, bottomHeight), // Ensure minimum 20px height
        passed: false
      });
    }

    if (checkCollision(bird.current, pipes.current)) {
      setGameState('gameOver');
      return;
    }

    drawRepeatingBackground(ctx);

    for (const pipe of pipes.current) {
      drawHarryPotterPipe(ctx, pipe.x, pipe.topHeight, pipe.bottomHeight);
    }

    drawPhoenix(ctx, bird.current.x, bird.current.y);

    if (gameState === 'playing') {
      gameLoop.current = requestAnimationFrame(gameLoopFunction);
    }
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [jump]);

  useEffect(() => {
    if (gameState === 'playing') {
      gameLoop.current = requestAnimationFrame(gameLoopFunction);
    }

    return () => {
      if (gameLoop.current) {
        cancelAnimationFrame(gameLoop.current);
      }
    };
  }, [gameState]);

  return (
    <div style={{ textAlign: 'center', backgroundColor: '#2C3E50', minHeight: '100vh', padding: '20px' }}>
      <h1 style={{ color: '#ECF0F1', fontFamily: 'serif', fontSize: '2.5em', margin: '20px 0' }}>
        🔥 Flappy Phoenix 🔥
      </h1>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: `${CANVAS_WIDTH}px`, margin: '0 auto' }}>
        <div>
          <span style={{ color: '#ECF0F1', fontSize: '1.5em', fontWeight: 'bold' }}>
            Score: {score}
          </span>
        </div>

        <div style={{ textAlign: 'right' }}>
          <h3 style={{ color: '#FFD700', fontSize: '1.2em', marginBottom: '10px', fontFamily: 'serif' }}>
            🏆 High Scores
          </h3>
          {highScores.length > 0 ? (
            <div style={{ color: '#ECF0F1', fontSize: '1em' }}>
              {highScores.map((highScore, index) => (
                <div key={index} style={{ marginBottom: '2px' }}>
                  {index + 1}. {highScore}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: '#BDC3C7', fontSize: '0.9em', fontStyle: 'italic' }}>
              No high scores yet
            </div>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onClick={jump}
        style={{
          border: '3px solid #8B4513',
          borderRadius: '10px',
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(0,0,0,0.5)'
        }}
      />

      <div style={{ marginTop: '20px', color: '#ECF0F1' }}>
        <p style={{ fontSize: '1.2em' }}>
          Press <strong>SPACEBAR</strong> or <strong>CLICK</strong> to make the phoenix fly!
        </p>
        {gameState === 'gameOver' && (
          <div>
            <h2 style={{ color: '#E74C3C', fontSize: '2em' }}>Game Over!</h2>
            <p style={{ fontSize: '1.3em' }}>Press SPACEBAR or CLICK to restart</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlappyPhoenix;