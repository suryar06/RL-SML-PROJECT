"""
Reinforcement Learning Approach to Optimal Guessing Strategies in Multiple Choice Exams

This implementation uses Q-Learning to discover optimal guessing policies based on:
- Confidence levels in answers
- Scoring rules (correct/incorrect penalties)
- Risk tolerance

Author: Statistical ML Implementation
"""

import numpy as np
import matplotlib.pyplot as plt
from collections import defaultdict
import json

class MCQExamEnvironment:
    """
    Environment simulating a multiple choice exam with partial knowledge.
    
    State: (confidence_level, questions_remaining)
    Actions: answer with option A/B/C/D or skip
    Rewards: based on correctness and penalty structure
    """
    
    def __init__(self, num_questions=20, num_options=4, 
                 correct_reward=1.0, incorrect_penalty=-0.25, skip_reward=0.0):
        self.num_questions = num_questions
        self.num_options = num_options
        self.correct_reward = correct_reward
        self.incorrect_penalty = incorrect_penalty
        self.skip_reward = skip_reward
        
        # Confidence bins: very_low, low, medium, high, very_high
        self.confidence_levels = ['very_low', 'low', 'medium', 'high', 'very_high']
        self.confidence_to_accuracy = {
            'very_low': 0.20,    # Random guessing level
            'low': 0.35,         # Slightly better than random
            'medium': 0.55,      # Better than 50-50
            'high': 0.75,        # Confident
            'very_high': 0.90    # Very confident
        }
        
    def get_accuracy_from_confidence(self, confidence):
        """Map confidence level to probability of correct answer"""
        return self.confidence_to_accuracy[confidence]
    
    def simulate_question(self, confidence, action):
        """
        Simulate answering a question with given confidence and action.
        
        Args:
            confidence: confidence level (string)
            action: 'answer' or 'skip'
            
        Returns:
            reward: points earned/lost
            is_correct: boolean indicating if answer was correct
        """
        if action == 'skip':
            return self.skip_reward, None
        
        # Probability of getting it right based on confidence
        prob_correct = self.get_accuracy_from_confidence(confidence)
        is_correct = np.random.random() < prob_correct
        
        reward = self.correct_reward if is_correct else self.incorrect_penalty
        return reward, is_correct
    
    def generate_exam_instance(self):
        """Generate a random exam with varying confidence levels"""
        # Simulate realistic confidence distribution
        confidence_probs = [0.15, 0.25, 0.30, 0.20, 0.10]  # Skewed toward medium
        exam = np.random.choice(self.confidence_levels, 
                               size=self.num_questions, 
                               p=confidence_probs)
        return exam


class QLearningAgent:
    """
    Q-Learning agent that learns optimal guessing strategy.
    
    Q(s, a) represents expected return for taking action a in state s.
    """
    
    def __init__(self, confidence_levels, learning_rate=0.1, 
                 discount_factor=0.95, epsilon=0.1):
        self.confidence_levels = confidence_levels
        self.learning_rate = learning_rate
        self.discount_factor = discount_factor
        self.epsilon = epsilon
        
        # Q-table: Q[confidence][action] = expected value
        self.q_table = defaultdict(lambda: defaultdict(float))
        self.actions = ['answer', 'skip']
        
        # Initialize Q-values
        for conf in confidence_levels:
            for action in self.actions:
                self.q_table[conf][action] = 0.0
    
    def get_action(self, confidence, training=True):
        """
        Select action using epsilon-greedy policy.
        
        Args:
            confidence: current confidence level
            training: if True, use exploration; if False, use greedy policy
        """
        if training and np.random.random() < self.epsilon:
            # Explore: random action
            return np.random.choice(self.actions)
        else:
            # Exploit: best action according to Q-table
            q_values = self.q_table[confidence]
            best_action = max(q_values, key=q_values.get)
            return best_action
    
    def update(self, confidence, action, reward, next_confidence=None):
        """
        Update Q-value using Q-learning update rule.
        
        Q(s,a) ← Q(s,a) + α[r + γ max_a' Q(s',a') - Q(s,a)]
        """
        current_q = self.q_table[confidence][action]
        
        if next_confidence is not None:
            # Get max Q-value for next state
            next_max_q = max(self.q_table[next_confidence].values())
            target = reward + self.discount_factor * next_max_q
        else:
            # Terminal state
            target = reward
        
        # Q-learning update
        new_q = current_q + self.learning_rate * (target - current_q)
        self.q_table[confidence][action] = new_q
    
    def get_policy(self):
        """Extract learned policy from Q-table"""
        policy = {}
        for conf in self.confidence_levels:
            q_values = self.q_table[conf]
            best_action = max(q_values, key=q_values.get)
            policy[conf] = {
                'action': best_action,
                'q_answer': q_values['answer'],
                'q_skip': q_values['skip'],
                'advantage': q_values[best_action] - min(q_values.values())
            }
        return policy


