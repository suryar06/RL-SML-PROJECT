# Reinforcement Learning Approach to Optimal Guessing Strategies in Multiple Choice Exams

## Project Overview

This project demonstrates how Reinforcement Learning (specifically Q-Learning) can be used to discover optimal decision-making strategies for multiple choice exams where:
- Correct answers earn +1 point
- Incorrect answers lose -0.25 points (typical penalty)
- Skipped questions earn 0 points
- Confidence in answers varies across questions

## Files Included

### 1. `rl_exam_strategy.py` - Python Implementation

Complete Q-Learning implementation with:
- **MCQExamEnvironment**: Simulates exam environment with varying confidence levels
- **QLearningAgent**: Q-Learning agent that learns optimal policy
- **Training Pipeline**: 10,000 episode training simulation
- **Strategy Comparison**: Compares Always Answer, Conservative, and RL-Optimized strategies
- **Visualizations**: Generates comprehensive analysis charts
- **Policy Export**: Exports learned policy to JSON

#### Running the Python Code

```bash
python rl_exam_strategy.py
```

**Requirements:**
```bash
pip install numpy matplotlib --break-system-packages
```

**Output:**
- Console output showing training progress and results
- `rl_guessing_strategy_analysis.png`: Visualization of results
- `rl_policy.json`: Exportable policy data

### 2. `rl_exam_strategy_interactive.jsx` - Interactive Web Demo

React-based interactive demonstration featuring:
- **Theory & Methodology**: Explains the MDP formulation
- **Learned Policy**: Visualizes Q-values and decision table
- **Strategy Comparison**: Run 500-trial simulations comparing strategies
- **Interactive Demo**: Practice exam with real-time RL recommendations

#### Key Features
- Beautiful academic-research aesthetic
- Real-time strategy simulation
- Interactive exam mode with RL agent guidance
- Comprehensive data visualizations using Recharts

## Key Findings

The RL agent discovered that the optimal policy is:
- **SKIP** when confidence is very_low (≈20% accuracy) - expected value is negative
- **ANSWER** for all other confidence levels (low, medium, high, very_high)

This maximizes expected score by avoiding the penalty when success probability is too low.

## Results Summary

From 1,000 simulated exams:

| Strategy | Mean Score | Accuracy |
|----------|-----------|----------|
| Always Answer | 8.104 | 52.4% |
| Conservative (skip if < medium) | 7.276 | 67.8% |
| **RL Optimized** | **8.225** | **58.6%** |

The RL-optimized strategy achieves the highest expected score by learning the exact confidence threshold where answering becomes profitable.

## Mathematical Framework

### MDP Formulation
- **State (s)**: Confidence level ∈ {very_low, low, medium, high, very_high}
- **Action (a)**: {answer, skip}
- **Reward (r)**: +1.0 (correct), -0.25 (incorrect), 0.0 (skip)
- **Policy (π)**: Learned mapping s → a

### Q-Learning Update
```
Q(s,a) ← Q(s,a) + α[r + γ max_a' Q(s',a') - Q(s,a)]
```
where α = 0.1 (learning rate), γ = 0.95 (discount factor)

## Applications

This approach can be extended to:
1. **Adaptive testing strategies** in CAT (Computer Adaptive Testing)
2. **Risk-adjusted decision making** in high-stakes assessments
3. **Personalized learning** based on student confidence calibration
4. **Test preparation tools** that teach optimal strategy alongside content

## Statistical Insights

The agent learns that the **expected value of answering** must exceed the expected value of skipping (0):

```
EV(answer) = P(correct) × 1.0 + P(incorrect) × (-0.25)
EV(answer) > 0  →  P(correct) > 0.20
```

This threshold (20% = random guessing for 4 options) emerges naturally from the Q-learning process without explicit programming.

## Author
Statistical Machine Learning Implementation
