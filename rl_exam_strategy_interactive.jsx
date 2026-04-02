import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const RLExamStrategy = () => {
  // RL Policy data (from Python training)
  const rlPolicy = {
    very_low: { action: 'skip', q_answer: 8.244, q_skip: 8.426, accuracy: 0.20 },
    low: { action: 'answer', q_answer: 8.549, q_skip: 8.216, accuracy: 0.35 },
    medium: { action: 'answer', q_answer: 8.757, q_skip: 8.358, accuracy: 0.55 },
    high: { action: 'answer', q_answer: 9.244, q_skip: 8.263, accuracy: 0.75 },
    very_high: { action: 'answer', q_answer: 9.587, q_skip: 8.256, accuracy: 0.90 }
  };

  const confidenceLevels = ['very_low', 'low', 'medium', 'high', 'very_high'];
  
  const [activeTab, setActiveTab] = useState('theory');
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationResults, setSimulationResults] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [examState, setExamState] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState('rl_optimized');

  // Generate exam questions with random confidence levels
  const generateExam = () => {
    const confidenceProbs = [0.15, 0.25, 0.30, 0.20, 0.10];
    const exam = [];
    for (let i = 0; i < 20; i++) {
      const rand = Math.random();
      let cumProb = 0;
      let confidence = 'medium';
      
      for (let j = 0; j < confidenceProbs.length; j++) {
        cumProb += confidenceProbs[j];
        if (rand < cumProb) {
          confidence = confidenceLevels[j];
          break;
        }
      }
      
      exam.push({
        id: i + 1,
        confidence,
        userAction: null,
        correct: null,
        rlRecommendation: rlPolicy[confidence].action
      });
    }
    return exam;
  };

  // Simulate question outcome
  const simulateAnswer = (confidence) => {
    const accuracy = rlPolicy[confidence].accuracy;
    return Math.random() < accuracy;
  };

  // Run strategy comparison
  const runSimulation = () => {
    setSimulationRunning(true);
    
    const numTrials = 500;
    const strategies = {
      always_answer: { scores: [], answered: [] },
      conservative: { scores: [], answered: [] },
      rl_optimized: { scores: [], answered: [] }
    };

    for (let trial = 0; trial < numTrials; trial++) {
      const exam = generateExam();
      
      Object.keys(strategies).forEach(strategyName => {
        let score = 0;
        let answeredCount = 0;
        
        exam.forEach(q => {
          let action = 'answer';
          
          if (strategyName === 'conservative') {
            const confIdx = confidenceLevels.indexOf(q.confidence);
            action = confIdx >= 2 ? 'answer' : 'skip'; // medium or higher
          } else if (strategyName === 'rl_optimized') {
            action = rlPolicy[q.confidence].action;
          }
          
          if (action === 'answer') {
            answeredCount++;
            const isCorrect = simulateAnswer(q.confidence);
            score += isCorrect ? 1.0 : -0.25;
          }
        });
        
        strategies[strategyName].scores.push(score);
        strategies[strategyName].answered.push(answeredCount);
      });
    }

    // Calculate statistics
    const results = Object.keys(strategies).map(name => ({
      strategy: name.replace('_', ' ').toUpperCase(),
      meanScore: (strategies[name].scores.reduce((a, b) => a + b, 0) / numTrials).toFixed(3),
      stdScore: Math.sqrt(
        strategies[name].scores.reduce((sum, x) => {
          const mean = strategies[name].scores.reduce((a, b) => a + b, 0) / numTrials;
          return sum + Math.pow(x - mean, 2);
        }, 0) / numTrials
      ).toFixed(3),
      avgAnswered: (strategies[name].answered.reduce((a, b) => a + b, 0) / numTrials).toFixed(1)
    }));

    setSimulationResults(results);
    setSimulationRunning(false);
  };

  // Interactive exam
  const startInteractiveExam = () => {
    setExamState(generateExam());
    setCurrentQuestion(0);
  };

  const handleQuestionAction = (action) => {
    const newExam = [...examState];
    const q = newExam[currentQuestion];
    q.userAction = action;
    
    if (action === 'answer') {
      q.correct = simulateAnswer(q.confidence);
    }
    
    setExamState(newExam);
    
    if (currentQuestion < examState.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const calculateExamScore = () => {
    let score = 0;
    let answered = 0;
    let correct = 0;
    
    examState.forEach(q => {
      if (q.userAction === 'answer') {
        answered++;
        if (q.correct) {
          correct++;
          score += 1.0;
        } else {
          score -= 0.25;
        }
      }
    });
    
    return { score, answered, correct, accuracy: answered > 0 ? (correct / answered * 100) : 0 };
  };

  // Policy visualization data
  const policyData = confidenceLevels.map(conf => ({
    confidence: conf.replace('_', ' '),
    'Q(Answer)': rlPolicy[conf].q_answer,
    'Q(Skip)': rlPolicy[conf].q_skip,
    action: rlPolicy[conf].action,
    accuracy: rlPolicy[conf].accuracy * 100
  }));

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#e2e8f0',
      fontFamily: '"IBM Plex Sans", sans-serif',
      padding: '0'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(90deg, #1e40af 0%, #7c3aed 100%)',
        padding: '3rem 2rem',
        borderBottom: '3px solid #60a5fa',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h1 style={{
            fontSize: '2.5rem',
            fontFamily: '"Playfair Display", serif',
            fontWeight: '700',
            margin: '0 0 0.5rem 0',
            color: '#fff',
            letterSpacing: '-0.02em'
          }}>
            Reinforcement Learning Approach to Optimal Guessing Strategies
          </h1>
          <p style={{
            fontSize: '1.1rem',
            color: '#cbd5e1',
            margin: 0,
            fontWeight: '300'
          }}>
            Statistical Machine Learning • Q-Learning for Multiple Choice Exam Optimization
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '0' }}>
          {[
            { id: 'theory', label: 'Theory & Methodology' },
            { id: 'policy', label: 'Learned Policy' },
            { id: 'simulation', label: 'Strategy Comparison' },
            { id: 'interactive', label: 'Interactive Demo' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '1rem 1.5rem',
                background: activeTab === tab.id ? '#3b82f6' : 'transparent',
                color: activeTab === tab.id ? '#fff' : '#94a3b8',
                border: 'none',
                borderBottom: activeTab === tab.id ? '3px solid #60a5fa' : '3px solid transparent',
                cursor: 'pointer',
                fontSize: '0.95rem',
                fontWeight: activeTab === tab.id ? '600' : '400',
                transition: 'all 0.3s ease',
                fontFamily: '"JetBrains Mono", monospace'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        
        {/* Theory Tab */}
        {activeTab === 'theory' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            <div style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '2rem',
              marginBottom: '2rem',
              border: '1px solid #334155',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}>
              <h2 style={{
                fontSize: '1.8rem',
                fontFamily: '"Playfair Display", serif',
                marginBottom: '1rem',
                color: '#60a5fa'
              }}>Problem Formulation</h2>
              
              <div style={{ lineHeight: '1.8', color: '#cbd5e1' }}>
                <p>Multiple choice exams present a decision-making challenge where examinees must decide not only <strong>what</strong> to answer, but <strong>whether</strong> to answer at all. This becomes particularly relevant when:</p>
                
                <ul style={{ marginLeft: '1.5rem', marginTop: '1rem' }}>
                  <li>Incorrect answers carry penalties (e.g., -0.25 points)</li>
                  <li>Skipping yields zero points</li>
                  <li>Confidence in answers varies across questions</li>
                </ul>

                <p style={{ marginTop: '1.5rem' }}>We model this as a <strong>Markov Decision Process (MDP)</strong>:</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              {[
                { title: 'State Space (S)', content: 'Confidence level in answer: {very_low, low, medium, high, very_high}', icon: '📊' },
                { title: 'Action Space (A)', content: 'Decision to make: {answer, skip}', icon: '🎯' },
                { title: 'Reward Function (R)', content: 'Correct: +1.0, Incorrect: -0.25, Skip: 0.0', icon: '💎' },
                { title: 'Policy (π)', content: 'Learned mapping: π(s) → a that maximizes expected score', icon: '🧠' }
              ].map((item, idx) => (
                <div key={idx} style={{
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #6366f1 100%)',
                  borderRadius: '10px',
                  padding: '1.5rem',
                  border: '1px solid #4f46e5',
                  boxShadow: '0 4px 15px rgba(99, 102, 241, 0.2)'
                }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{item.icon}</div>
                  <h3 style={{
                    fontSize: '1.1rem',
                    fontFamily: '"JetBrains Mono", monospace',
                    marginBottom: '0.5rem',
                    color: '#c7d2fe'
                  }}>{item.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: '#e0e7ff', margin: 0 }}>{item.content}</p>
                </div>
              ))}
            </div>

            <div style={{
              background: '#0f172a',
              borderRadius: '12px',
              padding: '2rem',
              border: '1px solid #1e3a8a',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.9rem',
              lineHeight: '1.8',
              color: '#94a3b8'
            }}>
              <div style={{ color: '#60a5fa', marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>
                🔬 Q-Learning Update Rule
              </div>
              <div style={{
                background: '#1e293b',
                padding: '1.5rem',
                borderRadius: '8px',
                border: '1px solid #334155',
                overflow: 'auto'
              }}>
                <div style={{ color: '#fbbf24' }}>Q(s, a) ← Q(s, a) + α[r + γ max<sub>a'</sub> Q(s', a') - Q(s, a)]</div>
                <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#cbd5e1' }}>
                  where α = learning rate (0.1), γ = discount factor (0.95)
                </div>
              </div>
              
              <div style={{ marginTop: '1.5rem', color: '#cbd5e1' }}>
                The agent learns through 10,000 simulated exams, discovering which confidence thresholds warrant answering versus skipping to maximize expected score.
              </div>
            </div>
          </div>
        )}

        {/* Policy Tab */}
        {activeTab === 'policy' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            <div style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '2rem',
              marginBottom: '2rem',
              border: '1px solid #334155'
            }}>
              <h2 style={{
                fontSize: '1.8rem',
                fontFamily: '"Playfair Display", serif',
                marginBottom: '0.5rem',
                color: '#60a5fa'
              }}>Learned Optimal Policy</h2>
              <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>
                Q-values and recommended actions for each confidence level
              </p>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={policyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="confidence" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#e2e8f0'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Q(Answer)" fill="#3b82f6" />
                  <Bar dataKey="Q(Skip)" fill="#64748b" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '2rem',
              border: '1px solid #334155',
              marginBottom: '2rem'
            }}>
              <h3 style={{
                fontSize: '1.4rem',
                fontFamily: '"Playfair Display", serif',
                marginBottom: '1.5rem',
                color: '#60a5fa'
              }}>Policy Decision Table</h3>
              
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '0.9rem'
                }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #334155' }}>
                      <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Confidence</th>
                      <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Accuracy</th>
                      <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Q(Answer)</th>
                      <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Q(Skip)</th>
                      <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {policyData.map((row, idx) => (
                      <tr key={idx} style={{
                        borderBottom: '1px solid #334155',
                        background: idx % 2 === 0 ? '#0f172a' : 'transparent'
                      }}>
                        <td style={{ padding: '1rem', color: '#cbd5e1' }}>
                          {row.confidence}
                        </td>
                        <td style={{ padding: '1rem', color: '#fbbf24' }}>
                          {row.accuracy.toFixed(0)}%
                        </td>
                        <td style={{ padding: '1rem', color: '#3b82f6' }}>
                          {row['Q(Answer)'].toFixed(3)}
                        </td>
                        <td style={{ padding: '1rem', color: '#64748b' }}>
                          {row['Q(Skip)'].toFixed(3)}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{
                            background: row.action === 'answer' ? '#10b981' : '#f59e0b',
                            color: '#fff',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            fontWeight: '600'
                          }}>
                            {row.action.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, #065f46 0%, #059669 100%)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid #10b981',
              color: '#d1fae5'
            }}>
              <strong>Key Insight:</strong> The RL agent learned to skip only when confidence is very low (≈20% accuracy), where the expected value of answering (-0.05) is negative. For all other confidence levels, the expected gain outweighs the penalty risk.
            </div>
          </div>
        )}

        {/* Simulation Tab */}
        {activeTab === 'simulation' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            <div style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '2rem',
              marginBottom: '2rem',
              border: '1px solid #334155'
            }}>
              <h2 style={{
                fontSize: '1.8rem',
                fontFamily: '"Playfair Display", serif',
                marginBottom: '1rem',
                color: '#60a5fa'
              }}>Strategy Comparison Simulator</h2>
              
              <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>
                Compare three different approaches across 500 simulated exams:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                {[
                  { name: 'Always Answer', desc: 'Answer every question regardless of confidence', color: '#ef4444' },
                  { name: 'Conservative', desc: 'Skip if confidence < medium threshold', color: '#f59e0b' },
                  { name: 'RL Optimized', desc: 'Use learned Q-value policy', color: '#10b981' }
                ].map((strategy, idx) => (
                  <div key={idx} style={{
                    background: '#0f172a',
                    borderRadius: '8px',
                    padding: '1.5rem',
                    border: `2px solid ${strategy.color}`,
                    borderLeft: `6px solid ${strategy.color}`
                  }}>
                    <h4 style={{ color: strategy.color, margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>
                      {strategy.name}
                    </h4>
                    <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: 0 }}>
                      {strategy.desc}
                    </p>
                  </div>
                ))}
              </div>

              <button
                onClick={runSimulation}
                disabled={simulationRunning}
                style={{
                  background: simulationRunning ? '#64748b' : 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '1rem 2rem',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: simulationRunning ? 'not-allowed' : 'pointer',
                  width: '100%',
                  transition: 'all 0.3s ease',
                  boxShadow: simulationRunning ? 'none' : '0 4px 15px rgba(59, 130, 246, 0.4)'
                }}
              >
                {simulationRunning ? '🔄 Running Simulation...' : '▶️ Run 500 Trial Simulation'}
              </button>
            </div>

            {simulationResults && (
              <div style={{
                background: '#1e293b',
                borderRadius: '12px',
                padding: '2rem',
                border: '1px solid #334155',
                animation: 'slideUp 0.5s ease'
              }}>
                <h3 style={{
                  fontSize: '1.4rem',
                  fontFamily: '"Playfair Display", serif',
                  marginBottom: '1.5rem',
                  color: '#60a5fa'
                }}>Simulation Results</h3>
                
                <div style={{ overflowX: 'auto' }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '0.95rem'
                  }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #334155' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Strategy</th>
                        <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Mean Score</th>
                        <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Std Dev</th>
                        <th style={{ padding: '1rem', textAlign: 'left', color: '#60a5fa' }}>Avg Answered</th>
                      </tr>
                    </thead>
                    <tbody>
                      {simulationResults.map((result, idx) => {
                        const isWinner = parseFloat(result.meanScore) === Math.max(...simulationResults.map(r => parseFloat(r.meanScore)));
                        return (
                          <tr key={idx} style={{
                            borderBottom: '1px solid #334155',
                            background: isWinner ? 'rgba(16, 185, 129, 0.1)' : (idx % 2 === 0 ? '#0f172a' : 'transparent')
                          }}>
                            <td style={{ padding: '1rem', color: '#cbd5e1', fontWeight: isWinner ? '600' : '400' }}>
                              {isWinner && '🏆 '}{result.strategy}
                            </td>
                            <td style={{ padding: '1rem', color: '#10b981', fontSize: '1.1rem', fontWeight: '600' }}>
                              {result.meanScore}
                            </td>
                            <td style={{ padding: '1rem', color: '#94a3b8' }}>
                              ±{result.stdScore}
                            </td>
                            <td style={{ padding: '1rem', color: '#fbbf24' }}>
                              {result.avgAnswered}/20
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Interactive Tab */}
        {activeTab === 'interactive' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            {examState.length === 0 ? (
              <div style={{
                background: '#1e293b',
                borderRadius: '12px',
                padding: '3rem',
                textAlign: 'center',
                border: '1px solid #334155'
              }}>
                <h2 style={{
                  fontSize: '2rem',
                  fontFamily: '"Playfair Display", serif',
                  marginBottom: '1rem',
                  color: '#60a5fa'
                }}>Interactive Exam Demo</h2>
                <p style={{ color: '#94a3b8', marginBottom: '2rem', fontSize: '1.1rem' }}>
                  Experience the RL agent's recommendations in real-time
                </p>
                <button
                  onClick={startInteractiveExam}
                  style={{
                    background: 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)',
                    color: '#fff',
                    border: 'none',
                    padding: '1.25rem 3rem',
                    borderRadius: '8px',
                    fontSize: '1.1rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(59, 130, 246, 0.4)',
                    transition: 'transform 0.2s ease'
                  }}
                  onMouseOver={e => e.target.style.transform = 'scale(1.05)'}
                  onMouseOut={e => e.target.style.transform = 'scale(1)'}
                >
                  🎯 Start Practice Exam
                </button>
              </div>
            ) : currentQuestion < examState.length ? (
              <div>
                <div style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  marginBottom: '2rem',
                  border: '1px solid #334155',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <span style={{ color: '#60a5fa', fontSize: '1.2rem', fontWeight: '600' }}>
                      Question {currentQuestion + 1} of {examState.length}
                    </span>
                  </div>
                  <div style={{
                    background: '#0f172a',
                    padding: '0.5rem 1.5rem',
                    borderRadius: '6px',
                    fontFamily: '"JetBrains Mono", monospace'
                  }}>
                    Progress: {Math.round((currentQuestion / examState.length) * 100)}%
                  </div>
                </div>

                <div style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '2rem',
                  marginBottom: '2rem',
                  border: '1px solid #334155'
                }}>
                  <div style={{ marginBottom: '2rem' }}>
                    <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Your confidence level:
                    </div>
                    <div style={{
                      fontSize: '1.8rem',
                      fontWeight: '700',
                      color: '#fbbf24',
                      fontFamily: '"JetBrains Mono", monospace'
                    }}>
                      {examState[currentQuestion].confidence.replace('_', ' ').toUpperCase()}
                    </div>
                    <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                      Expected accuracy: {(rlPolicy[examState[currentQuestion].confidence].accuracy * 100).toFixed(0)}%
                    </div>
                  </div>

                  <div style={{
                    background: 'linear-gradient(135deg, #1e3a8a 0%, #6366f1 100%)',
                    borderRadius: '8px',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    border: '1px solid #4f46e5'
                  }}>
                    <div style={{ color: '#c7d2fe', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      🤖 RL Agent Recommendation:
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#fff' }}>
                      {examState[currentQuestion].rlRecommendation === 'answer' ? '✓ ANSWER' : '⊗ SKIP'}
                    </div>
                    <div style={{ color: '#e0e7ff', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                      Q(Answer): {rlPolicy[examState[currentQuestion].confidence].q_answer.toFixed(3)} | 
                      Q(Skip): {rlPolicy[examState[currentQuestion].confidence].q_skip.toFixed(3)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                      onClick={() => handleQuestionAction('answer')}
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#fff',
                        border: 'none',
                        padding: '1.25rem',
                        borderRadius: '8px',
                        fontSize: '1.1rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)',
                        transition: 'transform 0.2s ease'
                      }}
                      onMouseOver={e => e.target.style.transform = 'scale(1.02)'}
                      onMouseOut={e => e.target.style.transform = 'scale(1)'}
                    >
                      ✓ Answer Question
                    </button>
                    <button
                      onClick={() => handleQuestionAction('skip')}
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                        color: '#fff',
                        border: 'none',
                        padding: '1.25rem',
                        borderRadius: '8px',
                        fontSize: '1.1rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        boxShadow: '0 4px 15px rgba(100, 116, 139, 0.3)',
                        transition: 'transform 0.2s ease'
                      }}
                      onMouseOver={e => e.target.style.transform = 'scale(1.02)'}
                      onMouseOut={e => e.target.style.transform = 'scale(1)'}
                    >
                      ⊗ Skip Question
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{
                background: '#1e293b',
                borderRadius: '12px',
                padding: '2rem',
                border: '1px solid #334155'
              }}>
                <h2 style={{
                  fontSize: '2rem',
                  fontFamily: '"Playfair Display", serif',
                  marginBottom: '2rem',
                  color: '#60a5fa',
                  textAlign: 'center'
                }}>Exam Complete!</h2>
                
                {(() => {
                  const stats = calculateExamScore();
                  return (
                    <div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                        {[
                          { label: 'Final Score', value: stats.score.toFixed(2), color: '#10b981' },
                          { label: 'Questions Answered', value: `${stats.answered}/20`, color: '#3b82f6' },
                          { label: 'Correct Answers', value: stats.correct, color: '#fbbf24' },
                          { label: 'Accuracy', value: `${stats.accuracy.toFixed(1)}%`, color: '#8b5cf6' }
                        ].map((stat, idx) => (
                          <div key={idx} style={{
                            background: '#0f172a',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            textAlign: 'center',
                            border: `2px solid ${stat.color}`
                          }}>
                            <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                              {stat.label}
                            </div>
                            <div style={{ fontSize: '2rem', fontWeight: '700', color: stat.color }}>
                              {stat.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={startInteractiveExam}
                        style={{
                          background: 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)',
                          color: '#fff',
                          border: 'none',
                          padding: '1rem 2rem',
                          borderRadius: '8px',
                          fontSize: '1rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          width: '100%',
                          boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)'
                        }}
                      >
                        🔄 Try Another Exam
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=JetBrains+Mono:wght@400;600&family=IBM+Plex+Sans:wght@300;400;600&display=swap');
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default RLExamStrategy;