def train_rl_agent(env, agent, num_episodes=10000, verbose=False):
    """
    Train the RL agent through multiple exam simulations.
    
    Returns:
        training_history: dict with performance metrics over time
    """
    history = {
        'episode_rewards': [],
        'episode_accuracy': [],
        'answer_rates': []
    }
    
    for episode in range(num_episodes):
        exam = env.generate_exam_instance()
        total_reward = 0
        answered_questions = 0
        correct_answers = 0
        
        for question_idx, confidence in enumerate(exam):
            # Get action from agent
            action = agent.get_action(confidence, training=True)
            
            # Simulate question
            reward, is_correct = env.simulate_question(confidence, action)
            total_reward += reward
            
            if action == 'answer':
                answered_questions += 1
                if is_correct:
                    correct_answers += 1
            
            # Determine next state (simplified: same confidence distribution expected)
            next_confidence = np.random.choice(env.confidence_levels)
            
            # Update Q-values
            agent.update(confidence, action, reward, next_confidence)
        
        # Record metrics
        history['episode_rewards'].append(total_reward)
        accuracy = correct_answers / answered_questions if answered_questions > 0 else 0
        history['episode_accuracy'].append(accuracy)
        history['answer_rates'].append(answered_questions / len(exam))
        
        if verbose and (episode + 1) % 1000 == 0:
            avg_reward = np.mean(history['episode_rewards'][-100:])
            avg_accuracy = np.mean(history['episode_accuracy'][-100:])
            print(f"Episode {episode + 1}/{num_episodes} - "
                  f"Avg Reward: {avg_reward:.3f}, "
                  f"Avg Accuracy: {avg_accuracy:.3f}")
    
    return history


def compare_strategies(env, num_trials=1000):
    """
    Compare different guessing strategies:
    1. Always answer (random when unsure)
    2. Skip if confidence < medium
    3. RL-optimized policy
    """
    strategies_results = {
        'always_answer': {'rewards': [], 'accuracy': []},
        'conservative': {'rewards': [], 'accuracy': []},
        'rl_optimized': {'rewards': [], 'accuracy': []}
    }
    
    # Train RL agent
    print("Training RL agent...")
    agent = QLearningAgent(env.confidence_levels, learning_rate=0.1, epsilon=0.05)
    train_rl_agent(env, agent, num_episodes=30000)
    
    print("\nComparing strategies over", num_trials, "trials...")
    
    for trial in range(num_trials):
        exam = env.generate_exam_instance()
        
        for strategy_name in strategies_results.keys():
            total_reward = 0
            answered = 0
            correct = 0
            
            for confidence in exam:
                # Determine action based on strategy
                if strategy_name == 'always_answer':
                    action = 'answer'
                elif strategy_name == 'conservative':
                    # Skip if confidence is low
                    conf_idx = env.confidence_levels.index(confidence)
                    action = 'answer' if conf_idx >= 2 else 'skip'  # medium or higher
                else:  # rl_optimized
                    action = agent.get_action(confidence, training=False)
                
                # Simulate
                reward, is_correct = env.simulate_question(confidence, action)
                total_reward += reward
                
                if action == 'answer':
                    answered += 1
                    if is_correct:
                        correct += 1
            
            strategies_results[strategy_name]['rewards'].append(total_reward)
            if answered > 0:
                strategies_results[strategy_name]['accuracy'].append(correct / answered)
    
    # Calculate summary statistics
    summary = {}
    for strategy_name, results in strategies_results.items():
        summary[strategy_name] = {
            'mean_reward': np.mean(results['rewards']),
            'std_reward': np.std(results['rewards']),
            'mean_accuracy': np.mean(results['accuracy']),
            'ci_95': 1.96 * np.std(results['rewards']) / np.sqrt(num_trials)
        }
    
    return summary, strategies_results, agent


