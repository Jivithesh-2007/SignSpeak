import { useEffect, useRef, RefObject } from "react";

interface HandLandmarkOverlayProps {
  handDetected: boolean;
  predictedLabel: string;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  width: number;
  height: number;
}

export default function HandLandmarkOverlay({
  handDetected,
  predictedLabel,
  canvasRef,
  width,
  height,
}: HandLandmarkOverlayProps) {
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear overlay first
    ctx.clearRect(0, 0, width, height);

    if (!handDetected) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    const drawSkeleton = () => {
      ctx.clearRect(0, 0, width, height);

      // Generate realistic coordinate mesh for gesture
      const landmarks: [number, number][] = [];
      const now = Date.now();
      const wave = Math.sin(now * 0.005) * 5; // Subtle tremor/sway
      const breath = Math.cos(now * 0.002) * 3;

      // Base hand anchor centers (around chest/mid frame)
      const cx = width / 2;
      const cy = height / 2 + 30;

      // Draw model archetypes
      if (predictedLabel === "B" || predictedLabel === "HELLO" || predictedLabel === "YES" || predictedLabel === "CLEAR") {
        // Flat Open style
        landmarks.push([cx + wave, cy + breath]); // Wrist 0
        
        // Thumb (1, 2, 3, 4)
        landmarks.push([cx - 40, cy - 20]);
        landmarks.push([cx - 70, cy - 40]);
        landmarks.push([cx - 90, cy - 50]);
        landmarks.push([cx - 105, cy - 55]);

        // Index (5, 6, 7, 8)
        landmarks.push([cx - 30, cy - 70]);
        landmarks.push([cx - 35, cy - 110]);
        landmarks.push([cx - 38, cy - 140]);
        landmarks.push([cx - 40, cy - 170 + wave]);

        // Middle (9, 10, 11, 12)
        landmarks.push([cx, cy - 80]);
        landmarks.push([cx - 2, cy - 125]);
        landmarks.push([cx - 3, cy - 160]);
        landmarks.push([cx - 4, cy - 195 + breath]);

        // Ring (13, 14, 15, 16)
        landmarks.push([cx + 30, cy - 75]);
        landmarks.push([cx + 33, cy - 115]);
        landmarks.push([cx + 35, cy - 145]);
        landmarks.push([cx + 36, cy - 175 + wave]);

        // Pinky (17, 18, 19, 20)
        landmarks.push([cx + 55, cy - 60]);
        landmarks.push([cx + 60, cy - 95]);
        landmarks.push([cx + 63, cy - 120]);
        landmarks.push([cx + 65, cy - 145 + breath]);
      } else if (predictedLabel === "D" || predictedLabel === "DELETE") {
        // Pointer Open style
        landmarks.push([cx + wave, cy + breath]); // Wrist 0
        
        // Thumb (1, 2, 3, 4)
        landmarks.push([cx - 30, cy - 15]);
        landmarks.push([cx - 45, cy - 25]);
        landmarks.push([cx - 55, cy - 30]);
        landmarks.push([cx - 60, cy - 35]);

        // Index up (5, 6, 7, 8)
        landmarks.push([cx - 25, cy - 60]);
        landmarks.push([cx - 30, cy - 105]);
        landmarks.push([cx - 33, cy - 140]);
        landmarks.push([cx - 35, cy - 175 + wave]);

        // Middle folded (9, 10, 11, 12)
        landmarks.push([cx, cy - 65]);
        landmarks.push([cx, cy - 85]);
        landmarks.push([cx + 10, cy - 90]);
        landmarks.push([cx + 5, cy - 80]);

        // Ring folded (13, 14, 15, 16)
        landmarks.push([cx + 25, cy - 60]);
        landmarks.push([cx + 25, cy - 80]);
        landmarks.push([cx + 30, cy - 85]);
        landmarks.push([cx + 25, cy - 75]);

        // Pinky folded (17, 18, 19, 20)
        landmarks.push([cx + 45, cy - 50]);
        landmarks.push([cx + 45, cy - 70]);
        landmarks.push([cx + 48, cy - 75]);
        landmarks.push([cx + 45, cy - 65]);
      } else {
        // Closed Fist Style (A, SPACE, etc.)
        landmarks.push([cx + wave, cy + breath]); // Wrist 0
        
        // Thumb
        landmarks.push([cx - 25, cy - 20]);
        landmarks.push([cx - 45, cy - 30]);
        landmarks.push([cx - 55, cy - 35]);
        landmarks.push([cx - 50, cy - 45]);

        // Index folded
        landmarks.push([cx - 25, cy - 50]);
        landmarks.push([cx - 30, cy - 75]);
        landmarks.push([cx - 15, cy - 80]);
        landmarks.push([cx - 15, cy - 65]);

        // Middle folded
        landmarks.push([cx - 2, cy - 55]);
        landmarks.push([cx - 5, cy - 80]);
        landmarks.push([cx + 10, cy - 85]);
        landmarks.push([cx + 10, cy - 70]);

        // Ring folded
        landmarks.push([cx + 22, cy - 50]);
        landmarks.push([cx + 20, cy - 75]);
        landmarks.push([cx + 35, cy - 80]);
        landmarks.push([cx + 30, cy - 65]);

        // Pinky folded
        landmarks.push([cx + 42, cy - 42]);
        landmarks.push([cx + 40, cy - 65]);
        landmarks.push([cx + 50, cy - 70]);
        landmarks.push([cx + 45, cy - 55]);
      }

      // Hand joints connection lines map
      const connections = [
        [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
        [0, 5], [5, 6], [6, 7], [7, 8], // Index
        [0, 9], [9, 10], [10, 11], [11, 12], // Middle
        [0, 13], [13, 14], [14, 15], [15, 16], // Ring
        [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
        [5, 9], [9, 13], [13, 17] // Palmar cross
      ];

      // Draw connection lines
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(37, 99, 235, 0.85)"; // Glowing blue
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#2563eb";

      for (const [start, end] of connections) {
        if (landmarks[start] && landmarks[end]) {
          ctx.beginPath();
          ctx.moveTo(landmarks[start][0], landmarks[start][1]);
          ctx.lineTo(landmarks[end][0], landmarks[end][1]);
          ctx.stroke();
        }
      }

      // Draw joint nodes (dots)
      ctx.shadowBlur = 4;
      ctx.shadowColor = "#10b981"; // Emerald green glow

      landmarks.forEach(([x, y], idx) => {
        ctx.beginPath();
        ctx.arc(x, y, idx === 0 ? 7 : idx % 4 === 0 ? 5 : 4, 0, 2 * Math.PI);
        
        if (idx === 0) {
          ctx.fillStyle = "#2563eb"; // Blue wrist
        } else if (idx % 4 === 0) {
          ctx.fillStyle = "#3b82f6"; // Brilliant light-blue tips
        } else {
          ctx.fillStyle = "#10b981"; // Emerald nodes
        }
        ctx.fill();
        
        // Add subtle border
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      });

      animationRef.current = requestAnimationFrame(drawSkeleton);
    };

    drawSkeleton();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [handDetected, predictedLabel, canvasRef, width, height]);

  return <canvas ref={canvasRef} width={width} height={height} className="absolute inset-0 z-10 pointer-events-none" id="landmark-canvas-overlay" />;
}
