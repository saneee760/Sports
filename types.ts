export interface Sport {
  id: string;
  name: string;
  category: string;
  icon: string; // Lucide icon name
  tag: string;
  history: string;
  rules: string;
  equipment: string[];
  players: string;
  leagues: string;
  benefits: string[];
  funFact: string;
  intensity: 'High' | 'Medium' | 'Low';
  environment: 'Indoor' | 'Outdoor' | 'Water' | 'Snow' | 'Any';
  playersType: 'Solo' | 'Duo' | 'Team' | 'Flexible';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface TriviaQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface RecommendationRequest {
  fitnessGoal: string;
  groupSize: string;
  environment: string;
  riskTolerance: string;
}

export interface RecommendationResponse {
  recommendedSports: {
    sportId: string;
    sportName: string;
    matchScore: number;
    description: string;
    whyForYou: string;
  }[];
  adviceSummary: string;
}
