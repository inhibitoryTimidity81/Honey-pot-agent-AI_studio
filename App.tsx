import React, { useState, useRef } from 'react';
import ChatInterface from './components/ChatInterface';
import IntelligencePanel from './components/IntelligencePanel';
import { Message, ExtractedIntelligence, FinalCallbackPayload } from './types';
import * as GeminiService from './services/geminiService';
import { BrainCircuit } from 'lucide-react';

const App: React.FC = () => {
  const [sessionId] = useState(`sess-${Math.random().toString(36).substr(2, 9)}`);
  const [messages, setMessages] = useState<Message[]>([]);
  const [scamDetected, setScamDetected] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [finalPayload, setFinalPayload] = useState<FinalCallbackPayload | null>(null);
  const [isReporting, setIsReporting] = useState(false);

  // Accumulated Intelligence
  const [intelligence, setIntelligence] = useState<ExtractedIntelligence>({
    bankAccounts: [],
    upiIds: [],
    phishingLinks: [],
    phoneNumbers: [],
    suspiciousKeywords: []
  });

  const startTimeRef = useRef(Date.now());

  // Helper to merge new intelligence with existing (avoiding duplicates)
  const mergeIntelligence = (newInfo: Partial<ExtractedIntelligence>) => {
    setIntelligence(prev => ({
      bankAccounts: Array.from(new Set([...prev.bankAccounts, ...(newInfo.bankAccounts || [])])),
      upiIds: Array.from(new Set([...prev.upiIds, ...(newInfo.upiIds || [])])),
      phishingLinks: Array.from(new Set([...prev.phishingLinks, ...(newInfo.phishingLinks || [])])),
      phoneNumbers: Array.from(new Set([...prev.phoneNumbers, ...(newInfo.phoneNumbers || [])])),
      suspiciousKeywords: Array.from(new Set([...prev.suspiciousKeywords, ...(newInfo.suspiciousKeywords || [])])),
    }));
  };

  const handleSendMessage = async (text: string) => {
    // 1. Platform/User sends a message
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'scammer',
      text,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      // 2. System analyzes the message
      const [analysis, newIntelligence] = await Promise.all([
        GeminiService.detectScamIntent(text),
        GeminiService.extractIntelligenceFromText(text)
      ]);

      // 5. Intelligence is extracted and updated
      mergeIntelligence(newIntelligence);
      if (analysis.suspiciousKeywords.length > 0) {
        mergeIntelligence({ suspiciousKeywords: analysis.suspiciousKeywords });
      }

      // Check logic for Agent Activation
      let shouldRespond = false;
      let isFirstDetection = false;

      if (scamDetected) {
        // Agent already active, continue conversation
        shouldRespond = true;
      } else if (analysis.isScam) {
        // 3. If scam intent is detected, the AI Agent is activated
        setScamDetected(true);
        shouldRespond = true;
        isFirstDetection = true;
        
        setMessages(prev => [...prev, {
          id: Date.now().toString() + 'sys',
          sender: 'system',
          text: `THREAT DETECTED: ${analysis.reason}. ACTIVATING AGENT RAM LAL.`,
          timestamp: new Date().toISOString()
        }]);
      } else {
        // No scam detected, Agent remains in standby
        setMessages(prev => [...prev, {
          id: Date.now().toString() + 'sys',
          sender: 'system',
          text: `Analysis Result: Clean. Agent Ram Lal in Standby.`,
          timestamp: new Date().toISOString()
        }]);
      }

      // 4. The Agent continues the conversation (only if active)
      if (shouldRespond) {
        const currentHistory = [...messages, userMsg]; 
        
        if (isFirstDetection) {
          await new Promise(r => setTimeout(r, 1000));
        }

        // Parallel Task: Check if an image is needed
        // We do this check only if scam is detected and agent is responding
        const imagePrompt = await GeminiService.checkImageGenerationIntent(currentHistory);
        
        if (imagePrompt) {
            // Generate Image
            setMessages(prev => [...prev, {
                id: Date.now().toString() + 'sys_img',
                sender: 'system',
                text: `Generating fake proof: "${imagePrompt}"...`,
                timestamp: new Date().toISOString()
            }]);
            
            const base64Image = await GeminiService.generateFakeImage(imagePrompt);
            if (base64Image) {
                 setMessages(prev => [...prev, {
                    id: (Date.now() + 2).toString(),
                    sender: 'agent',
                    text: "Sending photo...",
                    imageUrl: base64Image,
                    timestamp: new Date().toISOString()
                }]);
            }
        }

        // Generate Text Response (with Search capability)
        const agentResponse = await GeminiService.generateAgentResponse(currentHistory);

        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'agent',
          text: agentResponse.text,
          groundingSources: agentResponse.sources,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, agentMsg]);
      }

    } catch (error) {
      console.error("Pipeline error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const generateReport = async () => {
    // 6. Performance is evaluated
    setIsReporting(true);
    try {
      const agentNotes = await GeminiService.generateAgentNotes(messages);
      
      const payload: FinalCallbackPayload = {
        sessionId,
        scamDetected,
        totalMessagesExchanged: messages.filter(m => m.sender !== 'system').length,
        extractedIntelligence: intelligence,
        agentNotes
      };

      setFinalPayload(payload);
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'system',
        text: 'EVALUATION COMPLETE: Final Report Generated.',
        timestamp: new Date().toISOString()
      }]);

    } catch (e) {
      console.error(e);
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col md:flex-row bg-slate-900 overflow-hidden">
      {/* Mobile Header for context */}
      <div className="md:hidden bg-slate-900 p-4 border-b border-slate-800 text-white font-bold flex items-center gap-2">
         <BrainCircuit className="text-blue-500" /> Honey-Pot Simulator
      </div>

      {/* Main Chat Area - 60% width on desktop */}
      <div className="flex-1 md:w-[60%] lg:w-[65%] h-[60vh] md:h-full relative">
        <ChatInterface 
          messages={messages} 
          onSendMessage={handleSendMessage}
          isProcessing={isProcessing}
        />
      </div>

      {/* Intelligence Dashboard - 40% width on desktop */}
      <div className="flex-1 md:w-[40%] lg:w-[35%] h-[40vh] md:h-full border-t md:border-t-0 md:border-l border-slate-700">
        <IntelligencePanel 
          scamDetected={scamDetected}
          intelligence={intelligence}
          payload={finalPayload}
          onGenerateReport={generateReport}
          isReporting={isReporting}
        />
      </div>
    </div>
  );
};

export default App;