def visualize_results(summary, agent, env):
    """Create visualizations of the results"""
    fig, axes = plt.subplots(2, 2, figsize=(14, 10))
    fig.suptitle('RL-Based Optimal Guessing Strategy Analysis', fontsize=16, fontweight='bold')
    
    # 1. Strategy Comparison
    ax1 = axes[0, 0]
    strategies = list(summary.keys())
    mean_rewards = [summary[s]['mean_reward'] for s in strategies]
    ci_95 = [summary[s]['ci_95'] for s in strategies]
    
    colors = ['#e74c3c', '#f39c12', '#27ae60']
    ax1.bar(strategies, mean_rewards, yerr=ci_95, color=colors, alpha=0.7, capsize=5)
    ax1.set_ylabel('Mean Score per Exam', fontweight='bold')
    ax1.set_title('Strategy Performance Comparison')
    ax1.grid(axis='y', alpha=0.3)
    ax1.set_xticks(range(len(strategies)))
    ax1.set_xticklabels(strategies, rotation=15, ha='right')
    
    # 2. Q-Values Heatmap
    ax2 = axes[0, 1]
    policy = agent.get_policy()
    
    q_answer_values = [policy[conf]['q_answer'] for conf in env.confidence_levels]
    q_skip_values = [policy[conf]['q_skip'] for conf in env.confidence_levels]
    
    x = np.arange(len(env.confidence_levels))
    width = 0.35
    
    ax2.bar(x - width/2, q_answer_values, width, label='Answer', color='#3498db', alpha=0.8)
    ax2.bar(x + width/2, q_skip_values, width, label='Skip', color='#95a5a6', alpha=0.8)
    ax2.set_ylabel('Q-Value', fontweight='bold')
    ax2.set_title('Learned Q-Values by Confidence Level')
    ax2.set_xticks(x)
    ax2.set_xticklabels(env.confidence_levels, rotation=15, ha='right')
    ax2.legend()
    ax2.grid(axis='y', alpha=0.3)
    ax2.axhline(y=0, color='k', linestyle='-', linewidth=0.5)
    
    # 3. Learned Policy
    ax3 = axes[1, 0]
    policy_actions = [1 if policy[conf]['action'] == 'answer' else 0 
                     for conf in env.confidence_levels]
    accuracy_levels = [env.confidence_to_accuracy[conf] for conf in env.confidence_levels]
    
    ax3_twin = ax3.twinx()
    
    line1 = ax3.plot(env.confidence_levels, policy_actions, 'o-', 
                     color='#e74c3c', linewidth=2, markersize=8, label='Policy (1=Answer, 0=Skip)')
    line2 = ax3_twin.plot(env.confidence_levels, accuracy_levels, 's--', 
                          color='#27ae60', linewidth=2, markersize=8, label='Expected Accuracy')
    
    ax3.set_ylabel('Action (1=Answer, 0=Skip)', fontweight='bold', color='#e74c3c')
    ax3_twin.set_ylabel('Expected Accuracy', fontweight='bold', color='#27ae60')
    ax3.set_xlabel('Confidence Level', fontweight='bold')
    ax3.set_title('Learned Policy vs Expected Accuracy')
    ax3.set_ylim(-0.2, 1.2)
    ax3_twin.set_ylim(0, 1)
    ax3.tick_params(axis='y', labelcolor='#e74c3c')
    ax3_twin.tick_params(axis='y', labelcolor='#27ae60')
    ax3.grid(alpha=0.3)
    
    lines = line1 + line2
    labels = [l.get_label() for l in lines]
    ax3.legend(lines, labels, loc='center left')
    
    # 4. Expected Value Analysis
    ax4 = axes[1, 1]
    conf_levels = env.confidence_levels
    
    # Calculate expected values for always answering
    expected_values = []
    for conf in conf_levels:
        prob_correct = env.confidence_to_accuracy[conf]
        ev = prob_correct * env.correct_reward + (1 - prob_correct) * env.incorrect_penalty
        expected_values.append(ev)
    
    optimal_q_values = [policy[conf]['q_answer'] for conf in conf_levels]
    
    ax4.plot(conf_levels, expected_values, 'o-', 
             label='Theoretical EV (Always Answer)', color='#95a5a6', linewidth=2, markersize=8)
    ax4.plot(conf_levels, optimal_q_values, 's-', 
             label='RL Q-Value (Optimal)', color='#27ae60', linewidth=2, markersize=8)
    ax4.axhline(y=0, color='k', linestyle='--', linewidth=1, label='Break-even')
    ax4.set_ylabel('Expected Value', fontweight='bold')
    ax4.set_xlabel('Confidence Level', fontweight='bold')
    ax4.set_title('Expected Value Analysis')
    ax4.legend()
    ax4.grid(alpha=0.3)
    
    plt.tight_layout()
    return fig


