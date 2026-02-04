export interface Message {
  id: string;
  sender: 'scammer' | 'agent' | 'system';
  text: string;
  timestamp: string;
  isScamDetected?: boolean;
  imageUrl?: string;
  groundingSources?: { uri: string; title: string }[];
}

export interface ExtractedIntelligence {
  bankAccounts: string[];
  upiIds: string[];
  phishingLinks: string[];
  phoneNumbers: string[];
  suspiciousKeywords: string[];
}

export interface EngagementMetrics {
  engagementDurationSeconds: number;
  totalMessagesExchanged: number;
}

export interface FinalCallbackPayload {
  sessionId: string;
  scamDetected: boolean;
  totalMessagesExchanged: number;
  extractedIntelligence: ExtractedIntelligence;
  agentNotes: string;
}

export interface ScamAnalysisResult {
  isScam: boolean;
  reason: string;
  suspiciousKeywords: string[];
}