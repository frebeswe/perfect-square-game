import React, { useState, useRef, useEffect } from 'react';
import { Trophy, RotateCcw, Award } from 'lucide-react';

export default function App() {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [points, setPoints] = useState([]);
  const [score, setScore] = useState(null);
  const [playerName, setPlayerName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const [highScores, setHighScores] = useState([]);
  const [currentAttempt, setCurrentAttempt] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= canvas.width; i += 50) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
    }
    for (let i = 0; i <= canvas.height; i += 50) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }
  }, [currentAttempt]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsDrawing(true);
    setPoints([{ x, y }]);
    setScore(null);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newPoints = [...points, { x, y }];
    setPoints(newPoints);
    
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (points.length > 0) {
      const lastPoint = points[points.length - 1];
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing || points.length < 10) {
      setIsDrawing(false);
      return;
    }
    
    setIsDrawing(false);
    
    // Close the shape
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.lineTo(points[0].x, points[0].y);
    ctx.stroke();
    
    // Calculate score
    const calculatedScore = calculateSquareScore(points);
    setScore(calculatedScore);
    
    if (calculatedScore >= 50) {
      setShowNameInput(true);
    }
  };

  const calculateSquareScore = (pts) => {
    if (pts.length < 4) return 0;
    
    // Find the bounding box
    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    
    const width = maxX - minX;
    const height = maxY - minY;
    
    if (width < 20 || height < 20) return 0;
    
    // Check if it's square-like (width ≈ height)
    const aspectRatio = width / height;
    const aspectScore = 100 - Math.abs(1 - aspectRatio) * 200;
    
    // Check for 4 corners (find points that turn significantly)
    const corners = findCorners(pts);
    const cornerScore = Math.min(corners.length / 4, 1) * 100;
    
    // Check if corners form right angles
    let angleScore = 0;
    if (corners.length === 4) {
      const angles = [];
      for (let i = 0; i < 4; i++) {
        const prev = corners[(i - 1 + 4) % 4];
        const curr = corners[i];
        const next = corners[(i + 1) % 4];
        const angle = calculateAngle(prev, curr, next);
        angles.push(angle);
      }
      
      const avgAngleDiff = angles.reduce((sum, a) => sum + Math.abs(90 - a), 0) / 4;
      angleScore = Math.max(0, 100 - avgAngleDiff * 2);
    }
    
    // Check straightness of edges
    let straightnessScore = 0;
    if (corners.length >= 2) {
      straightnessScore = calculateStraightness(pts, corners);
    }
    
    const finalScore = Math.round(
      aspectScore * 0.3 +
      cornerScore * 0.2 +
      angleScore * 0.3 +
      straightnessScore * 0.2
    );
    
    return Math.max(0, Math.min(100, finalScore));
  };

  const findCorners = (pts) => {
    const corners = [];
    const threshold = 30; // Angle change threshold in degrees
    
    for (let i = 5; i < pts.length - 5; i++) {
      const before = pts[i - 5];
      const current = pts[i];
      const after = pts[i + 5];
      
      const angle = calculateAngle(before, current, after);
      const angleDiff = Math.abs(180 - angle);
      
      if (angleDiff > threshold) {
        // Check if this corner is far enough from previous corners
        const isFarEnough = corners.every(c => 
          Math.sqrt(Math.pow(pts[c].x - current.x, 2) + Math.pow(pts[c].y - current.y, 2)) > 50
        );
        
        if (isFarEnough) {
          corners.push(i);
        }
      }
    }
    
    return corners.slice(0, 4);
  };

  const calculateAngle = (p1, p2, p3) => {
    const a = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
    const b = Math.sqrt(Math.pow(p2.x - p3.x, 2) + Math.pow(p2.y - p3.y, 2));
    const c = Math.sqrt(Math.pow(p3.x - p1.x, 2) + Math.pow(p3.y - p1.y, 2));
    
    const angle = Math.acos((a * a + b * b - c * c) / (2 * a * b));
    return angle * (180 / Math.PI);
  };

  const calculateStraightness = (pts, corners) => {
    if (corners.length < 2) return 0;
    
    let totalDeviation = 0;
    let segmentCount = 0;
    
    for (let i = 0; i < corners.length; i++) {
      const start = corners[i];
      const end = corners[(i + 1) % corners.length];
      
      const segmentPoints = [];
      if (start < end) {
        for (let j = start; j <= end; j++) segmentPoints.push(pts[j]);
      } else {
        for (let j = start; j < pts.length; j++) segmentPoints.push(pts[j]);
        for (let j = 0; j <= end; j++) segmentPoints.push(pts[j]);
      }
      
      if (segmentPoints.length < 2) continue;
      
      const startPt = segmentPoints[0];
      const endPt = segmentPoints[segmentPoints.length - 1];
      
      let deviation = 0;
      for (const pt of segmentPoints) {
        const d = pointToLineDistance(pt, startPt, endPt);
        deviation += d;
      }
      
      totalDeviation += deviation / segmentPoints.length;
      segmentCount++;
    }
    
    const avgDeviation = totalDeviation / segmentCount;
    return Math.max(0, 100 - avgDeviation);
  };

  const pointToLineDistance = (pt, lineStart, lineEnd) => {
    const A = pt.x - lineStart.x;
    const B = pt.y - lineStart.y;
    const C = lineEnd.x - lineStart.x;
    const D = lineEnd.y - lineStart.y;
    
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    const param = lenSq !== 0 ? dot / lenSq : -1;
    
    let xx, yy;
    
    if (param < 0) {
      xx = lineStart.x;
      yy = lineStart.y;
    } else if (param > 1) {
      xx = lineEnd.x;
      yy = lineEnd.y;
    } else {
      xx = lineStart.x + param * C;
      yy = lineStart.y + param * D;
    }
    
    const dx = pt.x - xx;
    const dy = pt.y - yy;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const resetCanvas = () => {
    setPoints([]);
    setScore(null);
    setShowNameInput(false);
    setCurrentAttempt(prev => prev + 1);
  };

  const saveScore = () => {
    if (!playerName.trim() || score === null) return;
    
    const newScore = {
      name: playerName.trim(),
      score: score,
      date: new Date().toLocaleDateString()
    };
    
    const updatedScores = [...highScores, newScore]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    
    setHighScores(updatedScores);
    setPlayerName('');
    setShowNameInput(false);
  };

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-blue-600';
    if (score >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreMessage = (score) => {
    if (score >= 95) return 'Perfect! 🎯';
    if (score >= 90) return 'Excellent! 🌟';
    if (score >= 75) return 'Great job! 👍';
    if (score >= 50) return 'Good try! 💪';
    return 'Keep practicing! 🎨';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <Award className="text-yellow-500" size={40} />
            Draw the Perfect Square
          </h1>
          <p className="text-gray-600">Try to draw a perfect square freehand. How close can you get?</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="mb-4 flex justify-between items-center">
                <div className="text-sm text-gray-600">
                  <strong>Instructions:</strong> Click and drag to draw your square
                </div>
                <button
                  onClick={resetCanvas}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              </div>

              <canvas
                ref={canvasRef}
                width={600}
                height={600}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                className="border-4 border-gray-300 rounded-lg cursor-crosshair w-full"
                style={{ touchAction: 'none' }}
              />

              {score !== null && (
                <div className="mt-6 text-center">
                  <div className={`text-6xl font-bold ${getScoreColor(score)} mb-2`}>
                    {score}%
                  </div>
                  <div className="text-2xl text-gray-700 mb-4">
                    {getScoreMessage(score)}
                  </div>

                  {showNameInput && (
                    <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 max-w-md mx-auto">
                      <h3 className="text-xl font-semibold text-gray-800 mb-4">
                        Great score! Save to leaderboard?
                      </h3>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Enter your name"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && saveScore()}
                          className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                          maxLength={20}
                        />
                        <button
                          onClick={saveScore}
                          disabled={!playerName.trim()}
                          className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Trophy className="text-yellow-500" />
                Top 10 Scores
              </h2>
              
              {highScores.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No scores yet. Be the first to make it to the leaderboard!
                </p>
              ) : (
                <div className="space-y-2">
                  {highScores.map((entry, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        index === 0
                          ? 'bg-yellow-100 border-2 border-yellow-400'
                          : index === 1
                          ? 'bg-gray-100 border-2 border-gray-400'
                          : index === 2
                          ? 'bg-orange-100 border-2 border-orange-400'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold text-gray-600 w-6">
                          {index + 1}
                        </span>
                        <div>
                          <div className="font-semibold text-gray-800">
                            {entry.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {entry.date}
                          </div>
                        </div>
                      </div>
                      <div className={`text-2xl font-bold ${getScoreColor(entry.score)}`}>
                        {entry.score}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Scoring Tips</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>✓ Equal width and height</li>
                <li>✓ Four clear corners</li>
                <li>✓ 90-degree angles</li>
                <li>✓ Straight edges</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