def export_policy_json(agent, env, filename='rl_policy.json'):
    """Export learned policy to JSON for web integration"""
    policy = agent.get_policy()
    
    export_data = {
        'confidence_levels': env.confidence_levels,
        'confidence_to_accuracy': env.confidence_to_accuracy,
        'policy': {},
        'scoring_rules': {
            'correct_reward': env.correct_reward,
            'incorrect_penalty': env.incorrect_penalty,
            'skip_reward': env.skip_reward
        }
    }
    
    for conf in env.confidence_levels:
        export_data['policy'][conf] = {
            'recommended_action': policy[conf]['action'],
            'q_answer': float(policy[conf]['q_answer']),
            'q_skip': float(policy[conf]['q_skip']),
            'advantage': float(policy[conf]['advantage'])
        }
    
    with open(filename, 'w') as f:
        json.dump(export_data, f, indent=2)
    
    print(f"\nPolicy exported to {filename}")
    return export_data


# Main execution
if __name__ == "__main__":
    print("=" * 70)
    print("Reinforcement Learning for Optimal MCQ Guessing Strategies")
    print("=" * 70)
    
    # Initialize environment
    env = MCQExamEnvironment(
        num_questions=20,
        num_options=4,
        correct_reward=1.0,
        incorrect_penalty=-0.25,
        skip_reward=0.0
    )
    
    print("\nEnvironment Configuration:")
    print(f"  Questions per exam: {env.num_questions}")
    print(f"  Options per question: {env.num_options}")
    print(f"  Correct answer: +{env.correct_reward}")
    print(f"  Incorrect answer: {env.incorrect_penalty}")
    print(f"  Skip: {env.skip_reward}")
    
    # Compare strategies
    print("\n" + "=" * 70)
    summary, results, agent = compare_strategies(env, num_trials=1000)
    
    print("\n" + "=" * 70)
    print("RESULTS SUMMARY")
    print("=" * 70)
    for strategy_name, stats in summary.items():
        print(f"\n{strategy_name.upper().replace('_', ' ')}:")
        print(f"  Mean Score: {stats['mean_reward']:.3f} ± {stats['ci_95']:.3f} (95% CI)")
        print(f"  Mean Accuracy: {stats['mean_accuracy']:.3%}")
    
    # Display learned policy
    policy = agent.get_policy()
    print("\n" + "=" * 70)
    print("LEARNED OPTIMAL POLICY")
    print("=" * 70)
    print(f"{'Confidence':<15} {'Action':<10} {'Q(Answer)':<12} {'Q(Skip)':<12} {'Advantage':<12}")
    print("-" * 70)
    for conf in env.confidence_levels:
        p = policy[conf]
        print(f"{conf:<15} {p['action']:<10} {p['q_answer']:>11.3f} {p['q_skip']:>11.3f} {p['advantage']:>11.3f}")
    
    # Visualize results
    print("\nGenerating visualizations...")
    fig = visualize_results(summary, agent, env)
    plt.savefig(r'C:\Users\admin\Downloads\files\rl_guessing_strategy_analysis.png', dpi=300, bbox_inches='tight')
    print("Visualization saved to: rl_guessing_strategy_analysis.png")
    
    # Export policy
    export_policy_json(agent, env, 'rl_policy.json')
    
    print("\n" + "=" * 70)
    print("Analysis complete!")
    print("=" * 70)
